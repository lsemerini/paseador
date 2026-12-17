import type { AreaGenerator } from '../areaGen';
import { generate as montevideo } from '../cities/montevideo';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../cities/kit';
import { COLONIAL, PRAIA, RAMBLA } from '../cities/styles';
import { compose, sections } from './compose';
import { critter, overlay, solidLandmark, solidUpright } from './conoSur';

/**
 * Uruguay, one coast along the Río de la Plata, west to east:
 *
 *   Colonia del Sacramento | Montevideo (the old city map) | Punta del Este
 *
 * The three share Montevideo's lines: streets on rows 0-2, 13-15 and 26-28
 * (vertical streets on every section edge, rows 0-28), the rambla promenade on
 * rows 29-31, sand from row 32, the river from row 34. Colonia's river stays
 * brown; at Punta del Este it meets the blue Atlantic.
 */
export const size = sections(3, 1);

/** Footprints (tiles) shared with render/landmarks/uruguay.ts. */
export const UY = {
  faro: { w: 12, h: 8 },
  porton: { w: 8, h: 5 },
  muralla: { w: 72, h: 1 },
  calleH: { w: 72, h: 3 },
  calleV: { w: 3, h: 29 },
  suspiros: { w: 3, h: 13 },
  mano: { w: 14, h: 3 },
  mar: { w: 72, h: 10 },
  puerto: { w: 20, h: 7 },
} as const;

/** Punta del Este: first water row at section column x (the beach widens east of Montevideo). */
export const puntaShore = (x: number): number => (x >= 52 ? 35 : Math.min(38, 34 + Math.floor(x / 3)));

/** Colonia: low Portuguese houses under red tiles, ochre and rose walls. */
const COLONIA: BlockStyle = {
  style: 'salteno',
  walls: ['ochre', 'rose', 'white', 'cream', 'terra', 'celeste', 'yellow'],
  mix: { casa: 0.7, ph: 0.2, edificio: 0, shop: 0 },
  floors: { casa: [2, 3], ph: [3, 3], edificio: [3, 3] },
  shops: ['cafe', 'kiosco', 'panaderia'],
};

/** Shared grid: streets as Montevideo's, coast rows from 29. */
function grid(a: AreaBuilder): void {
  a.hStreet(0);
  a.hStreet(13);
  a.hStreet(26);
  for (const x of [0, 23, 69]) a.vStreet(x, 0, 29);
}

/** Colonia del Sacramento: the lighthouse on the convent ruins, cobbles, Calle de los Suspiros, old cars. */
const colonia: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 32, 72, 2, 's');
  a.fill(0, 34, 72, 8, 'W');
  a.water('plata', 0, 34, 72, 8);
  grid(a);
  a.streets();
  // The barrio histórico: cobbles everywhere (painted over the streets), no car lanes but one.
  for (const y of [0, 13, 26]) overlay(a, 'coloniaCalleH', 0, y);
  for (const x of [0, 23, 69]) overlay(a, 'coloniaCalleV', x, 0);
  a.lane(27.6, 1, { vehicles: ['car-1', 'car-3'] });

  // Row A: houses | the Faro on the ruins of the Convento de San Francisco | Calle de los Suspiros and houses.
  const a0 = a.block(5, 6, 16, 5, COLONIA);
  a.curbProps(a0, 'tree');
  a.paint(26, 3, 20, 10, (x, y) => (x === 35 || x === 36 ? 'p' : (x * 5 + y * 3) % 11 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 26, y: 3, w: 20, h: 10 });
  solidUpright(a, 'faroColonia', 30, 4, UY.faro.w, UY.faro.h);
  for (const [x, y] of [[27.5, 5], [44, 5], [27.5, 12], [44.5, 12]] as const) a.prop('tree', x, y);
  a.prop('bench', 33, 12.4);
  a.prop('bench', 39, 12.4);
  // Calle de los Suspiros: a pedestrian cobbled lane down the middle of the east cell.
  overlay(a, 'coloniaSuspiros', 47, 0);
  const a2 = a.block(51, 6, 16, 5, COLONIA);
  a.curbProps(a2, 'tree');

  // Row B: Plaza Mayor 25 de Mayo (sycamores, old cars) | houses | houses.
  a.fill(3, 16, 18, 10, 'g');
  a.paint(3, 16, 18, 10, (x, y) => (x === 11 || x === 12 || y === 20 ? 'p' : (x * 5 + y * 3) % 11 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 3, y: 16, w: 18, h: 10 });
  solidLandmark(a, 'portonCampo', 3, 16, UY.porton.w, UY.porton.h);
  for (const [x, y] of [[16, 18], [19.5, 18.6], [5.5, 23.5], [17, 24], [9, 24.3]] as const) a.prop('tree', x, y);
  a.prop('bench', 14.5, 21.8);
  a.prop('neighborMate', 7.5, 21.9);
  a.prop('pigeons', 13, 24.6);
  const b1 = a.block(28, 19, 16, 5, COLONIA);
  a.curbProps(b1, 'tree');
  const b2 = a.block(51, 18, 16, 6, COLONIAL);
  a.curbProps(b2, 'tree');
  // The old cars, parked on the cobbles where they have been for decades.
  critter(a, 'autoAntiguo', 8, 12.6);
  critter(a, 'autoAntiguo2', 40, 25.5);
  critter(a, 'autoAntiguo3', 60, 12.4);
  critter(a, 'autoAntiguo', 23.5, 21);

  // The river front: promenade, the old sea wall, the beach, sailboats.
  a.plazas.push({ x: 0, y: 29, w: 72, h: 5 });
  overlay(a, 'coloniaMuralla', 0, 31);
  for (let x = 5; x < 70; x += 11) {
    a.prop('lamp', x, 29.4);
    a.prop('bench', x + 5, 30.2);
  }
  a.prop('neighborMate', 30.5, 30.4);
  a.prop('neighborMate', 61.5, 30.4);
  for (const [x, y] of [[12, 37], [34, 39.5], [55, 36.5]] as const) a.prop('sailboat', x, y);

  return a.build({ x: 36.5, y: 14 }, { x: 34.5, y: 13.6 });
};

