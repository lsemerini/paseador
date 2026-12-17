import { AreaBuilder, CITY_TRAFFIC, VEHICLES } from '../cities/kit';
import { COLONIAL as COLONIAL_UY, RAMBLA } from '../cities/styles';
import type { BlockStyle } from '../cities/kit';
import type { Section } from './compose';
import { SALTENO, critter, overlay, solidLandmark, solidUpright, walkUpright } from './conoSur';

/**
 * Argentina's north and centre: Salta, Córdoba, Mendoza, Rosario (see
 * argentina.ts for where they sit and the links between them). Each is a
 * 72 x 42 section; render/landmarks/argentina.ts paints the landmarks.
 */

/** Landmark footprints in tiles (render/landmarks/argentina.ts paints them). */
export const AR_NORTE = {
  /** Cerro San Bernardo behind Salta, with its teleférico (backdrop). */
  saltaCerro: { w: 72, h: 8 },
  /** Cabildo de Salta: the long white arcade and its bell tower. */
  saltaCabildo: { w: 20, h: 6 },
  /** Catedral de Salta: pink and cream, twin towers. */
  saltaCatedral: { w: 16, h: 7 },
  /** Plaza 9 de Julio's garden (overlay on walkable ground). */
  saltaPlaza: { w: 20, h: 9 },
  /** La Cañada: the stone-walled canal crossing Córdoba top to bottom (overlay on its water and bridges). */
  canada: { w: 8, h: 42 },
  /** Catedral de Córdoba: twin towers, the dome, the arcaded Cabildo beside. */
  cordobaCatedral: { w: 18, h: 8 },
  /** Plaza San Martín with the general on horseback (overlay). */
  cordobaPlaza: { w: 20, h: 10 },
  /** The cordillera and Aconcagua, with the Ruta 40 notch at columns 46-48. */
  mendozaAndes: { w: 72, h: 7 },
  /** Portones del Parque San Martín (split: you walk through the gates, behind the pillars). */
  portones: { w: 18, h: 5 },
  /** The park's lake (overlay on its water). */
  mendozaLago: { w: 12, h: 4 },
  /** Vineyard rows and a bodega (overlay). */
  vinedos: { w: 20, h: 12 },
  /** Mendoza's acequias along the curbs (overlay, whole section). */
  acequias: { w: 72, h: 42 },
  /** The Paraná: brown water, the islands and the Rosario-Victoria bridge (backdrop). */
  parana: { w: 72, h: 9 },
  /** Monumento Nacional a la Bandera: tower, propylaeum, Patio Cívico. */
  monumento: { w: 36, h: 7 },
  /** The painted silos on the costanera (Museo MACRO). */
  silos: { w: 20, h: 9 },
  /** A bodega among the vines. */
  bodega: { w: 9, h: 4 },
  /** Green road signs at the links between cities ("cartel"): 2 x 2 overlays. */
  cartel: { w: 2, h: 2 },
} as const;

/** Road signs at the links (the local rule's 'ruta' markers): name -> text. */
export const AR_CARTELES = {
  'cartel-salta-cordoba': 'CÓRDOBA 870 KM',
  'cartel-salta-mendoza': 'RUTA 40 · MENDOZA 1250 KM',
  'cartel-cordoba-salta': 'SALTA 870 KM',
  'cartel-mendoza-salta': 'RUTA 40 · SALTA 1250 KM',
  'cartel-mendoza-rosario': 'ROSARIO 870 KM',
  'cartel-rosario-mendoza': 'MENDOZA 870 KM',
  'cartel-rosario-mdp': 'MAR DEL PLATA 720 KM',
} as const;

const traffic = { vehicles: CITY_TRAFFIC };

/** Argentine shop signs only (almacén, panadería, bar): no ferias or botillerías here. */
const SHOPS: BlockStyle['shops'] = ['kiosco', 'panaderia', 'cafe'];
const COLONIAL: BlockStyle = { ...COLONIAL_UY, shops: SHOPS };
/** Mid-rise of the city centres: white and cream slabs with balconies. */
const MODERNO: BlockStyle = { ...RAMBLA, walls: ['bone', 'cream', 'white', 'gray', 'celeste', 'sand'], shops: SHOPS };

