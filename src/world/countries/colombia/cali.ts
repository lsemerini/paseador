import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX } from '../../cities/kit';
import { MODERNO } from '../../cities/styles';
import { CALI } from './styles';

/**
 * Cali: the Farallones and Cristo Rey watching from the western hills, a
 * plaza of very tall palms with fruit carts (lulo, mango biche, chontaduro),
 * the río Cali crossing the city with its promenade and the Gato del Río,
 * and a salsa hall where a couple never stops dancing.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(3, 0, 66, 7, 'M');
  a.prop('landmark', 3, 0, { landmark: 'cali-cerros' });
  a.fill(0, 20, 72, 2, 'k');
  a.fill(0, 22, 72, 2, 'W'); // río Cali
  a.fill(0, 24, 72, 2, 'k');
  a.prop('landmark', 0, 22, { landmark: 'cali-rio' });
  a.hStreet(7);
  a.hStreet(26);
  a.hStreet(39);
  for (const x of [0, 69]) a.vStreet(x, 0, 42);
  for (const x of [23, 46]) a.vStreet(x, 7, 42);
  a.streets();

  const cars = { vehicles: [...CITY_TRAFFIC, 'taxi'] };
  a.lane(8.6, 1, cars);
  a.lane(27.6, -1, cars);
  a.lane(40.6, 1, cars);

  const t0 = a.block(cellX(0) + 2, 13, 16, 5, CALI);
  a.curbProps(t0, 'palm', [2, 13.5]);
  const t2 = a.block(cellX(2) + 2, 13, 16, 5, MODERNO);
  a.curbProps(t2, 'palm', [2, 13.5]);
  const b0 = a.block(cellX(0) + 2, 32, 12, 5, CALI);
  a.curbProps(b0, 'tree', [2, 9]);
  a.fill(17, 30, 4, 7, 'B');
  a.prop('landmark', 17, 30, { landmark: 'cali-salsateca' });
  a.prop('critter', 19, 38.3, { critter: 'cali-pareja' });
  for (let i = 1; i < 3; i++) {
    const b = a.block(cellX(i) + 2, 32, 16, 5, i === 1 ? CALI : MODERNO);
    a.curbProps(b, 'tree', [2, 13.5]);
  }

  // Plaza de Caycedo: the tall palms.
  a.fill(26, 10, 20, 10, 'k');
  a.plazas.push({ x: 26, y: 10, w: 20, h: 10 });
  for (const [x, y] of [[28, 12], [33, 11.5], [39, 11.5], [44, 12], [28, 17.5], [44, 17.5]] as const) a.prop('palm', x, y);
  a.prop('critter', 31, 15.6, { critter: 'cali-carreta' });
  a.prop('critter', 41, 16.2, { critter: 'cali-carreta' });
  a.prop('bench', 36, 17.6);
  a.prop('pigeons', 36, 14);

  // The river promenade and the Gato del Río.
  a.plazas.push({ x: 0, y: 20, w: 72, h: 6 });
  a.fill(57, 20, 2, 1, 'B');
  a.prop('upright', 57, 20, { landmark: 'cali-gato' });
  for (const x of [6, 17, 30, 40, 52, 64]) a.prop('palm', x, 21.6);
  for (const x of [11, 35, 60]) a.prop('bench', x, 25.6);
  a.prop('stall', 46.5, 25.7);

  return a.build({ x: 36, y: 21 }, { x: 22.4, y: 19 });
};
