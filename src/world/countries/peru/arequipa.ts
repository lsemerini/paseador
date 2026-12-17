import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../../cities/kit';

/**
 * Arequipa, la Ciudad Blanca: El Misti's perfect snowy cone over the city
 * with Chachani and Pichu Pichu beside it and the green campiña of the Chili
 * valley below; white sillar (volcanic stone) houses with carved portals and
 * vaulted roofs; the Cathedral's long white arcaded front filling one whole
 * side of the Plaza de Armas, palms and the bronze fountain in the plaza,
 * the sillar portales on its side, Santa Catalina's blue and red lanes, and
 * picanterías and queso helado on the corners.
 */

/** Footprints (tiles) shared with render/landmarks/peru.ts. */
export const AREQUIPA_ART = {
  misti: { x: 3, y: 0, w: 66, h: 9 },
  catedral: { x: 19, y: 13, w: 34, h: 7 },
  catalina: { x: 55, y: 25, w: 12, h: 8 },
  fountain: { x: 35, y: 28, w: 3, h: 2 },
} as const;

/** The Plaza de Armas (section coords). */
export const AREQUIPA_PLAZA = { x: 19, y: 25, w: 34, h: 9 } as const;

/** White sillar houses (a few painted ones, as in the old barrios). */
export const SILLAR: BlockStyle = {
  style: 'sillar',
  walls: ['white', 'white', 'white', 'bone', 'white', 'celeste', 'ocre'],
  mix: { casa: 0.5, ph: 0.25, edificio: 0.25, shop: 0.18 },
  floors: { casa: [2, 2], ph: [2, 3], edificio: [3, 4] },
  edificioW: [3, 4],
  shops: ['kiosco', 'panaderia', 'cafe', 'cafe'],
};

/** The plaza's two-storey sillar portales: an arcade on the ground floor. */
export const PORTALES: BlockStyle = { ...SILLAR, style: 'sillar-portal', walls: ['white'], mix: { casa: 0.2, ph: 0.2, edificio: 0.6, shop: 0.2 }, floors: { casa: [2, 2], ph: [2, 2], edificio: [2, 2] } };

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  const A = AREQUIPA_ART;
  a.fill(A.misti.x, A.misti.y, A.misti.w, A.misti.h, 'M');
  a.prop('landmark', A.misti.x, A.misti.y, { landmark: 'arequipa-misti' });

  a.hStreet(9);
  a.hStreet(22);
  a.hStreet(34);
  a.vStreet(0);
  a.vStreet(69);
  for (const x of [23, 46]) a.vStreet(x, 34, 42);
  a.streets();

  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(10.6, 1, traffic);
  a.lane(23.6, -1, traffic);
  a.lane(35.6, 1, traffic);

  // North side of the plaza: sillar houses either side of the Cathedral.
  const nA = a.block(5, 13, 12, 7, SILLAR);
  a.curbProps(nA, 'tree', [1.5, 9]);
  const nB = a.block(55, 13, 12, 7, SILLAR);
  a.curbProps(nB, 'tree', [1.5, 9]);
  a.fill(A.catedral.x, A.catedral.y, A.catedral.w, A.catedral.h, 'B');
  a.prop('landmark', A.catedral.x, A.catedral.y, { landmark: 'arequipa-catedral' });
  for (const x of [20, 28, 44, 52]) a.prop('lamp', x, 20.6);

  // West: the portales. East: Santa Catalina's walls.
  const w = a.block(5, 26, 12, 6, PORTALES);
  a.curbProps(w, 'palm', [2, 9.5]);
  const C = A.catalina;
  a.fill(C.x, C.y, C.w, C.h, 'B');
  a.prop('landmark', C.x, C.y, { landmark: 'arequipa-catalina' });

  // Plaza de Armas: palms, lawns, the bronze fountain.
  const P = AREQUIPA_PLAZA;
  const cx = A.fountain.x + 1;
  a.paint(P.x, P.y, P.w, P.h, (x, y) => {
    if (y === P.y || y === P.y + P.h - 1 || x === P.x || x === P.x + P.w - 1) return '.';
    if (y === 29 || x === cx) return '.';
    return (x * 5 + y * 3) % 10 === 0 ? 'f' : 'g';
  });
  a.plazas.push({ ...P });
  a.fill(A.fountain.x, A.fountain.y, A.fountain.w, A.fountain.h, 'B');
  a.props.push({ kind: 'upright', landmark: 'arequipa-pileta', x: A.fountain.x, y: A.fountain.y });
  for (const [x, y] of [[21, 26.8], [51, 26.8], [21, 32.8], [51, 32.8], [28, 27], [44, 27], [28, 32.6], [44, 32.6]] as const) a.prop('palm', x, y);
  a.prop('bench', 31, 31.4);
  a.prop('bench', 41.5, 31.4);
  a.prop('pigeons', 30, 28.6);
  a.prop('pigeons', 43, 30.2);
  a.prop('critter', 24.8, 30.4, { critter: 'arequipa-quesohelado' });
  a.prop('critter', 47.6, 28.2, { critter: 'arequipa-quesohelado' });

  // South: three more sillar blocks, picanterías on the corners.
  for (const x of [5, 28, 51]) {
    const b = a.block(x, 37, 16, 4, SILLAR);
    a.curbProps(b, 'tree', [], true);
  }

  return a.build({ x: 22, y: 23.5 }, { x: 17.6, y: 21.6 });
};
