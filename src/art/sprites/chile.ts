import { registerCritter } from '../critters';
import type { Matrix } from '../pixelMatrix';

/**
 * Animated life of Chile (registered critters; see art/critters.ts):
 * Valparaíso's ascensores (wooden funicular cars that shuttle up the cerros
 * on inclined rails) and the little boats of the bay. Bottom-centre anchored.
 */

/** An ascensor car: a wooden box with windows, built level on a sloped frame. */
const ASCENSOR: Matrix = [
  '..kkkkkkkkkkkk..',
  '.krrrrrrrrrrrrk.',
  'kryyyyyyyyyyyyrk',
  'krwwkwwkwwkwwkrk',
  'krwwkwwkwwkwwkrk',
  'krrrrrrrrrrrrrrk',
  'krrrrrrrrrrrrrrk',
  'kkkkkkkkkkkkkkkk',
  '.kk.........kk..',
  '..kkk.....kkk...',
  '....kkk.kkk.....',
  '......kkk.......',
];
const asc = (r: 'red' | 'yellow' | 'grassDk') => ({ frames: [ASCENSOR], legend: { k: 'ink' as const, r, y: r === 'yellow' ? ('orange' as const) : ('yellow' as const), w: 'celeste' as const }, motion: { path: 'linear' as const, speed: 0.25, flip: false } });
// Two lines: the rails rise right-to-left (x goes left as y goes up).
registerCritter('ascensor', { ...asc('red'), motion: { ...asc('red').motion, ax: 24, ay: 30 } });
registerCritter('ascensor2', { ...asc('yellow'), motion: { ...asc('yellow').motion, ax: -24, ay: 30 } });

/** A painted wooden fishing boat bobbing in the bay. */
const BOTE: Matrix = [
  '.......k......',
  '.......k......',
  '......wkw.....',
  'rrrrrrrrrrrrrr',
  '.ryyyyyyyyyyr.',
  '..bbbbbbbbbb..',
];
registerCritter('boteValpo', { frames: [BOTE], legend: { k: 'slate', w: 'paper', r: 'red', y: 'yellow', b: 'blue' }, motion: { bob: 1, ax: 10, speed: 0.15 } });
registerCritter('boteValpo2', { frames: [BOTE], legend: { k: 'slate', w: 'paper', r: 'celeste', y: 'paper', b: 'navy' }, motion: { bob: 1, ax: 14, speed: 0.12 } });
