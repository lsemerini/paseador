import type { AreaGenerator } from '../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../cities/kit';
import { COLONIAL } from '../cities/styles';
import { compose, sections, type Section } from './compose';
import { critter, GALERIA, overlay, SALTENO, solidLandmark, solidUpright } from './conoSur';

/**
 * Paraguay: Asunción, two sections side by side along the bay.
 *
 *   x 0  Palacio de los López: the white palace facing the city, the bay of
 *        Asunción behind it, the Costanera, lapachos in pink bloom.
 *   x 72 Panteón de los Héroes on its plaza, the Mercado 4 stalls, and the
 *        neighbours' tereré in the shade (the local rule stops there).
 *
 * Both share one skeleton: the bay on rows 0-5, the Costanera promenade
 * (6-7) and avenue (8-10), vertical streets at x 0/21/48/69 down from row 8,
 * cross streets at rows 26-28 and 39-41. They meet on x 69-71 | 0-2, rows 8-41.
 */
export const size = sections(2, 1);

/** Footprints (tiles), shared with render/landmarks/paraguay.ts. */
export const PY_SIZE = {
  bahia: { w: 72, h: 6 },
  palacio: { w: 20, h: 9 },
  panteon: { w: 14, h: 10 },
} as const;

/** Where the tereré neighbours sit (area tiles): the Paraguay local rule's break spots. */
export const TERERE_SPOTS: readonly { x: number; y: number }[] = [
  { x: 8.5, y: 22.4 }, { x: 33.5, y: 24.6 }, { x: 60.5, y: 22.4 }, { x: 30.5, y: 7.4 },
  { x: 72 + 8.5, y: 22.4 }, { x: 72 + 27.5, y: 24.4 }, { x: 72 + 43.5, y: 24.4 }, { x: 72 + 40.5, y: 7.4 }, { x: 72 + 58, y: 37.4 },
];

const PY_COLONIAL: BlockStyle = { ...SALTENO, walls: ['white', 'cream', 'ochre', 'rose', 'bone', 'celeste'] };

/** Galleries: two storeys, so the roofs don't swallow the block. */
const PY_GALERIA: BlockStyle = { ...GALERIA, floors: { casa: [2, 2], ph: [2, 2], edificio: [2, 3] } };

/** A strip of lawn on the lower vereda of a cell (shade for the tereré). */
function garden(a: AreaBuilder, x: number, y: number): void {
  a.paint(x, y, 18, 5, (i, j) => (j === y + 4 || (i * 7 + j * 3) % 19 === 0 ? 'f' : 'g'));
  a.plazas.push({ x, y, w: 18, h: 5 });
}

/** The shared skeleton: bay, costanera, streets. */
function skeleton(seed: number): AreaBuilder {
  const a = new AreaBuilder(seed);
  a.fill(0, 0, 72, 6, 'W');
  overlay(a, 'bahiaAsuncion', 0, 0);
  a.fill(0, 6, 72, 2, 'k');
  a.hStreet(8);
  a.hStreet(26);
  a.hStreet(39);
  for (const x of [0, 21, 48, 69]) a.vStreet(x, 8, 42);
  a.streets();
  const t = { vehicles: CITY_TRAFFIC };
  a.lane(9.1, 1, t);
  a.lane(27.6, -1, t);
  a.lane(40.6, 1, t);
  a.plazas.push({ x: 0, y: 6, w: 72, h: 2 });
  // The Costanera: lamps, benches and lapachos along the bay.
  for (let x = 3; x < 70; x += 8) a.prop('lamp', x, 7.6);
  for (let x = 6.5; x < 70; x += 16) a.prop('bench', x, 7.4);
  return a;
}

/** Lapachos along the curb of a block's vereda, and a lamp on the corner. */
function lapachos(a: AreaBuilder, block: ReturnType<AreaBuilder['block']>, offsets = [1.5, 8, 14.5]): void {
  const y = block.y + block.h + 2.6;
  for (const off of offsets) {
    const x = block.x + off;
    critter(a, 'lapacho', x, y);
  }
  a.prop('lamp', block.x - 1.5, block.y + block.h + 1.6);
}

