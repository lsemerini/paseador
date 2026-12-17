import type { AreaGenerator } from '../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../cities/kit';
import { COLONIAL, LADRILLO } from '../cities/styles';
import type { TileRect } from '../types';
import { compose, sections, type Section } from './compose';
import { BLANCO, critter, GALERIA, overlay, solidLandmark, solidUpright } from './conoSur';

/**
 * Bolivia: La Paz | Sucre | Santa Cruz, side by side (home: La Paz, El Alto's airport).
 *
 *   La Paz      the Illimani on the horizon; El Alto on the rim (rows 7-15);
 *               the laderas, a steep solid slope of brick houses (rows 16-25)
 *               crossed only by a zigzag road (x 56-68) and by Mi Teleférico's
 *               red line, station to station; the city in the hollow below.
 *   Sucre       la Ciudad Blanca: the Catedral and the Casa de la Libertad on
 *               Plaza 25 de Mayo, white houses, red tiles, the cerros behind.
 *   Santa Cruz  the brick Catedral on Plaza 24 de Septiembre, tajibos in bloom,
 *               palms, houses with shady galleries.
 *
 * Links: La Paz's city meets Sucre on rows 26-41 (La Paz x 69-71 | Sucre x 0-2:
 * the rim does NOT reach the right edge, so the rim is only reached by the
 * zigzag or the cable); Sucre and Santa Cruz meet on rows 5-41.
 */
export const size = sections(3, 1);

/** Footprints (tiles), shared with render/landmarks/bolivia.ts. */
export const BO_SIZE = {
  illimani: { w: 72, h: 7 },
  laderas: { w: 72, h: 10 },
  estacion: { w: 6, h: 5 },
  cerrosSucre: { w: 72, h: 5 },
  catedralSucre: { w: 20, h: 8 },
  catedralSantaCruz: { w: 20, h: 10 },
} as const;

/** La Paz: the slope's rows, and the zigzag road's walkable rects (section tiles). */
export const LADERA = { y0: 16, y1: 26 } as const;
export const ZIGZAG: readonly TileRect[] = [
  { x: 56, y: 16, w: 13, h: 2 },
  { x: 56, y: 18, w: 2, h: 2 },
  { x: 56, y: 20, w: 13, h: 2 },
  { x: 67, y: 22, w: 2, h: 2 },
  { x: 56, y: 24, w: 13, h: 2 },
];

/** The two stations (section tiles = La Paz is the first section, so area tiles too). */
const TOP_STATION = { x: 50, y: 10 };
const BOTTOM_STATION = { x: 31, y: 30 };

/**
 * Mi Teleférico (Línea Roja): station platforms in area tiles (walkable ground
 * right in front of each station). The Bolivian local rule rides from one to the other.
 */
export const TELEFERICO: { top: TileRect; bottom: TileRect } = {
  top: { x: TOP_STATION.x, y: TOP_STATION.y + 5, w: 6, h: 1 },
  bottom: { x: BOTTOM_STATION.x, y: BOTTOM_STATION.y + 5, w: 6, h: 1 },
};

/** The cable, in section px: from the top station's roof to the bottom one's (art/sprites/bolivia.ts rides it). */
export const CABLE = {
  x0: (TOP_STATION.x + 3) * 16, y0: (TOP_STATION.y + 1) * 16,
  x1: (BOTTOM_STATION.x + 3) * 16, y1: (BOTTOM_STATION.y + 1) * 16,
} as const;

/** Santa Cruz: two storeys under the gallery roofs. */
const CRUCENO: BlockStyle = { ...GALERIA, floors: { casa: [2, 2], ph: [2, 2], edificio: [2, 3] } };

const PACENO: BlockStyle = { ...LADRILLO, floors: { casa: [2, 3], ph: [2, 3], edificio: [3, 4] } };

function trees(a: AreaBuilder, block: ReturnType<AreaBuilder['block']>, name: string | null, offsets = [1.5, 8, 14.5]): void {
  const y = block.y + block.h + 2.6;
  for (const off of offsets) {
    const x = block.x + off;
    if (off >= block.w) continue;
    if (name) critter(a, name, x, y);
    else a.prop('palm', x, y);
  }
  a.prop('lamp', block.x - 1.5, block.y + block.h + 1.6);
}

