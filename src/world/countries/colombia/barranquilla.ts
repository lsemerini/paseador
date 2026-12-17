import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC } from '../../cities/kit';
import { CARIBE } from './styles';

/**
 * Barranquilla: the Caribbean on top, the río Magdalena down the east side
 * with the Gran Malecón along it, the Ventana al Mundo rising over its plaza,
 * loud Caribbean houses, and a carnival plaza at the bottom where marimondas
 * and cumbia dancers practise all year.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 62, 3, 'W');
  a.fill(0, 3, 62, 2, 's');
  a.fill(62, 0, 10, 42, 'W');
  a.fill(58, 5, 4, 37, 'k'); // Gran Malecón del Río
  a.water('sea', 0, 0, 62, 3);
  // The Magdalena, brown (its own art on top: the river meeting the sea, water hyacinth).
  a.water('muddy', 62, 0, 10, 42);
  a.prop('landmark', 62, 0, { landmark: 'barranquilla-magdalena' });
  a.fill(0, 38, 58, 4, 'k'); // carnival plaza
  a.hStreet(5, 0, 58);
  a.hStreet(20, 0, 58);
  a.hStreet(35, 0, 58);
  for (const x of [0, 23, 46]) a.vStreet(x, 5, 38);
  a.streets();

  a.lane(6.6, 1, { vehicles: [...CITY_TRAFFIC, 'taxi'] }, 0, 58);
  a.lane(21.6, -1, { vehicles: [...CITY_TRAFFIC, 'taxi'] }, 0, 58);
  a.lane(36.6, 1, { vehicles: [...CITY_TRAFFIC, 'taxi'] }, 0, 58);

  for (const x of [5, 28]) {
    const t = a.block(x, 13, 16, 4, CARIBE);
    a.curbProps(t, 'palm', [2, 13.5]);
    const b = a.block(x, 28, 16, 4, CARIBE);
    a.curbProps(b, 'tree', [2, 13.5]);
  }
  const small = a.block(49, 28, 8, 4, CARIBE);
  a.curbProps(small, 'palm', [1.5], false);

  // Plaza of the Ventana al Mundo.
  a.fill(49, 8, 9, 12, 'k');
  a.plazas.push({ x: 49, y: 8, w: 9, h: 12 });
  a.fill(51, 17, 4, 1, 'B');
  a.prop('upright', 51, 17, { landmark: 'barranquilla-ventana' });
  a.prop('palm', 50, 10);
  a.prop('palm', 50, 19.6);
  a.prop('bench', 56, 12.5);

  // The Malecón: palms, benches, boats on the Magdalena.
  a.plazas.push({ x: 58, y: 5, w: 4, h: 37 });
  for (let y = 9; y < 40; y += 6) a.prop('palm', 58.6, y);
  for (const y of [12, 24, 33]) a.prop('bench', 60.6, y + 0.6);
  for (const [x, y] of [[66, 8], [68, 19], [65.5, 29], [68.5, 38]] as const) a.prop('critter', x, y, { critter: 'barranquilla-chalupa' });
  a.prop('critter', 30, 1.4, { critter: 'cartagena-lancha' });

  // Carnival plaza.
  a.prop('landmark', 0, 38, { landmark: 'barranquilla-guirnaldas' });
  a.plazas.push({ x: 0, y: 38, w: 58, h: 4 });
  for (const x of [8, 31, 50]) a.prop('critter', x, 40.5, { critter: 'barranquilla-marimonda' });
  for (const x of [17, 42]) a.prop('critter', x, 40.8, { critter: 'barranquilla-cumbia' });
  a.prop('stall', 24, 39.6);
  a.prop('stall', 55, 39.6);

  return a.build({ x: 36, y: 39.5 }, { x: 45.4, y: 33.6 });
};
