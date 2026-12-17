import { registerCritter } from '../critters';
import type { Legend, Matrix } from '../pixelMatrix';

/**
 * Animated life of Colombia (registered critters; see art/critters.ts):
 * Cartagena's horse carriages and palenqueras, Medellín's Metrocable cabins
 * and silleteros, Barranquilla's marimondas, cumbia dancers and river boats,
 * Cali's fruit carts and salsa dancers, the Eje Cafetero's Willys jeeps.
 * All drawn facing RIGHT, bottom-centre anchored.
 */

/** Pad rows (and frames) to one size so sheets line up. */
function pad(frames: string[][]): Matrix[] {
  const w = Math.max(...frames.flat().map((r) => r.length));
  const h = Math.max(...frames.map((f) => f.length));
  return frames.map((f) => [...Array<string>(h - f.length).fill(''), ...f].map((r) => r.padEnd(w, '.')));
}

// --- Cartagena -------------------------------------------------------------------

const COCHE_TOP = [
  '...kkkkkkkkkkkkk..................',
  '..kRRRRRRRRRRRRRk.........ee......',
  '..kr.r.r.r.r.r.rk.hhh....eWWe.....',
  '..k.............k.sss....WWWWw....',
  '..k.............kjjjj...WWW.Www...',
  '.ccccccccccccccccjjjj..WWW...ww...',
  '.cCCCCCCCCCCCCCCcjjjjlWWWW........',
  '.cCCCCCCCCCCCCCCcccc.WWWWWWWWW....',
  '.ccccccccccccccccccc.WWWWWWWWWW...',
  '..kkkkkkkkkkkkkkkkk.TWWWWWWWWWW...',
  '....y.......y......T..WWWWWWWW....',
];
const COCHE: Matrix[] = pad([
  [
    ...COCHE_TOP,
    '..yyyyy...yyyyy.......W.W...W.W...',
    '.yy.y.yy.yy.y.yy......W.W...W.W...',
    '.y.yyy.y.y.yyy.y......W.W...W.W...',
    '.yy.y.yy.yy.y.yy......d.d...d.d...',
    '..yyyyy...yyyyy...................',
  ],
  [
    ...COCHE_TOP,
    '..yyyyy...yyyyy.......W..W.W...W..',
    '.yy.y.yy.yy.y.yy......W..W.W...W..',
    '.y.yyy.y.y.yyy.y.....W...W..W..W..',
    '.yy.y.yy.yy.y.yy.....d...d..d...d.',
    '..yyyyy...yyyyy...................',
  ],
]);
const COCHE_LEGEND: Legend = {
  k: 'night', R: 'red', r: 'yellow', c: 'night', C: 'slate', h: 'paper', s: 'skinDk', j: 'paper',
  W: 'paper', w: 'fog', e: 'fog', T: 'fog', d: 'slate', y: 'red', l: 'brown',
};
registerCritter('cartagena-coche', { frames: COCHE, legend: COCHE_LEGEND, outline: true });
registerCritter('cartagena-coche-parado', { frames: COCHE, legend: COCHE_LEGEND, outline: true, shadow: [26, 5], motion: { fps: 0 } });

/** Palenquera: a bowl of tropical fruit balanced on her head, a bright ruffled dress. */
const PALENQUERA: Matrix[] = pad([
  [
    '....o.y.r.g.o....',
    '...yrgoyrgoryg...',
    '..bbbbbbbbbbbbb..',
    '...bbbbbbbbbbb...',
    '..a....hhh....a..',
    '..a...hsssh...a..',
    '..a....sss....a..',
    '...a..YYYYY..a...',
    '....aaYYYYYaa....',
    '......YYYYY......',
    '.....RRRRRRR.....',
    '....BBBBBBBBB....',
    '...RRRRRRRRRRR...',
    '..BBBBBBBBBBBBB..',
    '..PPPPPPPPPPPPP..',
    '......s...s......',
    '......k...k......',
  ],
  [
    '....o.y.r.g.o....',
    '...yrgoyrgoryg...',
    '..bbbbbbbbbbbbb..',
    '...bbbbbbbbbbb...',
    '..a....hhh....a..',
    '..a...hsssh...a..',
    '..a....sss....a..',
    '...a..YYYYY..a...',
    '....aaYYYYYaa....',
    '......YYYYY......',
    '......RRRRRRR....',
    '.....BBBBBBBBB...',
    '....RRRRRRRRRRR..',
    '...BBBBBBBBBBBBB.',
    '...PPPPPPPPPPPPP.',
    '.......s...s.....',
    '.......k...k.....',
  ],
]);
registerCritter('cartagena-palenquera', {
  frames: PALENQUERA,
  legend: { o: 'orange', y: 'yellow', r: 'red', g: 'grass', b: 'fog', a: 'skinDk', h: 'night', s: 'skinDk', Y: 'orange', R: 'rose', B: 'celeste', P: 'yellow', k: 'night' },
  outline: true,
  shadow: [14, 4],
  motion: { fps: 0 },
});

