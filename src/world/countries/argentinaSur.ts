import type { AreaGenerator } from '../areaGen';
import { AreaBuilder, CITY_TRAFFIC } from '../cities/kit';
import { CHALET, FUEGUINA, MARPLATENSE, critter, overlay, solidLandmark, solidUpright, walkUpright } from './conoSur';
import type { Section } from './compose';

/**
 * Argentina's south and coast: Bariloche, Mar del Plata, Ushuaia and the
 * Beagle Channel (see argentina.ts for the links). Footprints of the landmarks
 * drawn by render/landmarks/argentinaSur.ts:
 */
export const SUR_LANDMARKS = {
  nahuelHuapi: { w: 72, h: 12 },
  centroCivico: { w: 20, h: 8 },
  casinoMdp: { w: 40, h: 9 },
  loboMarino: { w: 5, h: 3 },
  playaMdp: { w: 72, h: 4 },
  atlanticoMdp: { w: 72, h: 6 },
  martial: { w: 72, h: 7 },
  finDelMundo: { w: 10, h: 2 },
  beagleUsh: { w: 72, h: 8 },
  beagleCanal: { w: 72, h: 11 },
  cartel: { w: 2, h: 1 },
} as const;

const L = SUR_LANDMARKS;
const traffic = { vehicles: CITY_TRAFFIC };

/**
 * Bariloche: Nahuel Huapi along the top under the snowy cordillera, the
 * costanera with snowy pines, the Centro Cívico (stone, logs, the clock
 * tower) over its plaza, chalets and chocolate shops up the slope.
 * Open: right edge rows 15-41, bottom columns 46-48 (and the street along the bottom).
 */
const barilocheGen: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 5, 'M');
  a.fill(0, 5, 72, 7, 'W');
  a.water('lake', 0, 5, 72, 7);
  overlay(a, 'nahuelHuapi', 0, 0);
  a.paint(0, 12, 72, 3, (x, y) => ((x * 5 + y * 3) % 11 === 0 ? 'f' : 'g'));
  a.hStreet(15);
  a.hStreet(28);
  a.hStreet(39);
  for (const x of [0, 22, 46, 69]) a.vStreet(x, 15, 42);
  a.streets();
  a.lane(16.6, 1, traffic);
  a.lane(29.6, -1, traffic);
  a.lane(40.6, 1, traffic);

  // The lakeside: a lawn of pines and benches.
  a.plazas.push({ x: 0, y: 12, w: 72, h: 3 });
  for (let x = 3; x < 70; x += 6.5) critter(a, 'pinoNevado', x, 12.9 + ((x * 3) % 2) * 0.6);
  for (const x of [9, 30, 51, 63]) a.prop('bench', x + 1.5, 14.6);
  critter(a, 'catamaran', 40, 9.5);

  // Row A: chalets | Centro Cívico | chalets.
  const a0 = a.block(4, 19, 16, 6, CHALET);
  a.curbProps(a0, 'tree', [1.5, 12.5]);
  solidUpright(a, 'centroCivico', 25, 19, L.centroCivico.w, L.centroCivico.h);
  a.plazas.push({ x: 25, y: 18, w: 21, h: 10 });
  a.fill(25, 27, 21, 1, 'k');
  const a2 = a.block(51, 19, 16, 6, CHALET);
  a.curbProps(a2, 'tree', [1.5, 12.5]);
  for (const [x, y] of [[23.6, 26.9], [45, 26.9]] as const) a.prop('lamp', x + 0.5, y);
  critter(a, 'sanBernardo', 31, 27.6);

  // Row B: more chalets, a chocolate street.
  const b0 = a.block(4, 32, 16, 6, CHALET);
  const b1 = a.block(27, 32, 16, 6, { ...CHALET, mix: { ...CHALET.mix, shop: 0.5 } });
  const b2 = a.block(51, 32, 16, 6, CHALET);
  for (const b of [b0, b1, b2]) a.curbProps(b, 'tree', [1.5, 12.5]);
  for (const [x, y] of [[21.3, 20], [21.3, 34], [49.3, 36], [67.7, 22], [67.7, 33]] as const) critter(a, 'pinoNevado', x, y);
  walkUpright(a, 'cartelBariMdp', 67, 25, 1);
  walkUpright(a, 'cartelBariUsh', 49, 38, 1);
  for (const [x, y] of [[12, 26.4], [58, 26.3], [35, 38.4]] as const) a.prop('neighborMate', x, y);

  return a.build({ x: 34.5, y: 13.5 }, { x: 24.6, y: 13.6 });
};