/** Punta del Este: La Mano on Playa Brava, white towers, the yacht port with its sea lions. */
const punta: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  for (let x = 0; x < 72; x++) {
    const shore = puntaShore(x);
    a.fill(x, 32, 1, shore - 32, x >= 52 ? '.' : 's');
    a.fill(x, shore, 1, 42 - shore, 'W');
  }
  // Playa Brava and the port face the open Atlantic.
  a.water('sea', 0, 32, 72, 10);
  grid(a);
  a.vStreet(46, 0, 29);
  a.streets();
  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(2.1, 1, traffic);
  a.lane(14.6, -1, traffic);
  a.lane(27.6, 1, traffic);

  // Row A: towers | Avenida Gorlero's plaza with pines | towers.
  const a0 = a.block(5, 3, 16, 8, RAMBLA);
  a.curbProps(a0, 'palm');
  const a1 = a.block(28, 4, 16, 7, PRAIA);
  a.curbProps(a1, 'palm');
  const a2 = a.block(51, 3, 16, 8, RAMBLA);
  a.curbProps(a2, 'palm');
  // Row B: towers | a plaza of pines (the green of the peninsula) | towers.
  const b0 = a.block(5, 17, 16, 7, PRAIA);
  a.curbProps(b0, 'palm');
  a.paint(26, 16, 20, 10, (x, y) => (y === 20 || x === 35 || x === 36 ? 'p' : (x * 7 + y * 3) % 13 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 26, y: 16, w: 20, h: 10 });
  for (const [x, y] of [[27.5, 17.5], [31, 19], [41, 18], [44.5, 17.6], [28, 25], [33, 24.4], [39.5, 24.6], [44, 25]] as const) a.prop('tree', x, y);
  a.prop('bench', 32.5, 22);
  a.prop('neighborMate', 39.5, 22.2);
  const b2 = a.block(51, 17, 16, 7, RAMBLA);
  a.curbProps(b2, 'palm');

  // La Rambla, as in Montevideo, then Playa Brava: La Mano coming out of the sand.
  a.plazas.push({ x: 0, y: 29, w: 72, h: 9 });
  a.landmark('rambla', 0, 31);
  for (let x = 4; x < 70; x += 9) {
    a.prop('lamp', x, 29.4);
    if (x < 50) a.prop('palm', x + 4.5, 29.6);
  }
  solidUpright(a, 'laMano', 26, 34, UY.mano.w, UY.mano.h);
  overlay(a, 'puntaMar', 0, 32);
  for (const [x, y, k] of [[9, 35.2, 'sombrilla'], [15, 36.4, 'sombrilla2'], [20, 35.6, 'sombrilla'], [44, 36.6, 'sombrilla2'], [48.5, 35.3, 'sombrilla']] as const) critter(a, k, x, y);
  // The yacht port (Puerto de Punta del Este): the quay, the boats, the sea lions waiting for the fishermen.
  overlay(a, 'puntaPuerto', 52, 35);
  for (const [x, y] of [[56, 38.5], [62, 40.2], [67, 38.3], [58.5, 41.6]] as const) critter(a, 'yate', x, y);
  critter(a, 'loboPuerto', 55, 34.5);
  critter(a, 'loboPuerto', 66.5, 34.6);
  a.prop('neighborMate', 60.5, 33.2);
  a.prop('bench', 63.5, 32.6);

  return a.build({ x: 36.5, y: 14 }, { x: 34.5, y: 13.6 });
};

export const generate: AreaGenerator = (seed) =>
  compose(seed, [[{ gen: colonia }, { gen: montevideo, district: 'montevideo', seed: 9200 }, { gen: punta }]], [1, 0]);
