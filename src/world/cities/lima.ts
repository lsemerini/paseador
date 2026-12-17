import type { AreaGenerator } from '../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX } from './kit';
import { BALCON, MODERNO } from './styles';

/**
 * Lima: yellow colonial facades with closed wooden balconies, the Malecón
 * on top of brown cliffs over the Pacific (paragliders riding the updraft),
 * the mosaic park of Parque del Amor, all under the grey garúa. Down the
 * cliff, a strip of beach: stairs at both ends, or glide down.
 */
export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.fill(0, 31, 72, 8, 'C');
  // A strip of beach at the foot of the cliff (Costa Verde), reached by long
  // brick stairs at both ends, or in seconds by paraglider (sim/local.ts).
  a.fill(0, 37, 72, 2, 's');
  a.fill(0, 31, 2, 6, 'k');
  a.fill(70, 31, 2, 6, 'k');
  a.fill(0, 39, 72, 3, 'W');
  a.water('pacific', 0, 39, 72, 3);
  a.hStreet(0);
  a.hStreet(13);
  a.hStreet(26); // the Malecón
  for (const x of [0, 23, 46, 69]) a.vStreet(x, 0, 29);
  a.streets();

  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(2.1, 1, traffic);
  a.lane(14.6, -1, traffic);
  a.lane(27.6, 1, traffic);

  for (let i = 0; i < 3; i++) {
    const b = a.block(cellX(i) + 2, 5, 16, 6, i === 2 ? MODERNO : BALCON);
    a.curbProps(b, 'tree');
  }
  const b0 = a.block(cellX(0) + 2, 18, 16, 6, BALCON);
  a.curbProps(b0, 'tree');
  const b2 = a.block(cellX(2) + 2, 18, 16, 6, BALCON);
  a.curbProps(b2, 'palm');
  // Parque del Amor: lawn, mosaic benches, the kissing couple.
  a.paint(26, 16, 20, 10, (x, y) => (y === 17 || x === 26 || x === 45 ? '.' : (x * 7 + y * 3) % 11 === 0 ? 'f' : 'g'));
  a.landmark('mosaico', 29, 21);
  a.plazas.push({ x: 26, y: 16, w: 20, h: 10 });
  a.prop('palm', 28, 18.5);
  a.prop('palm', 44, 18.5);

  // Malecón promenade over the cliffs.
  a.plazas.push({ x: 0, y: 29, w: 72, h: 2 });
  for (let x = 5; x < 70; x += 10) {
    a.prop('lamp', x, 29.5);
    a.prop('bench', x + 5, 30.3);
  }
  for (const [x, y] of [[9, 33], [24, 35.5], [41, 32.6], [57, 34.8], [66, 32.2]] as const) a.prop('paraglider', x, y);

  // Garúa over everything (drawn last).
  a.landmark('garua', 0, 0);
  return a.build({ x: 36, y: 29.8 }, { x: 17.5, y: 29.6 });
};
