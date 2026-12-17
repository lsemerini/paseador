import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../../cities/kit';

/**
 * Paramaribo (Suriname): the white wooden inner city (brick ground floors,
 * white clapboard, dark green trim, steep roofs), the Sts. Peter and Paul
 * wooden cathedral in its lawn, the Neve Shalom synagogue and the Keizerstraat
 * mosque side by side, the palms of Onafhankelijkheidsplein, the Waterkant
 * with Fort Zeelandia and roti stalls, and the Suriname river with korjalen
 * under the Jules Wijdenbosch bridge. The Corentyne on the left (the ferry
 * from Guyana lands here) and the Marowijne on the right (the bac to Albina
 * and Saint-Laurent, then on to Cayenne).
 */

export const PARAMARIBO = {
  cathedral: { w: 12, h: 6 },
  keizerstraat: { w: 16, h: 6 },
  zeelandia: { w: 10, h: 4 },
  bridge: { w: 30, h: 8 },
  waterkant: { w: 66, h: 5 },
} as const;

/** The Marowijne's near half (columns) and the ferry crossing rows (section coords). */
export const MAROWIJNE = { x: 69, w: 3, ferryY: 13 } as const;

/** White clapboard over a brick ground floor, dark green shutters. */
export const HOUTEN: BlockStyle = {
  style: 'guianas-houten',
  walls: ['white', 'white', 'white', 'bone', 'cream', 'yellow'],
  mix: { casa: 0.55, ph: 0.25, edificio: 0.2, shop: 0.14 },
  floors: { casa: [2, 3], ph: [3, 3], edificio: [3, 4] },
  edificioW: [3, 4],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.hStreet(0, 3, 69);
  a.hStreet(13, 3, 69);
  a.hStreet(26, 3, 69);
  for (const x of [3, 25, 47, 66]) a.vStreet(x, 0, 29);
  a.streets();
  // Border rivers on both edges (ferry decks across them), the Suriname river along the bottom.
  a.fill(0, 0, 3, 42, 'W');
  a.fill(0, 18, 3, 3, 'k');
  a.fill(69, 0, 3, 42, 'W');
  a.fill(69, MAROWIJNE.ferryY, 3, 3, 'k');
  a.fill(3, 29, 66, 5, '.');
  a.fill(0, 34, 72, 8, 'W');

  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(1.6, 1, traffic, 3, 69);
  a.lane(14.6, -1, traffic, 3, 69);
  a.lane(27.6, 1, traffic, 3, 69);

  // Row 1: houses | the cathedral in its lawn | houses.
  const a0 = a.block(7, 5, 16, 6, HOUTEN);
  a.curbProps(a0, 'tree', [2, 13.5]);
  a.paint(28, 4, 19, 8, (x, y) => (y === 11 && (x === 36 || x === 37) ? '.' : (x * 7 + y * 3) % 13 === 0 ? 'f' : 'g'));
  a.fill(31, 5, 12, 6, 'B');
  a.prop('upright', 31, 5, { landmark: 'paramaribo-cathedral' });
  a.plazas.push({ x: 28, y: 4, w: 19, h: 8 });
  for (const [x, y] of [[29, 6], [45.5, 6], [29, 11.6], [45.5, 11.6]] as const) a.prop('palm', x, y);
  const a2 = a.block(50, 5, 14, 6, HOUTEN);
  a.curbProps(a2, 'tree', [2, 12]);

  // Row 2: houses | Keizerstraat: the synagogue and the mosque, neighbours | Onafhankelijkheidsplein.
  const b0 = a.block(7, 18, 16, 6, HOUTEN);
  a.curbProps(b0, 'tree', [2, 13.5]);
  a.fill(29, 18, 16, 6, 'B');
  a.prop('upright', 29, 18, { landmark: 'paramaribo-keizerstraat' });
  a.prop('lamp', 28, 24.6);
  a.prop('lamp', 46, 24.6);
  a.paint(50, 17, 16, 8, (x, y) => (y === 21 || x === 57 || x === 58 ? '.' : (x * 5 + y * 7) % 11 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 50, y: 17, w: 16, h: 8 });
  for (const [x, y] of [[51.5, 18.5], [55, 18.5], [61, 18.5], [64.5, 18.5], [51.5, 24.6], [55, 24.6], [61, 24.6], [64.5, 24.6]] as const) a.prop('palm', x, y);
  a.prop('bench', 54, 21.9);
  a.prop('bench', 62, 21.9);
  a.prop('pigeons', 57.5, 22.5);

  // The Waterkant: palms, roti and fruit stalls, Fort Zeelandia by the water.
  a.plazas.push({ x: 3, y: 29, w: 66, h: 5 });
  a.prop('landmark', 3, 29, { landmark: 'paramaribo-waterkant' });
  a.fill(54, 29, 10, 4, 'B');
  a.prop('upright', 54, 29, { landmark: 'paramaribo-zeelandia', base: 4 });
  for (const x of [7, 15, 23, 31, 39, 47]) a.prop('palm', x, 30);
  for (const x of [11, 27, 43]) a.prop('stall', x, 32.6);
  a.prop('bench', 19, 33.4);
  a.prop('bench', 35, 33.4);

  // The Suriname river: the bridge downstream, korjalen and a scarlet ibis.
  a.prop('landmark', 36, 34, { landmark: 'paramaribo-bridge' });
  a.prop('critter', 14, 37.5, { critter: 'guianas-korjaal' });
  a.prop('critter', 26, 40.2, { critter: 'guianas-korjaal' });
  a.prop('critter', 20, 31, { critter: 'guianas-ibis' });
  a.prop('critter', 1.5, 28, { critter: 'guianas-pirogue' });

  // The bac across the Marowijne (it spans into Cayenne's half).
  a.prop('landmark', 69, MAROWIJNE.ferryY, { landmark: 'guianas-ferry' });

  return a.build({ x: 36, y: 31.5 }, { x: 22, y: 31.5 });
};