const palacio: AreaGenerator = (seed) => {
  const a = skeleton(seed);
  // Left: two rows of colonial houses.
  const b0 = a.block(4, 12, 16, 6, PY_COLONIAL);
  lapachos(a, b0);
  garden(a, 3, 21);
  garden(a, 51, 21);
  // Centre: the Palacio de los López over its gardens.
  solidUpright(a, 'palacioLopez', 26, 11, PY_SIZE.palacio.w, PY_SIZE.palacio.h);
  a.paint(24, 20, 24, 6, (x, y) => (x === 35 || y === 22 ? 'p' : (x * 5 + y * 3) % 17 === 0 ? 'f' : 'g'));
  a.plazas.push({ x: 24, y: 20, w: 24, h: 6 });
  for (const x of [25.5, 30.5, 40.5, 46]) critter(a, 'lapacho', x, 21.6);
  a.prop('bench', 28, 25.2);
  a.prop('bench', 41, 25.2);
  a.prop('pigeons', 37.5, 24);
  critter(a, 'terere', 33.5, 24.6);
  // Right: houses with galleries.
  const b2 = a.block(51, 12, 16, 5, PY_GALERIA);
  lapachos(a, b2);
  critter(a, 'terere', 8.5, 22.4);
  critter(a, 'terere', 60.5, 22.4);
  critter(a, 'terere', 30.5, 7.4);
  // Lower row: houses, more lapachos.
  for (const [x, s] of [[4, COLONIAL], [27, PY_GALERIA], [51, PY_COLONIAL]] as const) {
    const b = a.block(x, 30, 16, s === PY_GALERIA ? 5 : 6, s);
    lapachos(a, b);
  }
  a.prop('stall', 11, 25.2);
  return a.build({ x: 22.5, y: 18.5 }, { x: 22.5, y: 24.5 });
};

const panteon: AreaGenerator = (seed) => {
  const a = skeleton(seed);
  garden(a, 3, 21);
  const b0 = a.block(4, 12, 16, 5, PY_GALERIA);
  lapachos(a, b0);
  critter(a, 'terere', 8.5, 22.4);
  // Panteón de los Héroes on Plaza de los Héroes.
  a.paint(24, 11, 24, 15, (x, y) => (x === 35 || y === 23 ? 'k' : (x * 7 + y * 3) % 13 === 0 ? 'f' : 'g'));
  solidLandmark(a, 'panteonHeroes', 29, 11, PY_SIZE.panteon.w, PY_SIZE.panteon.h);
  a.plazas.push({ x: 24, y: 11, w: 24, h: 15 });
  for (const [x, y] of [[25.5, 14], [46, 14], [25.5, 19.5], [46, 19.5]] as const) critter(a, 'lapacho', x, y);
  for (const x of [26, 31, 38, 43]) a.prop('bench', x, 25.3);
  a.prop('pigeons', 33.5, 22.6);
  critter(a, 'terere', 27.5, 24.4);
  critter(a, 'terere', 43.5, 24.4);
  critter(a, 'terere', 40.5, 7.4);
  // Right: the Mercado 4, stalls under the trees.
  a.paint(51, 11, 18, 15, () => 'k');
  a.plazas.push({ x: 51, y: 11, w: 18, h: 15 });
  for (const y of [14, 18.5, 23]) for (let x = 53; x < 68; x += 3.6) a.prop('stall', x, y);
  critter(a, 'lapacho', 66.5, 25.4);
  // Lower row.
  for (const [x, s] of [[4, PY_COLONIAL], [27, COLONIAL], [51, PY_GALERIA]] as const) {
    const b = a.block(x, 30, 16, s === PY_GALERIA ? 5 : 6, s);
    lapachos(a, b);
  }
  critter(a, 'terere', 58, 37.4);
  return a.build({ x: 22.5, y: 18.5 }, { x: 22.5, y: 24.5 });
};

const sec = (gen: AreaGenerator, salt: number): Section => ({ gen, salt });

export const generate: AreaGenerator = (seed) => compose(seed, [[sec(palacio, 1), sec(panteon, 2)]]);
