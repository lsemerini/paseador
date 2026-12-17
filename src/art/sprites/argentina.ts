import { registerCritter } from '../critters';

/**
 * Animated life of Argentina's north and centre (registered critters; see
 * art/critters.ts): Salta's pink lapachos and orange trees, students with
 * their books on Córdoba's benches, fishermen on Rosario's costanera,
 * sailboats on the Paraná, a rowboat on Mendoza's park lake.
 */

type Grid = string[][];
const grid = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill('.'));
const rows = (g: Grid) => g.map((r) => r.join(''));
const noise = (x: number, y: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** A round crown on a short trunk: `fill(x, y, lit)` picks each pixel's char. */
function crownTree(w: number, h: number, crownH: number, fill: (x: number, y: number, lit: boolean, edge: boolean) => string): string[] {
  const g = grid(w, h);
  const cx = (w - 1) / 2;
  const cy = crownH / 2;
  for (let y = 0; y < crownH; y++)
    for (let x = 0; x < w; x++) {
      const dx = (x - cx) / (w / 2);
      const dy = (y - cy) / (crownH / 2);
      const r = dx * dx + dy * dy + (noise(x, y) - 0.5) * 0.25;
      if (r > 1) continue;
      g[y]![x] = fill(x, y, dx + dy < -0.3, r > 0.75);
    }
  for (let y = crownH - 2; y < h; y++) {
    g[y]![Math.floor(cx)] = 't';
    g[y]![Math.floor(cx) + 1] = 'T';
  }
  g[crownH - 3]![Math.floor(cx) - 2] = 't';
  g[crownH - 4]![Math.floor(cx) + 3] = 'T';
  return rows(g);
}

/** Lapacho rosado in bloom. */
registerCritter('ar-lapacho', {
  frames: [crownTree(26, 34, 24, (x, y, lit, edge) => (noise(x * 3, y) < 0.08 ? 'w' : edge ? 'd' : lit ? 'l' : noise(x, y * 5) < 0.22 ? 'd' : 'p'))],
  legend: { p: 'rose', l: 'rose', d: 'brick', w: 'lilac', t: 'brown', T: 'brownDk' },
  shadow: [22, 5],
});

/** Orange tree (naranjo) of Salta's veredas: dark leaves, oranges. */
registerCritter('ar-naranjo', {
  frames: [crownTree(16, 22, 15, (x, y, lit, edge) => (noise(x * 7, y * 3) < 0.13 ? 'o' : edge ? 'd' : lit ? 'g' : 'd'))],
  legend: { g: 'grassDk', d: 'leaf', o: 'orange', t: 'brown', T: 'brownDk' },
  shadow: [16, 4],
});

/** A student on a bench with a book (turns the page now and then). */
const STUDENT = [
  '...hhh.......',
  '..hhhhh......',
  '..hsss.......',
  '..ssss.......',
  '.bjjjjb......',
  '.bjjjjwwy....',
  '.bjjjjwwy....',
  '..pppppp.....',
  'kkkkkkkkkkkkk',
  '.pp...pp.....',
  '.pp...pp.....',
  '.kk.k.kk...k.',
];
registerCritter('ar-estudiante', {
  frames: [STUDENT, STUDENT.map((r, i) => (i === 5 || i === 6 ? r.replace('wwy', 'yww') : r))],
  legend: { h: 'brownDk', s: 'skin', j: 'celeste', b: 'red', w: 'paper', y: 'yellow', p: 'navy', k: 'brownDk' },
  outline: true,
  shadow: [14, 4],
});

/** A fisherman on the costanera wall, rod over the Paraná. */
const FISHER = [
  '..........r.......',
  '.........r........',
  '..cc....r.........',
  '.cccc..r..........',
  '..ss..r...........',
  '.gggggr...........',
  '.ggggg............',
  '.ppppp...m........',
  '.pp.pp..mmm.......',
  '.kk.kk..mmm.......',
];
registerCritter('ar-pescador', {
  frames: [FISHER, FISHER.map((r, i) => (i < 5 ? r.slice(1) + '.' : r))],
  legend: { c: 'grassDk', s: 'skin', g: 'orange', p: 'slate', k: 'ink', r: 'brownDk', m: 'fog' },
  outline: true,
  shadow: [12, 4],
});

/** A small sailboat on the Paraná. */
registerCritter('ar-velero', {
  frames: [
    [
      '.......k.......',
      '.......kw......',
      '......rkww.....',
      '......rkwww....',
      '.....rrkwwww...',
      '.....rrkwwwww..',
      '....rrrkwwwwww.',
      '.......k.......',
      'bbbbbbbbbbbbbbb',
      '.bbbbbbbbbbbbb.',
      '..cccccccccccc.',
    ],
  ],
  legend: { k: 'brownDk', w: 'paper', r: 'celeste', b: 'paper', c: 'tile' },
  motion: { path: 'sine', ax: 60, speed: 0.05, bob: 1 },
});

/** A rowboat on the park lake. */
registerCritter('ar-bote', {
  frames: [
    [
      '.....hh......',
      '....ssss.....',
      '...ggggg.....',
      'o..ggggg...o.',
      '.obbbbbbbbo..',
      '..bwwwwwwb...',
      '...bbbbbb....',
    ],
    [
      '.....hh......',
      '....ssss.....',
      '...ggggg.....',
      '.o.ggggg..o..',
      '..obbbbbbo...',
      '..bwwwwwwb...',
      '...bbbbbb....',
    ],
  ],
  legend: { h: 'brownDk', s: 'skin', g: 'yellow', o: 'brown', b: 'red', w: 'paper' },
  outline: true,
  motion: { path: 'sine', ax: 40, speed: 0.12, fps: 2, bob: 1 },
});
