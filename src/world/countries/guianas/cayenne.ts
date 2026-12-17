import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../../cities/kit';

/**
 * Cayenne (Guayana Francesa): Mont Cépérou and the green hills behind (and,
 * far off on the coast, the rocket on its pad at Kourou), the Place des
 * Palmistes with its rows of tall royal palms, colourful creole houses with
 * wooden balconies and louvred shutters, the covered market, and the quay on
 * the Cayenne river with pirogues. The Marowijne's far half on the left: the
 * bac from Suriname lands here.
 */

export const CAYENNE = {
  backdrop: { w: 72, h: 6 },
  marche: { w: 16, h: 6 },
  eboue: { w: 2, h: 2 },
} as const;

/** Creole houses: bright walls, wooden balconies, louvred shutters, red tin roofs. */
export const CREOLE: BlockStyle = {
  style: 'guianas-creole',
  walls: ['yellow', 'celeste', 'rose', 'green', 'orange', 'lilac', 'peach', 'white'],
  mix: { casa: 0.6, ph: 0.3, edificio: 0.1, shop: 0.14 },
  floors: { casa: [2, 2], ph: [2, 3], edificio: [3, 3] },
  edificioW: [3, 3],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 6, 'M');
  a.prop('landmark', 0, 0, { landmark: 'cayenne-backdrop' });
  a.hStreet(6, 3, 72);
  a.hStreet(18, 3, 72);
  a.hStreet(31, 3, 72);
  a.vStreet(3, 6, 34);
  a.vStreet(25, 18, 34);
  a.vStreet(47, 18, 34);
  a.vStreet(69, 6, 34);
  a.streets();
  // The Marowijne's far half (the bac's deck across it), the quay and the Cayenne river.
  a.fill(0, 6, 3, 36, 'W');
  a.fill(0, 13, 3, 3, 'k');
  a.fill(3, 34, 69, 2, '.');
  a.fill(0, 36, 72, 6, 'W');

  const traffic = { vehicles: [...CITY_TRAFFIC, 'taxi'] };
  a.lane(7.6, 1, traffic, 3, 72);
  a.lane(19.6, -1, traffic, 3, 72);
  a.lane(32.6, 1, traffic, 3, 72);

  // Row 1: creole houses | the Place des Palmistes, rows of royal palms, Félix Éboué's statue.
  const a0 = a.block(7, 10, 16, 6, CREOLE);
  a.curbProps(a0, 'palm', [2, 13.5]);
  a.paint(26, 9, 43, 9, (x, y) => (y === 13 || x === 47 || x === 48 ? '.' : (x * 7 + y * 5) % 17 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 26, y: 9, w: 43, h: 9 });
  for (let x = 28; x <= 67; x += 3) {
    if (x === 46 || x === 49) continue;
    for (const y of [10.4, 12.6, 15.4, 17.6]) a.prop('critter', x + 0.5, y, { critter: 'guianas-royalpalm' });
  }
  a.fill(47, 13, 2, 2, 'B');
  a.prop('landmark', 47, 13, { landmark: 'cayenne-eboue' });
  a.prop('bench', 40, 13.9);
  a.prop('bench', 56, 13.9);
  a.prop('pigeons', 52, 14.2);

  // Row 2: houses | the covered market | houses.
  const b0 = a.block(7, 23, 16, 6, CREOLE);
  a.curbProps(b0, 'palm', [2, 13.5]);
  a.fill(29, 23, 16, 6, 'B');
  a.prop('landmark', 29, 23, { landmark: 'cayenne-marche' });
  a.prop('stall', 30.5, 30.4);
  a.prop('stall', 43.5, 30.4);
  const b2 = a.block(51, 23, 16, 6, CREOLE);
  a.curbProps(b2, 'palm', [2, 13.5]);

  // The quay on the river: pirogues, a scarlet ibis.
  a.plazas.push({ x: 3, y: 34, w: 69, h: 2 });
  for (const x of [10, 30, 50, 64]) a.prop('lamp', x, 34.4);
  a.prop('bench', 20, 35.6);
  a.prop('bench', 40, 35.6);
  a.prop('critter', 18, 38.6, { critter: 'guianas-korjaal' });
  a.prop('critter', 46, 40.4, { critter: 'guianas-korjaal' });
  a.prop('critter', 60, 37.8, { critter: 'guianas-ibis' });
  a.prop('critter', 1.5, 30, { critter: 'guianas-pirogue' });

  return a.build({ x: 36, y: 13.5 }, { x: 22, y: 8.4 });
};
