import { registerCritter } from '../critters';
import type { Matrix } from '../pixelMatrix';

/**
 * Animated life of Argentina's south (registered critters; see art/critters.ts):
 * Bariloche's snowy pines, the lake catamaran and the San Bernardo of the
 * Centro Cívico; Mar del Plata's churro sellers, surfers and sea lions;
 * Ushuaia's fishing boats, cormorants and Magellanic penguins.
 * Bottom-centre anchored, facing RIGHT.
 */

/** A conifer under snow. */
const PINO: Matrix = [
  '........w.........',
  '.......wgw........',
  '......wwgGw.......',
  '.....gwwggG.......',
  '......ggggG.......',
  '.....wwwgggG......',
  '....wwggggggG.....',
  '...gwgggggGGG.....',
  '.....ggggggGG.....',
  '....wwwwgggggG....',
  '...wwgggggggGGG...',
  '..gwggggggggGGG...',
  '....gggggggGGG....',
  '...wwwwwggggggGG..',
  '..wwggggggggggGGG.',
  '.gwgggggggggGGGGG.',
  '..ggggggggggGGGG..',
  '.wwwwwwgggggggGGG.',
  'wwggggggggggggGGGG',
  'gggggggggggGGGGGGG',
  '..gGGGGGGGGGGGGG..',
  '.......tT.........',
  '.......tT.........',
  '.....sstTss.......',
];

const CATAMARAN: Matrix[] = [
  [
    '.......rr...............',
    '......wwwwwwwwwww.......',
    '.....wnnwnnwnnwnnw......',
    '....wwwwwwwwwwwwwwww....',
    'wwwwwwwwwwwwwwwwwwwwwww.',
    '.bbbbbbbbbbbbbbbbbbbbb..',
    '..ccc..........ccc......',
  ],
  [
    '.......rr...............',
    '......wwwwwwwwwww.......',
    '.....wnnwnnwnnwnnw......',
    '....wwwwwwwwwwwwwwww....',
    'wwwwwwwwwwwwwwwwwwwwwww.',
    '.bbbbbbbbbbbbbbbbbbbbb..',
    '.ccc..........ccc.......',
  ],
];

/** The Centro Cívico's San Bernardo, barrel at the collar, posing for photos. */
const SAN_BERNARDO: Matrix[] = [
  [
    '..........bbb.....',
    '.........bwwwb....',
    '........bwkwkwb...',
    '........bwwwwwb...',
    '...t....bbwnwbb...',
    '..tbb...bwwwwb....',
    '..tbbbbbbwwwww....',
    '...bbbbbwwBBBww...',
    '...bbwwwwwBoBw....',
    '...bbwwwwwBBBw....',
    '...bb.ww..ww.w....',
    '...ww.ww..ww......',
  ],
  [
    '..........bbb.....',
    '.........bwwwb....',
    '........bwkwkwb...',
    '........bwwwwwb...',
    '....t...bbwnwbb...',
    '...tbb..bwwwwbp...',
    '..tbbbbbbwwwww....',
    '...bbbbbwwBBBww...',
    '...bbwwwwwBoBw....',
    '...bbwwwwwBBBw....',
    '...bb.ww..ww.w....',
    '...ww.ww..ww......',
  ],
];

/** Churrero: white jacket and cap, the basket of churros on his arm. */
const CHURRERO: Matrix[] = [
  [
    '...www....',
    '...hhh....',
    '...sss....',
    '..wwwww...',
    '.swwwwwyy.',
    '.swwwwyyyy',
    '..wwww.bb.',
    '..nnnn....',
    '..n..n....',
    '..k..k....',
  ],
  [
    '...www....',
    '...hhh....',
    '...sss....',
    '..wwwww...',
    '.swwwwwyy.',
    '.swwwwyyyy',
    '..wwww.bb.',
    '..nnnn....',
    '...nn.....',
    '...kk.....',
  ],
];

/** A sea lion basking, lifting its head now and then. */
const LOBO: Matrix[] = [
  [
    '..................',
    '..................',
    '...........bbb....',
    '..bbbbbbbbbbbkbb..',
    '.bBBbbbbbbbbbbbbbn',
    'bBBBBbbbbbbbbbbb..',
    '.BB.BBb.....bb....',
  ],
  [
    '.............bbb..',
    '............bbkbbn',
    '...........bbb....',
    '..bbbbbbbbbbbb....',
    '.bBBbbbbbbbbbbb...',
    'bBBBBbbbbbbbbbb...',
    '.BB.BBb.....bb....',
  ],
];