/** Lamps and a row of trees along the vereda below a block, clear of the doors. */
function curb(a: AreaBuilder, b: ReturnType<AreaBuilder['block']>, tree: 'tree' | 'jacaranda' | 'palm' = 'tree', dy = 1.75): void {
  const doors = b.buildings.map((d) => d.x + d.door + 0.5);
  for (let x = b.x + 1.5; x < b.x + b.w; x += 3.5) {
    const tx = doors.some((d) => Math.abs(d - x) < 0.9) ? x + 1 : x;
    if (tx < b.x + b.w && !doors.some((d) => Math.abs(d - tx) < 0.9)) a.prop(tree, tx, b.y + b.h + dy);
  }
  a.prop('lamp', b.x - 1.5, b.y + b.h + 1.6);
}

// --- Salta ------------------------------------------------------------------------------

function genSalta(seed: number) {
  const a = new AreaBuilder(seed);
  solidLandmark(a, 'saltaCerro', 0, 0, 72, 8, 'M');
  a.hStreet(8);
  a.hStreet(26);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 8, 42);
  a.streets();
  a.lane(9.6, 1, traffic);
  a.lane(27.6, -1, traffic);
  a.lane(40.6, 1, traffic);

  // West: colonial salteño blocks, orange trees on the veredas.
  const b0 = a.block(5, 11, 16, 6, SALTENO);
  curb(a, b0);
  const b1 = a.block(5, 19, 16, 6, SALTENO);
  curb(a, b1);
  // Cabildo on the plaza, the plaza in front of it.
  solidUpright(a, 'saltaCabildo', 26, 11, 20, 6);
  a.paint(26, 17, 20, 9, (x, y) => (y === 21 || x === 35 || x === 36 ? 'p' : (x * 5 + y * 3) % 11 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 26, y: 17, w: 20, h: 9 });
  overlay(a, 'saltaPlaza', 26, 17);
  for (const [x, y] of [[27.5, 18.6], [44.5, 18.6], [27.5, 25.4], [44.5, 25.4]] as const) a.prop('palm', x, y);
  for (const [x, y] of [[31, 19.2], [41, 19.2], [31, 24.4], [41, 24.4]] as const) critter(a, 'ar-lapacho', x, y);
  a.prop('bench', 30, 21.6);
  a.prop('bench', 42, 21.6);
  a.prop('pigeons', 38, 23.2);
  critter(a, 'ar-naranjo', 33.5, 25.6);
  critter(a, 'ar-estudiante', 30.5, 22);
  // Catedral across, a block behind it.
  solidUpright(a, 'saltaCatedral', 51, 11, 16, 7);
  a.prop('tree', 50, 19.5);
  a.prop('tree', 67.5, 19.5);
  const b2 = a.block(51, 20, 16, 5, SALTENO);
  curb(a, b2);
  // South: more salteño blocks.
  for (const x of [5, 28, 51]) curb(a, a.block(x, 30, 16, 6, SALTENO));
  for (const [x, y] of [[13, 37.2], [36, 37.2], [59, 37.2]] as const) critter(a, 'ar-naranjo', x, y);
  // The Ruta 40 south to Mendoza, and the road east to Córdoba.
  walkUpright(a, 'cartel-salta-mendoza', 49.2, 37.6, 2);
  walkUpright(a, 'cartel-salta-cordoba', 66.4, 23.4, 2);
  return a.build({ x: 36.5, y: 27.5 }, { x: 34.4, y: 25.6 });
}

// --- Córdoba ------------------------------------------------------------------------------

/** La Cañada's columns (water) and its paseo banks. */
const CANADA_X = 20;

