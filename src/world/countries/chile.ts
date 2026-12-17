import type { AreaGenerator } from '../areaGen';
import { generate as santiago } from '../cities/santiago';
import { AreaBuilder, CITY_TRAFFIC } from '../cities/kit';
import { COLONIAL, RAMBLA } from '../cities/styles';
import { compose, sections } from './compose';
import { CHAPA, critter, overlay, solidLandmark, solidUpright } from './conoSur';

/**
 * Chile, from the Pacific to the Andes, west to east:
 *
 *   Viña del Mar | Valparaíso | Santiago (the old city map, spawn)
 *
 * Links: Santiago's left edge is open on rows 6-34; Valparaíso meets it with
 * its plan's avenues (rows 19-21 and 32-34) and Viña del Mar with the same
 * rows (19-21, and Av. Perú's promenade on rows 32-33).
 * Quiltros nap all over Chile (the Santiago rule picks up every one).
 */
export const size = sections(3, 1);

/** Footprints (tiles) and fixed spots shared with render/landmarks/chile.ts. */
export const CL = {
  cerros: { w: 72, h: 6 },
  ladera: { w: 72, h: 6 },
  bahia: { w: 72, h: 5 },
  heroes: { w: 4, h: 3 },
  /** Valparaíso: the stairs up the ladera (left column) and the ascensores (rail centre, tiles). */
  stairs: [10, 59] as const,
  ascensores: [
    { x: 29, y: 16.2, dir: 1 },
    { x: 46.5, y: 16.2, dir: -1 },
  ] as const,
  cerroCastillo: { w: 72, h: 5 },
  reloj: { w: 17, h: 10 },
  wulff: { w: 8, h: 5 },
  vinaMar: { w: 72, h: 8 },
} as const;

/** Valparaíso: houses of tin piled up the cerros, ascensores, stairs, murals, the port. */
const valparaiso: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  // The upper cerro (backdrop), the houses along the paseo, the ladera, the plan, the port.
  solidLandmark(a, 'valpoCerros', 0, 0, CL.cerros.w, CL.cerros.h, 'M');
  a.fill(0, 13, 72, 6, 'M');
  for (const x of CL.stairs) a.fill(x, 13, 3, 6, '.');
  overlay(a, 'valpoLadera', 0, 13);
  a.fill(0, 37, 72, 5, 'W');
  a.water('pacific', 0, 37, 72, 5);
  a.hStreet(19);
  a.hStreet(32);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 19, 35);
  a.streets();
  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(20.6, -1, traffic);
  a.lane(33.6, 1, traffic);

  // Cerro Concepción / Alegre: tin houses on the paseo, its railing over the plan.
  for (const x of [3, 26, 49]) {
    const b = a.block(x, 6, 19, 5, CHAPA);
    a.curbProps(b, 'tree', [3, 15], false);
  }
  a.plazas.push({ x: 0, y: 11, w: 72, h: 2 });
  for (const x of [7, 24.5, 47.5, 70]) a.prop('lamp', x, 12.6);
  a.prop('bench', 36, 12.5);
  a.prop('neighborMate', 41, 12.5);
  for (const [x, y] of [[15.5, 12.4], [54, 12.3]] as const) a.prop('quiltro', x, y);

  // The plan: old commercial buildings | Plaza Sotomayor | more of them.
  const p0 = a.block(5, 23, 16, 6, COLONIAL);
  a.curbProps(p0, 'tree');
  a.fill(26, 22, 20, 10, 'k');
  a.plazas.push({ x: 26, y: 22, w: 20, h: 10 });
  for (const [x, y] of [[27.5, 23.5], [44.5, 23.5], [27.5, 30.5], [44.5, 30.5]] as const) a.prop('palm', x, y);
  // The Monumento a los Héroes de Iquique in the middle of the square.
  solidUpright(a, 'heroesIquique', 34, 24, CL.heroes.w, CL.heroes.h);
  for (const x of [29.5, 42.5]) a.prop('stall', x, 30.2);
  a.prop('pigeons', 31, 25);
  const p2 = a.block(51, 23, 16, 6, COLONIAL);
  a.curbProps(p2, 'tree');
  for (const [x, y] of [[9, 31.4], [57.5, 31.3], [36, 31.4]] as const) a.prop('quiltro', x, y);

  // Muelle Prat: the quay, the bay with its boats, the cranes of the port.
  a.plazas.push({ x: 0, y: 35, w: 72, h: 2 });
  for (let x = 4; x < 70; x += 12) a.prop('bench', x + 6, 36.2), a.prop('lamp', x, 35.6);
  // The gantry cranes rise over the quay: what is painted above the water's edge is y-sorted (you walk behind it).
  a.props.push({ kind: 'landmark', landmark: 'valpoBahia', x: 0, y: 37, split: 0, base: 0 });
  critter(a, 'boteValpo', 14, 39.5);
  critter(a, 'boteValpo2', 30, 40.6);
  critter(a, 'boteValpo', 40, 38.8);
  for (const s of CL.ascensores) critter(a, s.dir > 0 ? 'ascensor' : 'ascensor2', s.x, s.y);

  return a.build({ x: 36.5, y: 21 }, { x: 34.5, y: 21.6 });
};

