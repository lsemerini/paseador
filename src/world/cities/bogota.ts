import type { AreaGenerator } from '../areaGen';
import { AreaBuilder, CITY_TRAFFIC, VEHICLES, cellX } from './kit';
import { LADRILLO } from './styles';

/**
 * Bogotá: Monserrate with its white church over misty green hills, red
 * brick everywhere, red TransMilenio buses on their own lane, Sunday
 * ciclovía full of bikes, and a brick plaza full of pigeons.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 7, 'M');
  a.landmark('monserrate', 0, 0);
  a.fill(0, 39, 72, 3, 'k');
  a.hStreet(7);
  a.hStreet(20);
  a.hStreet(35);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 7, 38);
  a.streets();
  // TransMilenio: its own two-row lane right under the avenue.
  a.fill(0, 23, 72, 2, '#');
  // Ciclovía: the whole street is for bikes on Sunday.
  a.paint(0, 35, 72, 3, (x) => (x % 23 <= 2 || x >= 69 ? '#' : 'v'));
  a.landmark('transmilenio', 0, 23);

  const cars = { vehicles: CITY_TRAFFIC };
  a.lane(8.6, 1, cars);
  a.lane(21.6, -1, cars);
  a.lane(24.7, 1, { vehicles: [...VEHICLES.transmilenio] });
  a.lane(36.1, 1, { vehicles: [...VEHICLES.bikes] });
  a.lane(37.6, -1, { vehicles: [...VEHICLES.bikes] });

  const a0 = a.block(cellX(0) + 2, 12, 16, 6, LADRILLO);
  a.curbProps(a0, 'tree');
  // A park in the middle of the top row.
  a.paint(28, 12, 16, 6, (x, y) => (y === 15 || x === 35 || x === 36 ? 'p' : (x * 7 + y * 3) % 11 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 28, y: 12, w: 16, h: 6 });
  for (const [x, y] of [[30, 13.6], [42, 13.6], [30.5, 17.7], [41.5, 17.7]] as const) a.prop('tree', x, y);
  a.prop('bench', 32.5, 14.9);
  a.prop('bench', 39.5, 16.9);
  const a2 = a.block(cellX(2) + 2, 12, 16, 6, LADRILLO);
  a.curbProps(a2, 'tree');
  for (let i = 0; i < 3; i++) {
    const b = a.block(cellX(i) + 2, 27, 16, 6, LADRILLO);
    a.curbProps(b, 'tree');
  }

  // Plaza (Bolívar style): brick, pigeons, a statue.
  a.plazas.push({ x: 0, y: 39, w: 72, h: 3 });
  a.landmark('plazaBolivar', 28, 39);
  for (const x of [8, 20, 52, 63]) a.prop('pigeons', x, 40.6);
  for (const x of [14, 58]) a.prop('lamp', x, 39.4);

  return a.build({ x: 22, y: 33.8 }, { x: 44.4, y: 33.6 });
};
