import type { AreaGenerator } from '../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX } from './kit';
import { FAVELA, PRAIA } from './styles';

/**
 * Rio: Pão de Açúcar with its cable car and a favela hill as the backdrop,
 * colourful favela blocks below it, Copacabana's apartment fronts on Avenida
 * Atlântica, the black-and-white wavy calçadão with palms, coconut stands on
 * the sand and the sea along the bottom.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 6, 'M');
  a.landmark('rioBackdrop', 0, 0);
  a.fill(0, 33, 72, 3, 'w');
  a.fill(0, 36, 72, 3, 's');
  a.fill(0, 39, 72, 3, 'W');
  a.hStreet(6);
  a.hStreet(18);
  a.hStreet(30); // Avenida Atlântica
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 6, 33);
  a.streets();

  const traffic = { vehicles: [...CITY_TRAFFIC, 'taxi'] };
  a.lane(7.6, 1, traffic);
  a.lane(19.6, -1, traffic);
  a.lane(31.6, 1, traffic);

  // Favela blocks right under the hill, a praça with palms between them.
  const a0 = a.block(cellX(0) + 2, 11, 16, 5, FAVELA);
  a.curbProps(a0, 'palm', [3, 12], true);
  const a2 = a.block(cellX(2) + 2, 11, 16, 5, FAVELA);
  a.curbProps(a2, 'palm', [3, 12], true);
  a.paint(26, 9, 20, 9, (x, y) => (y === 13 || x === 35 || x === 36 ? 'w' : (x * 5 + y * 3) % 11 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 26, y: 9, w: 20, h: 9 });
  for (const [x, y] of [[28, 11], [44, 11], [28, 16.6], [44, 16.6], [32, 11], [40, 16.6]] as const) a.prop('palm', x, y);
  a.prop('bench', 31.5, 13.9);
  a.prop('bench', 40.5, 13.9);

  // Copacabana fronts.
  for (let i = 0; i < 3; i++) {
    const b = a.block(cellX(i) + 2, 23, 16, 5, PRAIA);
    a.curbProps(b, 'palm', [2, 13.5]);
  }

  // Calçadão and beach.
  a.plazas.push({ x: 0, y: 33, w: 72, h: 6 });
  for (let x = 3; x < 72; x += 6) a.prop('palm', x, 33.4);
  for (const x of [10, 31, 52, 66]) a.prop('coco', x, 37.6);
  for (const x of [20, 42]) a.prop('bench', x, 35.6);

  return a.build({ x: 36, y: 34.5 }, { x: 21.4, y: 34.6 });
};
