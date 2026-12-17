import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX, type BlockStyle } from '../../cities/kit';
import { MODERNO } from '../../cities/styles';

/**
 * Maracaibo: the colourful casas of Calle Carabobo, the Basílica de la
 * Chinita on its plaza, gaita players in the park, the lakeside avenue and
 * the Vereda del Lago promenade; then Lake Maracaibo with lanchas, far-off
 * oil derricks, the Catatumbo storm flickering on the horizon, and the long
 * Puente General Rafael Urdaneta on its A-shaped pylons across the water.
 */

/** Footprints (tiles), shared with render/landmarks/venezuela.ts. */
export const MARACAIBO = {
  /** The bridge over the lake (baked over the water rows). */
  puente: { w: 72, h: 11 },
  /** Basílica de Nuestra Señora de Chiquinquirá (y-sorted). */
  chinita: { w: 16, h: 6 },
} as const;

/** Calle Carabobo: one- and two-storey colonial houses painted every bright colour. */
export const CARABOBO: BlockStyle = {
  style: 'maracaibo-carabobo',
  walls: ['yellow', 'celeste', 'rose', 'green', 'orange', 'lilac', 'red', 'blue', 'peach'],
  mix: { casa: 0.8, ph: 0.15, edificio: 0, shop: 0.12 },
  floors: { casa: [2, 3], ph: [2, 3], edificio: [3, 3] },
  shops: ['kiosco', 'panaderia', 'cafe', 'verduleria'],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.hStreet(0);
  a.hStreet(13);
  a.hStreet(26); // Avenida El Milagro, along the lake
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 0, 29);
  a.streets();
  // Vereda del Lago and the lake.
  a.fill(0, 29, 72, 2, 'k');
  a.fill(0, 31, 72, 11, 'W');
  a.water('lake', 0, 31, 72, 11);

  a.lane(1.6, 1, { vehicles: [...CITY_TRAFFIC, 'critter-caracas-porpuesto'] });
  a.lane(14.6, -1, { vehicles: CITY_TRAFFIC });
  a.lane(27.6, 1, { vehicles: [...CITY_TRAFFIC, 'critter-caracas-porpuesto'] });

  // Row 1: Calle Carabobo | the Basílica | Calle Carabobo.
  const r0 = a.block(cellX(0) + 2, 7, 16, 4, CARABOBO);
  a.curbProps(r0, 'palm', [2.5, 13.5]);
  a.fill(28, 5, 16, 6, 'B');
  a.prop('upright', 28, 5, { landmark: 'maracaibo-chinita' });
  a.prop('palm', 26.5, 12.4);
  a.prop('palm', 45.5, 12.4);
  const r2 = a.block(cellX(2) + 2, 7, 16, 4, CARABOBO);
  a.curbProps(r2, 'palm', [2.5, 13.5]);

  // Row 2: Carabobo | a park with the gaiteros | newer flats.
  const s0 = a.block(cellX(0) + 2, 20, 16, 4, CARABOBO);
  a.curbProps(s0, 'palm', [2.5, 13.5]);
  a.paint(26, 16, 20, 10, (x, y) => (y === 21 || x === 35 || x === 36 ? 'k' : (x * 5 + y * 3) % 11 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 26, y: 16, w: 20, h: 10 });
  for (const [x, y] of [[28, 18], [44, 18], [28, 25.4], [44, 25.4]] as const) a.prop('palm', x, y);
  a.prop('critter', 31, 20.6, { critter: 'maracaibo-gaita' });
  a.prop('bench', 40.5, 20.6);
  a.prop('pigeons', 39, 24);
  a.prop('stall', 32, 25.4);
  const s2 = a.block(cellX(2) + 2, 18, 16, 6, { ...MODERNO, walls: ['bone', 'cream', 'celeste', 'peach', 'glass'] });
  a.curbProps(s2, 'tree', [2.5, 13.5]);

  // Vereda del Lago.
  a.plazas.push({ x: 0, y: 29, w: 72, h: 2 });
  for (let x = 4; x < 72; x += 10) a.prop('lamp', x, 29.4);
  for (const x of [9, 29, 49, 63]) a.prop('bench', x, 30.6);
  for (const x of [14, 39, 57]) a.prop('palm', x, 30.4);

  // The lake: the bridge, lanchas and fishermen, derricks far out, the Catatumbo on the horizon.
  a.prop('landmark', 0, 31, { landmark: 'maracaibo-puente' });
  a.prop('critter', 20, 33.4, { critter: 'maracaibo-lancha' });
  a.prop('critter', 50, 34.2, { critter: 'maracaibo-pesca' });
  a.prop('critter', 34, 40.4, { critter: 'maracaibo-lancha' });
  a.prop('critter', 9, 40.6, { critter: 'maracaibo-pesca' });
  for (const [x, y] of [[60, 39.6], [66, 40.4], [56, 41.2]] as const) a.prop('critter', x, y, { critter: 'maracaibo-torre' });
  a.prop('critter', 64, 33.6, { critter: 'maracaibo-catatumbo' });

  return a.build({ x: 35.5, y: 29.6 }, { x: 22.4, y: 29.6 });
};