const SURFISTA: Matrix[] = [
  [
    '......hh......',
    '......ss......',
    '.....nnnn.....',
    '....s.nn.s....',
    '......nn......',
    '.....n..n.....',
    '.yyyyyyyyyyyy.',
    'wwwwwwwwwwwwwww',
  ],
  [
    '......hh......',
    '......ss......',
    '....snnnns....',
    '......nn......',
    '......nn......',
    '.....n..n.....',
    '.yyyyyyyyyyyy.',
    '.wwwwwwwwwwwww',
  ],
];

const BARCO: Matrix = [
  '.........k.............',
  '.........k.............',
  '.........kffff.........',
  '.....wwwwwww...........',
  '.....wnnwnnw...........',
  '.....wwwwwww......k....',
  'rrrrrrrrrrrrrrrrrrrrrr.',
  '.rrrrrrrrrrrrrrrrrrrr..',
  '..wwwwwwwwwwwwwwwwww...',
  '...bbbbbbbbbbbbbbbb....',
];

const CORMORAN: Matrix[] = [
  [
    '...kk..',
    '..kwkr.',
    '...kw..',
    '..kkw..',
    '.kkkww.',
    'kkkkww.',
    '..kkw..',
    '..y.y..',
  ],
  [
    'k.....k',
    'kk.kk.k',
    '.kkwkkr',
    '..kkw..',
    '..kkww.',
    '..kkww.',
    '..kkw..',
    '..y.y..',
  ],
];

/** Magellanic penguin: black back, white belly, the double black breast band. */
const PINGUINO: Matrix[] = [
  [
    '..kkk...',
    '.kwkkk..',
    '.kkkkpp.',
    '.wkwww..',
    'kwkkkw..',
    'kwwwwwk.',
    'kkwwwkk.',
    '.kwwwk..',
    '..p.p...',
  ],
  [
    '..kkk...',
    '.kwkkk..',
    '.kkkkpp.',
    '.wkwww..',
    'kwkkkwk.',
    '.wwwwwk.',
    '.kwwwkk.',
    '.kwwwk..',
    '.p...p..',
  ],
];

registerCritter('pinoNevado', { frames: [PINO], legend: { w: 'paper', g: 'leaf', G: 'night', t: 'brown', T: 'brownDk', s: 'bone' }, shadow: [16, 4] });
registerCritter('catamaran', {
  frames: CATAMARAN,
  legend: { r: 'red', w: 'paper', n: 'navy', b: 'blue', c: 'celeste' },
  motion: { path: 'sine', ax: 220, speed: 0.04, fps: 2, bob: 1 },
});
registerCritter('sanBernardo', { frames: SAN_BERNARDO, legend: { b: 'brown', w: 'paper', k: 'ink', n: 'night', t: 'brownDk', B: 'brownDk', o: 'yellow', p: 'rose' }, outline: true, shadow: [16, 4] });
registerCritter('churrero', {
  frames: CHURRERO,
  legend: { w: 'paper', h: 'brownDk', s: 'skin', y: 'yellow', b: 'brown', n: 'navy', k: 'ink' },
  outline: true,
  shadow: [9, 3],
  motion: { path: 'sine', ax: 70, speed: 0.12, fps: 4 },
});
registerCritter('loboMarinoVivo', { frames: LOBO, legend: { b: 'brown', B: 'brownDk', k: 'ink', n: 'night' }, outline: true });
registerCritter('surfista', {
  frames: SURFISTA,
  legend: { h: 'night', s: 'skinDk', n: 'night', y: 'yellow', w: 'paper' },
  motion: { path: 'sine', ax: 60, speed: 0.25, fps: 1, bob: 2 },
});
registerCritter('barcoPesca', { frames: [BARCO], legend: { k: 'night', f: 'celeste', w: 'paper', n: 'navy', r: 'red', b: 'brickDk' }, motion: { bob: 1 } });
registerCritter('cormoran', { frames: CORMORAN, legend: { k: 'ink', w: 'paper', r: 'red', y: 'orange' } });
registerCritter('pinguino', {
  frames: PINGUINO,
  legend: { k: 'ink', w: 'paper', p: 'rose' },
  outline: true,
  shadow: [8, 3],
  motion: { path: 'sine', ax: 6, speed: 0.4, fps: 3 },
});
