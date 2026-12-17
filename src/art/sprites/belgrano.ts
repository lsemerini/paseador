import type { Legend, Matrix } from '../pixelMatrix';
import type { SheetDef } from './sheet';

/**
 * Belgrano's life: red paper lanterns strung across Arribeños (swaying), the
 * dragon dance troupe of the Barrio Chino, and milonga couples dancing by the
 * glorieta in the Barrancas. Drawn facing RIGHT, anchored bottom-centre.
 */

type Grid = string[][];
const grid = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill('.'));
const put = (g: Grid, x: number, y: number, c: string) => {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0]!.length) g[y]![x] = c;
};
const rows = (g: Grid): Matrix => g.map((r) => r.join(''));

// --- Lanterns: two posts on the veredas, a sagging cord, seven farolitos. ----

const LANTERN_W = 80;
const LANTERN_H = 46;

function lanternFrame(sway: number): Matrix {
  const g = grid(LANTERN_W, LANTERN_H);
  // Posts with a little gold finial and a foot.
  for (const px of [1, LANTERN_W - 3]) {
    for (let y = 5; y < LANTERN_H; y++) {
      put(g, px, y, 'k');
      put(g, px + 1, y, y % 6 === 0 ? 'R' : 'K');
    }
    put(g, px, 4, 'y');
    put(g, px + 1, 4, 'y');
    put(g, px, 3, 'y');
    for (let i = -1; i <= 2; i++) put(g, px + i, LANTERN_H - 1, 'k');
  }
  const cordY = (x: number) => Math.round(6 + 9 * (1 - ((x - LANTERN_W / 2) / (LANTERN_W / 2 - 2)) ** 2));
  for (let x = 3; x < LANTERN_W - 3; x++) put(g, x, cordY(x), 's');
  for (let i = 0; i < 7; i++) {
    const cx = 10 + i * 10;
    const top = cordY(cx) + 1;
    // Neighbouring lanterns swing a little out of step.
    const d = i % 2 ? sway : -sway;
    put(g, cx, top, 's');
    put(g, cx + (d > 0 ? 1 : d < 0 ? -1 : 0), top + 1, 's');
    const bx = cx + d - 2;
    const by = top + 2;
    const big = i === 3;
    const h = big ? 8 : 6;
    for (let x = 1; x < 4; x++) put(g, bx + x, by, 'y');
    for (let y = 1; y < h - 1; y++)
      for (let x = 0; x < 5; x++) {
        const edge = x === 0 || x === 4;
        put(g, bx + x, by + y, edge ? 'R' : x === 1 && y < h - 3 ? 'o' : y % 2 === 0 && !edge ? 'r' : 'r');
      }
    // Ribs.
    for (let y = 2; y < h - 1; y += 2) put(g, bx + 2, by + y, 'R');
    for (let x = 1; x < 4; x++) put(g, bx + x, by + h - 1, 'y');
    put(g, bx + 2, by + h, 'y');
    put(g, bx + 2, by + h + 1, 'y');
  }
  return rows(g);
}

const LANTERN_LEGEND: Legend = { k: 'night', K: 'slate', y: 'yellow', r: 'red', R: 'brickDk', o: 'orange', s: 'brownDk' };

// --- Dragon dance: a long red-and-gold dragon on poles, four dancers. --------

const DRAGON_HEAD: Matrix = [
  '...yy...y.....',
  '....yy.yy.....',
  '..yyrrrrry....',
  '.yrrrrrrrrr...',
  'yrrrwwkrrrrr..',
  'yrrrwkkrrrrrr.',
  'yrrrrrrrrrrrrr',
  'yyrrrrrrryyyyy',
  '.yrrrrrrwppp..',
  '.yyrrrrwwwwww.',
  '..yyyrrrrrrr..',
  '...w.w.yyy....',
  '..w...w.......',
];

function dragonFrame(f: number): Matrix {
  const W = 66;
  const H = 27;
  const g = grid(W, H);
  const phase = (f * Math.PI) / 2;
  const cy = (x: number) => Math.round(10 + 2.6 * Math.sin(x * 0.22 - phase));
  const bodyEnd = 52;
  // Poles first (behind the body), then the body, the head, the dancers.
  const poles = [10, 22, 34, 46];
  for (const x of poles) for (let y = cy(x) + 2; y < 19; y++) put(g, x, y, 'b');
  for (let x = 2; x < bodyEnd; x++) {
    const c = cy(x);
    const thick = x < 8 ? 2 + Math.floor(x / 3) : 6;
    for (let k = 0; k < thick; k++) {
      const y = c - Math.floor(thick / 2) + k;
      const scale = (x + y * 2) % 5 === 0;
      put(g, x, y, k === 0 ? 'y' : k === thick - 1 ? 'o' : scale ? 'y' : 'r');
    }
    // Mane spikes along the back.
    if (x % 3 === 0 && x > 6) put(g, x, c - Math.floor(thick / 2) - 1, 'y');
    // Fringe under the belly.
    if (x % 2 === 0 && x > 6) put(g, x, c + 3, 'w');
  }
  // Tail tuft.
  for (const [dx, dy] of [[0, -1], [1, -2], [0, 0], [1, 1], [-1, -1]]) put(g, 2 + dx!, cy(2) + dy!, 'y');
  // Head, bobbing with the body.
  const hy = cy(bodyEnd) - 7;
  DRAGON_HEAD.forEach((row, j) => [...row].forEach((c, i) => c !== '.' && put(g, bodyEnd - 1 + i, hy + j, c)));
  // The dancers: legs under each pole, stepping out of phase.
  poles.forEach((x, i) => {
    const step = (f + i) % 2;
    for (let y = 18; y < 20; y++) for (let k = -1; k <= 1; k++) put(g, x + k, y, 'Y');
    for (let y = 20; y < H - 1; y++) {
      put(g, x - 1 - (step && y > 22 ? 1 : 0), y, 'n');
      put(g, x + 1 + (!step && y > 22 ? 1 : 0), y, 'n');
    }
    put(g, x - 1 - step, H - 1, 'k');
    put(g, x + 1 + (1 - step), H - 1, 'k');
  });
  return rows(g);
}

