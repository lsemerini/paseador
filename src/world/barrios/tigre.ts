import type { AreaGenerator, AreaSize } from '../areaGen';
import { pick, rng } from '../places/generic';
import type { BlockDef, BuildingDef, PropDef, TileRect, TrafficLane } from '../types';
import { curb, fillBlock, Ground, type RowStyle } from './kitBA';

/**
 * Tigre: the Delta up north, reached by train (the Mitre line ends at the
 * Estación Fluvial). Its own place, not in the CABA grid.
 *
 *   rows 0-2   Av. Mitre                 rows 3-12 the town:
 *     x 2-13   Estación Fluvial (the train leaves you on its vereda)
 *     x 19-32  houses                    x 34-49  Museo de Arte Tigre (the old Tigre Club)
 *     x 55-68  Puerto de Frutos (the shed)   x 71-81  its stalls; wicker in front
 *   rows 13-15 Paseo Victorica
 *   rows 16-18 the riverside walk, sauces and benches, muelles into the river
 *   rows 19-29 Río Tigre: lanchas colectivas and rowers; the iron footbridge at x 78-80
 *   rows 30-43 an island of the Delta: palafitos (houses on stilts), carpinchos, cortaderas
 *   rows 44-47 an arroyo (water) at the back
 *
 * Local rule hooks (sim/local.ts, not implemented here): MUELLES (the
 * lancha colectiva's stops, in pairs across the river), RIO and PUENTE (the
 * long way round, on foot).
 */
export const size: AreaSize = { w: 84, h: 48 };

export const RIO = { y0: 19, y1: 29 } as const;
export const ARROYO = { y0: 44, y1: 47 } as const;
/** The iron footbridge to the island (walkable, the only dry way across). */
export const PUENTE: TileRect = { x: 78, y: RIO.y0, w: 3, h: RIO.y1 - RIO.y0 + 1 };
/** Wooden piers: each pair is one crossing of the lancha colectiva (town side `a`, island side `b`). */
export const MUELLES: { a: TileRect; b: TileRect }[] = [
  { a: { x: 28, y: 19, w: 2, h: 2 }, b: { x: 28, y: 28, w: 2, h: 2 } },
  { a: { x: 60, y: 19, w: 2, h: 2 }, b: { x: 60, y: 28, w: 2, h: 2 } },
];
/** Footprints of the big three (landmark tops; the solid part starts two rows lower). */
export const ESTACION = { x: 2, y: 3, w: 12, h: 8 } as const;
export const MUSEO = { x: 34, y: 3, w: 16, h: 8 } as const;
export const FRUTOS = { x: 55, y: 3, w: 14, h: 8 } as const;

const TOWN: RowStyle = {
  walls: ['cream', 'bone', 'peach', 'celeste', 'sand'],
  mix: { casa: 0.6, ph: 0.25, edificio: 0.05, shop: 0.2 },
  floors: { casa: [1, 2], ph: [2, 2], edificio: [3, 3] },
  shops: ['cafe', 'panaderia', 'kiosco'],
};

const MERCADO: RowStyle = {
  style: 'tg-puesto',
  walls: ['brown', 'sand', 'grass', 'brick'],
  mix: { casa: 0.5, ph: 0.3, edificio: 0, shop: 0.4 },
  floors: { casa: [2, 3], ph: [3, 3], edificio: [3, 3] },
  shops: ['kiosco', 'cafe'],
};

const PALAFITO_WALLS = ['grass', 'brick', 'celeste', 'cream', 'yellow', 'lilac', 'brown'];

/** A row of palafitos on the island: one block per house, lawn and willows in between. */
function palafitos(r: () => number, y: number, x0: number, x1: number, props: PropDef[]): BlockDef[] {
  const blocks: BlockDef[] = [];
  let x = x0 + Math.floor(r() * 2);
  for (;;) {
    const w = 3 + Math.floor(r() * 2);
    if (x + w > x1) break;
    const ph = w === 4 && r() < 0.4;
    const b: BuildingDef = {
      x, w, kind: ph ? 'ph' : 'casa', wall: pick(r, PALAFITO_WALLS), floors: 2, door: ph ? 0 : 1 + Math.floor(r() * (w - 2)),
      roof: r() < 0.6 ? 'gray' : 'clay', plants: r() < 0.5, laundry: r() < 0.4, style: 'tg-palafito',
    };
    blocks.push({ x, y, w, h: 3, buildings: [b] });
    const gap = 3 + Math.floor(r() * 3);
    const gx = x + w + gap / 2;
    const roll = r();
    if (gx < x1) props.push({ kind: roll < 0.45 ? 'sauce' : roll < 0.75 ? 'cortadera' : 'tree', x: gx, y: y + 2.7 });
    x += w + gap;
  }
  return blocks;
}

