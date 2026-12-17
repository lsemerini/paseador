import { AREA_H, AREA_W, type GeneratedArea } from '../areaGen';
import { rng, pick } from '../places/generic';
import type { BlockDef, BuildingDef, BuildingKind, PropDef, PropKind, TileRect, TrafficLane, WaterDef, WaterKind } from '../types';

/**
 * Toolkit shared by the South American city generators: a ground grid you
 * paint regions on, 3-wide streets (crossings resolved at the end), blocks
 * filled with styled buildings, and the usual street furniture.
 *
 * Everything is in AREA tile coords (0..AREA_W-1, 0..AREA_H-1).
 */

export { rng, pick };

/** Landmark footprints (in tiles) shared with render/cityBaker.ts, which draws them. */
export const LANDMARK_SIZE = {
  andes: { w: AREA_W, h: 6 },
  sancristobal: { w: 18, h: 8 },
  granTorre: { w: 8, h: 11 },
  salvo: { w: 10, h: 8 },
  rambla: { w: AREA_W, h: 1 },
  masp: { w: 14, h: 7 },
  rioBackdrop: { w: AREA_W, h: 6 },
  mosaico: { w: 14, h: 3 },
  garua: { w: AREA_W, h: AREA_H },
  monserrate: { w: AREA_W, h: 7 },
  transmilenio: { w: AREA_W, h: 2 },
  plazaBolivar: { w: 16, h: 3 },
} as const;
export type LandmarkName = keyof typeof LANDMARK_SIZE;

export interface BlockStyle {
  style: string;
  /** Wall keys (cityBaker maps them to colours). */
  walls: string[];
  /** Relative weights. */
  mix: { casa: number; ph: number; edificio: number; shop: number };
  /** Storeys by kind: [min, max]. Clamped to leave at least one roof row. */
  floors: { casa: [number, number]; ph: [number, number]; edificio: [number, number] };
  /** Widths of edificios: [min, max]. */
  edificioW?: [number, number];
  shops?: BuildingKind[];
}

export class AreaBuilder {
  readonly g: string[][];
  private hMask: Int8Array;
  private vMask: Int8Array;
  readonly blocks: BlockDef[] = [];
  readonly props: PropDef[] = [];
  readonly lanes: TrafficLane[] = [];
  readonly plazas: TileRect[] = [];
  /** Declared water kinds (GeneratedArea.waters). */
  readonly waters: WaterDef[] = [];
  readonly r: () => number;

  constructor(seed: number, base = '.') {
    this.r = rng(seed);
    this.g = Array.from({ length: AREA_H }, () => Array<string>(AREA_W).fill(base));
    this.hMask = new Int8Array(AREA_W * AREA_H).fill(-1);
    this.vMask = new Int8Array(AREA_W * AREA_H).fill(-1);
  }

  at(x: number, y: number): string {
    return this.g[y]?.[x] ?? '';
  }

