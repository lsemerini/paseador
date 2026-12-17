import type { AreaGenerator } from '../areaGen';
import { AreaBuilder, CITY_TRAFFIC, VEHICLES, cellX } from './kit';
import { RASCACIELOS } from './styles';

/**
 * São Paulo: Avenida Paulista through the middle (two carriageways, jammed
 * for ever), walls of grey towers with helipads on the roofs and pixação on
 * the ground floors, and the red MASP floating over its open plaza.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.hStreet(0);
  a.hStreet(18); // Paulista, both carriageways
  a.hStreet(21);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x);
  a.streets();
  // Cycle track along the median. Leave the crossings marked.
  for (let i = 0; i < 3; i++) a.fill(cellX(i), 21, 20, 1, 'v');

  const jam = { vehicles: [...VEHICLES.cars, ...VEHICLES.cars, 'colectivo-0', 'colectivo-1'], jam: true };
  a.lane(2.1, 1, { vehicles: CITY_TRAFFIC });
  a.lane(19.7, 1, jam);
  a.lane(22.7, -1, jam);
  a.lane(40.6, -1, { vehicles: CITY_TRAFFIC });

  for (let i = 0; i < 3; i++) {
    const top = a.block(cellX(i) + 2, 5, 16, 11, RASCACIELOS);
    a.curbProps(top, 'tree', [2.5, 13.5]);
    if (i === 1) continue;
    const bottom = a.block(cellX(i) + 2, 26, 16, 11, RASCACIELOS);
    a.curbProps(bottom, 'tree', [2.5, 13.5]);
  }
  // MASP: the red box on Paulista; underneath, the free span (vão livre) is a walkable plaza.
  a.fill(29, 26, 14, 5, 'B');
  a.fill(29, 31, 1, 2, 'B');
  a.fill(42, 31, 1, 2, 'B');
  a.landmark('masp', 29, 26);
  a.plazas.push({ x: 26, y: 31, w: 20, h: 8 });
  a.prop('bench', 31, 36.5);
  a.prop('bench', 40.5, 36.5);
  a.prop('pigeons', 36, 35);
  a.prop('stall', 27.8, 37.6);
  a.prop('tree', 27.5, 33.5);

  return a.build({ x: 35.5, y: 34 }, { x: 44.4, y: 38.4 });
};