/**
 * Mar del Plata: chalets marplatenses up top, the Casino and the Hotel
 * Provincial on the Bristol, the two stone sea lions on the Rambla, the
 * beach packed with carpas and the blue Atlantic.
 * Open: top edge (street along it, columns 23-25 for Rosario), left edge rows 0-29.
 */
const marDelPlataGen: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 29, 72, 3, '.');
  a.fill(0, 32, 72, 4, 's');
  a.fill(0, 36, 72, 6, 'W');
  a.water('sea', 0, 36, 72, 6);
  a.hStreet(0);
  a.hStreet(13);
  a.hStreet(26); // Bulevar Marítimo
  for (const x of [0, 23, 69]) a.vStreet(x, 0, 29);
  a.vStreet(46, 0, 16);
  a.streets();
  a.lane(1.6, 1, traffic);
  a.lane(14.6, -1, traffic);
  a.lane(27.6, 1, { vehicles: [...CITY_TRAFFIC, 'bike-0', 'bike-1'] });

  // Row A: chalets.
  for (const x of [4, 27, 50]) {
    const b = a.block(x, 5, 16, 6, MARPLATENSE);
    a.curbProps(b, 'tree');
  }
  // Row B: chalets | the Casino and the Hotel Provincial.
  const b0 = a.block(4, 18, 16, 6, MARPLATENSE);
  a.curbProps(b0, 'tree');
  solidUpright(a, 'casinoMdp', 27, 16, L.casinoMdp.w, L.casinoMdp.h);
  a.plazas.push({ x: 26, y: 16, w: 43, h: 10 });

  // The Rambla: the two lobos marinos looking out to sea, lamps, benches.
  a.plazas.push({ x: 0, y: 29, w: 72, h: 7 });
  solidUpright(a, 'loboMarinoL', 34, 29, L.loboMarino.w, 2);
  solidUpright(a, 'loboMarinoR', 56, 29, L.loboMarino.w, 2);
  for (let x = 3; x < 70; x += 8) if (x < 33 || x > 62 || (x > 40 && x < 54)) a.prop('lamp', x, 29.5);
  for (const x of [8, 20, 46, 66]) a.prop('bench', x, 31.6);
  overlay(a, 'playaMdp', 0, 32);
  overlay(a, 'atlanticoMdp', 0, 36);
  for (const [x, y] of [[12, 33.6], [44, 34.6], [63, 33.4]] as const) critter(a, 'churrero', x, y);
  for (const [x, y] of [[4, 37.5], [69, 38.5]] as const) critter(a, 'loboMarinoVivo', x, y);
  critter(a, 'surfista', 30, 38.5);
  walkUpright(a, 'cartelMdpBari', 1, 23, 1);
  walkUpright(a, 'cartelMdpRos', 26.5, 3.2, 1);
  for (const [x, y] of [[13, 30.6], [51, 30.6]] as const) a.prop('neighborMate', x, y);
  a.prop('pigeons', 47, 30.8);

  return a.build({ x: 22, y: 30.5 }, { x: 24.6, y: 30.6 });
};

/** Ushuaia's town, and the Beagle port next to it, share this layout. */
function fueguinaTown(a: AreaBuilder): void {
  a.fill(0, 0, 72, 7, 'M');
  a.hStreet(7);
  a.hStreet(17);
  a.hStreet(26); // Avenida Maipú, along the channel
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 7, 29);
  a.lane(8.6, 1, traffic);
  a.lane(18.6, -1, traffic);
  a.lane(27.6, 1, traffic);
}

/**
 * Ushuaia: the snowy Martial range above (the road from Bariloche comes down
 * through the notch at columns 46-48), tin houses in every colour on the
 * slope, the "Fin del Mundo" sign on the costanera, the Beagle in front.
 * Open: top columns 46-48, right edge rows 7-31.
 */
