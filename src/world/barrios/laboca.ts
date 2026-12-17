import { BARRIO_SIZE, type AreaGenerator } from '../areaGen';
import { rng } from '../places/generic';
import type { BlockDef, BuildingDef, PropDef, TileRect, TrafficLane } from '../types';
import { curb, fillBlock, Ground, type RowStyle } from './kitBA';

/**
 * La Boca: Caminito, the painted alley of corrugated-metal (chapa)
 * conventillos, with tango dancers, painters and fileteado signs; La
 * Bombonera in the north-east cell; the Riachuelo along the south with its
 * old boats and a tug, behind the railing of the Vuelta de Rocha. South of
 * Recoleta, west of Puerto Madero.
 *
 *   rows 0-2 edge street | 3-12 conventillos, La Bombonera (x 49-68)
 *   rows 13-15 street    | 16-25 conventillos; Caminito (x 26-45): houses
 *                          (rows 16-20) facing the cobbled alley (rows 21-23)
 *   rows 26-28 Av. Pedro de Mendoza | 29-30 the riverside promenade
 *   rows 31-37 the Riachuelo (the edge streets cross it on bridges)
 *   row 38 south bank    | 39-41 edge street
 *   streets at x 0, 23, 46, 69
 *
 * Local rule hooks (sim/local.ts, not implemented here): TANGO_SPOTS (where
 * the couples dance) and CAMINITO (the alley's rect).
 */
export const size = BARRIO_SIZE;

export const CAMINITO: TileRect = { x: 26, y: 21, w: 20, h: 3 };
export const BOMBONERA = { x: 49, y: 3, w: 20, h: 9 } as const;
/** Tango couples (area tiles, their feet): two in Caminito, one on the riverside. */
export const TANGO_SPOTS: readonly { x: number; y: number }[] = [
  { x: 31.5, y: 22.6 },
  { x: 41, y: 23.4 },
  { x: 12.5, y: 30.2 },
];
export const RIACHUELO = { y0: 31, y1: 37 } as const;

/** Conventillos: two or three storeys of painted chapa, a few shops with fileteado signs. */
const CHAPA: RowStyle = {
  style: 'lb-conventillo',
  walls: ['yellow', 'red', 'celeste', 'green', 'orange', 'blue', 'rose', 'lilac'],
  mix: { casa: 0.55, ph: 0.3, edificio: 0.12, shop: 0.2 },
  floors: { casa: [2, 3], ph: [2, 3], edificio: [3, 4] },
  edificioW: [3, 3],
  shops: ['cafe', 'kiosco', 'cafe'],
  shopStyle: 'lb-bodegon',
};

export const generate: AreaGenerator = (seed) => {
  const r = rng(seed);
  const W = size.w;
  const g = new Ground(W, size.h, '.');
  for (const y of [0, 13, 26, 39]) g.hStreet(y);
  for (const x of [0, 23, 46, 69]) g.vStreet(x);
  // The Riachuelo between the edge streets (they cross it on bridges).
  g.fill(3, RIACHUELO.y0, W - 6, RIACHUELO.y1 - RIACHUELO.y0 + 1, 'W');
  for (const x of [0, 69]) g.vStreet(x, RIACHUELO.y0, RIACHUELO.y1 + 1);
  // Caminito: the cobbled alley (painted by render/landmarks/laboca.ts) and the low wall's vereda.
  g.fill(CAMINITO.x, CAMINITO.y, CAMINITO.w, CAMINITO.h, 'p');

  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];
  blocks.push(fillBlock(r, 5, 5, 16, 6, CHAPA));
  blocks.push(fillBlock(r, 28, 5, 16, 6, CHAPA));
  blocks.push(fillBlock(r, 5, 18, 16, 6, CHAPA));
  blocks.push(fillBlock(r, 51, 18, 16, 6, CHAPA));
  // Caminito's houses: no shops, all colour, facing the alley.
  const bodegon: BuildingDef = { x: 39, w: 3, kind: 'cafe', wall: 'yellow', floors: 3, door: 2, roof: 'gray', style: 'lb-bodegon' };
  blocks.push(fillBlock(r, 27, 16, 18, 5, { ...CHAPA, mix: { casa: 0.6, ph: 0.4, edificio: 0, shop: 0 } }, [bodegon]));
  for (const b of blocks) g.solid(b);
  // La Bombonera: solid where the stadium stands, veredas round it stay open.
  g.fill(BOMBONERA.x + 1, BOMBONERA.y + 1, BOMBONERA.w - 2, BOMBONERA.h - 2, 'B');
  // Its stands and the tall flat side of boxes rise over the vereda and the street north of it:
  // a y-sorted sprite from the vereda's row up (you walk behind it), the rest baked.
  props.push({ kind: 'landmark', landmark: 'bombonera', x: BOMBONERA.x, y: BOMBONERA.y, split: 1, base: BOMBONERA.h - 1 });
  props.push({ kind: 'landmark', landmark: 'caminito', x: CAMINITO.x, y: 16 });
  props.push({ kind: 'landmark', landmark: 'vueltaDeRocha', x: 0, y: 29 });

  for (const b of blocks) {
    if (b.y === 16) continue;
    props.push({ kind: 'lamp', x: b.x - 1.5, y: b.y + b.h + 1.6, poster: r() < 0.4 });
    props.push(...curb(b, 'tree', [3, 12]));
  }
  // Caminito: dancers, painters at their easels, a bandoneonista, lamps.
  for (const t of TANGO_SPOTS) props.push({ kind: 'tango', ...t });
  props.push({ kind: 'pintor', x: 28.5, y: 23.5 }, { kind: 'pintor', x: 36.5, y: 23.6 }, { kind: 'pintor', x: 44, y: 22.2 });
  props.push({ kind: 'pintor', x: 14.6, y: 30.1 });
  props.push({ kind: 'lamp', x: 26.5, y: 24.6 }, { kind: 'lamp', x: 45.4, y: 24.6 });
  props.push({ kind: 'pigeons', x: 34, y: 24.6 });
  // The riverside: benches, lamps, the old boats moored along the wall.
  for (const x of [8, 22, 36, 50, 62]) props.push({ kind: 'lamp', x: x + 0.5, y: 30.5 });
  for (const x of [18, 44, 58]) props.push({ kind: 'bench', x, y: 29.9 });
  for (const [x, y] of [[9, 32.6], [25, 32.4], [33, 36.8], [47, 32.6], [56, 36.7], [64, 32.5]] as const) props.push({ kind: 'barco', x, y });

  const lanes: TrafficLane[] = [
    { y: 2.1, dir: 1, x0: 0, x1: W },
    { y: 14.6, dir: -1, x0: 0, x1: W },
    { y: 27.6, dir: 1, x0: 0, x1: W },
    { y: 40.6, dir: -1, x0: 0, x1: W },
    // A tug on the Riachuelo.
    { y: 34.4, dir: -1, x0: 3, x1: W - 3, vehicles: ['lb-remolcador'] },
  ];
  const plazas: TileRect[] = [{ ...CAMINITO }, { x: 3, y: 29, w: W - 6, h: 2 }];

  return {
    ground: g.rows(),
    blocks,
    props,
    lanes,
    plazas,
    spawn: { x: 22.5, y: 25 },
    stop: { x: 20.4, y: 25.6 },
  };
};
