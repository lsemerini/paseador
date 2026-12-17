import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../../cities/kit';

/**
 * Recife: Olinda's hill up north (the white Sé, the São Bento towers, houses
 * of every colour among the coconut palms), Recife Antigo's narrow sobrados
 * on Rua do Bom Jesus, and Marco Zero, where the city starts: the giant
 * compass rose on the plaza, frevo dancers twirling their little umbrellas.
 * East, the beach and the stone reef (o arrecife) that gave the city its
 * name, jangadas sailing beyond it.
 */

/** Footprints (tiles) of Recife's art (render/landmarks/brasil.ts). */
export const RECIFE = {
  olinda: { w: 72, h: 7 },
  /** The sea east of the beach (painted over the W tiles). */
  mar: { x: 57, y: 7, w: 15, h: 29 },
  /** Marco Zero's compass rose, painted on the (walkable) plaza. */
  marcoZero: { x: 29, y: 26, w: 16, h: 11 },
  /** Boa Viagem: the sand strip along the sea and round its foot (area-local). */
  beach: [
    { x: 53, y: 7, w: 4, h: 29 },
    { x: 53, y: 36, w: 19, h: 3 },
  ],
} as const;

/** Recife Antigo: narrow, tall, colourful sobrados. */
export const SOBRADO_RECIFE: BlockStyle = {
  style: 'recife-sobrado',
  walls: ['yellow', 'celeste', 'rose', 'green', 'orange', 'lilac', 'peach', 'blue'],
  mix: { casa: 0.65, ph: 0.25, edificio: 0.1, shop: 0.18 },
  floors: { casa: [3, 4], ph: [3, 4], edificio: [4, 5] },
  edificioW: [3, 3],
  shops: ['cafe', 'kiosco', 'verduleria', 'panaderia'],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  const M = RECIFE.mar;
  a.fill(0, 0, 72, 7, 'M');
  a.fill(M.x, M.y, M.w, M.h, 'W');
  a.water('sea', M.x, M.y, M.w, M.h);
  for (const r of RECIFE.beach) a.fill(r.x, r.y, r.w, r.h, 's');
  a.hStreet(7, 0, 53);
  a.hStreet(22, 0, 53);
  a.hStreet(39);
  a.vStreet(0, 7, 42);
  a.vStreet(21, 7, 42);
  a.vStreet(42, 7, 25);
  a.vStreet(50, 7, 42); // Avenida Boa Viagem, along the sand
  a.streets();
  a.prop('landmark', 0, 0, { landmark: 'recife-olinda' });

  const traffic = { vehicles: [...CITY_TRAFFIC, 'colectivo-0'] };
  a.lane(8.6, 1, traffic, 0, 53);
  a.lane(23.6, -1, traffic, 0, 53);
  a.lane(40.6, 1, traffic);

  // Rua do Bom Jesus.
  for (const x of [4, 25]) {
    const b = a.block(x, 13, 16, 7, SOBRADO_RECIFE);
    a.curbProps(b, 'tree', [2, 13.5]);
  }
  const c = a.block(4, 28, 16, 7, SOBRADO_RECIFE);
  a.curbProps(c, 'palm', [2, 8, 13.5]);
  // A palm walk between Recife Antigo and the beach avenue.
  a.plazas.push({ x: 45, y: 10, w: 5, h: 12 });
  for (const y of [11.5, 15, 18.5, 21.6]) a.prop('palm', 47.5, y);
  a.prop('bench', 47.5, 13.4);

  // Marco Zero: the plaza and its compass rose.
  a.plazas.push({ x: 24, y: 25, w: 26, h: 14 });
  a.prop('landmark', RECIFE.marcoZero.x, RECIFE.marcoZero.y, { landmark: 'recife-marcozero' });
  for (const [x, y] of [[25, 26.5], [48.5, 26.5], [25, 37.8], [48.5, 37.8]] as const) a.prop('palm', x, y);
  a.prop('critter', 31, 33.5, { critter: 'recife-frevo' });
  a.prop('critter', 41, 30.5, { critter: 'recife-frevo' });
  a.prop('critter', 37.5, 36.5, { critter: 'recife-frevo' });
  a.prop('stall', 26.5, 31);
  a.prop('pigeons', 45, 34);

  // Boa Viagem: coconut stands, crabs, jangadas past the reef.
  for (const y of [12, 22, 31]) a.prop('coco', 55, y);
  a.prop('coco', 62, 37.8);
  a.prop('critter', 54.5, 17, { critter: 'recife-caranguejo' });
  a.prop('critter', 67, 37.2, { critter: 'recife-caranguejo' });
  for (const [x, y] of [[66, 12], [68, 22], [64, 30]] as const) a.prop('critter', x, y, { critter: 'recife-jangada' });
  a.prop('landmark', M.x, M.y, { landmark: 'recife-mar' });

  return a.build({ x: 37, y: 34 }, { x: 22.5, y: 33.6 });
};
