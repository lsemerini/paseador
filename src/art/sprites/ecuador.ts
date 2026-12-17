import { registerCritter } from '../critters';
import type { Matrix } from '../pixelMatrix';

/**
 * Animated life of Ecuador (art/critters.ts): Parque Seminario's iguanas,
 * the Morgan pirate ship and small boats on the Guayas, Quito's hummingbirds
 * and its Trolebús (a lane vehicle), Cuenca's toquilla-straw hat weaver.
 * All facing RIGHT.
 */

/** Pad rows to the same width. */
const sheet = (rows: string[]): Matrix => {
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, '.'));
};

// Green iguana basking: crest, banded tail, orange dewlap. Frame 1: head up.
registerCritter('guayaquil-iguana', {
  frames: [
    sheet([
      '..................',
      '..........s.s.s...',
      '.......s.sGGGGGg..',
      '......GgggggggggeG',
      'tTtTtTgggggggggdd.',
      '.......l....l...d.',
    ]),
    sheet([
      '...............gG.',
      '..........s.s.Gge.',
      '.......s.sGGGGGgd.',
      '......Gggggggggdd.',
      'tTtTtTggggggggg...',
      '.......l....l.....',
    ]),
  ],
  legend: { s: 'orange', G: 'grassDk', g: 'grass', e: 'ink', t: 'grassDk', T: 'leaf', d: 'orange', l: 'leaf' },
  outline: true,
  motion: { ax: 5, speed: 0.12 },
  shadow: [16, 4],
});

// The Morgan: Guayaquil's pirate-ship river cruise.
registerCritter('guayaquil-morgan', {
  frames: [
    sheet([
      '.........kk........kk.........',
      '.........m.........m..........',
      '.......sssss.....sssss........',
      '......sssssss...sssssss.......',
      '.......sssss.....sssss........',
      '......sssssss...sssssss....q..',
      '.........m.........m.......q..',
      'rrr......m.........m.......q..',
      'rrhhhhhhhhhhhhhhhhhhhhhhhhhhhh',
      '.hHyHHHHyHHHHyHHHHyHHHHyHHHHh.',
      '..hhhhhhhhhhhhhhhhhhhhhhhhhhh.',
      '...wwwwwwwwwwwwwwwwwwwwwwwww..',
    ]),
  ],
  legend: { k: 'night', m: 'brownDk', s: 'paper', r: 'red', h: 'brownDk', H: 'brown', y: 'yellow', w: 'bone', q: 'brownDk' },
  motion: { ax: 140, speed: 0.025, bob: 1 },
});

// A small river boat with an outboard and its pilot.
registerCritter('guayaquil-lancha', {
  frames: [
    sheet([
      '.....n......',
      '.....kk.....',
      '....bbb.....',
      'cccccccccc..',
      '.CCCCCCCCCcc',
      '..wwwwwwww..',
    ]),
  ],
  legend: { n: 'night', k: 'skinDk', b: 'yellow', c: 'celeste', C: 'blue', w: 'bone' },
  motion: { ax: 90, speed: 0.06, bob: 1 },
});

// Hummingbird (quinde): hovering loops in the Panecillo's garden.
registerCritter('quito-colibri', {
  frames: [
    sheet(['..ww....', '.wgggb..', '.gGr....', 'g.......']),
    sheet(['........', 'wwgggb..', '.gGr....', 'g.......']),
  ],
  legend: { w: 'celeste', g: 'grass', G: 'grassDk', r: 'red', b: 'night' },
  motion: { path: 'circle', ax: 22, ay: 10, speed: 1.1, fps: 14, air: true },
});

// Cuenca: a weaver at work on a toquilla-straw hat. Two frames: her hands move.
const weaver = (a: boolean): Matrix =>
  sheet([
    '...hhhhh....',
    '..HbbbbbH...',
    '...hhhhh....',
    '....sss.....',
    '....sss.....',
    '...ppppp....',
    '..ppeppep...',
    a ? '..cqqqqc....' : '...cqqqqc...',
    '..rqqqqqr...',
    '.rrrrrrrrr..',
    '.rRrrRrrRr..',
    '..ll..ll....',
    '.tttttttt...',
  ]);
registerCritter('cuenca-tejedora', {
  frames: [weaver(true), weaver(false)],
  legend: { h: 'bone', H: 'cream', b: 'ink', s: 'skinDk', p: 'paper', e: 'rose', c: 'skinDk', q: 'cream', r: 'lilac', R: 'lilacDk', l: 'brownDk', t: 'brown' },
  outline: true,
  motion: { fps: 2 },
  shadow: [14, 4],
});

// Quito's Trolebús: articulated, trolley poles up (a lane vehicle: texture 'critter-quito-trole').
const troleBody = (wheel: boolean): Matrix => {
  const len = 46;
  const row = (c: string) => c.repeat(len);
  return sheet([
    '......p..........................p............',
    '.......p..........................p...........',
    '........p..........................p..........',
    '.' + row('g').slice(2) + '.',
    row('g'),
    'g' + 'nnnGnnnGnnnGnnnGnn'.slice(0, 18) + 'kk' + 'nnnGnnnGnnnGnnnGnnGnGn'.slice(0, 22) + 'Gg' + 'g',
    'g' + 'nnnnnnnnnnnnnnnnnn' + 'kk' + 'nnnnnnnnnnnnnnnnnnnnnn' + 'Gg' + 'g',
    row('w'),
    'gggdngggggggggggggkkggggggggdnggggggggggggggggy',
    'gggdnggggggggggggg' + 'kk' + 'ggggggggdngggggggggggggggg',
    'gg' + (wheel ? 'xhx' : 'xxx') + 'ggggggggggggggkk' + 'ggggggggggggggggggg' + (wheel ? 'xhx' : 'xxx') + 'g',
    '..' + 'xxx' + '.'.repeat(34) + 'xxx' + '..',
  ]);
};
registerCritter('quito-trole', {
  frames: [troleBody(true), troleBody(false)],
  legend: { p: 'night', g: 'grassDk', G: 'grass', n: 'navy', k: 'night', w: 'paper', d: 'night', y: 'yellow', x: 'ink', h: 'fog' },
  outline: true,
});
