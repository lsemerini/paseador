import { pick } from '../places/generic';
import type { BlockDef, BuildingDef, BuildingKind, PropDef } from '../types';

/**
 * Small helpers shared by the porteño places drawn by hand (Microcentro, La
 * Boca, Puerto Madero, Tigre): a block filler with a style per row, and
 * street furniture that keeps clear of the doors. Area tile coords.
 */

export interface RowStyle {
  /** BuildingDef.style (render/landmarks/*.ts or cityBaker); undefined = the porteño look. */
  style?: string;
  walls: string[];
  mix: { casa: number; ph: number; edificio: number; shop: number };
  /** Storeys per kind, [min, max] (clamped to leave the block a roof row). */
  floors: { casa: [number, number]; ph: [number, number]; edificio: [number, number] };
  edificioW?: [number, number];
  shops?: BuildingKind[];
  /** Style of the shops (default: the row's). */
  shopStyle?: string;
}

/**
 * Fill a block x..x+w-1 with buildings. `fixed` buildings (sorted by x, inside
 * the block) are kept as they are and the filler works around them.
 */
export function fillBlock(r: () => number, x: number, y: number, w: number, h: number, s: RowStyle, fixed: BuildingDef[] = []): BlockDef {
  const buildings: BuildingDef[] = [];
  const maxFloors = h - 1;
  let shops = 0;
  const segment = (from: number, to: number) => {
    let cx = from;
    while (cx < to) {
      const left = to - cx;
      const total = s.mix.casa + s.mix.ph + s.mix.edificio + s.mix.shop;
      let roll = r() * total;
      let kind: BuildingKind | 'shop' =
        (roll -= s.mix.casa) < 0 ? 'casa' : (roll -= s.mix.ph) < 0 ? 'ph' : (roll -= s.mix.edificio) < 0 ? 'edificio' : 'shop';
      if (kind === 'shop' && shops >= 1) kind = 'casa';
      const ew = s.edificioW ?? [3, 4];
      let bw = kind === 'edificio' ? ew[0] + Math.floor(r() * (ew[1] - ew[0] + 1)) : kind === 'ph' ? 2 : kind === 'shop' ? 2 : 1 + Math.floor(r() * 2);
      if (bw >= left || left - bw === 1) bw = left;
      if (kind === 'edificio' && bw < 3) kind = 'casa';
      if (kind === 'ph' && bw < 2) kind = 'casa';
      let real: BuildingKind;
      if (kind === 'shop') {
        shops++;
        real = pick(r, s.shops ?? ['kiosco', 'cafe', 'panaderia']);
      } else real = kind;
      const range = real === 'edificio' ? s.floors.edificio : real === 'ph' ? s.floors.ph : s.floors.casa;
      const floors = Math.min(maxFloors, range[0] + Math.floor(r() * (range[1] - range[0] + 1)));
      const door = real === 'edificio' ? Math.floor(bw / 2) : real === 'ph' ? 0 : real === 'casa' ? Math.min(bw - 1, r() < 0.5 ? 0 : 1) : bw - 1;
      const b: BuildingDef = {
        x: cx, w: bw, kind: real, wall: pick(r, s.walls), floors, door,
        roof: r() < 0.5 ? 'clay' : 'gray', tank: r() < 0.5, plants: r() < 0.35, laundry: r() < 0.3,
      };
      const style = kind === 'shop' ? s.shopStyle ?? s.style : s.style;
      if (style) b.style = style;
      buildings.push(b);
      cx += bw;
    }
  };
  let cx = x;
  for (const f of [...fixed].sort((a, b) => a.x - b.x)) {
    segment(cx, f.x);
    buildings.push({ ...f, floors: Math.min(f.floors, maxFloors) });
    cx = f.x + f.w;
  }
  segment(cx, x + w);
  return { x, y, w, h, buildings };
}

/** Door columns (tile x + 0.5) of a block. */
export const doorsOf = (b: BlockDef): number[] => b.buildings.map((d) => d.x + d.door + 0.5);

/** Street furniture on the vereda below a block, nudged off the doors. */
export function curb(block: BlockDef, kind: PropDef['kind'], offsets: number[], dy = 1.75): PropDef[] {
  const doors = doorsOf(block);
  const out: PropDef[] = [];
  for (const off of offsets) {
    let x = block.x + off;
    if (off >= block.w) continue;
    if (!doors.every((d) => Math.abs(d - x) > 1.1)) x += 1.5;
    if (!doors.every((d) => Math.abs(d - x) > 1.1)) continue;
    out.push({ kind, x, y: block.y + block.h + dy });
  }
  return out;
}

/** A ground painter for one area (AREA tile coords, clipped). */
export class Ground {
  readonly g: string[][];
  constructor(
    readonly w: number,
    readonly h: number,
    base = '.',
  ) {
    this.g = Array.from({ length: h }, () => Array<string>(w).fill(base));
  }
  at(x: number, y: number): string {
    return this.g[y]?.[x] ?? '';
  }
  set(x: number, y: number, c: string): void {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y]![x] = c;
  }
  fill(x: number, y: number, w: number, h: number, c: string): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c);
  }
  paint(x: number, y: number, w: number, h: number, f: (x: number, y: number, old: string) => string): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, f(i, j, this.at(i, j)));
  }
  /** 3-row street with its centre line. */
  hStreet(y: number, x0 = 0, x1 = this.w): void {
    this.fill(x0, y, x1 - x0, 3, '#');
    this.fill(x0, y + 1, x1 - x0, 1, '-');
  }
  /** 3-column street with its centre line (crossings with streets already drawn stay plain asphalt). */
  vStreet(x: number, y0 = 0, y1 = this.h): void {
    for (let y = y0; y < y1; y++)
      for (let i = 0; i < 3; i++) {
        const old = this.at(x + i, y);
        const crossing = old === '#' || old === '-';
        this.set(x + i, y, crossing ? '#' : i === 1 ? '|' : '#');
      }
  }
  /** Mark a block solid. */
  solid(b: BlockDef): void {
    this.fill(b.x, b.y, b.w, b.h, 'B');
  }
  rows(): string[] {
    return this.g.map((r) => r.join(''));
  }
}
