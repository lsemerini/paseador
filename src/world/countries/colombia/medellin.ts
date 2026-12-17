import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, VEHICLES, cellX } from '../../cities/kit';
import { METROCABLE } from './styles';
import { COMUNA } from './styles';
import { MODERNO } from '../../cities/styles';

/**
 * Medellín: a hillside of brick comunas with the Metrocable gondolas gliding
 * up over the roofs, the orange-roofed outdoor escalators of Comuna 13 (walk
 * up to the mirador), towers on the right, Plaza Botero with its plump bronze
 * figures in front of the black-and-white Palacio de la Cultura, Sunday
 * ciclovía along the bottom avenue and the silleteros' flowers.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(3, 0, 43, 18, 'M');
  a.fill(18, 3, 2, 15, 'k'); // escaleras eléctricas
  a.fill(13, 1, 11, 2, 'k'); // mirador
  a.prop('landmark', 3, 0, { landmark: 'medellin-ladera' });
  a.hStreet(0, 46, 72);
  a.hStreet(18);
  a.hStreet(36);
  for (const x of [0, 46, 69]) a.vStreet(x, 0, 42);
  a.vStreet(23, 18, 42);
  a.streets();
  // Ciclovía on the bottom avenue (counts for Colombia's rule like Bogotá's).
  a.paint(0, 36, 72, 3, (x) => (x % 23 <= 2 || x >= 69 ? '#' : 'v'));

  a.lane(1.6, 1, { vehicles: CITY_TRAFFIC }, 46, 72);
  a.lane(19.6, -1, { vehicles: [...CITY_TRAFFIC, 'taxi'] });
  a.lane(37.1, 1, { vehicles: [...VEHICLES.bikes] });
  a.lane(38.6, -1, { vehicles: [...VEHICLES.bikes] });

  const tower = a.block(cellX(2) + 2, 4, 16, 10, { ...MODERNO, floors: { casa: [3, 4], ph: [4, 5], edificio: [6, 9] } });
  a.curbProps(tower, 'tree', [2, 13.5]);
  const l = a.block(cellX(0) + 2, 24, 16, 6, COMUNA);
  a.curbProps(l, 'tree', [2, 13.5]);
  const r = a.block(cellX(2) + 2, 24, 16, 6, COMUNA);
  a.curbProps(r, 'tree', [2, 13.5]);

  // Plaza Botero and the Palacio de la Cultura.
  a.fill(26, 21, 20, 15, 'k');
  a.fill(28, 21, 16, 5, 'B');
  a.prop('landmark', 28, 21, { landmark: 'medellin-palacio' });
  a.plazas.push({ x: 26, y: 26, w: 20, h: 10 });
  for (const [x, y] of [[29, 29], [35, 31], [41, 29]] as const) {
    a.fill(x, y, 2, 1, 'B');
    a.prop('upright', x, y, { landmark: 'medellin-botero' });
  }
  for (const [x, y] of [[27, 27.6], [45, 27.6], [27, 35.4], [45, 35.4]] as const) a.prop('tree', x, y);
  a.prop('pigeons', 38, 34);
  a.prop('critter', 32.5, 34.6, { critter: 'medellin-silletero' });

  // Metrocable cabins (the cable itself is painted on the hillside).
  const mx = (METROCABLE.x0 + METROCABLE.x1) / 2 / 16;
  const my = (METROCABLE.y0 + METROCABLE.y1) / 2 / 16 + 0.7;
  for (const k of [0, 0.013, 0.027]) a.prop('critter', mx + k, my + k / 3, { critter: 'medellin-cabina' });
  // Mirador at the top of the escalators.
  a.plazas.push({ x: 13, y: 1, w: 11, h: 2 });

  // Silleteros' flowers along the vereda under the ciclovía.
  a.plazas.push({ x: 3, y: 39, w: 66, h: 3 });
  for (const x of [8, 30, 52, 64]) a.prop('stall', x, 40.8);
  a.prop('critter', 19, 40.6, { critter: 'medellin-silletero' });

  return a.build({ x: 36, y: 33 }, { x: 47.5, y: 16.5 });
};
