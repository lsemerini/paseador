import { registerCritter, type CritterArt } from '../critters';
import type { Matrix } from '../pixelMatrix';

/**
 * Animated life of Venezuela (art/critters.ts): the Ávila teleférico cabins,
 * guacamayas flying over Caracas, araguaney trees in yellow bloom, the
 * arepera, the por puesto minibuses (lane vehicles: 'critter-caracas-porpuesto'),
 * and on Lake Maracaibo: lanchas, far-off oil derricks, the gaita players and
 * the Catatumbo storm flickering over the lake.
 */

type Grid = string[][];
const grid = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill('.'));
const put = (g: Grid, x: number, y: number, c: string) => {
  const r = g[Math.round(y)];
  const xi = Math.round(x);
  if (r && xi >= 0 && xi < r.length) r[xi] = c;
};
const box = (g: Grid, x: number, y: number, w: number, h: number, c: string) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(g, i, j, c);
};
const rows = (g: Grid): Matrix => g.map((r) => r.join(''));

// --- Teleférico cabin (rides the cable over the Ávila backdrop) --------------------------
/**
 * Two cabins on the cable from Maripérez (section px 552, 104) up to the
 * summit (832, 14): homes at the midpoint, half the run each way, in opposite directions.
 */
const CABIN: CritterArt = {
  frames: [
    [
      '....k....',
      '....k....',
      '..kkkkk..',
      '.rrrrrrr.',
      '.rgGrgGr.',
      '.rggrggr.',
      '.rrrrrrr.',
      '..RRRRR..',
    ],
  ],
  legend: { k: 'night', r: 'red', R: 'brickDk', g: 'celeste', G: 'paper' },
};
registerCritter('caracas-cabina-sube', { ...CABIN, motion: { path: 'linear', ax: 140, ay: -45, speed: 0.1, flip: false, air: true } });
registerCritter('caracas-cabina-baja', { ...CABIN, motion: { path: 'linear', ax: -140, ay: 45, speed: 0.1, flip: false, air: true } });

// --- Guacamayas: scarlet (red, yellow, blue) and blue-and-yellow --------------------------
const MACAW: Matrix[] = [
  // Wings up.
  [
    '..B.....B...',
    '..BY...YB...',
    '...YR.RY....',
    '....RRRwk...',
    '...RRRRR....',
    '..RR........',
    '.RR.........',
  ],
  // Wings down.
  [
    '............',
    '............',
    '....RRRwk...',
    '..YYRRRR....',
    '.BB.YRYY....',
    'RR...B.B....',
    '............',
  ],
];
registerCritter('caracas-guacamaya', {
  frames: MACAW,
  legend: { R: 'red', Y: 'yellow', B: 'blue', w: 'paper', k: 'ink' },
  outline: true,
  motion: { path: 'circle', ax: 46, ay: 14, speed: 0.55, fps: 5, air: true },
});
registerCritter('caracas-guacamaya-azul', {
  frames: MACAW,
  legend: { R: 'blue', Y: 'yellow', B: 'navy', w: 'paper', k: 'ink' },
  outline: true,
  motion: { path: 'circle', ax: 38, ay: 18, speed: 0.48, fps: 5, air: true },
});

// --- Araguaney: the national tree, a crown of pure yellow --------------------------------
function araguaney(): Matrix {
  const W = 26;
  const H = 34;
  const g = grid(W, H);
  const cx = 13;
  for (let y = 18; y < H; y++) {
    put(g, cx, y, 't');
    put(g, cx + 1, y, 'T');
  }
  // Branches.
  for (let i = 0; i < 6; i++) {
    put(g, cx - 1 - i * 0.7, 18 - i, 't');
    put(g, cx + 2 + i * 0.7, 18 - i, 'T');
  }
  // Crown: blobs of yellow with orange shade and a few green leaves.
  const blobs: [number, number, number][] = [[13, 9, 8], [7, 12, 6], [19, 12, 6], [10, 5, 5], [17, 5, 5], [13, 14, 6]];
  for (const [bx, by, r] of blobs)
    for (let y = by - r; y <= by + r; y++)
      for (let x = bx - r; x <= bx + r; x++) {
        const d = ((x - bx) ** 2 + ((y - by) * 1.2) ** 2) / (r * r);
        if (d > 1) continue;
        const n = (x * 7 + y * 13) % 11;
        put(g, x, y, y > by + r * 0.4 ? (n < 3 ? 'O' : 'o') : n === 0 ? 'w' : n === 5 ? 'o' : 'y');
      }
  // Fallen flowers on the ground.
  for (const x of [5, 9, 16, 20, 22, 3]) put(g, x, H - 1, 'y');
  return rows(g);
}
registerCritter('caracas-araguaney', {
  frames: [araguaney()],
  legend: { t: 'brown', T: 'brownDk', y: 'yellow', o: 'orange', O: 'brown', w: 'paper' },
  shadow: [22, 5],
});

// --- Arepera: a little cart with an awning and AREPAS --------------------------------------
registerCritter('caracas-arepera', {
  frames: [
    [
      '.yryryryryryryryryr.',
      'yryryryryryryryryryr',
      '.p................p.',
      '.p.....s..ss......p.',
      '.p....sss.ss..ss..p.',
      'wwwwwwwwwwwwwwwwwwww',
      'wAAAAAAAAAAAAAAAAAAw',
      'wAaAAaAAaaAAaAAaAAAw',
      'wwwwwwwwwwwwwwwwwwww',
      '.kk..............kk.',
      '.kk..............kk.',
    ],
    [
      '.yryryryryryryryryr.',
      'yryryryryryryryryryr',
      '.p......f.........p.',
      '.p.....s..ss..f...p.',
      '.p....sss.ss..ss..p.',
      'wwwwwwwwwwwwwwwwwwww',
      'wAAAAAAAAAAAAAAAAAAw',
      'wAaAAaAAaaAAaAAaAAAw',
      'wwwwwwwwwwwwwwwwwwww',
      '.kk..............kk.',
      '.kk..............kk.',
    ],
  ],
  // Stripes in the flag's colours, golden arepas on the griddle, steam now and then.
  legend: { y: 'yellow', r: 'red', p: 'stone', s: 'sand', w: 'paper', A: 'blue', a: 'yellow', k: 'night', f: 'fog' },
  motion: { fps: 2 },
  shadow: [22, 5],
});