function genCordoba(seed: number) {
  const a = new AreaBuilder(seed);
  // La Cañada top to bottom; the streets cross it on stone bridges.
  a.fill(CANADA_X, 0, 4, 42, 'W');
  for (const y of [0, 13, 26, 39]) a.hStreet(y);
  for (const x of [0, 46, 69]) a.vStreet(x);
  a.streets();
  overlay(a, 'canada', CANADA_X - 2, 0);
  a.lane(1.6, 1, traffic);
  a.lane(14.6, -1, traffic);
  a.lane(27.6, 1, traffic);
  a.lane(40.6, -1, traffic);

  // Tipas along both banks of the Cañada.
  for (const y of [4.5, 8.5, 11.8, 17.5, 21.5, 24.8, 30.5, 34.5, 37.8]) {
    a.prop('tree', CANADA_X - 1.2, y);
    a.prop('tree', CANADA_X + 5.2, y);
  }
  for (const [x, y] of [[CANADA_X - 1, 19.5], [CANADA_X + 5, 32.5], [CANADA_X - 1, 6.5]] as const) a.prop('bench', x, y);
  for (const [x, y] of [[CANADA_X - 1, 20], [CANADA_X + 5, 33], [CANADA_X + 5, 7]] as const) critter(a, 'ar-estudiante', x - 0.6, y);

  // West of the Cañada and east of it: colonial and student blocks.
  for (const y of [4, 17, 30]) curb(a, a.block(4, y, 13, 6, y === 17 ? MODERNO : COLONIAL));
  for (const y of [4, 17, 30]) curb(a, a.block(28, y, 16, 6, y === 4 ? COLONIAL : MODERNO), 'jacaranda');
  // The Catedral facing Plaza San Martín.
  curb(a, a.block(51, 4, 16, 6, COLONIAL));
  solidUpright(a, 'cordobaCatedral', 50, 16, 18, 8);
  a.paint(49, 29, 20, 10, (x, y) => (y === 33 || y === 34 || x === 58 || x === 59 ? 'p' : (x * 7 + y * 3) % 13 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 49, y: 29, w: 20, h: 10 });
  overlay(a, 'cordobaPlaza', 49, 29);
  for (const [x, y] of [[50.5, 30.5], [67.5, 30.5], [50.5, 38.6], [67.5, 38.6], [54, 31], [64, 31], [54, 38], [64, 38]] as const) a.prop(x === 54 || x === 64 ? 'jacaranda' : 'tree', x, y);
  a.prop('bench', 52.5, 35.8);
  a.prop('bench', 65.5, 35.8);
  a.prop('pigeons', 56, 36.2);
  critter(a, 'ar-estudiante', 52, 36.1);
  a.prop('busStop', 47.6, 25.4);
  walkUpright(a, 'cartel-cordoba-salta', 3.4, 23.4, 2);
  return a.build({ x: 36.5, y: 24.6 }, { x: 44.6, y: 24.6 });
}

// --- Mendoza ------------------------------------------------------------------------------

