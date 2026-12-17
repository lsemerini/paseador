import { AREA_IDS, type AreaId, type BarrioId } from '../config/stages';
import { AREA_H, AREA_W, MAX_AREA_TILES, type AreaSize } from './areaGen';
import { ATLAS, type ZoneId } from './atlas';
import { PLACES } from './places';
import type { TileRect } from './types';

/**
 * Where every area sits on the big shared map (tile coords of its top-left
 * corner). The map is ONE grid for the simulation; the renderer bakes it in
 * chunks, lazily (render/GroundChunks.ts), so its size has no texture limit.
 *
 * Buenos Aires (zone 'caba') is one contiguous city, a 3 x 3 grid of barrio
 * slots (72 x 42 each) whose edge streets meet into avenues:
 *
 *            x 0            x 77           x 149
 *   y 0      Villa del P. ║ Palermo      | Belgrano
 *   y 42     Caballito    ║ Recoleta     | Microcentro
 *   y 84     (Parque)     ║ La Boca      | Puerto Madero
 *
 * ║ = the railway (x 72-76) as it always was between Villa del Parque and
 * Palermo, now with pasos a nivel where streets cross it. Villa del Parque and
 * Palermo keep their exact tiles (saves store routes and client doors in map
 * coords). The bottom-left slot is a solid park edge. Everything else (Tigre,
 * Nordelta, the countries, the Moon, Mars) sits in a cell of its own, walled
 * off by solid separator tiles: you reach them by train, remís, plane, rocket.
 */

/** Left edge of each CABA column, top edge of each row. */
const SLOT_X = [0, 77, 149] as const;
const SLOT_Y = [0, 42, 84] as const;

export const CABA_SLOTS: Readonly<Record<BarrioId, readonly [number, number]>> = {
  villa: [0, 0],
  palermo: [1, 0],
  belgrano: [2, 0],
  caballito: [0, 1],
  recoleta: [1, 1],
  microcentro: [2, 1],
  laboca: [1, 2],
  puertomadero: [2, 2],
};

/** The railway between columns 0 and 1, and the rows of its level crossings (pasos a nivel). */
export const RAIL = { x: 72, w: 5, y0: 0, y1: SLOT_Y[2] } as const;
export const RAIL_CROSSINGS: readonly [number, number][] = [
  // Villa del Parque | Palermo: by the station, and on the avenue down to Caballito.
  [13, 15],
  [39, 44],
  // Caballito | Recoleta: every street.
  [55, 57],
  [68, 70],
  [81, 83],
];

export const CABA_RECT: TileRect = { x: 0, y: 0, w: SLOT_X[2] + AREA_W, h: SLOT_Y[2] + AREA_H };

/**
 * Every other place gets a fixed CELL of the map, in AREA_IDS order, five
 * cells a row (CABA takes the first). A place can be any size up to
 * MAX_AREA_TILES either way and its origin never moves when another place
 * changes size: saved routes stay valid.
 */
const CELL = MAX_AREA_TILES + 2;
const CELLS_PER_ROW = 5;

const sizeOf = (id: AreaId): AreaSize => (id === 'villa' || id === 'palermo' ? { w: AREA_W, h: AREA_H } : PLACES[id].size);

function layout(): { origin: Record<AreaId, { x: number; y: number }>; cols: number; rows: number } {
  const origin = {} as Record<AreaId, { x: number; y: number }>;
  for (const [id, [i, j]] of Object.entries(CABA_SLOTS) as [BarrioId, readonly [number, number]][]) origin[id] = { x: SLOT_X[i]!, y: SLOT_Y[j]! };
  const rest = AREA_IDS.filter((a) => ATLAS[a].zone !== 'caba');
  rest.forEach((id, k) => {
    const s = sizeOf(id);
    if (s.w > MAX_AREA_TILES || s.h > MAX_AREA_TILES) throw new Error(`layout: ${id} is ${s.w}x${s.h}, max ${MAX_AREA_TILES}`);
    origin[id] = { x: ((k + 1) % CELLS_PER_ROW) * CELL, y: Math.floor((k + 1) / CELLS_PER_ROW) * CELL };
  });
  const cells = rest.length + 1;
  return { origin, cols: Math.min(cells, CELLS_PER_ROW) * CELL - 2, rows: Math.ceil(cells / CELLS_PER_ROW) * CELL - 2 };
}

const L = layout();

export const AREA_ORIGIN: Readonly<Record<AreaId, { x: number; y: number }>> = L.origin;
export const AREA_SIZE: Readonly<Record<AreaId, AreaSize>> = Object.fromEntries(AREA_IDS.map((a) => [a, sizeOf(a)])) as Record<AreaId, AreaSize>;

/** Whole map, in tiles. */
export const MAP_COLS = L.cols;
export const MAP_ROWS = L.rows;

/** Solid filler between areas. */
export const SEPARATOR = 'M';

/** An area's box on the map. */
export const areaRect = (id: AreaId): TileRect => ({ ...AREA_ORIGIN[id], ...AREA_SIZE[id] });

/** A zone's box: the camera stays inside it. */
export function zoneRect(z: ZoneId): TileRect {
  return z === 'caba' ? CABA_RECT : areaRect(z);
}

/** Barrios that share an edge (you walk from one into the other). */
export function walkNeighbours(a: AreaId): AreaId[] {
  const s = (CABA_SLOTS as Partial<Record<AreaId, readonly [number, number]>>)[a];
  if (!s) return [];
  return (Object.entries(CABA_SLOTS) as [BarrioId, readonly [number, number]][])
    .filter(([, [i, j]]) => Math.abs(i - s[0]) + Math.abs(j - s[1]) === 1)
    .map(([id]) => id);
}

/** Index of the area under each tile (+1; 0 = none), built on first use. */
let tileIndex: Uint8Array | null = null;

/** The area whose box holds tile (x, y), or null (separators, rails). */
export function areaOfTile(x: number, y: number): AreaId | null {
  if (x < 0 || y < 0 || x >= MAP_COLS || y >= MAP_ROWS) return null;
  if (!tileIndex) {
    tileIndex = new Uint8Array(MAP_COLS * MAP_ROWS);
    AREA_IDS.forEach((id, k) => {
      const r = areaRect(id);
      for (let j = r.y; j < r.y + r.h; j++) tileIndex!.fill(k + 1, j * MAP_COLS + r.x, j * MAP_COLS + r.x + r.w);
    });
  }
  const k = tileIndex[y * MAP_COLS + x]!;
  return k ? AREA_IDS[k - 1]! : null;
}
