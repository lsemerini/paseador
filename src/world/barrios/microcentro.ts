import { BARRIO_SIZE, type AreaGenerator } from '../areaGen';
import { rng } from '../places/generic';
import type { BlockDef, BuildingDef, PropDef, TileRect, TrafficLane } from '../types';
import { curb, fillBlock, Ground, type RowStyle } from './kitBA';

/**
 * Microcentro: the Avenida 9 de Julio, "the widest avenue in the world",
 * crossing the whole barrio, with the Obelisco in its middle where Corrientes
 * meets it; the Teatro Colón facing the avenue from the north; the theatres
 * and pizzerías of Corrientes with their marquees; luminous signs on the
 * corner; black-and-yellow taxis and colectivos everywhere. East of Recoleta,
 * north of Puerto Madero.
 *
 *   rows 0-2    edge street            rows 3-12  north blocks (Teatro Colón at x 55-67)
 *   rows 13-28  Av. 9 de Julio: lateral (13-15), median (16), carriageway (17-19),
 *               central median with the Obelisco (20-21), carriageway (22-24),
 *               median (25), lateral (26-28). Zebra crossings at every street.
 *   rows 29-38  south blocks (the Corrientes theatres beside x 34-36)
 *   rows 39-41  edge street
 *   streets at x 0, 17, 34 (Corrientes), 51, 69 (3 columns each)
 *
 * Local rule hooks (sim/local.ts, not implemented here): NUEVE_DE_JULIO below
 * gives the avenue's rows, the refuge, the crossings and the light cycle the
 * semáforos show (render/Props.ts draws them from sim time).
 */
export const size = BARRIO_SIZE;

/** Vertical streets (left column of each 3-wide street). Corrientes is the middle one. */
const STREETS_X = [0, 17, 34, 51, 69] as const;
export const CORRIENTES_X = 34;

/**
 * The 9 de Julio, in area tiles. `crossings`: the zebra crossings (one per
 * street), `refuge`: the central median where you wait for the second green.
 * Lights: a crossing's north half (rows 13-19) is green while
 * t mod period < green; its south half (rows 22-28) runs `southLag` seconds
 * later (half a period, so it works the same from either side). Leave late in
 * the first green and the second one opens about as you reach the median: the
 * green wave. Leave early and you wait on the island (LOCAL.waveStill of grace).
 */
export const NUEVE_DE_JULIO = {
  y0: 13,
  y1: 28,
  refuge: { y0: 20, y1: 21 },
  crossings: [17, 51].map((x): TileRect => ({ x, y: 13, w: 3, h: 16 })),
  light: { period: 9, green: 4, southLag: 4.5 },
} as const;

/** Is the north (or south) half of the crossings green at sim time t (seconds)? */
export function nueveGreen(t: number, south: boolean): boolean {
  const L = NUEVE_DE_JULIO.light;
  const p = (((t - (south ? L.southLag : 0)) % L.period) + L.period) % L.period;
  return p < L.green;
}

/** The Obelisco's foot (tile coords of its base centre) and Teatro Colón's footprint. */
export const OBELISCO = { x: 35.5, y: 21.9 } as const;
export const COLON = { x: 55, y: 3, w: 13, h: 8 } as const;
/** The corner of Corrientes with the luminous signs (south side). */
export const CARTELES = { x: 29, y: 29, w: 3, h: 2 } as const;

const OFICINAS: RowStyle = {
  walls: ['gray', 'bone', 'sand', 'cream', 'stone', 'bone'],
  mix: { casa: 0.04, ph: 0.12, edificio: 0.8, shop: 0.18 },
  floors: { casa: [3, 4], ph: [3, 4], edificio: [4, 5] },
  edificioW: [3, 4],
  shops: ['cafe', 'kiosco', 'panaderia'],
};