/** Wooden boat (Cartagena's lanchas, the Magdalena's chalupas). */
const BOAT: Matrix[] = pad([
  [
    '...........h..............',
    '..........hhh.............',
    '..........sss.............',
    '.........jjjjj............',
    '.........jjjjj..........m.',
    'bbbbbbbbbbbbbbbbbbbbbbbbbm',
    '.bBBBBBBBBBBBBBBBBBBBBBBb.',
    '..bbbbbbbbbbbbbbbbbbbbbb..',
    '...wwwwwwwwwwwwwwwwwwww...',
  ],
]);
registerCritter('cartagena-lancha', {
  frames: BOAT,
  legend: { h: 'yellow', s: 'skinDk', j: 'paper', b: 'navy', B: 'celeste', m: 'slate', w: 'celeste' },
  motion: { ax: 36, speed: 0.06, bob: 1 },
});
registerCritter('barranquilla-chalupa', {
  frames: BOAT,
  legend: { h: 'paper', s: 'skin', j: 'red', b: 'brownDk', B: 'grass', m: 'night', w: 'celeste' },
  motion: { ax: 20, ay: 0, speed: 0.05, bob: 1 },
});

// --- Medellín --------------------------------------------------------------------

/** Metrocable gondola: hanger, light body, band of windows, the Metro's green stripe. */
const CABINA: Matrix[] = pad([
  [
    '.....kk.....',
    '.....k......',
    '.....k......',
    '..kkkkkkk...',
    '.kffffffffk.',
    'kfnnnnnnnnfk',
    'kfncnnncnnfk',
    'kfnnnnnnnnfk',
    'kffffffffffk',
    'kfGGGGGGGGfk',
    '.kffffffffk.',
    '..kkkkkkkk..',
  ],
]);
registerCritter('medellin-cabina', {
  frames: CABINA,
  legend: { k: 'night', f: 'bone', n: 'navy', c: 'celeste', G: 'grassDk' },
  // Along the cable painted on the hillside (world/countries/colombia/styles.ts METROCABLE).
  motion: { path: 'linear', ax: 264, ay: 92, speed: 0.045, flip: false, air: true },
});

/** Silletero: a wooden silleta of flowers on his back, walking to the Feria de las Flores. */
const SILL_TOP = [
  'FFFFFFFFF......',
  'FrFyFlFrF......',
  'FFFFFFFFF......',
  'FyFrFlFyFF.....',
  'FFFFFFFFFF.....',
  'wwwwwwwwwwhh...',
  'w........hhhh..',
  'w........sss...',
  'w.......jjjj...',
  'w.......jjjja..',
  'w.......jjjj...',
  '........pppp...',
];
registerCritter('medellin-silletero', {
  frames: pad([
    [...SILL_TOP, '........p..p...', '........k..k...'],
    [...SILL_TOP, '.......p....p..', '.......k....k..'],
  ]),
  legend: { F: 'grass', r: 'red', y: 'yellow', l: 'lilac', w: 'brown', h: 'sand', s: 'skinDk', j: 'paper', a: 'skinDk', p: 'navy', k: 'night' },
  outline: true,
  shadow: [14, 4],
  motion: { ax: 40, speed: 0.12, fps: 4 },
});

// --- Barranquilla ----------------------------------------------------------------

/** Marimonda: the carnival's big-eared, long-nosed mask and a patchwork suit; dancing. */
const MARIMONDA: Matrix[] = pad([
  [
    '..EE........EE..',
    '.EeeE......EeeE.',
    '.EeeEMMMMMMEeeE.',
    '..EEMwkMMwkMEE..',
    '....MMMMMMMM....',
    'a...MMMnnMMM...a',
    '.a...MMnnMM...a.',
    '..aPPQQnnRRQQa..',
    '...PPQQnnRRQQ...',
    '...YYGGnnBBYY...',
    '...YYGG..BBYY...',
    '...RRQQPPGGRR...',
    '....BB....YY....',
    '....BB....YY....',
    '....kk....kk....',
  ],
  [
    '................',
    '..EE........EE..',
    '.EeeE......EeeE.',
    '.EeeEMMMMMMEeeE.',
    '..EEMwkMMwkMEE..',
    '....MMMMMMMM....',
    '....MMMnnMMM....',
    '...aPPQnnRRQa...',
    '..a.PPQnnRRQ.a..',
    '.a.YYGGnnBBYY.a.',
    '...YYGG..BBYY...',
    '...RRQQPPGGRR...',
    '...BB......YY...',
    '..BB........YY..',
    '..kk........kk..',
  ],
]);
registerCritter('barranquilla-marimonda', {
  frames: MARIMONDA,
  legend: { E: 'red', e: 'yellow', M: 'blue', w: 'paper', k: 'night', n: 'red', a: 'yellow', P: 'red', Q: 'yellow', R: 'celeste', G: 'grass', B: 'blue', Y: 'orange' },
  outline: true,
  shadow: [14, 4],
  motion: { ax: 10, speed: 0.6, fps: 3, bob: 1 },
});

