import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX } from '../../cities/kit';
import { BAHAREQUE } from './styles';

/**
 * Eje Cafetero: the Valle de Cocora across the top (wax palms, the tallest
 * palms in the world, over misty green hills and rows of coffee), and below
 * it Salento's main street: white bahareque houses with every balcony a
 * different colour, Willys jeeps loading up in the plaza.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed, 'M');
  a.prop('landmark', 0, 0, { landmark: 'cafetero-cocora' });
  a.fill(0, 27, 72, 15, '.');
  a.hStreet(27);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 27, 42);
  a.streets();

  const willys = ['critter-cafetero-willys', 'critter-cafetero-willys', ...CITY_TRAFFIC];
  a.lane(28.6, 1, { vehicles: willys });
  a.lane(40.6, -1, { vehicles: willys });

  for (const i of [0, 2]) {
    const b = a.block(cellX(i) + 2, 33, 16, 4, BAHAREQUE);
    a.curbProps(b, 'tree', [2, 13.5]);
  }
  // Plaza: jeeps waiting for the valley, a tinto stand.
  a.fill(26, 30, 20, 9, 'k');
  a.plazas.push({ x: 26, y: 30, w: 20, h: 9 });
  for (const [x, y] of [[29.5, 33], [34.5, 33], [39.5, 33]] as const) a.prop('critter', x, y, { critter: 'cafetero-willys-parado' });
  a.prop('stall', 43, 36.6);
  a.prop('bench', 30, 37.6);
  a.prop('tree', 27.5, 31.6);
  a.prop('tree', 44.5, 31.6);
  a.prop('pigeons', 36, 36.5);

  return a.build({ x: 36, y: 35.5 }, { x: 24.5, y: 37.5 });
};
