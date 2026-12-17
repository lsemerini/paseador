import type { AreaGenerator } from '../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX } from './kit';
import { COLONIAL, MODERNO } from './styles';

/**
 * Santiago: the snowy Andes along the top, Cerro San Cristóbal with its
 * funicular and white virgin, the Gran Torre Costanera rising against the
 * mountains, quiltros napping on the veredas, and the Mapocho in its channel
 * with Parque Forestal on the far bank.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 6, 'M');
  a.landmark('andes', 0, 0);
  // Mapocho: bank, channel, park across.
  a.fill(0, 36, 72, 3, 'W');
  a.paint(0, 39, 72, 3, (x, y) => (y === 40 ? 'p' : (x * 7 + y * 3) % 13 === 0 ? 'f' : 'g'));
  a.hStreet(6, 0, 49);
  a.hStreet(19);
  a.hStreet(32); // Costanera, along the river
  a.vStreet(0, 6, 35);
  a.vStreet(69, 6, 35);
  // The middle streets cross the river as bridges.
  a.vStreet(23, 6, 39);
  a.vStreet(46, 6, 39);
  a.streets();

  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(7.6, 1, traffic, 0, 49);
  a.lane(20.6, -1, traffic);
  a.lane(33.6, 1, traffic);

  // Cerro San Cristóbal.
  a.fill(4, 9, 18, 8, 'M');
  a.landmark('sancristobal', 4, 9);
  const a1 = a.block(cellX(1) + 2, 11, 16, 6, MODERNO);
  a.curbProps(a1, 'tree');
  // Gran Torre Costanera, straight under the mountains, with its plaza.
  a.fill(55, 6, 8, 11, 'B');
  a.landmark('granTorre', 55, 6);
  a.plazas.push({ x: 49, y: 6, w: 20, h: 13 });
  a.prop('bench', 51.5, 10);
  a.prop('bench', 66, 10);
  a.prop('tree', 51, 15.5);
  a.prop('tree', 66.5, 15.5);

  const b0 = a.block(cellX(0) + 2, 24, 16, 6, COLONIAL);
  a.curbProps(b0, 'tree');
  const b1 = a.block(cellX(1) + 2, 24, 16, 6, MODERNO);
  a.curbProps(b1, 'tree');
  const b2 = a.block(cellX(2) + 2, 24, 16, 6, MODERNO);
  a.curbProps(b2, 'tree');

  // Parque Forestal and the river bank.
  a.plazas.push({ x: 0, y: 39, w: 72, h: 3 });
  for (let x = 4; x < 70; x += 7) if (x < 22 || (x > 27 && x < 45) || x > 50) a.prop('tree', x + 0.5, 39.3);
  for (const x of [10, 36, 58]) a.prop('bench', x, 41.6);
  a.prop('pigeons', 33, 40.6);
  for (let x = 6; x < 70; x += 12) a.prop('lamp', x, 35.5);

  // Quiltros napping wherever there's sun.
  for (const [x, y] of [[13, 18.2], [34.5, 18.1], [7.5, 31.2], [52, 31.3], [40, 35.6], [60.5, 18.3]] as const) a.prop('quiltro', x, y);

  return a.build({ x: 30.5, y: 18 }, { x: 44.4, y: 17.6 });
};
