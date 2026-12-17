import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX, type BlockStyle } from '../../cities/kit';
import { EC_COLONIAL } from './quito';

/**
 * Cuenca: the Catedral Nueva's three sky-blue tiled domes over the flower
 * stalls of its plaza, green hills with Turi's white church behind, colonial
 * houses, and El Barranco: houses over the Tomebamba, grassy banks with
 * willows, stone bridges and the Puente Roto, and a toquilla-straw hat
 * weaver at work on the south bank.
 */

export const CUENCA_STYLE: BlockStyle = { ...EC_COLONIAL, walls: ['white', 'cream', 'celeste', 'bone', 'ocre', 'white', 'rose'] };

export const CUENCA_ART = {
  backdrop: { w: 72, h: 6 },
  catedral: { w: 16, h: 6 },
  puente: { w: 3, h: 3 },
  puenteRoto: { w: 4, h: 3 },
  sombreros: { w: 4, h: 2 },
} as const;

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 6, 'M');
  a.prop('landmark', 0, 0, { landmark: 'cuenca-hills' });
  a.hStreet(6);
  a.hStreet(19);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 6, 30);
  a.streets();
  // The Tomebamba: paseo, grassy bank, river, south bank.
  a.fill(0, 32, 72, 3, 'g');
  a.fill(0, 35, 72, 3, 'W');
  a.fill(0, 38, 72, 4, 'g');
  a.paint(0, 32, 72, 10, (x, y) => (a.at(x, y) === 'g' && (x * 7 + y * 11) % 17 === 0 ? 'f' : a.at(x, y)));
  for (const x of [23, 46]) {
    a.fill(x, 35, 3, 3, 'k');
    a.prop('landmark', x, 35, { landmark: 'cuenca-puente' });
  }
  a.prop('landmark', 58, 35, { landmark: 'cuenca-puenteRoto' });
  a.plazas.push({ x: 0, y: 32, w: 72, h: 3 }, { x: 0, y: 38, w: 72, h: 4 });

  a.lane(7.6, 1, { vehicles: CITY_TRAFFIC });
  a.lane(20.6, -1, { vehicles: CITY_TRAFFIC });

  // Catedral Nueva on Parque Calderón's side, flower stalls (Plaza de las Flores) in front.
  a.fill(26, 9, 20, 10, '.');
  a.fill(28, 11, CUENCA_ART.catedral.w, CUENCA_ART.catedral.h, 'B');
  a.prop('upright', 28, 11, { landmark: 'cuenca-catedral' });
  a.plazas.push({ x: 26, y: 9, w: 20, h: 10 });
  for (const x of [29.5, 33, 39, 42.5]) a.prop('stall', x, 18.6);
  a.prop('pigeons', 36, 17.8);
  a.prop('tree', 27, 10.5);
  a.prop('tree', 45, 10.5);

  for (const i of [0, 2]) {
    const b = a.block(cellX(i) + 2, 11, 16, 6, CUENCA_STYLE);
    a.curbProps(b, 'tree', [1.5, 12.5]);
  }
  // El Barranco: the row of houses over the river.
  for (let i = 0; i < 3; i++) a.block(cellX(i) + 2, 24, 16, 6, CUENCA_STYLE);
  for (let x = 4; x < 70; x += 11) a.prop('lamp', x, 31.6);
  for (const x of [8, 19, 31, 41, 53, 64]) a.prop('tree', x, 33.8);
  for (const x of [14, 37, 60]) a.prop('bench', x, 33.4);
  for (const x of [5, 17, 33, 55, 67]) a.prop('tree', x, 40.8);
  a.prop('landmark', 39, 38.6, { landmark: 'cuenca-sombreros' });
  a.prop('critter', 44, 40.4, { critter: 'cuenca-tejedora' });
  a.prop('bench', 28, 39.6);

  return a.build({ x: 36, y: 30.8 }, { x: 40.4, y: 31.2 });
};
