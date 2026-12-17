import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../../cities/kit';

/**
 * Cusco: the Andes close over the city (Sacsayhuamán's zigzag walls and the
 * Cristo Blanco up the hill), red clay roofs over white walls with blue
 * wooden balconies, the Plaza de Armas with the Cathedral and La Compañía
 * facing it across the street, Pachacútec on his fountain, the Inca stone
 * lane of Hatun Rumiyoc with its twelve-angled stone, llamas and alpacas on
 * the lawns and weavers at their looms.
 */

/** Footprints (tiles) shared with render/landmarks/peru.ts. */
export const CUSCO_ART = {
  andes: { x: 3, y: 0, w: 66, h: 7 },
  catedral: { x: 27, y: 11, w: 18, h: 7 },
  compania: { x: 50, y: 11, w: 18, h: 7 },
  fountain: { x: 45, y: 26, w: 3, h: 2 },
  /** The twelve-angled stone: one tile on Hatun Rumiyoc's facade row. */
  piedra: { w: 1, h: 1 },
} as const;

/** The Plaza de Armas (section coords). */
export const CUSCO_PLAZA = { x: 26, y: 23, w: 43, h: 9 } as const;

/** White walls, red clay roofs, blue balconies. */
export const CUSCO: BlockStyle = {
  style: 'cusco',
  walls: ['white', 'white', 'bone', 'cream', 'white'],
  mix: { casa: 0.55, ph: 0.25, edificio: 0.2, shop: 0.18 },
  floors: { casa: [2, 2], ph: [2, 3], edificio: [3, 3] },
  edificioW: [3, 4],
  shops: ['kiosco', 'panaderia', 'verduleria', 'cafe'],
};

/** Hatun Rumiyoc: the same houses over a ground floor of Inca masonry. */
export const CUSCO_INCA: BlockStyle = { ...CUSCO, walls: ['inca'], mix: { casa: 0.5, ph: 0.3, edificio: 0.2, shop: 0 } };

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  const A = CUSCO_ART;
  // The hills over the city (the edge streets climb on both sides).
  a.fill(A.andes.x, A.andes.y, A.andes.w, A.andes.h, 'M');
  a.prop('landmark', A.andes.x, A.andes.y, { landmark: 'cusco-andes' });

  a.hStreet(7);
  a.hStreet(20);
  a.hStreet(32);
  a.vStreet(0);
  a.vStreet(69);
  a.vStreet(23, 7, 42);
  a.vStreet(46, 7, 23);
  a.vStreet(46, 32, 42);
  a.streets();

  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(8.6, 1, traffic);
  a.lane(21.6, -1, traffic);
  a.lane(33.6, 1, traffic);

  // North of the plaza: a block of houses, the Cathedral, La Compañía.
  const b0 = a.block(5, 11, 16, 7, CUSCO);
  a.curbProps(b0, 'tree', [1.5, 13]);
  for (const k of [A.catedral, A.compania]) {
    a.fill(k.x, k.y, k.w, k.h, 'B');
  }
  a.prop('landmark', A.catedral.x, A.catedral.y, { landmark: 'cusco-catedral' });
  a.prop('landmark', A.compania.x, A.compania.y, { landmark: 'cusco-compania' });
  for (const x of [27.5, 44.5, 50.5, 67.5]) a.prop('lamp', x, 18.6);

  // Hatun Rumiyoc: Inca walls under the houses, and the famous stone.
  const inca = a.block(5, 24, 16, 6, CUSCO_INCA);
  a.curbProps(inca, 'tree', [8], true);
  const bottom = inca.y + inca.h - 1;
  const doors = new Set(inca.buildings.map((b) => b.x + b.door));
  // The stone goes in a stretch of wall clear of doors.
  const free = [...Array(inca.w - 2).keys()].map((i) => inca.x + 1 + i).filter((x) => !doors.has(x) && !doors.has(x - 1) && !doors.has(x + 1));
  const sx = free.find((x) => x >= inca.x + 6) ?? free[0];
  if (sx !== undefined) a.prop('landmark', sx, bottom, { landmark: 'cusco-piedra' });
  a.prop('critter', 3.8, 28.2, { critter: 'cusco-alpaca' });

  // Plaza de Armas: lawns quartered by stone paths, the fountain in the middle.
  const P = CUSCO_PLAZA;
  const cx = A.fountain.x + 1;
  a.paint(P.x, P.y, P.w, P.h, (x, y) => {
    if (y === P.y || y === P.y + P.h - 1 || x === P.x || x === P.x + P.w - 1) return '.';
    if (y === 27 || y === 28 || x === cx || x === cx - 10 || x === cx + 10) return '.';
    return (x * 7 + y * 3) % 9 === 0 ? 'f' : 'g';
  });
  a.plazas.push({ ...P });
  a.fill(A.fountain.x, A.fountain.y, A.fountain.w, A.fountain.h, 'B');
  a.props.push({ kind: 'upright', landmark: 'cusco-pileta', x: A.fountain.x, y: A.fountain.y });
  for (const [x, y] of [[28.5, 25], [64.5, 25], [28.5, 30.6], [64.5, 30.6], [40.5, 24.8], [52.5, 24.8]] as const) a.prop('tree', x, y);
  a.prop('bench', 33, 27.2);
  a.prop('bench', 59.5, 27.2);
  a.prop('bench', 41, 30.6);
  a.prop('pigeons', 49.5, 29.6);
  a.prop('pigeons', 38, 26.2);
  a.prop('critter', 31.5, 30.2, { critter: 'cusco-llama' });
  a.prop('critter', 61.5, 25.4, { critter: 'cusco-alpaca' });
  a.prop('critter', 54.2, 30.4, { critter: 'cusco-llama' });
  // Weavers with their looms and stalls of textiles under the portales' side.
  a.prop('critter', 34.6, 31.6, { critter: 'cusco-tejedora' });
  a.prop('critter', 57.6, 31.6, { critter: 'cusco-tejedora' });
  a.prop('stall', 37.5, 31.7);
  a.prop('stall', 55, 31.7);

  // South: San Blas-style blocks down the slope.
  for (const x of [5, 28, 51]) {
    const b = a.block(x, 35, 16, 5, CUSCO);
    a.curbProps(b, 'tree', [1.5, 13]);
  }

  return a.build({ x: 22, y: 21.5 }, { x: 24.4, y: 19.6 });
};
