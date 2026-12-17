import { BARRIO_SIZE, type AreaGenerator } from '../areaGen';
import { rng } from '../places/generic';
import type { BlockDef, PropDef, TileRect, TrafficLane } from '../types';
import { curb, fillBlock, Ground, type RowStyle } from './kitBA';

/**
 * Puerto Madero: the old port. The red-brick docks (the warehouses turned
 * lofts) along the north quay, with their iron cranes; Dique 3 and Dique 4
 * across the barrio; the Fragata Sarmiento moored at the quay; the Puente de
 * la Mujer, white, its mast leaning over the water; the glass towers on the
 * south side. South of Microcentro, east of La Boca.
 *
 *   rows 0-2 edge street | 3-12 the docks (brick)
 *   rows 13-15 Av. Alicia Moreau de Justo
 *   rows 16-17 north quay | 18-23 the diques (water) | 24-25 south quay
 *     Dique 3: x 3-45, the Puente de la Mujer at x 30-31; Dique 4: x 49-68;
 *     between them the causeway (x 46-48) carries the street across.
 *   rows 26-28 Av. Juana Manso | 29-38 the towers | 39-41 edge street
 *   streets at x 0, 23, 46, 69
 *
 * Local rule hooks (sim/local.ts, not implemented here): PUENTE_MUJER (the
 * deck, the only way across Dique 3 but for the causeway and the edges),
 * its pivot, and CAUSEWAY.
 */
export const size = BARRIO_SIZE;

export const DIQUES = { y0: 18, y1: 23, dique3: { x0: 3, x1: 45 }, dique4: { x0: 49, x1: 68 } } as const;
/** The Puente de la Mujer's deck (walkable) and the pier it swings on. */
export const PUENTE_MUJER: TileRect = { x: 30, y: 18, w: 2, h: 6 };
export const PUENTE_PIVOT = { x: 31, y: 21.5 } as const;
export const CAUSEWAY: TileRect = { x: 46, y: 16, w: 3, h: 10 };
/** The Fragata Sarmiento's hull (tiles over the water) and the cranes on the north quay. */
export const FRAGATA = { x: 6, y: 17, w: 13, h: 3 } as const;
const GRUAS = [35.5, 41, 55.5, 63] as const;

const DOCKS: RowStyle = {
  style: 'pm-dock',
  walls: ['brick'],
  mix: { casa: 0, ph: 0.3, edificio: 0.7, shop: 0.25 },
  floors: { casa: [4, 4], ph: [4, 4], edificio: [4, 5] },
  edificioW: [3, 5],
  shops: ['cafe', 'cafe', 'kiosco'],
};

const TORRES: RowStyle = {
  style: 'pm-torre',
  walls: ['glass', 'night', 'white', 'glass', 'teal'],
  mix: { casa: 0, ph: 0.15, edificio: 0.85, shop: 0.12 },
  floors: { casa: [5, 5], ph: [5, 5], edificio: [5, 5] },
  edificioW: [3, 5],
  shops: ['cafe'],
};

export const generate: AreaGenerator = (seed) => {
  const r = rng(seed);
  const W = size.w;
  const g = new Ground(W, size.h, '.');
  for (const y of [0, 13, 26, 39]) g.hStreet(y);
  for (const x of [0, 23, 69]) {
    g.vStreet(x, 0, 16);
    g.vStreet(x, 26, 42);
  }
  g.vStreet(46);
  for (const x of [0, 69]) g.vStreet(x, 16, 26);
  // Quays (brick) and the water.
  g.fill(3, 16, 43, 2, 'k');
  g.fill(3, 24, 43, 2, 'k');
  g.fill(49, 16, 20, 2, 'k');
  g.fill(49, 24, 20, 2, 'k');
  g.fill(DIQUES.dique3.x0, DIQUES.y0, DIQUES.dique3.x1 - DIQUES.dique3.x0 + 1, DIQUES.y1 - DIQUES.y0 + 1, 'W');
  g.fill(DIQUES.dique4.x0, DIQUES.y0, DIQUES.dique4.x1 - DIQUES.dique4.x0 + 1, DIQUES.y1 - DIQUES.y0 + 1, 'W');
  // The Puente de la Mujer: a walkable deck over Dique 3.
  g.fill(PUENTE_MUJER.x, PUENTE_MUJER.y, PUENTE_MUJER.w, PUENTE_MUJER.h, 'k');

  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];
  for (const bx of [5, 28, 51]) blocks.push(fillBlock(r, bx, 5, 16, 6, DOCKS));
  for (const bx of [5, 28, 51]) blocks.push(fillBlock(r, bx, 31, 16, 6, TORRES));
  for (const b of blocks) g.solid(b);

  // Water, quays and bollards (baked), then the things that stand up (y-sorted sprites).
  props.push({ kind: 'landmark', landmark: 'diques', x: 0, y: 16 });
  // The Puente de la Mujer (deck and mast) turns: render/LocalView.ts draws it where the sim has it.
  props.push({ kind: 'upright', landmark: 'fragata', x: FRAGATA.x, y: FRAGATA.y });
  for (const x of GRUAS) props.push({ kind: 'upright', landmark: 'grua', x: x - 1, y: 15.6 });

  for (const b of blocks) {
    props.push({ kind: 'lamp', x: b.x - 1.5, y: b.y + b.h + 1.6 });
    if (b.y > 20) props.push(...curb(b, 'tree', [2, 8, 13]));
  }
  // The quays: lamps, benches, sailboats and kayaks on the water.
  for (const x of [5, 22, 27, 38, 52, 64]) props.push({ kind: 'lamp', x: x + 0.5, y: 24.5 });
  for (const x of [12, 25, 36, 58]) props.push({ kind: 'bench', x, y: 25.4 });
  for (const x of [26, 44, 60]) props.push({ kind: 'tree', x, y: 25.8 });
  props.push({ kind: 'sailboat', x: 40, y: 22.6 }, { kind: 'sailboat', x: 60, y: 21.2 }, { kind: 'kayak', x: 22, y: 22.4 }, { kind: 'kayak', x: 54, y: 23.4 });
  props.push({ kind: 'pigeons', x: 27, y: 17.2 }, { kind: 'pigeons', x: 52, y: 25.2 });

  const lanes: TrafficLane[] = [
    { y: 2.1, dir: 1, x0: 0, x1: W },
    { y: 14.6, dir: -1, x0: 0, x1: W },
    { y: 27.6, dir: 1, x0: 0, x1: W },
    { y: 40.6, dir: -1, x0: 0, x1: W },
  ];
  const plazas: TileRect[] = [
    { x: 3, y: 16, w: 43, h: 2 },
    { x: 3, y: 24, w: 43, h: 2 },
    { x: 49, y: 16, w: 20, h: 2 },
    { x: 49, y: 24, w: 20, h: 2 },
    { ...PUENTE_MUJER },
  ];

  return {
    ground: g.rows(),
    blocks,
    props,
    lanes,
    plazas,
    spawn: { x: 19.5, y: 12 },
    stop: { x: 21.4, y: 12.6 },
  };
};