const ushuaiaGen: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  fueguinaTown(a);
  a.vStreet(46, 0, 7);
  a.fill(0, 32, 72, 2, 's');
  a.fill(0, 34, 72, 8, 'W');
  a.water('sea', 0, 34, 72, 8);
  a.streets();
  overlay(a, 'martial', 0, 0);
  for (const x of [4, 27, 50]) {
    const b = a.block(x, 11, 16, 5, FUEGUINA);
    a.curbProps(b, 'tree', [1.5, 12.5]);
  }
  for (const x of [4, 27, 50]) {
    const b = a.block(x, 21, 16, 4, FUEGUINA);
    a.curbProps(b, 'tree', [1.5, 12.5], false);
  }
  // The costanera.
  a.plazas.push({ x: 0, y: 29, w: 72, h: 5 });
  solidUpright(a, 'finDelMundo', 29, 29, L.finDelMundo.w, L.finDelMundo.h);
  for (let x = 4; x < 70; x += 9) if (x < 27 || x > 41) a.prop('lamp', x, 29.4);
  for (const x of [12, 50, 62]) a.prop('bench', x, 31.4);
  overlay(a, 'beagleUsh', 0, 34);
  for (const [x, y] of [[10, 36.5], [58, 38]] as const) critter(a, 'barcoPesca', x, y);
  for (const [x, y] of [[22, 30.8], [44, 31.2]] as const) a.prop('neighborMate', x, y);
  for (const [x, y] of [[20.6, 15.9], [66, 16]] as const) critter(a, 'pinoNevado', x, y);
  walkUpright(a, 'cartelUshBari', 49, 3.4, 1);
  walkUpright(a, 'cartelUshPuerto', 67, 23.2, 1);
  return a.build({ x: 36.5, y: 31.5 }, { x: 24.6, y: 30.6 });
};

/**
 * Ushuaia's port and the Beagle Channel: the costanera with its pier and
 * fishing boats, a cruise ship, and out in the channel Les Éclaireurs
 * lighthouse on its rock, sea lions and cormorants, penguins on Isla Martillo.
 * Open: left edge rows 7-30.
 */
const beagleGen: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  fueguinaTown(a);
  a.fill(0, 31, 72, 11, 'W');
  a.water('sea', 0, 31, 72, 11);
  // The pier, into the channel.
  a.fill(12, 31, 3, 6, '.');
  a.streets();
  overlay(a, 'martialE', 0, 0);
  for (const x of [4, 27, 50]) {
    const b = a.block(x, 11, 16, 5, FUEGUINA);
    a.curbProps(b, 'tree', [1.5, 12.5]);
  }
  for (const x of [4, 27, 50]) {
    const b = a.block(x, 21, 16, 4, FUEGUINA);
    a.curbProps(b, 'tree', [1.5, 12.5], false);
  }
  a.plazas.push({ x: 0, y: 29, w: 72, h: 2 });
  overlay(a, 'beagleCanal', 0, 31);
  // Les Éclaireurs' lighthouse on its rock: y-sorted, so the cormorants fly behind it.
  walkUpright(a, 'eclaireurs', 53, 39, 0.4);
  for (let x = 4; x < 70; x += 10) a.prop('lamp', x, 29.4);
  for (const [x, y] of [[10.2, 35], [17, 34.6], [30, 38]] as const) critter(a, 'barcoPesca', x, y);
  // Les Éclaireurs' rocks and Isla Martillo (painted in the channel).
  for (const [x, y] of [[49, 39.6], [54.5, 40.2], [58, 39.4]] as const) critter(a, 'loboMarinoVivo', x, y);
  for (const [x, y] of [[51, 37.2], [57, 37.6], [53.5, 36.8]] as const) critter(a, 'cormoran', x, y);
  for (const [x, y] of [[64, 34.5], [66, 35.2], [68, 34.7], [65.5, 36.3], [67.5, 36.4], [69.5, 35.8]] as const) critter(a, 'pinguino', x, y);
  for (const [x, y] of [[20, 30.6], [40, 30.4]] as const) a.prop('neighborMate', x, y);
  a.prop('pigeons', 33, 30.2);
  walkUpright(a, 'cartelPuertoUsh', 1.2, 23.2, 1);
  return a.build({ x: 8.5, y: 30 }, { x: 24.6, y: 30.2 });
};

export const bariloche: Section = { gen: barilocheGen };
export const marDelPlata: Section = { gen: marDelPlataGen };
export const ushuaia: Section = { gen: ushuaiaGen };
export const beagle: Section = { gen: beagleGen };