const DRAGON_LEGEND: Legend = { y: 'yellow', r: 'red', o: 'orange', w: 'paper', k: 'ink', p: 'rose', b: 'brown', n: 'night', Y: 'yellow' };

// --- Milonga couple: an embrace, a step, a gancho, a lean. ------------------

const MILONGA: Matrix[] = [
  [
    '....kkk.........',
    '...kkkkk...hh...',
    '....sss...hhhh..',
    '....sss..sssh...',
    '....nwnssss.....',
    '...nnwnnsrrr....',
    '...nnnnnnrrrr...',
    '...nnnn.nrrrr...',
    '....nnn.rrrrr...',
    '....nnn..rrr....',
    '....nnn..rrrr...',
    '....nnn.rrrrr...',
    '....n.n.rrrrrr..',
    '....n.n.rrrrrrr.',
    '....n.n...s.s...',
    '....n.n...s.s...',
    '....n.n...s.s...',
    '...kk.kk..k..k..',
  ],
  [
    '....kkk.........',
    '...kkkkk...hh...',
    '....sss...hhhh..',
    '....sss..sssh...',
    '....nwnssss.....',
    '...nnwnnsrrr....',
    '...nnnnnnrrrr...',
    '...nnnn.nrrrr...',
    '....nnn.rrrrr...',
    '....nnn..rrr....',
    '....nnn..rrrr...',
    '...nnnn.rrrrrr..',
    '...n..n.rrrrrrr.',
    '..n...n..rrrrrr.',
    '..n...n...s..s..',
    '..n...n...s...s.',
    '..n...n...s...s.',
    '.kk...kk..k...kk',
  ],
  [
    '....kkk.........',
    '...kkkkk...hh...',
    '....sss...hhhh..',
    '....sss..sssh...',
    '....nwnssss.....',
    '...nnwnnsrrr....',
    '...nnnnnnrrrr...',
    '...nnnn.nrrrr...',
    '....nnn.rrrrr...',
    '....nnn..rrr....',
    '....nnn..rrrr...',
    '....nnn.rrrrrr..',
    '....n.n.rrrrrrr.',
    '....n.n..rr.rsss',
    '....n.n...s..sk.',
    '....n.n...s.....',
    '....n.n...s.....',
    '...kk.kk..k.....',
  ],
  [
    '.....kkk........',
    '....kkkkk...hh..',
    '.....sss...hhhh.',
    '.....sss..sssh..',
    '.....nwnssss....',
    '....nnwnnsrrr...',
    '....nnnnnnrrrr..',
    '....nnnn.nrrrr..',
    '.....nnn.rrrrr..',
    '.....nnn..rrr...',
    '....nnn...rrrr..',
    '....nnn..rrrrr..',
    '...n..n..rrrrrr.',
    '...n..n..rrrrrrr',
    '...n..n....s.s..',
    '...n..n....s.s..',
    '...n..n....s.s..',
    '..kk..kk...k..k.',
  ],
];

const milongaLegend = (dress: 'red' | 'lilacDk' | 'navy'): Legend => ({ k: 'ink', s: 'skin', n: 'night', w: 'paper', h: 'brownDk', r: dress });

export const SPRITES: SheetDef[] = [
  { key: 'belgrano-lanterns', frames: [lanternFrame(0), lanternFrame(1), lanternFrame(0), lanternFrame(-1)], legend: LANTERN_LEGEND },
  { key: 'belgrano-dragon', frames: [0, 1, 2, 3].map(dragonFrame), legend: DRAGON_LEGEND, outline: true },
  { key: 'belgrano-milonga-0', frames: MILONGA, legend: milongaLegend('red'), outline: true },
  { key: 'belgrano-milonga-1', frames: MILONGA, legend: milongaLegend('lilacDk'), outline: true },
  { key: 'belgrano-milonga-2', frames: MILONGA, legend: milongaLegend('navy'), outline: true },
];
