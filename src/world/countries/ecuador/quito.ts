import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX, type BlockStyle } from '../../cities/kit';

/**
 * Quito: the winged Virgen del Panecillo over her hill, Pichincha on the left
 * and Cotopaxi's snow cone far away; the hill's garden climbs to a mirador by
 * a brick escalinata (the Ecuador local rule); San Francisco's twin white
 * towers over its pigeon plaza, the Basílica del Voto Nacional's grey gothic
 * spires, white houses with blue and green wooden balconies under red clay
 * roofs, the Trolebús, and La Ronda's lamps and stalls along the bottom.
 */

/** White colonial houses, red clay roofs, painted wooden balconies (render/landmarks/ecuador.ts). */
export const EC_COLONIAL: BlockStyle = {
  style: 'ecuador-colonial',
  walls: ['white', 'white', 'bone', 'cream', 'white', 'celeste'],
  mix: { casa: 0.55, ph: 0.25, edificio: 0.15, shop: 0.15 },
  floors: { casa: [2, 3], ph: [2, 3], edificio: [3, 4] },
  edificioW: [3, 4],
  shops: ['kiosco', 'panaderia', 'cafe', 'verduleria'],
};

/** Footprints (tiles) of Quito's art. */
export const QUITO_ART = {
  backdrop: { w: 72, h: 8 },
  sanfrancisco: { w: 14, h: 6 },
  basilica: { w: 12, h: 6 },
  escalinata: { w: 4, h: 10 },
  /** The Virgin on her plinth at the top of the escalinata (an upright: she towers over the hill). */
  virgen: { w: 4, h: 2 },
} as const;

/** Section-local spots of the Panecillo rule (ecuador.ts shifts them into the country). */
export const QUITO_SPOTS = {
  /** The brick escalinata up the Panecillo's garden. */
  stairs: { x: 34, y: 11, w: 4, h: 10 },
  /** The mirador at its top, at the Virgin's feet. */
  mirador: { x: 26, y: 8, w: 20, h: 3 },
} as const;

/** Texture key of the Trolebús (art/sprites/ecuador.ts registers critter 'quito-trole'). */
const TROLE = 'critter-quito-trole';

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 8, 'M');
  a.prop('landmark', 0, 0, { landmark: 'quito-backdrop' });
  a.hStreet(8, 0, 26);
  a.hStreet(8, 46, 72);
  a.hStreet(21);
  a.hStreet(34);
  for (const x of [0, 69]) a.vStreet(x, 8, 37);
  for (const x of [23, 46]) a.vStreet(x, 8, 37);
  a.streets();
  // La Ronda along the bottom: a brick lane with lamps and stalls.
  a.paint(0, 37, 72, 5, (x, y) => (y === 39 && x % 23 > 2 ? 'k' : '.'));
  a.plazas.push({ x: 0, y: 37, w: 72, h: 5 });

  a.lane(9.6, 1, { vehicles: CITY_TRAFFIC }, 0, 26);
  a.lane(9.6, -1, { vehicles: CITY_TRAFFIC }, 46, 72);
  a.lane(22.6, -1, { vehicles: [...CITY_TRAFFIC, TROLE] });
  a.lane(35.6, 1, { vehicles: [...CITY_TRAFFIC, TROLE] });

  // The Panecillo's foot: garden, the escalinata, the mirador under the Virgin.
  a.paint(26, 8, 20, 13, (x, y) => (y <= 10 ? 'k' : (x * 7 + y * 5) % 9 === 0 ? 'f' : 'g'));
  a.fill(QUITO_SPOTS.stairs.x, QUITO_SPOTS.stairs.y, QUITO_SPOTS.stairs.w, QUITO_SPOTS.stairs.h, 'k');
  a.prop('landmark', QUITO_SPOTS.stairs.x, QUITO_SPOTS.stairs.y, { landmark: 'quito-escalinata' });
  a.fill(34, 8, QUITO_ART.virgen.w, QUITO_ART.virgen.h, 'B');
  a.prop('upright', 34, 8, { landmark: 'quito-virgen' });
  a.plazas.push({ x: 26, y: 8, w: 20, h: 13 });
  for (const [x, y] of [[28, 13], [43.5, 13.5], [29.5, 18], [42, 18.4], [31, 15.6], [40.5, 15.2]] as const) a.prop('tree', x, y);
  for (const x of [33.2, 38.8]) a.prop('lamp', x, 12.6), a.prop('lamp', x, 17.6);
  a.prop('bench', 29, 10.6);
  a.prop('bench', 43, 10.6);
  a.prop('lamp', 32.5, 9.4);
  a.prop('lamp', 39.5, 9.4);
  for (const [x, y] of [[30, 12], [42, 16], [36, 9]] as const) a.prop('critter', x, y, { critter: 'quito-colibri' });

  // Houses.
  for (const i of [0, 2]) {
    const b = a.block(cellX(i) + 2, 13, 16, 6, EC_COLONIAL);
    a.curbProps(b, 'tree', [1.5, 12.5]);
  }
  const b0 = a.block(cellX(0) + 2, 26, 16, 6, EC_COLONIAL);
  a.curbProps(b0, 'tree', [1.5, 12.5]);

  // Plaza de San Francisco: stone atrium, pigeons, the twin white towers.
  a.fill(26, 24, 20, 10, '.');
  a.fill(29, 24, QUITO_ART.sanfrancisco.w, QUITO_ART.sanfrancisco.h, 'B');
  a.prop('upright', 29, 24, { landmark: 'quito-sanfrancisco' });
  a.plazas.push({ x: 26, y: 24, w: 20, h: 10 });
  for (const x of [30, 36, 41]) a.prop('pigeons', x, 32.2);
  a.prop('bench', 27.5, 31.5);
  a.prop('bench', 44.5, 31.5);

  // Basílica del Voto Nacional on its own little plaza.
  a.fill(49, 24, 20, 10, '.');
  a.fill(53, 24, QUITO_ART.basilica.w, QUITO_ART.basilica.h, 'B');
  a.prop('upright', 53, 24, { landmark: 'quito-basilica' });
  a.plazas.push({ x: 49, y: 24, w: 20, h: 10 });
  a.prop('tree', 50.5, 26.5);
  a.prop('tree', 67.5, 26.5);
  a.prop('pigeons', 59, 32.4);

  // La Ronda.
  for (let x = 6; x < 70; x += 12) a.prop('lamp', x, 37.6);
  for (const x of [11, 30, 47, 63]) a.prop('stall', x, 40.6);
  for (const x of [21, 55]) a.prop('bench', x, 40.3);

  return a.build({ x: 36, y: 32.5 }, { x: 44.4, y: 33.4 });
};