  fill(x: number, y: number, w: number, h: number, c: string): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.g[j]?.[i] !== undefined) this.g[j]![i] = c;
  }

  /** Say what the water in a rect is (its colour: render/cityBaker.ts). Doesn't paint 'W' itself. */
  water(kind: WaterKind, x: number, y: number, w: number, h: number): void {
    this.waters.push({ kind, x, y, w, h });
  }

  /** Paint with a function of the tile (for patterns). */
  paint(x: number, y: number, w: number, h: number, f: (x: number, y: number) => string): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.g[j]?.[i] !== undefined) this.g[j]![i] = f(i, j);
  }

  /** A 3-row street from column x0 to x1 (exclusive), top row y. */
  hStreet(y: number, x0 = 0, x1 = AREA_W): void {
    for (let j = 0; j < 3; j++) for (let x = x0; x < x1; x++) if (x >= 0 && x < AREA_W) this.hMask[(y + j) * AREA_W + x] = j;
  }

  /** A 3-column street from row y0 to y1 (exclusive), left column x. */
  vStreet(x: number, y0 = 0, y1 = AREA_H): void {
    for (let y = y0; y < y1; y++) for (let i = 0; i < 3; i++) if (y >= 0 && y < AREA_H) this.vMask[y * AREA_W + x + i] = i;
  }

  /** Writes the street chars: centre lines, plain asphalt where streets cross. */
  streets(): void {
    for (let y = 0; y < AREA_H; y++)
      for (let x = 0; x < AREA_W; x++) {
        const h = this.hMask[y * AREA_W + x]!;
        const v = this.vMask[y * AREA_W + x]!;
        if (h < 0 && v < 0) continue;
        this.g[y]![x] = h >= 0 && v >= 0 ? '#' : h === 1 ? '-' : v === 1 ? '|' : '#';
      }
  }

  lane(y: number, dir: 1 | -1, extra: Partial<TrafficLane> = {}, x0 = 0, x1 = AREA_W): void {
    this.lanes.push({ y, dir, x0, x1, ...extra });
  }

  landmark(name: LandmarkName, x: number, y: number): void {
    this.props.push({ kind: 'landmark', landmark: name, x, y });
  }

  prop(kind: PropKind, x: number, y: number, extra: Partial<PropDef> = {}): void {
    this.props.push({ kind, x, y, ...extra });
  }

  /** A solid block filled with styled buildings; facades on its bottom row, doors onto the vereda below. */
  block(x: number, y: number, w: number, h: number, s: BlockStyle): BlockDef {
    this.fill(x, y, w, h, 'B');
    const r = this.r;
    const buildings: BuildingDef[] = [];
    const maxFloors = h - 1;
    const shopKinds = s.shops ?? ['kiosco', 'panaderia', 'verduleria', 'cafe'];
    let shops = 0;
    let cx = x;
    const end = x + w;
    while (cx < end) {
      const left = end - cx;
      const total = s.mix.casa + s.mix.ph + s.mix.edificio + s.mix.shop;
      let roll = r() * total;
      let kind: BuildingKind | 'shop' =
        (roll -= s.mix.casa) < 0 ? 'casa' : (roll -= s.mix.ph) < 0 ? 'ph' : (roll -= s.mix.edificio) < 0 ? 'edificio' : 'shop';
      if (kind === 'shop' && shops >= 1) kind = 'casa';
      const ew = s.edificioW ?? [3, 5];
      let bw = kind === 'edificio' ? ew[0] + Math.floor(r() * (ew[1] - ew[0] + 1)) : kind === 'ph' ? 2 : kind === 'shop' ? 3 : 1 + Math.floor(r() * 2);
      if (bw >= left || left - bw === 1) bw = left;
      if (kind === 'edificio' && bw < 3) kind = 'casa';
      if (kind === 'ph' && bw < 2) kind = 'casa';
      let real: BuildingKind;
      if (kind === 'shop') {
        shops++;
        real = pick(r, shopKinds);
      } else real = kind;
      const range = real === 'edificio' ? s.floors.edificio : real === 'ph' ? s.floors.ph : s.floors.casa;
      const floors = Math.min(maxFloors, range[0] + Math.floor(r() * (range[1] - range[0] + 1)));
      const door = real === 'edificio' ? Math.floor(bw / 2) : real === 'ph' ? 0 : real === 'casa' ? Math.min(bw - 1, r() < 0.5 ? 0 : 1) : bw - 1;
      buildings.push({
        x: cx, w: bw, kind: real, wall: pick(r, s.walls), floors, door,
        roof: r() < 0.5 ? 'clay' : 'gray', style: s.style, tank: r() < 0.5, plants: r() < 0.3,
      });
      cx += bw;
    }
    const block: BlockDef = { x, y, w, h, buildings };
    this.blocks.push(block);
    return block;
  }

  /** Door columns (tile x + 0.5) of a block, to keep street furniture out of the way. */
  private doors(block: BlockDef): number[] {
    return block.buildings.map((b) => b.x + b.door + 0.5);
  }

  /** Trees (or palms) along the vereda below a block, clear of the doors, and a lamp on the corner. */
  curbProps(block: BlockDef, tree: PropKind, offsets = [1.5, 7, 12.5], lamp = true): void {
    const doors = this.doors(block);
    const bottom = block.y + block.h;
    for (const off of offsets) {
      let x = block.x + off;
      if (off >= block.w) continue;
      if (!doors.every((d) => Math.abs(d - x) > 1.1)) x += 1.5;
      if (!doors.every((d) => Math.abs(d - x) > 1.1)) continue;
      this.prop(tree, x, bottom + 1.75);
    }
    if (lamp) this.prop('lamp', block.x - 1.5, bottom + 1.6);
  }

  build(spawn: { x: number; y: number }, stop: { x: number; y: number }): GeneratedArea {
    return {
      ground: this.g.map((row) => row.join('')),
      blocks: this.blocks,
      props: this.props,
      lanes: this.lanes,
      plazas: this.plazas,
      spawn,
      stop,
      ...(this.waters.length ? { waters: this.waters } : {}),
    };
  }
}

/** Grid columns of the porteño layout: vertical streets at these x, cells in between. */
export const COLS_X = [0, 23, 46, 69] as const;
/** Inner x range of cell i (between two vertical streets): the block is x+2..x+17. */
export const cellX = (i: number) => COLS_X[i]! + 3;

/** Texture keys of city vehicles (registered in art/textures.ts). */
export const VEHICLES = {
  cars: ['car-0', 'car-1', 'car-2', 'car-3', 'car-4'],
  bus: ['colectivo-1'],
  transmilenio: ['transmilenio'],
  bikes: ['bike-0', 'bike-1', 'bike-2'],
} as const;
export const CITY_TRAFFIC: string[] = [...VEHICLES.cars, ...VEHICLES.cars, ...VEHICLES.bus];
