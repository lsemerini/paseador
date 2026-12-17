import { AREA_H, AREA_W, type GeneratedArea } from '../areaGen';
import type { BlockDef, BuildingDef, BuildingKind, PropDef, TileRect } from '../types';

/**
 * A plain grid neighbourhood (3x3 cells of 23x13, blocks of 16x6, a park in
 * the middle), like Palermo. The fallback for any place whose own generator
 * isn't written yet, and a base other generators can start from.
 */

const CELL_W = 23;
const CELL_H = 13;

/** Small deterministic RNG (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;

export interface GenericOptions {
  /** BuildingDef.style for every building (render/cityBaker.ts). */
  style?: string;
  walls?: string[];
  /** Weights of casa / ph / edificio. */
  mix?: { casa: number; ph: number; edificio: number };
}

function building(r: () => number, x: number, w: number, kind: BuildingKind, o: GenericOptions): BuildingDef {
  const wall = pick(r, o.walls ?? ['cream', 'bone', 'gray', 'sand', 'celeste', 'brick']);
  const floors = kind === 'edificio' ? 4 + Math.floor(r() * 2) : 2 + (r() < 0.3 ? 1 : 0);
  const door = kind === 'edificio' ? Math.floor(w / 2) : kind === 'ph' ? 0 : Math.min(w - 1, r() < 0.5 ? 0 : 1);
  const b: BuildingDef = { x, w, kind, wall, floors, door, roof: r() < 0.5 ? 'clay' : 'gray', tank: r() < 0.4 };
  if (o.style) b.style = o.style;
  return b;
}

function block(r: () => number, bx: number, by: number, o: GenericOptions): BlockDef {
  const mix = o.mix ?? { casa: 0.35, ph: 0.25, edificio: 0.4 };
  const buildings: BuildingDef[] = [];
  let x = bx;
  const end = bx + 16;
  let shop = false;
  while (x < end) {
    const left = end - x;
    const roll = r() * (mix.casa + mix.ph + mix.edificio + 0.15);
    let kind: BuildingKind =
      roll < mix.casa ? 'casa' : roll < mix.casa + mix.ph ? 'ph' : roll < mix.casa + mix.ph + mix.edificio ? 'edificio' : shop ? 'casa' : 'kiosco';
    if (kind === 'kiosco') shop = true;
    let w = kind === 'edificio' ? 3 + Math.floor(r() * 2) : kind === 'ph' ? 2 : 1 + Math.floor(r() * 2) + (kind === 'kiosco' ? 1 : 0);
    if (w >= left) w = left;
    if (left - w === 1) w = left;
    if (kind === 'edificio' && w < 3) kind = 'casa';
    if (kind === 'ph' && w < 2) kind = 'casa';
    buildings.push(building(r, x, w, kind, o));
    x += w;
  }
  return { x: bx, y: by, w: 16, h: 6, buildings };
}

/** Ground for a 3x3 grid of cells; `park` cells get lawn instead of a block. */
export function gridGround(park: (i: number, j: number) => boolean): string[][] {
  const g: string[][] = [];
  for (let y = 0; y < AREA_H; y++) {
    const row: string[] = [];
    for (let x = 0; x < AREA_W; x++) {
      const cx = x % CELL_W;
      const cy = y % CELL_H;
      const inV = cx <= 2 || x >= 3 * CELL_W;
      const inH = cy <= 2 || y >= 3 * CELL_H;
      let c = '#';
      if (inV || inH) {
        if (inV && !inH && cx === 1) c = '|';
        else if (inH && !inV && cy === 1) c = '-';
      } else {
        const inBlock = cx >= 5 && cx <= 20 && cy >= 5 && cy <= 10;
        const i = Math.floor(x / CELL_W);
        const j = Math.floor(y / CELL_H);
        if (!inBlock) c = '.';
        else if (park(i, j)) c = cy === 8 || cx === 12 || cx === 13 ? 'p' : (cx * 7 + cy * 3) % 11 === 0 ? 'f' : 'g';
        else c = 'B';
      }
      row.push(c);
    }
    g.push(row);
  }
  return g;
}

export function genericCity(seed: number, o: GenericOptions = {}): GeneratedArea {
  const r = rng(seed);
  const isPark = (i: number, j: number) => i === 1 && j === 1;
  const g = gridGround(isPark);
  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];
  const plazas: TileRect[] = [];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const bx = i * CELL_W + 5;
      const by = j * CELL_H + 5;
      if (isPark(i, j)) {
        plazas.push({ x: bx, y: by, w: 16, h: 6 });
        props.push(
          { kind: 'tree', x: bx + 2, y: by + 1.6 }, { kind: 'tree', x: bx + 13.5, y: by + 1.4 },
          { kind: 'tree', x: bx + 3, y: by + 5.7 }, { kind: 'tree', x: bx + 13, y: by + 5.7 },
          { kind: 'bench', x: bx + 4, y: by + 2.9 }, { kind: 'bench', x: bx + 11.5, y: by + 4.9 },
          { kind: 'pigeons', x: bx + 6, y: by + 4.6 },
        );
        continue;
      }
      const b = block(r, bx, by, o);
      blocks.push(b);
      const bottom = by + 6;
      for (const off of [1.5, 12.5]) props.push({ kind: 'tree', x: bx + off, y: bottom + 1.75 });
      props.push({ kind: 'lamp', x: bx - 1.5, y: bottom + 1.6 });
    }
  return {
    ground: g.map((row) => row.join('')),
    blocks,
    props,
    lanes: [
      { y: 2.1, dir: 1, x0: 0, x1: AREA_W },
      { y: 14.6, dir: -1, x0: 0, x1: AREA_W },
      { y: 27.6, dir: 1, x0: 0, x1: AREA_W },
      { y: 40.6, dir: -1, x0: 0, x1: AREA_W },
    ],
    plazas,
    spawn: { x: 19.5, y: 12 },
    stop: { x: 21.4, y: 12.6 },
  };
}