function genMendoza(seed: number) {
  const a = new AreaBuilder(seed);
  solidLandmark(a, 'mendozaAndes', 0, 0, 72, 7, 'M');
  a.hStreet(7);
  a.hStreet(26);
  a.vStreet(0, 7, 29);
  a.vStreet(23, 7, 29);
  a.vStreet(46, 0, 42); // the Ruta 40 comes down from Salta through the notch
  a.vStreet(69, 7, 42);
  a.streets();
  a.lane(8.6, 1, traffic);
  a.lane(27.6, -1, traffic);

  // The grid of the city, plátanos and acequias on every street.
  overlay(a, 'acequias', 0, 0);
  for (const x of [5, 28, 51]) {
    curb(a, a.block(x, 10, 16, 6, COLONIAL));
    curb(a, a.block(x, 18, 16, 6, x === 28 ? MODERNO : COLONIAL));
  }
  // Parque San Martín: through the Portones, lawns, paths and the lake.
  a.paint(0, 29, 46, 13, (x, y) => (y === 35 || x === 22 || x === 23 ? 'p' : (x * 7 + y * 5) % 17 === 0 ? 'f' : 'g'));
  a.fill(30, 37, 12, 4, 'W');
  a.water('lake', 30, 37, 12, 4);
  overlay(a, 'mendozaLago', 30, 37);
  a.plazas.push({ x: 0, y: 29, w: 46, h: 13 });
  // The Portones: the railing is a fence (a paved strip under it, solid but for the open gates on the
  // path); the pillars, railings and gates rise as a y-sorted sprite: you walk behind them, or through.
  a.fill(14, 34, 7, 1, 'B');
  a.fill(25, 34, 7, 1, 'B');
  a.props.push({ kind: 'landmark', landmark: 'portones', x: 14, y: 29, split: 5.5, base: 5.75 });
  for (let x = 2; x < 44; x += 4.5) if (x < 13 || x > 32) a.prop('tree', x, 30.6);
  for (const [x, y] of [[4, 34], [9, 38.5], [15, 40.8], [27, 39.5], [44, 34], [5, 41], [44, 41]] as const) a.prop('tree', x, y);
  a.prop('bench', 12, 36.4);
  a.prop('bench', 28, 36.4);
  a.prop('pigeons', 18, 37);
  critter(a, 'ar-bote', 34, 39.4);
  // East of the Ruta: vineyards and a bodega.
  a.paint(49, 29, 20, 13, (x, y) => (y === 29 || x === 49 ? 'p' : 'g'));
  a.plazas.push({ x: 49, y: 29, w: 20, h: 13 });
  overlay(a, 'vinedos', 49, 29);
  solidUpright(a, 'bodega', 59, 30, 9, 4);
  walkUpright(a, 'cartel-mendoza-salta', 49.3, 10.6, 2);
  walkUpright(a, 'cartel-mendoza-rosario', 66.4, 23.4, 2);
  return a.build({ x: 47.5, y: 27.5 }, { x: 44.6, y: 25 });
}

// --- Rosario ------------------------------------------------------------------------------

function genRosario(seed: number) {
  const a = new AreaBuilder(seed);
  // The Paraná on top, the islands beyond.
  solidLandmark(a, 'parana', 0, 0, 72, 2, 'M');
  a.fill(0, 2, 72, 7, 'W');
  // Costanera, the bike lane along it.
  a.fill(0, 12, 52, 2, 'v');
  a.hStreet(26);
  a.hStreet(39);
  a.vStreet(0, 14, 42);
  a.vStreet(23, 26, 42); // south to Mar del Plata
  a.vStreet(46, 14, 42);
  a.vStreet(69, 18, 42);
  a.streets();
  a.lane(12.9, 1, { vehicles: [...VEHICLES.bikes] }, 0, 52);
  a.lane(27.6, -1, traffic);
  a.lane(40.6, 1, traffic);
  a.plazas.push({ x: 0, y: 9, w: 52, h: 3 });
  for (let x = 3; x < 50; x += 8) {
    a.prop('lamp', x, 11.6);
    a.prop('bench', x + 4, 10.4);
  }
  for (const x of [9.5, 33.5]) critter(a, 'ar-pescador', x, 9.4);
  critter(a, 'ar-velero', 20, 6.5);
  critter(a, 'ar-velero', 50, 4.5);
  // The silos, painted.
  solidLandmark(a, 'silos', 52, 9, 20, 9);
  // Monumento a la Bandera over its Patio Cívico.
  solidUpright(a, 'monumento', 10, 15, 36, 7);
  a.plazas.push({ x: 3, y: 22, w: 43, h: 4 });
  for (const x of [4.5, 44.5]) a.prop('tree', x, 24.5);
  a.prop('pigeons', 30, 24.4);
  critter(a, 'ar-estudiante', 16, 24.4);
  // The city.
  curb(a, a.block(50, 19, 18, 6, MODERNO));
  for (const x of [4, 28, 51]) curb(a, a.block(x, 30, 16, 6, x === 28 ? COLONIAL : MODERNO));
  walkUpright(a, 'cartel-rosario-mendoza', 3.4, 23.4, 2);
  walkUpright(a, 'cartel-rosario-mdp', 26.2, 37.6, 2);
  return a.build({ x: 30.5, y: 27.5 }, { x: 28.4, y: 25 });
}

export const salta: Section = { gen: genSalta };
export const cordoba: Section = { gen: genCordoba };
export const mendoza: Section = { gen: genMendoza };
export const rosario: Section = { gen: genRosario };
