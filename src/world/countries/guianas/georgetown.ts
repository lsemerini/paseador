import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX, type BlockStyle } from '../../cities/kit';

/**
 * Georgetown (Guyana): the Atlantic and its sea wall along the top, white
 * timber houses on stilts with Demerara shutters, a koker-gated canal with
 * giant water lilies (Guyana's flower) and a manatee, St. George's
 * Cathedral (the tall white wooden Gothic church) in its lawn, and
 * Stabroek Market's iron clock tower. On the right edge, half of the brown
 * Corentyne: the ferry to Suriname is docked across it.
 */

/** Footprints (tiles) shared with render/landmarks/guianas.ts. */
export const GEORGETOWN = {
  cathedral: { w: 12, h: 6 },
  stabroek: { w: 16, h: 4 },
  koker: { w: 3, h: 2 },
  seawall: { w: 69, h: 2 },
  ferry: { w: 6, h: 3 },
} as const;

/** The border river's half on this side (columns) and the ferry crossing rows (section coords). */
export const CORENTYNE = { x: 69, w: 3, ferryY: 18 } as const;

/** White timber on stilts, red / green tin roofs, Demerara windows. */
export const STILT: BlockStyle = {
  style: 'guianas-stilt',
  walls: ['white', 'white', 'white', 'bone', 'celeste', 'cream'],
  mix: { casa: 0.65, ph: 0.25, edificio: 0.1, shop: 0.12 },
  floors: { casa: [2, 3], ph: [2, 3], edificio: [3, 3] },
  edificioW: [3, 3],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  // The Atlantic (muddy brown here: the Amazon's silt) and the sea wall promenade.
  a.fill(0, 0, 72, 3, 'W');
  a.fill(0, 3, 69, 2, '.');
  a.hStreet(5, 0, 69);
  a.hStreet(18, 0, 69);
  a.hStreet(33, 0, 69);
  for (const x of [0, 23, 46]) a.vStreet(x, 5, 42);
  a.streets();
  // A canal down the middle of the avenue (bridged where the streets cross), kokers at its ends.
  for (let x = 3; x < 69; x++) if (!(x >= 23 && x <= 25) && !(x >= 46 && x <= 48)) a.fill(x, 22, 1, 2, 'W');
  // The Corentyne's near half, the ferry deck across it.
  a.fill(69, 0, 3, 42, 'W');
  a.fill(69, 18, 3, 3, 'k');
  // Its water is muddy brown (guianas.ts declares it).

  const traffic = { vehicles: [...CITY_TRAFFIC, 'taxi'] };
  a.lane(6.6, 1, traffic, 0, 69);
  a.lane(19.6, -1, traffic, 0, 69);
  a.lane(34.6, 1, traffic, 0, 69);

  // Row 1: houses | St. George's in its lawn | houses.
  const b0 = a.block(cellX(0) + 2, 10, 16, 6, STILT);
  a.curbProps(b0, 'palm', [2, 13.5]);
  a.paint(26, 9, 20, 8, (x, y) => (y === 16 && (x === 35 || x === 36) ? '.' : (x * 5 + y * 3) % 13 === 0 ? 'f' : 'g'));
  a.fill(30, 10, 12, 6, 'B');
  a.prop('upright', 30, 10, { landmark: 'georgetown-cathedral' });
  a.plazas.push({ x: 26, y: 9, w: 20, h: 8 });
  for (const [x, y] of [[27.5, 11], [44, 11], [27.5, 16.6], [44.5, 16.6]] as const) a.prop('tree', x, y);
  a.prop('bench', 33, 16.7);
  a.prop('bench', 39, 16.7);
  const b2 = a.block(cellX(2) + 2, 10, 16, 6, STILT);
  a.curbProps(b2, 'palm', [2, 13.5]);

  // The canal: kokers (sluice gates), lilies, a manatee, a hoatzin on the bank.
  a.prop('upright', 3, 22, { landmark: 'georgetown-koker', base: 2 });
  a.prop('upright', 66, 22, { landmark: 'georgetown-koker', base: 2 });
  for (const x of [8, 14.5, 30, 38, 54, 60]) a.prop('critter', x, 23.6, { critter: 'guianas-lily' });
  a.prop('critter', 34, 23.7, { critter: 'guianas-manatee' });
  a.prop('critter', 19, 21.6, { critter: 'guianas-hoatzin' });
  a.prop('critter', 57, 24.8, { critter: 'guianas-hoatzin' });

  // Row 2: houses.
  for (let i = 0; i < 3; i++) {
    const b = a.block(cellX(i) + 2, 25, 16, 6, STILT);
    a.curbProps(b, i === 1 ? 'tree' : 'palm', [2, 13.5]);
  }

  // Row 3: Stabroek Market | houses | houses (low blocks before the bottom edge).
  a.fill(5, 36, 16, 4, 'B');
  a.prop('upright', 5, 36, { landmark: 'georgetown-stabroek' });
  a.prop('stall', 7, 41.2);
  a.prop('stall', 19, 41.2);
  a.plazas.push({ x: 3, y: 40, w: 20, h: 2 });
  for (const i of [1, 2]) {
    const b = a.block(cellX(i) + 2, 36, 16, 4, STILT);
    a.curbProps(b, 'palm', [2, 13.5], false);
  }

  // Sea wall: the Sunday promenade.
  a.prop('landmark', 0, 3, { landmark: 'georgetown-seawall' });
  a.plazas.push({ x: 0, y: 3, w: 69, h: 2 });
  for (const x of [12, 30, 52]) a.prop('bench', x, 4.9);
  a.prop('coco', 41, 4.8);

  // The ferry to Suriname, docked across the Corentyne (it spans into Paramaribo's half).
  a.prop('landmark', 69, CORENTYNE.ferryY, { landmark: 'guianas-ferry' });
  a.prop('critter', 70.5, 31, { critter: 'guianas-pirogue' });

  return a.build({ x: 36, y: 4.5 }, { x: 21.4, y: 4.6 });
};
