import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX } from '../../cities/kit';
import { CARTAGENA } from './styles';

/**
 * Cartagena: the Caribbean on top, a strip of beach, then the old walls (las
 * murallas) with their garitas; a gate through them. Inside, the walled city:
 * colourful houses with bougainvillea balconies, and the Plaza de los Coches
 * under the yellow Torre del Reloj, with horse carriages and palenqueras.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 3, 'W');
  a.water('sea', 0, 0, 72, 3);
  a.fill(0, 3, 72, 2, 's');
  a.fill(0, 5, 72, 3, 'B');
  a.fill(23, 5, 3, 3, 'k'); // the gate in the wall, down to the beach
  // The garitas, crenels, cannons and the gate's lintel rise over the beach: y-sorted (you walk
  // behind them on the sand, under the lintel through the gate), the walls' top baked.
  a.prop('landmark', 0, 5, { landmark: 'cartagena-murallas', split: 0, base: 3 });
  a.hStreet(8);
  a.hStreet(22);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 8, 42);
  a.streets();

  const coches = { vehicles: ['critter-cartagena-coche', 'critter-cartagena-coche', 'car-0', 'taxi'] };
  a.lane(9.6, 1, coches);
  a.lane(23.6, -1, coches);
  a.lane(40.6, 1, { vehicles: [...CITY_TRAFFIC, 'taxi'] });

  const b0 = a.block(cellX(0) + 2, 13, 16, 5, CARTAGENA);
  a.curbProps(b0, 'palm', [2, 13.5]);
  const b2 = a.block(cellX(2) + 2, 13, 16, 5, CARTAGENA);
  a.curbProps(b2, 'palm', [2, 13.5]);
  for (let i = 0; i < 3; i++) {
    const b = a.block(cellX(i) + 2, 29, 16, 5, CARTAGENA);
    a.curbProps(b, 'tree', [2, 13.5]);
  }

  // Plaza de los Coches and the Torre del Reloj (walk through its arch).
  a.fill(26, 11, 20, 11, 'k');
  a.plazas.push({ x: 26, y: 11, w: 20, h: 11 });
  a.fill(33, 12, 2, 2, 'B');
  a.fill(37, 12, 2, 2, 'B');
  // The tower with its main arch cut out, and the dark passage behind you as you walk through it.
  a.prop('upright', 33, 12, { landmark: 'cartagena-reloj-arco', base: 0 });
  a.prop('upright', 33, 12, { landmark: 'cartagena-reloj' });
  for (const [x, y] of [[27.5, 13], [44.5, 13], [27.5, 21], [44.5, 21]] as const) a.prop('palm', x, y);
  a.prop('critter', 30, 17.5, { critter: 'cartagena-palenquera' });
  a.prop('critter', 41.5, 18.5, { critter: 'cartagena-palenquera' });
  a.prop('critter', 36, 19.5, { critter: 'cartagena-coche-parado' });
  a.prop('bench', 30.5, 20.6);
  a.prop('pigeons', 40, 15.5);

  // The beach outside the walls.
  a.plazas.push({ x: 0, y: 3, w: 72, h: 2 });
  for (const x of [8, 40, 60]) a.prop('stall', x, 4.6);
  a.prop('critter', 52, 4.4, { critter: 'cartagena-palenquera' });
  for (const x of [15, 31, 66]) a.prop('critter', x, 1.6, { critter: 'cartagena-lancha' });

  return a.build({ x: 35.9, y: 16.5 }, { x: 24.5, y: 20.5 });
};
