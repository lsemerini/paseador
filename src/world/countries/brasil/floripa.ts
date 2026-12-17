import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX, type BlockStyle } from '../../cities/kit';

/**
 * Florianópolis: Azorean houses (white walls, door and window frames in
 * strong colours) along the Beira-Mar, the bay of the strait crossed by the
 * Ponte Hercílio Luz (its eyebar chain dipping into the stiffening truss),
 * baleeira fishing boats in the bay, Santo Antônio de Lisboa on the island
 * side, and down south the Joaquina dunes and the surf.
 */

/** Footprints (tiles) shared with render/landmarks/brasilSul.ts. */
export const FLORIPA = {
  ponte: { w: 43, h: 11 },
  dunas: { w: 72, h: 4 },
  /** The bay under the bridge (section coords). */
  baia: { x: 3, y: 13, w: 43, h: 18 },
  /** Joaquina's sand (section coords). */
  areia: { x: 0, y: 33, w: 72, h: 4 },
} as const;

export const FLORIPA_STYLE: BlockStyle = {
  style: 'floripa-acoriana',
  walls: ['white', 'white', 'bone', 'yellow', 'celeste', 'rose', 'cream'],
  mix: { casa: 0.65, ph: 0.2, edificio: 0.15, shop: 0.15 },
  floors: { casa: [2, 2], ph: [2, 3], edificio: [3, 4] },
  edificioW: [3, 3],
  shops: ['verduleria', 'cafe', 'panaderia', 'kiosco'],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  const B = FLORIPA.baia;
  a.fill(B.x, B.y, B.w, B.h, 'W');
  a.water('sea', B.x, B.y, B.w, B.h);
  // The bay's shore: calçadão and a strip of sand (that's what makes the water the sea's blue).
  a.fill(3, 11, 43, 1, 'w');
  a.fill(3, 12, 43, 1, 's');
  // The bridge deck: pedestrian calçadão and a sand sill under the bridge's own deck art.
  a.fill(0, 21, 49, 2, 'w');
  a.fill(3, 23, 43, 1, 's');
  // Promenade above the beach, Joaquina's sand, the Atlantic.
  a.fill(0, 31, 72, 2, 'w');
  a.fill(0, 33, 72, 4, 's');
  a.fill(0, 37, 72, 5, 'W');
  a.hStreet(0); // Beira-Mar Norte
  a.hStreet(26, 46, 72);
  a.vStreet(0, 0, 31);
  a.vStreet(23, 0, 11);
  a.vStreet(46, 0, 31);
  a.vStreet(69, 0, 31);
  a.streets();

  a.lane(2.1, 1, { vehicles: CITY_TRAFFIC });
  // Over the bridge: bikes and walkers (it reopened in 2019; cars cross on the newer bridges).
  a.lane(22.1, 1, { vehicles: ['bike-0', 'bike-1', 'bike-2'] }, 0, 49);
  a.lane(27.6, -1, { vehicles: CITY_TRAFFIC }, 46, 72);

  for (let i = 0; i < 2; i++) {
    const b = a.block(cellX(i) + 2, 5, 16, 6, FLORIPA_STYLE);
    a.curbProps(b, 'palm', [1.5, 12.5]);
  }
  // Santo Antônio de Lisboa, on the island side.
  const s1 = a.block(cellX(2) + 2, 5, 16, 6, FLORIPA_STYLE);
  a.curbProps(s1, 'tree', [1.5, 12.5]);
  const s2 = a.block(cellX(2) + 2, 16, 16, 6, FLORIPA_STYLE);
  a.curbProps(s2, 'palm', [1.5, 12.5], false);

  // The bridge (baked over the bay; its deck is the street above).
  a.prop('landmark', 3, 13, { landmark: 'floripa-ponte' });

  // Beach life.
  a.plazas.push({ x: 0, y: 31, w: 72, h: 6 });
  a.prop('landmark', 0, 33, { landmark: 'floripa-dunas' });
  for (const x of [8, 20, 34, 52, 64]) a.prop('palm', x, 31.4);
  for (const x of [14, 43, 60]) a.prop('bench', x, 32.6);
  a.prop('coco', 27, 34.8);
  a.prop('coco', 56, 35.2);
  a.prop('critter', 12, 34.6, { critter: 'floripa-baleeira-praia' });
  for (const [x, y] of [[10, 39], [30, 38.6], [48, 39.4], [62, 38.8]] as const) a.prop('critter', x, y, { critter: 'floripa-surfista' });
  for (const [x, y] of [[12, 17.5], [36, 16.5], [24, 28.5]] as const) a.prop('critter', x, y, { critter: 'floripa-baleeira' });

  return a.build({ x: 24, y: 32 }, { x: 47.4, y: 31.6 });
};