/** Cumbia dancer: flowers in her hair, the wide pollera swirling. */
const CUMBIA: Matrix[] = pad([
  [
    '.....fff.......',
    '....hhhhh......',
    '....hsssh......',
    '.....sss.......',
    '....WWWWW......',
    '...sWWWWWs.....',
    '..s.WWWWW.s....',
    '.s.WWWWWWW.s...',
    '.sWWWWWWWWWs...',
    '.WRWWWWWWWRW...',
    'WWWWWWWWWWWWW..',
    'RRRRRRRRRRRRR..',
    'WWWWWWWWWWWWW..',
    'YYYYYYYYYYYYY..',
    '.....s.s.......',
    '.....k.k.......',
  ],
  [
    '.....fff.......',
    '....hhhhh......',
    '....hsssh......',
    '.....sss.......',
    '...sWWWWWs.....',
    '..s.WWWWW.s....',
    '.s..WWWWW..s...',
    '...WWWWWWW.....',
    '..WWWWWWWWW....',
    '.WRWWWWWWWRW...',
    'WWWWWWWWWWWWWW.',
    'RRRRRRRRRRRRRRR',
    'WWWWWWWWWWWWWW.',
    '.YYYYYYYYYYYY..',
    '......s.s......',
    '......k.k......',
  ],
]);
registerCritter('barranquilla-cumbia', {
  frames: CUMBIA,
  legend: { f: 'red', h: 'night', s: 'skinDk', W: 'paper', R: 'red', Y: 'yellow', k: 'night' },
  outline: true,
  shadow: [16, 4],
  motion: { ax: 6, speed: 0.8, fps: 2 },
});

// --- Cali ------------------------------------------------------------------------

/** Fruit cart under a parasol: lulo, mango biche, chontaduro. */
registerCritter('cali-carreta', {
  frames: pad([
    [
      '......UUUUUUUUU.......',
      '...UUuUUuUUuUUuUU.....',
      '.UUUuUUUuUUUuUUUuUU...',
      '..........k...........',
      '..........k...........',
      '..........k...........',
      '..gyyoggyyoorrgg......',
      '..cccccccccccccccc....',
      '..cGGGGGGGGGGGGGGc....',
      '..cccccccccccccccc....',
      '...l............l.....',
      '..www..........www....',
      '..w.w..........w.w....',
      '..www..........www....',
    ],
  ]),
  legend: { U: 'yellow', u: 'grassDk', k: 'night', g: 'grass', y: 'yellow', o: 'orange', r: 'red', c: 'brown', G: 'paper', l: 'brownDk', w: 'night' },
  shadow: [20, 6],
});

/** A salsa couple who never stop dancing. */
registerCritter('cali-pareja', {
  frames: pad([
    [
      '...hh.....hh....',
      '..hssh...hssh...',
      '...ss.....ss....',
      '..WWWW.aa.RRRR..',
      '.aWWWWa..aRRRR..',
      '..WWWW...RRRRR..',
      '..WWWW..RRRRRR..',
      '..nnnn.RRRRRRRR.',
      '..n..n....ss....',
      '..n..n...s..s...',
      '..k..k...k..k...',
    ],
    [
      '...hh.....aa....',
      '..hssh....hh....',
      '...ss....hssh...',
      '..WWWW....ss....',
      '.aWWWWaaRRRRRR..',
      '..WWWW.RRRRRRRR.',
      '..WWWWRRRRRRRRRR',
      '..nnnn...RRRR...',
      '..n..n....ss....',
      '..n..n....ss....',
      '..k..k....kk....',
    ],
  ]),
  legend: { h: 'night', s: 'skinDk', W: 'paper', a: 'skinDk', R: 'red', n: 'night', k: 'ink' },
  outline: true,
  shadow: [20, 6],
  motion: { fps: 3 },
});

// --- Eje Cafetero ------------------------------------------------------------------

const WILLYS_TOP = [
  '...ssSSssSSppss.............',
  '..sSSsSSsSSpppsp............',
  '..rrrrrrrrrrrrrrr...........',
  '..r.............r...........',
  '..r....hh.......r...........',
  '..r...hffh......r...........',
  '..GGGGGGGGGGGGGGGGgg........',
  '..GnnnnnnnGGnnnnnGgg........',
  '..GGGGGGGGGGGGGGGGGGGGGGGG..',
  '..GGGGGGGGGGGGGGGGGGGGGGGGGy',
  '..kkkkkkkkkkkkkkkkkkkkkkkkkk',
];
const WILLYS: Matrix[] = pad([
  [...WILLYS_TOP, '...www...............www....', '..wwhww.............wwhww...', '...www...............www....'],
  [...WILLYS_TOP, '...www...............www....', '..whwww.............whwww...', '...www...............www....'],
]);
const WILLYS_BASE: Legend = { s: 'sand', S: 'brown', p: 'grass', r: 'night', h: 'night', n: 'navy', k: 'night', w: 'ink', y: 'yellow', g: 'celeste' };
registerCritter('cafetero-willys', { frames: WILLYS, legend: { ...WILLYS_BASE, G: 'red', f: 'skinDk' }, outline: true });
registerCritter('cafetero-willys-parado', { frames: WILLYS, legend: { ...WILLYS_BASE, G: 'celeste', f: 'skinDk' }, outline: true, shadow: [26, 5], motion: { fps: 0 } });