/** Viña del Mar: the Reloj de Flores, palms and gardens, towers, Castillo Wulff on the rocks. */
const vina: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  solidLandmark(a, 'cerroCastillo', 0, 0, CL.cerroCastillo.w, CL.cerroCastillo.h, 'M');
  // The garden slope of the clock: lawn and paths, the clock itself on it.
  a.paint(0, 5, 23, 14, (x, y) => (y === 17 || x === 21 ? 'p' : (x * 7 + y * 3) % 13 === 0 ? 'f' : 'g'));
  a.fill(0, 34, 44, 2, 's');
  a.fill(44, 34, 28, 2, 'C');
  a.fill(0, 36, 72, 6, 'W');
  a.water('pacific', 0, 36, 72, 6);
  a.hStreet(5, 23);
  a.hStreet(19);
  a.hStreet(29);
  for (const x of [23, 46, 69]) a.vStreet(x, 5, 32);
  a.streets();
  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(6.6, 1, traffic, 23, 72);
  a.lane(20.6, -1, traffic);
  a.lane(30.6, 1, traffic);

  solidLandmark(a, 'relojFlores', 3, 6, CL.reloj.w, CL.reloj.h);
  a.plazas.push({ x: 0, y: 5, w: 23, h: 14 });
  for (const [x, y] of [[1.5, 7], [21, 7.5], [1.5, 15.5], [21.5, 15.2]] as const) a.prop('palm', x, y);
  a.prop('bench', 7, 17.5);
  a.prop('bench', 15, 17.5);
  a.prop('neighborMate', 11.5, 17.4);
  a.prop('pigeons', 19, 18.4);

  // Towers of the waterfront city, with palms.
  for (const x of [28, 51]) {
    const b = a.block(x, 9, 16, 7, RAMBLA);
    a.curbProps(b, 'palm');
  }
  // Quinta Vergara's gardens | towers | houses.
  a.paint(3, 22, 18, 6, (x, y) => (y === 24 || x === 11 ? 'p' : (x * 5 + y * 7) % 9 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 3, y: 22, w: 18, h: 7 });
  for (const [x, y] of [[4, 23.3], [8, 27.4], [15, 23.5], [19.5, 27.6], [13, 27.5]] as const) a.prop('palm', x, y);
  a.prop('bench', 6.5, 25.5);
  const c1 = a.block(28, 22, 16, 6, RAMBLA);
  a.curbProps(c1, 'palm');
  const c2 = a.block(51, 22, 16, 6, COLONIAL);
  a.curbProps(c2, 'palm');

  // Av. Perú: promenade over the beach, the rocks and the castle.
  a.plazas.push({ x: 0, y: 32, w: 72, h: 2 });
  for (let x = 3; x < 70; x += 8) a.prop('palm', x, 32.4);
  for (const x of [8, 25, 40]) a.prop('bench', x, 33.6);
  overlay(a, 'vinaMar', 0, 34);
  solidUpright(a, 'castilloWulff', 55, 33, CL.wulff.w, CL.wulff.h);
  critter(a, 'sombrilla', 12, 35.4);
  critter(a, 'sombrilla2', 30, 35.5);
  for (const [x, y] of [[33, 18.3], [60, 18.2], [47, 31.4], [17, 33.6]] as const) a.prop('quiltro', x, y);

  return a.build({ x: 36.5, y: 21 }, { x: 34.5, y: 21.6 });
};

export const generate: AreaGenerator = (seed) =>
  compose(seed, [[{ gen: vina }, { gen: valparaiso }, { gen: santiago, district: 'santiago', seed: 9300 }]], [2, 0]);