export const generate: AreaGenerator = (seed) => {
  const r = rng(seed);
  const W = size.w;
  const g = new Ground(W, size.h, '.');
  g.hStreet(0);
  g.hStreet(13);
  g.vStreet(15, 0, 16);
  g.vStreet(51, 0, 16);

  // The riverside walk, the river, the island, the arroyo.
  g.fill(0, 16, W, 2, '.');
  g.fill(0, 18, W, 1, 'g');
  g.fill(0, RIO.y0, W, RIO.y1 - RIO.y0 + 1, 'W');
  g.fill(0, 30, W, 14, 'g');
  g.fill(0, ARROYO.y0, W, ARROYO.y1 - ARROYO.y0 + 1, 'W');
  for (const m of MUELLES) for (const t of [m.a, m.b]) g.fill(t.x, t.y, t.w, t.h, 'p');
  g.fill(PUENTE.x, PUENTE.y, PUENTE.w, PUENTE.h, 'p');
  g.fill(PUENTE.x, 18, PUENTE.w, 1, 'p');

  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];

  // The town: station, houses, the museum, the Puerto de Frutos and its stalls.
  // The station takes its whole footprint (the platforms and the train behind it).
  g.fill(ESTACION.x + 1, ESTACION.y, ESTACION.w - 2, ESTACION.h, 'B');
  g.fill(MUSEO.x + 1, MUSEO.y + 2, MUSEO.w - 2, MUSEO.h - 2, 'B');
  g.fill(FRUTOS.x + 1, FRUTOS.y + 2, FRUTOS.w - 2, FRUTOS.h - 3, 'B');
  props.push(
    { kind: 'landmark', landmark: 'tgEstacion', x: ESTACION.x, y: ESTACION.y },
    { kind: 'landmark', landmark: 'tgMuseo', x: MUSEO.x, y: MUSEO.y },
    { kind: 'landmark', landmark: 'tgFrutos', x: FRUTOS.x, y: FRUTOS.y },
  );
  const town = fillBlock(r, 19, 5, 14, 6, TOWN);
  const mercado = fillBlock(r, 71, 7, 11, 4, MERCADO);
  blocks.push(town, mercado);
  props.push(...curb(town, 'tree', [1, 6, 11]), ...curb(mercado, 'lamp', [2, 8]));
  // Wicker for sale in front of the Puerto de Frutos (three stall looks).
  for (const [x, y] of [[57, 11.4], [61.4, 11.2], [65.6, 11.5], [70.2, 12.2]] as const) props.push({ kind: 'mimbre', x, y });
  props.push({ kind: 'lamp', x: 13.6, y: 11.6 }, { kind: 'lamp', x: 33.5, y: 11.6 }, { kind: 'lamp', x: 50.4, y: 11.6 });
  props.push({ kind: 'bench', x: 9.5, y: 11.8 }, { kind: 'pigeons', x: 44, y: 12.2 }, { kind: 'flagpole', x: 41.5, y: 11.2 });

  // The riverside: one baked painting for the water, the piers and the bridge.
  props.push({ kind: 'landmark', landmark: 'tgRio', x: 0, y: 16 });
  for (const x of [4, 18, 38, 52, 70]) props.push({ kind: 'sauce', x: x + 0.5, y: 18.6 });
  for (const x of [11, 33, 46, 66]) props.push({ kind: 'bench', x, y: 17.4 });
  for (const x of [8, 25, 42, 56, 74]) props.push({ kind: 'lamp', x: x + 0.5, y: 16.4 });
  // Lanchas moored at the piers, kayaks on the river.
  props.push({ kind: 'lancha', x: 31.6, y: 20.4 }, { kind: 'lancha', x: 57.6, y: 28.6 });
  props.push({ kind: 'kayak', x: 12, y: 21.4 }, { kind: 'kayak', x: 46, y: 28.4 }, { kind: 'kayak', x: 20, y: 46.4 });

  // The island: palafitos, carpinchos, cortaderas, willows.
  blocks.push(...palafitos(r, 33, 2, 76, props));
  blocks.push(...palafitos(r, 39, 3, 82, props));
  for (const b of blocks) g.solid(b);
  for (const x of [8, 24, 44, 64]) props.push({ kind: 'sauce', x: x + 0.5, y: 31.9 });
  for (const x of [3, 15, 35, 52, 72, 81]) props.push({ kind: 'cortadera', x: x + 0.5, y: 43.6 });
  for (const [x, y] of [[13, 37.6], [47, 37.4], [70, 43.1], [36, 30.8], [26, 43.2]] as const) props.push({ kind: 'carpincho', x, y });

  const lanes: TrafficLane[] = [
    { y: 2.1, dir: 1, x0: 0, x1: W },
    { y: 14.6, dir: -1, x0: 0, x1: W },
    // The lanchas colectivas and the rowing clubs' boats; they vanish under the bridge.
    { y: 23.6, dir: 1, x0: 0, x1: PUENTE.x - 4, vehicles: ['tg-lancha', 'tg-lancha', 'tg-remo'] },
    { y: 27.2, dir: -1, x0: 0, x1: PUENTE.x - 4, vehicles: ['tg-lancha', 'tg-remo'] },
    { y: 46.6, dir: 1, x0: 0, x1: W, vehicles: ['tg-remo'] },
  ];
  const plazas: TileRect[] = [
    { x: 0, y: 16, w: W, h: 3 },
    { x: 54, y: 11, w: 17, h: 2 },
    { x: 0, y: 30, w: W, h: 14 },
  ];

  return {
    ground: g.rows(),
    blocks,
    props,
    lanes,
    plazas,
    spawn: { x: 8.5, y: 12 },
    stop: { x: 11.4, y: 12.6 },
  };
};
