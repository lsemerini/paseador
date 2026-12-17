import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX } from '../../cities/kit';
import { MODERNO, RASCACIELOS } from '../../cities/styles';
import type { BlockStyle } from '../../cities/kit';

/**
 * Caracas: El Ávila (Waraira Repano) closes the valley on the north, green and
 * huge, with the teleférico climbing from Maripérez to the Humboldt hotel's
 * round tower on the summit. At its foot, the Cota Mil promenade where
 * caraqueños walk on Sundays (brick, rows 8-9). Below: the twin towers of
 * Parque Central, mid-rise blocks, Plaza Bolívar under araguaneyes in yellow
 * bloom, an arepera, guacamayas crossing the sky at dusk and por puestos on
 * every avenue.
 */

/** Footprints (tiles), shared with render/landmarks/venezuela.ts. */
export const CARACAS = {
  avila: { w: 72, h: 8 },
  /** The two Parque Central towers (y-sorted: you walk in front of them). */
  parqueCentral: { w: 16, h: 7 },
  /** Bolívar on horseback, on his plinth (y-sorted). */
  bolivar: { w: 4, h: 2 },
  /** The teleférico's base station (Maripérez), on the Cota Mil: x, y of its door, in section tiles. */
  station: { x: 34, y: 7 },
  /** The summit station by the Humboldt (inside the backdrop), section px. */
  summitPx: { x: 52 * 16, y: 14 },
} as const;

/** Section rects for the local rule (venezuela.ts exports them area-relative). */
export const CARACAS_SPOTS = {
  /** Cota Mil promenade at the foot of the Ávila (walkable brick). */
  cotaMil: { x: 0, y: 8, w: 72, h: 2 },
  /** Maripérez station door, where the teleférico boards. */
  teleferico: { x: 34.5, y: 8.4 },
} as const;

/** Caracas mid-rise: concrete and warm tones, balconies (MODERNO with the valley's colours). */
const CARAQUENO: BlockStyle = { ...MODERNO, walls: ['bone', 'cream', 'glass', 'peach', 'gray', 'sand'] };

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 8, 'M');
  a.prop('landmark', 0, 0, { landmark: 'caracas-avila' });
  // Cota Mil promenade.
  a.fill(0, 8, 72, 2, 'k');
  a.hStreet(10);
  a.hStreet(24);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 10, 42);
  a.streets();

  const porPuesto = 'critter-caracas-porpuesto';
  a.lane(11.6, 1, { vehicles: [...CITY_TRAFFIC, porPuesto, porPuesto] });
  a.lane(25.6, -1, { vehicles: [...CITY_TRAFFIC, porPuesto, porPuesto] });
  a.lane(40.6, 1, { vehicles: [...CITY_TRAFFIC, porPuesto] });

  // Top row: towers on both sides of Parque Central.
  const t0 = a.block(cellX(0) + 2, 15, 16, 7, CARAQUENO);
  a.curbProps(t0, 'tree', [2.5, 13.5]);
  a.fill(28, 15, 16, 7, 'B');
  a.prop('upright', 28, 15, { landmark: 'caracas-parqueCentral' });
  a.prop('critter', 26.5, 23.5, { critter: 'caracas-araguaney' });
  a.prop('critter', 45.5, 23.5, { critter: 'caracas-araguaney' });
  a.prop('lamp', 36, 23.4);
  const t2 = a.block(cellX(2) + 2, 15, 16, 7, RASCACIELOS);
  a.curbProps(t2, 'tree', [2.5, 13.5]);

  // Bottom row: blocks either side of Plaza Bolívar.
  const b0 = a.block(cellX(0) + 2, 29, 16, 7, CARAQUENO);
  a.curbProps(b0, 'tree', [2.5, 13.5]);
  const b2 = a.block(cellX(2) + 2, 29, 16, 7, CARAQUENO);
  a.curbProps(b2, 'tree', [2.5, 13.5]);

  // Plaza Bolívar: brick paving in a cross, lawns under araguaneyes, the Libertador in the middle.
  a.paint(26, 27, 20, 12, (x, y) => (y === 32 || y === 33 || x === 35 || x === 36 || y === 27 || y === 38 || x === 26 || x === 45 ? 'k' : 'g'));
  a.plazas.push({ x: 26, y: 27, w: 20, h: 12 });
  a.fill(34, 32, 4, 2, 'B');
  a.prop('upright', 34, 32, { landmark: 'caracas-bolivar' });
  for (const [x, y] of [[29, 30.5], [42.5, 30.5], [29, 37.6], [42.5, 37.6]] as const) a.prop('critter', x, y, { critter: 'caracas-araguaney' });
  a.prop('bench', 31, 33.6);
  a.prop('bench', 41, 33.6);
  a.prop('pigeons', 38.5, 35.4);
  a.prop('critter', 33, 37.8, { critter: 'caracas-arepera' });

  // Cota Mil: lamps and joggers' benches, and guacamayas over the city.
  for (let x = 6; x < 70; x += 12) a.prop('lamp', x, 9.4);
  a.prop('bench', 20, 9.8);
  a.prop('bench', 50, 9.8);
  a.prop('critter', 18, 13, { critter: 'caracas-guacamaya' });
  a.prop('critter', 20, 14, { critter: 'caracas-guacamaya-azul' });
  a.prop('critter', 56, 28, { critter: 'caracas-guacamaya' });
  // Teleférico cabins riding the cable (midpoint of station -> summit; the motion is set in the art file).
  // (A cabin hangs half a tile under the cable.)
  const mid = { x: (CARACAS.station.x + 0.5 + CARACAS.summitPx.x / 16) / 2, y: (CARACAS.station.y - 0.5 + CARACAS.summitPx.y / 16) / 2 + 0.5 };
  a.prop('critter', mid.x, mid.y, { critter: 'caracas-cabina-sube' });
  a.prop('critter', mid.x + 0.01, mid.y, { critter: 'caracas-cabina-baja' });

  return a.build({ x: 35.5, y: 9 }, { x: 44.4, y: 9.4 });
};