const laPaz: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 7, 'M');
  solidLandmark(a, 'illimani', 0, 0, BO_SIZE.illimani.w, BO_SIZE.illimani.h, 'M');
  // El Alto, on the rim.
  a.hStreet(7, 0, 69);
  for (const x of [0, 23, 46]) a.vStreet(x, 7, 16);
  // The hollow.
  a.hStreet(26);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 26, 42);
  a.streets();
  // The rim stops short of the right edge (the cerro), and the laderas fall below it.
  a.fill(69, 7, 3, 19, 'M');
  a.fill(0, LADERA.y0, 72, LADERA.y1 - LADERA.y0, 'M');
  for (const r of ZIGZAG) a.fill(r.x, r.y, r.w, r.h, '#');
  overlay(a, 'laderas', 0, LADERA.y0);
  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(8.6, 1, traffic, 0, 69);
  a.lane(27.6, -1, traffic);
  a.lane(40.6, 1, traffic);

  for (const x of [4, 27]) {
    a.block(x, 10, 16, 5, PACENO);
    a.prop('lamp', x - 1.5, 15.4);
  }
  solidLandmark(a, 'estacionAlto', TOP_STATION.x, TOP_STATION.y, BO_SIZE.estacion.w, BO_SIZE.estacion.h);
  a.block(57, 10, 11, 5, PACENO);
  a.prop('busStop', 21.4, 15.4);

  // The city below: brick and colonial blocks, the bottom station on its plaza.
  const c0 = a.block(4, 30, 16, 6, COLONIAL);
  trees(a, c0, null, [1.5, 14.5]);
  const c2 = a.block(50, 30, 16, 6, PACENO);
  trees(a, c2, null, [1.5, 14.5]);
  a.paint(26, 29, 20, 10, (x, y) => (y >= 35 ? 'k' : (x + y) % 9 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 26, y: 29, w: 20, h: 10 });
  solidLandmark(a, 'estacionBajo', BOTTOM_STATION.x, BOTTOM_STATION.y, BO_SIZE.estacion.w, BO_SIZE.estacion.h);
  a.prop('tree', 27.5, 33);
  a.prop('tree', 44, 33);
  a.prop('bench', 28.5, 37.6);
  a.prop('bench', 41.5, 37.6);
  a.prop('pigeons', 39, 36.4);
  for (const x of [31.5, 35, 38.5]) a.prop('stall', x, 38.2);
  // Three red cabins on the cable, out of step.
  const mx = (CABLE.x0 + CABLE.x1) / 32;
  const my = (CABLE.y0 + CABLE.y1) / 32 + 13 / 16;
  for (const k of [0, 1, 2]) critter(a, 'teleferico', mx + k * 0.07, my + k * 0.07);
  return a.build({ x: 24.5, y: 12 }, { x: 22, y: 15.5 });
};

const sucre: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  solidLandmark(a, 'cerrosSucre', 0, 0, BO_SIZE.cerrosSucre.w, BO_SIZE.cerrosSucre.h, 'M');
  a.hStreet(5);
  a.hStreet(26);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 5, 42);
  a.streets();
  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(6.6, 1, traffic);
  a.lane(27.6, -1, traffic);
  a.lane(40.6, 1, traffic);
  for (const x of [4, 50]) {
    trees(a, a.block(x, 9, 16, 6, BLANCO), null, []);
    a.block(x, 18, 16, 6, BLANCO);
    for (const off of [1.5, 14.5]) a.prop('tree', x + off, 25.6);
  }
  // Plaza 25 de Mayo, the Catedral and the Casa de la Libertad along its top.
  solidUpright(a, 'catedralSucre', 26, 8, BO_SIZE.catedralSucre.w, BO_SIZE.catedralSucre.h);
  a.paint(26, 16, 20, 10, (x, y) => (x === 35 || x === 36 || y === 20 || y === 25 || x === 26 || x === 45 ? 'k' : (x * 3 + y * 5) % 11 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 26, y: 16, w: 20, h: 10 });
  for (const [x, y] of [[28, 18.5], [43.5, 18.5], [28, 24.6], [43.5, 24.6], [31.5, 22.5], [40, 22.5]] as const) a.prop('tree', x, y);
  a.prop('bench', 30, 20.6);
  a.prop('bench', 41.5, 20.6);
  a.prop('pigeons', 33, 24.5);
  a.prop('pigeons', 39, 18.2);
  for (const x of [4, 27, 50]) {
    const b = a.block(x, 30, 16, 6, x === 27 ? COLONIAL : BLANCO);
    trees(a, b, 'tajiboRosa', [1.5, 14.5]);
  }
  return a.build({ x: 24.5, y: 20 }, { x: 22, y: 21 });
};

const santaCruz: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.hStreet(0);
  a.hStreet(13, 0, 26);
  a.hStreet(13, 46, 72);
  a.hStreet(26);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 0, 42);
  a.streets();
  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(1.6, 1, traffic);
  a.lane(14.6, -1, traffic, 0, 23);
  a.lane(27.6, 1, traffic);
  a.lane(40.6, -1, traffic);
  for (const x of [4, 50]) {
    trees(a, a.block(x, 5, 16, 5, CRUCENO), 'tajibo', [1.5, 14.5]);
    trees(a, a.block(x, 17, 16, 5, CRUCENO), x === 4 ? 'tajiboRosa' : null, [1.5, 8, 14.5]);
  }
  // Plaza 24 de Septiembre and the Catedral (basílica menor de San Lorenzo).
  a.paint(26, 3, 20, 23, (x, y) => (x === 35 || x === 36 || y === 20 || y < 5 ? 'k' : (x * 5 + y * 7) % 13 === 0 ? 'f' : 'g'));
  solidUpright(a, 'catedralSantaCruz', 26, 5, BO_SIZE.catedralSantaCruz.w, BO_SIZE.catedralSantaCruz.h);
  a.plazas.push({ x: 26, y: 15, w: 20, h: 11 });
  for (const [x, y] of [[28, 17], [43.5, 17], [28, 24], [43.5, 24]] as const) critter(a, 'tajibo', x, y);
  for (const [x, y] of [[32, 18], [39.5, 18], [32, 23.5], [39.5, 23.5]] as const) a.prop('palm', x, y);
  a.prop('bench', 30, 19.6);
  a.prop('bench', 42, 19.6);
  a.prop('bench', 30, 25.4);
  a.prop('bench', 42, 25.4);
  a.prop('pigeons', 34, 21);
  a.prop('coco', 44, 20.5);
  for (const x of [4, 27, 50]) {
    const b = a.block(x, 30, 16, 5, CRUCENO);
    trees(a, b, x === 27 ? 'tajibo' : null);
  }
  return a.build({ x: 24.5, y: 20 }, { x: 22, y: 21 });
};

const sec = (gen: AreaGenerator, salt: number): Section => ({ gen, salt });

export const generate: AreaGenerator = (seed) => compose(seed, [[sec(laPaz, 1), sec(sucre, 2), sec(santaCruz, 3)]]);