// --- Por puesto: the white-and-blue minibus that stops anywhere ----------------------------
function porPuesto(hub: boolean): Matrix {
  const W = 32;
  const g = grid(W, 15);
  box(g, 2, 1, 27, 10, 'b');
  box(g, 1, 3, 30, 8, 'b');
  box(g, 2, 1, 27, 1, 'B');
  // Windows.
  for (let x = 4; x < 24; x += 5) box(g, x, 3, 4, 3, 'g');
  box(g, 25, 3, 5, 3, 'G');
  // The blue stripe and the route board.
  box(g, 1, 7, 30, 2, 'n');
  box(g, 6, 0, 14, 1, 'y');
  // Lights.
  put(g, 30, 9, 'l');
  put(g, 1, 9, 'r');
  // Wheels.
  for (const wx of [5, 23]) {
    box(g, wx, 10, 5, 3, 'w');
    put(g, wx + 2, 11, hub ? 'h' : 'w');
    box(g, wx + 1, 13, 3, 1, 'w');
  }
  return rows(g);
}
registerCritter('caracas-porpuesto', {
  frames: [porPuesto(true), porPuesto(false)],
  legend: { b: 'paper', B: 'fog', g: 'navy', G: 'celeste', n: 'blue', y: 'yellow', l: 'yellow', r: 'red', w: 'ink', h: 'fog' },
  outline: true,
});

// --- Lake Maracaibo ----------------------------------------------------------------------
registerCritter('maracaibo-lancha', {
  frames: [
    [
      '.......m........',
      '.......m........',
      '......mmss......',
      '..cccccccccccc..',
      'bbbbbbbbbbbbbbbb',
      '.BBBBBBBBBBBBBB.',
      '..BBBBBBBBBBBB..',
    ],
  ],
  legend: { m: 'brownDk', s: 'paper', c: 'yellow', b: 'red', B: 'paper' },
  motion: { ax: 60, speed: 0.07, bob: 1 },
});
registerCritter('maracaibo-pesca', {
  frames: [
    [
      '..h.......',
      '.hhh......',
      '.sss......',
      'bbbbbbbbbb',
      '.BBBBBBBB.',
    ],
  ],
  legend: { h: 'yellow', s: 'skin', b: 'grassDk', B: 'brownDk' },
  motion: { ax: 24, speed: 0.05, bob: 1 },
});
/** A pumpjack-style oil derrick far out on the lake: tiny lattice tower on a platform. */
registerCritter('maracaibo-torre', {
  frames: [
    [
      '...k...',
      '...k...',
      '..kxk..',
      '..x.x..',
      '.kx.xk.',
      '.x...x.',
      'kxxxxxk',
      'sssssss',
      '.s...s.',
    ],
  ],
  legend: { k: 'slate', x: 'night', s: 'stone' },
  motion: { bob: 0 },
});
/** The Catatumbo storm: a dark cloud far over the lake, lit by silent lightning now and then. */
registerCritter('maracaibo-catatumbo', {
  frames: [
    [
      '......nnnnnn..........',
      '...nnnnnnnnnnnn..nnn..',
      '.nnnnnnnNNnnnnnnnnnnn.',
      'nnnNNNnnnnnnnNNNnnnnnn',
      '.NNNNNNNNNNNNNNNNNNNN.',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
    ],
    [
      '......nnnnnn..........',
      '...nnnnwwnnnnn..nnn...',
      '.nnnnnnwlwnnnnnnnnnnn.',
      'nnnNNNnwlNNnnNNNnnnnnn',
      '.NNNNNNNlNNNNNNNNNNNN.',
      '.......l..............',
      '........l.............',
      '.......l.l............',
      '......l...l...........',
      '......l...............',
    ],
  ],
  legend: { n: 'slate', N: 'night', w: 'lilac', l: 'paper' },
  motion: { air: true },
});
/** Gaita zuliana: a furro and a cuatro, the music of every December in Maracaibo. */
registerCritter('maracaibo-gaita', {
  frames: [
    [
      '...hh.........hh....',
      '..hhhh.......hhhh...',
      '...ss.........ss....',
      '..rrrr.......yyyy...',
      '.rrrrrr.....yyyyyy..',
      '.srrrrs.cc..syyyys..',
      '..bbbbccccc..nnnn...',
      '..bfffbcc....nnnn...',
      '..bfffb......n..n...',
      '..bbbbb......n..n...',
      '..k..k.......k..k...',
    ],
    [
      '...hh.........hh....',
      '..hhhh.......hhhh...',
      '...ss.........ss....',
      '..rrrr.......yyyy...',
      '.srrrrs.....yyyyyy..',
      '.rrrrrr..cc.syyyys..',
      '..bbbbbcccc..nnnn...',
      '..bfffbcc....nnnn...',
      '..bfffb......n..n...',
      '..bbbbb......n..n...',
      '..k..k.......k..k...',
    ],
  ],
  legend: { h: 'night', s: 'skin', r: 'red', y: 'yellow', b: 'brown', f: 'sand', c: 'brownDk', n: 'navy', k: 'ink' },
  outline: true,
  motion: { fps: 3 },
  shadow: [26, 5],
});
