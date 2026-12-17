import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../../cities/kit';

/**
 * Manaus: the Rio Negro along the top (tea-black water, recreio boats with
 * their hammocks, a boto now and then, the jungle on the far bank), the
 * floating-port promenade, and in the middle the Teatro Amazonas with its
 * green-yellow-blue tiled dome over Praça São Sebastião, whose wavy
 * black-and-white pavement is the "meeting of the waters" (Copacabana's is
 * its grandchild). Eclectic rubber-boom houses, açaí and tacacá stalls,
 * puddles from the afternoon shower.
 */

/** Footprints (tiles) of Manaus' art (render/landmarks/brasil.ts). */
export const MANAUS = {
  teatro: { x: 27, y: 14, w: 18, h: 9 },
  margem: { w: 72, h: 3 },
  rioNegro: { w: 72, h: 5 },
  chuva: { w: 72, h: 42 },
} as const;

/** Rubber-boom eclectic houses: ochre, pink, celeste, with stucco trims. */
export const CASARIO_MANAUS: BlockStyle = {
  style: 'manaus-casario',
  walls: ['yellow', 'rose', 'celeste', 'peach', 'green', 'white', 'ocre'],
  mix: { casa: 0.55, ph: 0.25, edificio: 0.15, shop: 0.18 },
  floors: { casa: [2, 3], ph: [2, 3], edificio: [3, 4] },
  edificioW: [3, 4],
  shops: ['verduleria', 'kiosco', 'cafe', 'panaderia'],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  const T = MANAUS.teatro;
  // The far bank and the river.
  a.fill(0, 0, 72, 3, 'M');
  a.fill(0, 3, 72, 5, 'W');
  a.hStreet(10);
  a.hStreet(28);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 10, 42);
  a.streets();
  a.prop('landmark', 0, 0, { landmark: 'manaus-margem' });
  a.prop('landmark', 0, 3, { landmark: 'manaus-rionegro' });

  const traffic = { vehicles: [...CITY_TRAFFIC, 'colectivo-0'] };
  a.lane(11.6, 1, traffic);
  a.lane(29.6, -1, traffic);
  a.lane(40.6, 1, traffic);

  // The floating-port promenade (orla) on the river.
  a.plazas.push({ x: 0, y: 8, w: 72, h: 2 });
  for (let x = 4; x < 70; x += 9) a.prop('lamp', x, 8.6);
  a.prop('stall', 17, 9.7);
  a.prop('stall', 53, 9.7);
  a.prop('bench', 30, 9.6);
  a.prop('bench', 42, 9.6);

  // Teatro Amazonas over Praça São Sebastião.
  a.fill(T.x, T.y, T.w, T.h, 'B');
  a.props.push({ kind: 'upright', landmark: 'manaus-teatro', x: T.x, y: T.y, base: T.h });
  a.fill(26, 23, 20, 5, 'w');
  a.plazas.push({ x: 26, y: 13, w: 20, h: 15 });
  for (const [x, y] of [[26.6, 15], [45.4, 15], [26.6, 20], [45.4, 20]] as const) a.prop('palm', x, y);
  for (const x of [28, 44]) a.prop('tree', x, 27.6);
  a.prop('bench', 31, 26.4);
  a.prop('bench', 41, 26.4);
  a.prop('pigeons', 36, 25.5);
  a.prop('stall', 34, 27.4);

  // Houses: two rows on each side of the theatre, three blocks down by the avenue.
  for (const x of [5, 51])
    for (const y of [14, 21]) {
      const b = a.block(x, y, 16, 5, CASARIO_MANAUS);
      a.curbProps(b, y === 14 ? 'tree' : 'palm', [1.5, 14.5], y === 21);
    }
  for (const x of [5, 28, 51]) {
    const b = a.block(x, 33, 16, 5, CASARIO_MANAUS);
    a.curbProps(b, 'palm', [2, 8, 13.5]);
  }

  // Life on the Rio Negro.
  a.prop('critter', 12, 6.6, { critter: 'manaus-recreio' });
  a.prop('critter', 50, 5.4, { critter: 'manaus-recreio' });
  a.prop('critter', 32, 7.5, { critter: 'manaus-canoa' });
  a.prop('critter', 64, 6.8, { critter: 'manaus-boto' });
  a.prop('critter', 22, 4.9, { critter: 'manaus-boto' });
  // A parrot pair in the plaza palms, and the afternoon shower.
  a.prop('critter', 36, 18, { critter: 'manaus-arara' });
  for (const [x, y] of [[10, 18], [58, 22], [36, 34], [14, 36], [60, 37]] as const) a.prop('critter', x, y, { critter: 'manaus-chuva' });

  // Rain overlay last (puddles and the humid haze).
  a.prop('landmark', 0, 0, { landmark: 'manaus-chuva' });
  return a.build({ x: 36, y: 25.5 }, { x: 24.5, y: 24.6 });
};
