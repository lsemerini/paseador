import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../../cities/kit';

/**
 * Brasília: the Esplanada dos Ministérios up top (the Congresso's twin
 * towers between its two bowls, the green ministries in a row, red cerrado
 * earth, a huge sky), the Eixo Monumental (two wide carriageways with a lawn
 * between them), and below it the Catedral Metropolitana — sixteen white
 * concrete curves opening like hands, the four evangelists at the door —
 * between superquadras on pilotis with cobogó screens, under flowering ipês.
 */

/** Footprints (tiles) of Brasília's art (render/landmarks/brasil.ts). */
export const BRASILIA = {
  esplanada: { w: 72, h: 8 },
  /** The cathedral (an upright sprite: the crown rises above its base). */
  catedral: { x: 31, y: 27, w: 10, h: 5 },
  /** The white concrete plaza around it (walkable). */
  plaza: { x: 26, y: 20, w: 20, h: 19 },
} as const;

/** Superquadras: long white slabs on pilotis, six storeys, cobogó screens. */
export const SUPERQUADRA: BlockStyle = {
  style: 'brasilia-superquadra',
  walls: ['white', 'bone', 'celeste', 'yellow', 'green', 'rose'],
  mix: { casa: 0, ph: 0, edificio: 1, shop: 0.12 },
  floors: { casa: [6, 6], ph: [6, 6], edificio: [6, 7] },
  edificioW: [4, 6],
  shops: ['cafe', 'kiosco', 'panaderia', 'verduleria'],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  const C = BRASILIA.catedral;
  const P = BRASILIA.plaza;
  a.fill(0, 0, 72, 8, 'M');
  // Eixo Monumental: two carriageways and the lawn of the Esplanada between them.
  a.hStreet(8);
  a.fill(0, 11, 72, 6, 'g');
  a.hStreet(17);
  for (const x of [0, 69]) a.vStreet(x, 8, 42);
  for (const x of [23, 46]) a.vStreet(x, 17, 39);
  a.streets();
  a.prop('landmark', 0, 0, { landmark: 'brasilia-esplanada' });
  a.plazas.push({ x: 0, y: 11, w: 72, h: 6 });

  const traffic = { vehicles: [...CITY_TRAFFIC, 'colectivo-1'] };
  a.lane(9.6, 1, traffic);
  a.lane(18.6, -1, traffic);

  // Ipês in bloom along the lawn (yellow and pink), and a few walkers' benches.
  for (let i = 0; i < 9; i++) a.prop('critter', 4 + i * 8 + (i % 2) * 2, 12.6 + (i % 2) * 3.6, { critter: i % 3 ? 'brasilia-ipe' : 'brasilia-ipe-rosa' });
  a.prop('bench', 20, 14.6);
  a.prop('bench', 52, 14.6);

  // The cathedral on its white plaza.
  a.paint(P.x, P.y, P.w, P.h, () => '.');
  a.plazas.push({ ...P });
  a.prop('landmark', P.x, P.y, { landmark: 'brasilia-plaza' });
  a.fill(C.x, C.y, C.w, C.h, 'B');
  a.prop('upright', C.x, C.y, { landmark: 'brasilia-catedral' });
  for (const [x, y] of [[29, 33.5], [43, 33.5]] as const) a.prop('critter', x, y, { critter: 'brasilia-ipe' });
  a.prop('bench', 30, 37.4);
  a.prop('bench', 42, 37.4);
  a.prop('pigeons', 36, 35.5);
  a.prop('stall', 28, 22.4);

  // Superquadras on each side, and red earth with ipês at the bottom edge.
  for (const x of [4, 52]) {
    const b = a.block(x, 22, 16, 8, SUPERQUADRA);
    a.curbProps(b, 'tree', [2, 8, 14]);
  }
  for (const x of [4, 52]) {
    const b = a.block(x, 33, 16, 5, { ...SUPERQUADRA, floors: { casa: [3, 4], ph: [3, 4], edificio: [3, 4] } });
    a.curbProps(b, 'tree', [3, 13]);
  }
  a.fill(3, 39, 66, 3, 'g');
  a.plazas.push({ x: 3, y: 39, w: 66, h: 3 });
  for (const x of [8, 22, 36, 50, 63]) a.prop('critter', x, 41, { critter: x % 2 ? 'brasilia-ipe-rosa' : 'brasilia-ipe' });

  return a.build({ x: 36, y: 34.5 }, { x: 47.5, y: 21.6 });
};
