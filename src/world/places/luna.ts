import type { CraterId } from '../../config/craters';
import { AREA_H, AREA_W, type AreaGenerator, type GeneratedArea, type GeneratedDistrict } from '../areaGen';
import type { BlockDef, BuildingDef, BuildingKind, PropDef, TileRect } from '../types';
import { rng } from './generic';

/**
 * A base on the Moon (and, with other options, on Mars): grey regolith ('x'),
 * craters ('o', solid), rows of pressurised domes (blocks, style 'domo') and a
 * landing pad where the rocket leaves you. No streets, no traffic. Basic on
 * purpose: an art pass can polish it.
 */

export interface SpaceOptions {
  /** BuildingDef.style of the domes. */
  style: string;
  /** How many craters to try to place. */
  craters: number;
  maxRadius: number;
  /** The Moon: its crater bases (config/craters.ts), each a district of its own. */
  bases?: boolean;
}

/**
 * The Moon's crater bases, in area tiles: the district (fenced until founded),
 * the big crater (solid, you can hop over it; drawn by render/landmarks/luna.ts
 * as `crater-<id>`) and a row of small domes whose airlocks are its clients.
 * They sit in the strips the old domes leave free (west and south), so no old
 * door moves: their doors are appended (client ids keep their order).
 */
export const CRATER_BASES: Readonly<Record<CraterId, { rect: TileRect; crater: TileRect; domes: { x: number; y: number; n: number; h: number } }>> = {
  copernico: { rect: { x: 0, y: 8, w: 9, h: 14 }, crater: { x: 1, y: 9, w: 7, h: 5 }, domes: { x: 1, y: 16, n: 2, h: 4 } },
  kepler: { rect: { x: 0, y: 22, w: 9, h: 20 }, crater: { x: 1, y: 24, w: 7, h: 5 }, domes: { x: 1, y: 31, n: 2, h: 4 } },
  tycho: { rect: { x: 10, y: 37, w: 30, h: 5 }, crater: { x: 12, y: 37, w: 7, h: 4 }, domes: { x: 22, y: 37, n: 3, h: 3 } },
  shackleton: { rect: { x: 40, y: 37, w: 32, h: 5 }, crater: { x: 61, y: 37, w: 8, h: 4 }, domes: { x: 44, y: 37, n: 3, h: 3 } },
};

const DOME_ROWS = [9, 20, 31];
const DOME_COLS = [10, 22, 34, 46, 58];

export function spaceBase(seed: number, o: SpaceOptions): GeneratedArea {
  const r = rng(seed);
  const g: string[][] = Array.from({ length: AREA_H }, () => Array<string>(AREA_W).fill('x'));
  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];

  // Domes: casas (small), PHs (twin) and edificios (tall towers) for the tiers.
  DOME_ROWS.forEach((y, j) =>
    DOME_COLS.forEach((x, i) => {
      const roll = (i * 7 + j * 3 + Math.floor(r() * 5)) % 5;
      const kind: BuildingKind = roll < 2 ? 'casa' : roll < 4 ? 'ph' : 'edificio';
      const w = kind === 'casa' ? 4 : 6;
      const b: BuildingDef = {
        x, w, kind, wall: 'bone', floors: kind === 'edificio' ? 4 : 2, door: kind === 'ph' ? 0 : Math.floor(w / 2),
        roof: 'gray', style: o.style,
      };
      blocks.push({ x, y, w, h: 5, buildings: [b] });
      for (let yy = y; yy < y + 5; yy++) for (let xx = x; xx < x + w; xx++) g[yy]![xx] = 'B';
      props.push({ kind: 'lamp', x: x - 1, y: y + 5.6 });
    }),
  );

  // Landing pad (brick plaza) with the flag.
  for (let y = 1; y <= 5; y++) for (let x = 1; x <= 7; x++) g[y]![x] = 'k';
  props.push({ kind: 'flagpole', x: 8.5, y: 3 });

  // Crater bases (the Moon only): domes appended after the old ones, a big crater each.
  const districts: GeneratedDistrict[] = [];
  const baseRects: TileRect[] = [];
  if (o.bases)
    for (const [id, cb] of Object.entries(CRATER_BASES) as [CraterId, (typeof CRATER_BASES)[CraterId]][]) {
      const d = cb.domes;
      const buildings: BuildingDef[] = Array.from({ length: d.n }, (_, i) => ({
        x: d.x + i * 4, w: 4, kind: 'casa' as BuildingKind, wall: 'bone', floors: d.h - 2, door: 2, roof: 'gray', style: o.style,
      }));
      blocks.push({ x: d.x, y: d.y, w: d.n * 4, h: d.h, buildings });
      for (let yy = d.y; yy < d.y + d.h; yy++) for (let xx = d.x; xx < d.x + d.n * 4; xx++) g[yy]![xx] = 'B';
      const c = cb.crater;
      for (let y = c.y; y < c.y + c.h; y++)
        for (let x = c.x; x < c.x + c.w; x++) {
          const dx = (x + 0.5 - (c.x + c.w / 2)) / (c.w / 2);
          const dy = (y + 0.5 - (c.y + c.h / 2)) / (c.h / 2);
          if (dx * dx + dy * dy <= 0.8) g[y]![x] = 'o';
        }
      props.push({ kind: 'landmark', landmark: `crater-${id}`, x: c.x, y: c.y });
      districts.push({ id, rects: [cb.rect], origin: { x: d.x + 2, y: d.y + d.h } });
      baseRects.push(cb.rect);
    }

  // Craters: round, away from the domes, the pad and each other.
  const keepOut: TileRect[] = [
    { x: 0, y: 0, w: 11, h: 8 },
    ...blocks.map((b) => ({ x: b.x - 2, y: b.y - 2, w: b.w + 4, h: b.h + 5 })),
    ...baseRects,
  ];
  const craters: { x: number; y: number; rad: number }[] = [];
  for (let n = 0; n < o.craters; n++) {
    const rad = 1 + Math.floor(r() * o.maxRadius);
    const cx = rad + 1 + Math.floor(r() * (AREA_W - 2 * rad - 2));
    const cy = rad + 1 + Math.floor(r() * (AREA_H - 2 * rad - 2));
    const hits = (q: TileRect) => cx + rad >= q.x && cx - rad < q.x + q.w && cy + rad >= q.y && cy - rad < q.y + q.h;
    if (keepOut.some(hits)) continue;
    if (craters.some((c) => Math.hypot(c.x - cx, c.y - cy) < c.rad + rad + 2)) continue;
    craters.push({ x: cx, y: cy, rad });
    for (let y = cy - rad; y <= cy + rad; y++)
      for (let x = cx - rad; x <= cx + rad; x++) if (Math.hypot(x - cx, y - cy) <= rad - 0.2) g[y]![x] = 'o';
  }

  return {
    ground: g.map((row) => row.join('')),
    blocks,
    props,
    lanes: [],
    plazas: [{ x: 1, y: 1, w: 7, h: 5 }],
    spawn: { x: 5.5, y: 6.5 },
    stop: { x: 3.5, y: 3.5 },
    ...(districts.length ? { districts } : {}),
  };
}

export const generate: AreaGenerator = (seed) => spaceBase(seed, { style: 'domo', craters: 60, maxRadius: 3, bases: true });