export const generate: AreaGenerator = (seed) => {
  const r = rng(seed);
  const W = size.w;
  const g = new Ground(W, size.h, '.');
  const N = NUEVE_DE_JULIO;

  // Edge streets and the grid.
  g.hStreet(0);
  g.hStreet(39);
  // The avenue: four carriageways, three medians.
  for (const y of [13, 17, 22, 26]) g.hStreet(y);
  g.fill(0, 16, W, 1, 'g');
  g.fill(0, 25, W, 1, 'g');
  g.fill(0, N.refuge.y0, W, 2, 'g');
  for (const x of STREETS_X) {
    g.vStreet(x, 0, 13);
    g.vStreet(x, 29, 42);
    // Through the avenue: zebra crossings on the carriageways, paved refuges on the medians.
    if (x === 0 || x === 69) {
      g.vStreet(x, 13, 29);
      continue;
    }
    for (let y = 13; y <= 28; y++) {
      const c = g.at(x, y);
      // Corrientes ends at the Obelisco: its zebras only cross the laterals.
      const central = x === CORRIENTES_X && y >= 17 && y <= 24;
      g.fill(x, y, 3, 1, c === 'g' ? '.' : central ? c : 'z');
    }
  }
  // Plaza de la República: the Obelisco's oval, paved, on the central median.
  g.fill(28, N.refuge.y0, 16, 2, '.');
  g.fill(35, N.refuge.y0, 1, 2, 'B');

  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];

  // North row (rows 5-10): offices and apartments; the Teatro Colón takes the east cell.
  for (const bx of [5, 22, 39]) blocks.push(fillBlock(r, bx, 5, 10, 6, OFICINAS));
  // South row (rows 31-36): the two blocks beside Corrientes hold theatres and a pizzería.
  const teatro = (x: number, w: number): BuildingDef => ({
    x, w, kind: 'cafe', wall: 'cream', floors: 4, door: Math.floor(w / 2), roof: 'gray', style: 'mc-teatro',
  });
  const pizzeria = (x: number): BuildingDef => ({ x, w: 2, kind: 'panaderia', wall: 'peach', floors: 3, door: 1, roof: 'clay', style: 'mc-pizzeria' });
  blocks.push(fillBlock(r, 5, 31, 10, 6, OFICINAS));
  blocks.push(fillBlock(r, 22, 31, 10, 6, OFICINAS, [teatro(22, 3), teatro(28, 4)]));
  blocks.push(fillBlock(r, 39, 31, 10, 6, OFICINAS, [teatro(39, 4), pizzeria(46)]));
  blocks.push(fillBlock(r, 56, 31, 11, 6, OFICINAS, [teatro(63, 4)]));
  for (const b of blocks) g.solid(b);
  // Teatro Colón (render/landmarks/microcentro.ts): solid where the building stands.
  g.fill(COLON.x + 1, COLON.y + 2, COLON.w - 2, COLON.h - 2, 'B');
  // Its dome, mansards and flagpoles rise over the vereda behind it: y-sorted from the top of its footprint up.
  props.push({ kind: 'landmark', landmark: 'teatroColon', x: COLON.x, y: COLON.y, split: 2, base: COLON.h });
  props.push({ kind: 'landmark', landmark: 'obeliscoPlaza', x: 28, y: N.refuge.y0 });
  // The theatres' signs rise above their roofs: y-sorted against the block's facade row (you pass behind them).
  props.push({ kind: 'upright', landmark: 'carteles', x: 22, y: 31, base: 6 });

  // Street furniture: lamps on the corners, a few plátanos, newsstands.
  for (const b of blocks) {
    props.push({ kind: 'lamp', x: b.x - 1.5, y: b.y + b.h + 1.6, poster: r() < 0.5 });
    props.push(...curb(b, 'tree', [2, 8]));
  }
  props.push({ kind: 'lamp', x: 53.5, y: 11.6 }, { kind: 'lamp', x: 69 - 1.5, y: 11.6 });
  // Jacarandás and palos borrachos on the medians, and the Obelisco itself.
  for (let x = 4; x < W - 3; x += 6) {
    if ([17, 34, 51].some((s) => x >= s - 1 && x <= s + 3)) continue;
    props.push({ kind: x % 12 === 4 ? 'jacaranda' : 'tree', x: x + 0.5, y: 16.7 });
    props.push({ kind: x % 12 === 10 ? 'jacaranda' : 'tree', x: x + 2.5, y: 25.7 });
    if (x < 26 || x > 44) props.push({ kind: 'jacaranda', x: x + 1.5, y: 21.6 });
  }
  props.push({ kind: 'upright', landmark: 'obelisco', x: OBELISCO.x - 1, y: N.refuge.y0 });
  // Semáforos: one on each side of every carriageway, at each crossing.
  for (const c of N.crossings)
    for (const y of [12.3, 16.6, 20.3, 21.9, 25.6, 29.4]) props.push({ kind: 'semaforo', x: y < 21 ? c.x - 0.3 : c.x + 3.3, y });
  // Corrientes: vertical signs in lights between the theatres (render/landmarks/microcentro.ts picks the
  // design from the position, like every 'vary' prop: 0 TEATRO, 1 TANGO, 2 PIZZA, 3 CAFE).
  const neon = (x: number, y: number, want: number) => {
    let nx = x;
    while (Math.abs(Math.floor(nx * 7 + y * 3)) % 4 !== want) nx += 0.05;
    props.push({ kind: 'neon', x: nx, y });
  };
  neon(25, 37.1, 0), neon(28, 37.1, 1), neon(39.1, 37.1, 0), neon(46.1, 37.1, 2), neon(63.1, 37.1, 0);
  neon(13.1, 11.1, 3), neon(42.1, 11.1, 1);
  props.push({ kind: 'pigeons', x: 31, y: 20.8 }, { kind: 'pigeons', x: 41.5, y: 21.4 });
  props.push({ kind: 'bench', x: 30.5, y: 21.4 }, { kind: 'bench', x: 41, y: 20.9 });

  const taxis = ['taxi', 'taxi', 'taxi', 'colectivo-0', 'colectivo-1', 'colectivo-2'];
  const lane = (y: number, dir: 1 | -1): TrafficLane => ({ y, dir, x0: 0, x1: W, vehicles: taxis });
  const lanes: TrafficLane[] = [
    lane(2.1, 1), lane(40.6, -1),
    lane(13.9, -1), lane(15.1, -1),
    lane(17.9, -1), lane(19.1, -1),
    lane(22.9, 1), lane(24.1, 1),
    lane(26.9, 1), lane(28.1, 1),
  ];
  const plazas: TileRect[] = [{ x: 28, y: N.refuge.y0, w: 16, h: 2 }];

  return {
    ground: g.rows(),
    blocks,
    props,
    lanes,
    plazas,
    spawn: { x: 27.5, y: 12 },
    stop: { x: 29.4, y: 12.6 },
  };
};
