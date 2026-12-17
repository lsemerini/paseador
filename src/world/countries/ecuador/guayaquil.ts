import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX, type BlockStyle } from '../../cities/kit';
import { MODERNO } from '../../cities/styles';

/**
 * Guayaquil: Cerro Santa Ana's colourful Las Peñas houses climbing to the
 * striped lighthouse, downtown towers; Parque Seminario full of iguanas around
 * Bolívar on his horse; the Malecón 2000 along the Guayas with the Torre
 * Morisca, La Rotonda's hemicycle, palms, and boats on the brown river.
 */

/** Las Peñas: colourful wooden houses with porches and balconies. */
export const PENAS: BlockStyle = {
  style: 'guayaquil-penas',
  walls: ['yellow', 'celeste', 'orange', 'rose', 'green', 'lilac', 'white', 'peach'],
  mix: { casa: 0.6, ph: 0.25, edificio: 0.1, shop: 0.15 },
  floors: { casa: [2, 3], ph: [2, 3], edificio: [3, 4] },
  edificioW: [3, 3],
  shops: ['kiosco', 'verduleria', 'cafe'],
};

export const GUAYAQUIL_ART = {
  backdrop: { w: 72, h: 7 },
  torre: { w: 2, h: 1 },
  rotonda: { w: 10, h: 2 },
  bolivar: { w: 2, h: 1 },
  baranda: { w: 72, h: 1 },
} as const;

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 7, 'M');
  a.prop('landmark', 0, 0, { landmark: 'guayaquil-cerro' });
  a.hStreet(7);
  a.hStreet(20); // 9 de Octubre
  a.hStreet(32); // Malecón Simón Bolívar
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 7, 35);
  a.streets();
  // Malecón 2000 and the Guayas.
  a.fill(0, 35, 72, 3, '.');
  a.fill(0, 38, 72, 4, 'W');
  a.prop('landmark', 0, 38, { landmark: 'guayaquil-baranda' });
  a.plazas.push({ x: 0, y: 35, w: 72, h: 3 });

  a.lane(8.6, 1, { vehicles: CITY_TRAFFIC });
  a.lane(21.6, -1, { vehicles: CITY_TRAFFIC });
  a.lane(33.6, 1, { vehicles: CITY_TRAFFIC });

  const p0 = a.block(cellX(0) + 2, 12, 16, 6, PENAS);
  a.curbProps(p0, 'palm', [2, 13]);
  const m1 = a.block(cellX(1) + 2, 12, 16, 6, MODERNO);
  a.curbProps(m1, 'tree', [2, 13]);
  const p2 = a.block(cellX(2) + 2, 12, 16, 6, PENAS);
  a.curbProps(p2, 'palm', [2, 13]);
  const q0 = a.block(cellX(0) + 2, 25, 16, 5, PENAS);
  a.curbProps(q0, 'palm', [2, 13]);
  const q2 = a.block(cellX(2) + 2, 25, 16, 5, MODERNO);
  a.curbProps(q2, 'tree', [2, 13]);

  // Parque Seminario: lawns, paths, big trees, Bolívar, and its iguanas.
  a.paint(26, 23, 20, 9, (x, y) => (y === 27 || x === 35 || x === 36 ? 'p' : (x * 5 + y * 3) % 13 === 0 ? 'f' : 'g'));
  a.fill(35, 26, GUAYAQUIL_ART.bolivar.w, GUAYAQUIL_ART.bolivar.h, 'B');
  a.prop('upright', 35, 26, { landmark: 'guayaquil-bolivar' });
  a.plazas.push({ x: 26, y: 23, w: 20, h: 9 });
  for (const [x, y] of [[28, 24.5], [44, 24.5], [28.5, 30.8], [43.5, 30.8]] as const) a.prop('tree', x, y);
  for (const [x, y] of [[31, 25.5], [40, 25.6]] as const) a.prop('palm', x, y);
  for (const [x, y] of [[30, 27.8], [33, 29.6], [39.5, 29.4], [42, 27.9], [32, 24], [39, 24.2], [37.5, 31], [29.5, 31.2]] as const)
    a.prop('critter', x, y, { critter: 'guayaquil-iguana' });
  a.prop('bench', 30.5, 26.4);
  a.prop('bench', 41.5, 29.4);

  // The Malecón: Torre Morisca, La Rotonda, palms, iguanas sunning, the river traffic.
  a.fill(12, 35, GUAYAQUIL_ART.torre.w, GUAYAQUIL_ART.torre.h, 'B');
  a.prop('upright', 12, 35, { landmark: 'guayaquil-torre' });
  a.fill(41, 35, GUAYAQUIL_ART.rotonda.w, GUAYAQUIL_ART.rotonda.h, 'B');
  a.prop('upright', 41, 35, { landmark: 'guayaquil-rotonda' });
  for (const x of [4, 20, 27, 34, 56, 63]) a.prop('palm', x, 35.4);
  for (const x of [8, 30, 60]) a.prop('lamp', x, 36.9);
  a.prop('critter', 24, 37.2, { critter: 'guayaquil-iguana' });
  a.prop('critter', 66, 37.3, { critter: 'guayaquil-iguana' });
  a.prop('critter', 28, 40.6, { critter: 'guayaquil-morgan' });
  a.prop('critter', 58, 39.7, { critter: 'guayaquil-lancha' });
  a.prop('critter', 12, 41.2, { critter: 'guayaquil-lancha' });

  return a.build({ x: 36, y: 36.5 }, { x: 22, y: 36.5 });
};
