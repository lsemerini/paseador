import { registerCritter } from '../critters';
import type { Legend, Matrix } from '../pixelMatrix';

/**
 * Animated life of Uruguay (registered critters; see art/critters.ts):
 * Colonia's vintage cars parked on the cobbles, Punta del Este's yachts and
 * the sea lions that wait for the fishermen at the port, beach umbrellas on
 * Playa Brava. Bottom-centre anchored, facing RIGHT.
 */

/** A 1930s sedan with running boards and spoked wheels (still the town's taxi to nowhere). */
const AUTO: Matrix = [
  '..........kkkkkkkk..........',
  '.........kbbbbbbbbk.........',
  '........kbwwkbbwwwbk........',
  '.......kbbwwkbbwwwwbk.......',
  '..kkkkkbbbbbkbbbbbbbbkkkk...',
  '.kbbbbbbbbbbkbbbbbbbbbbbbk..',
  'kbbbbbbbbbbbkbbbbbbbbbbbbyk.',
  'kbbbbbbbbbbbkbbbbbbbbbbbbbk.',
  'kddddkkkdddddddddddkkkddddk.',
  '.kkk.kwk.kkkkkkkkk.kwk.kkk..',
  '....kwswk.........kwswk.....',
  '.....kwk...........kwk......',
];
const autoLegend = (b: 'celeste' | 'red' | 'grassDk' | 'yellow'): Legend => ({
  k: 'ink', b, w: 'celeste', d: b === 'yellow' ? 'orange' : b === 'red' ? 'brickDk' : b === 'grassDk' ? 'leaf' : 'blue', y: 'yellow', s: 'fog',
});
registerCritter('autoAntiguo', { frames: [AUTO], legend: autoLegend('celeste'), outline: false, shadow: [26, 5] });
registerCritter('autoAntiguo2', { frames: [AUTO], legend: autoLegend('red'), outline: false, shadow: [26, 5] });
registerCritter('autoAntiguo3', { frames: [AUTO], legend: autoLegend('grassDk'), outline: false, shadow: [26, 5] });

/** A white yacht with a tall mast, bobbing at its mooring. */
const YATE: Matrix = [
  '...........k..........',
  '...........kw.........',
  '...........kww........',
  '...........kwww.......',
  '...........kwwww......',
  '...........kwwwww.....',
  '...........kwwwwww....',
  '...........kwwwwwww...',
  '...........kwwwwwwww..',
  '...........k..........',
  '......nnnnnkn.........',
  '.wwwwwwwwwwwwwwwwwwww.',
  '..wwwwwwwwwwwwwwwwww..',
  '..bbbbbbbbbbbbbbbbbb..',
  '...ffffffffffffffff...',
];
registerCritter('yate', { frames: [YATE], legend: { k: 'slate', w: 'paper', n: 'navy', b: 'blue', f: 'fog' }, motion: { bob: 1, speed: 0.3, ax: 3 } });

/** Sea lion lounging on the jetty: head down, then up looking for scraps. */
const LOBO: Matrix[] = [
  [
    '.....................',
    '.....................',
    '.........bbbbbb......',
    '......bbbbbbbbbbb....',
    '...bbbbbbbbbbbbbbbb..',
    '.bbbbbbbbbbbbbbbbkbb.',
    'dbbdddbbbbbbbbbbbbbbd',
    'dd...dddddddddddddd..',
  ],
  [
    '................bbb..',
    '...............bbkbd.',
    '.........bbbbbbbbb...',
    '......bbbbbbbbbbbb...',
    '...bbbbbbbbbbbbbb....',
    '.bbbbbbbbbbbbbbbbb...',
    'dbbdddbbbbbbbbbbbbd..',
    'dd...dddddddddddd....',
  ],
];
registerCritter('loboPuerto', { frames: LOBO, legend: { b: 'brown', d: 'brownDk', k: 'ink' }, outline: true, shadow: [20, 6] });

/** Striped beach umbrella over a towel. */
const SOMBRILLA: Matrix = [
  '.....rrwwrr.....',
  '...rrrwwwrrrw...',
  '.wwrrrwwwrrrwww.',
  'wwwrrrwwwrrrwwww',
  '.......k........',
  '.......k........',
  '.......k........',
  '.......k........',
  '..yyyyyykyyyy...',
  '..ybybybkbybby..',
];
registerCritter('sombrilla', { frames: [SOMBRILLA], legend: { r: 'red', w: 'paper', k: 'slate', y: 'yellow', b: 'celeste' } });
registerCritter('sombrilla2', { frames: [SOMBRILLA], legend: { r: 'blue', w: 'paper', k: 'slate', y: 'rose', b: 'paper' } });
