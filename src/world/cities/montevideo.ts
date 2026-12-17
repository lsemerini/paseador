import type { AreaGenerator } from '../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX } from './kit';
import { COLONIAL, RAMBLA } from './styles';

/**
 * Montevideo: Ciudad Vieja's low colonial houses up top, Palacio Salvo over
 * Plaza Independencia, the Sunday feria, and La Rambla along the brown Río de
 * la Plata (promenade, wall, a strip of Pocitos sand, then the river).
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  // River and beach first; streets go on top.
  a.fill(0, 32, 72, 2, 's');
  a.fill(0, 34, 72, 8, 'W');
  a.water('plata', 0, 34, 72, 8);
  a.hStreet(0);
  a.hStreet(13);
  a.hStreet(26); // La Rambla (the avenue)
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 0, 29);
  a.streets();

  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(2.1, 1, traffic);
  a.lane(14.6, -1, traffic);
  a.lane(27.6, 1, traffic);

  // Row A: Ciudad Vieja, Plaza Independencia + Palacio Salvo, more Ciudad Vieja.
  const a0 = a.block(cellX(0) + 2, 5, 16, 6, COLONIAL);
  a.curbProps(a0, 'tree');
  a.fill(30, 3, 10, 8, 'B');
  a.landmark('salvo', 30, 3);
  a.plazas.push({ x: 26, y: 3, w: 20, h: 10 });
  for (const [x, y] of [[27.5, 5], [43.5, 5], [27.5, 9.5], [43.5, 9.5]] as const) a.prop('palm', x, y);
  a.prop('bench', 33, 12.4);
  a.prop('bench', 38, 12.4);
  a.prop('pigeons', 28.5, 11.8);
  const a2 = a.block(cellX(2) + 2, 5, 16, 6, COLONIAL);
  a.curbProps(a2, 'tree');

  // Row B: rambla buildings around the feria.
  const b0 = a.block(cellX(0) + 2, 18, 16, 6, RAMBLA);
  a.curbProps(b0, 'tree');
  const b2 = a.block(cellX(2) + 2, 18, 16, 6, RAMBLA);
  a.curbProps(b2, 'tree');
  // Feria: two rows of stalls with awnings on the paved square.
  a.plazas.push({ x: 26, y: 16, w: 20, h: 10 });
  for (const y of [19.2, 23.4]) for (let x = 28.5; x < 45; x += 3.4) a.prop('stall', x, y);
  a.prop('neighborMate', 44.6, 24.9);

  // La Rambla: promenade, wall, people with mate and thermos.
  a.plazas.push({ x: 0, y: 29, w: 72, h: 5 });
  a.landmark('rambla', 0, 31);
  for (let x = 4; x < 70; x += 9) {
    a.prop('lamp', x, 29.4);
    a.prop('bench', x + 4.5, 30.2);
  }
  for (const x of [8.2, 26.2, 53.2]) a.prop('neighborMate', x, 30.4);

  return a.build({ x: 36.5, y: 29.8 }, { x: 24.6, y: 29.6 });
};
