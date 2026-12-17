import { registerCritter } from '../critters';
import { TRANSMILENIO, TRANSMILENIO_LEGEND } from './cities';

/**
 * Life in Brasil's south and centre: Curitiba's red biarticulado (a lane
 * vehicle: 'critter-curitiba-biarticulado'), Pampulha's capybaras and egrets,
 * Florianópolis's baleeira boats and surfers.
 */

// Three bodies, two accordion joints: TransMilenio's back car repeated.
const biarticulado = TRANSMILENIO.map((f) => f.map((r) => r.slice(0, 36) + r.slice(0, 36) + r.slice(36)));
registerCritter('curitiba-biarticulado', { frames: biarticulado, legend: { ...TRANSMILENIO_LEGEND, B: 'fog', G: 'celeste' }, outline: true });

registerCritter('bh-capivara', {
  frames: [
    [
      '..........ee....',
      '.........bbbb...',
      '...bbbbbbbbbbb..',
      '..bbbbbbbbbbkbbn',
      '.bbbbbbbbbbbbbb.',
      '.bbbbbbbbbbbb...',
      '.BbbbbbbbbbbB...',
      '..BBBBBBBBBB....',
      '..ll.ll...ll.l..',
    ],
    [
      '................',
      '................',
      '...bbbbbbbb.....',
      '..bbbbbbbbbbb.e.',
      '.bbbbbbbbbbbbbb.',
      '.bbbbbbbbbbbbkbb',
      '.BbbbbbbbbbbBbbn',
      '..BBBBBBBBBB.bb.',
      '..ll.ll...ll.l..',
    ],
  ],
  legend: { b: 'brown', B: 'brownDk', e: 'brownDk', k: 'ink', n: 'ink', l: 'brownDk' },
  outline: true,
  motion: { ax: 6, speed: 0.08 },
  shadow: [16, 4],
});

registerCritter('bh-garca', {
  frames: [
    ['....ww.', '...wwwy', '...w...', '..ww...', '.wwww..', 'wwwww..', '.www...', '..l....', '..l....', '.ll....'],
    ['.......', '....ww.', '...wwwy', '..ww...', '.wwww..', 'wwwww..', '.www...', '..l....', '..l....', '.ll....'],
  ],
  legend: { w: 'paper', y: 'yellow', l: 'ink' },
  outline: true,
  shadow: [8, 3],
});

registerCritter('bh-garca-voo', {
  frames: [
    ['w.......w..', '.ww...ww...', '..wwwwwwwy.', '...........'],
    ['...........', '..wwwwwwwy.', '.ww...ww...', 'w.......w..'],
  ],
  legend: { w: 'paper', y: 'yellow' },
  outline: true,
  motion: { path: 'circle', ax: 70, ay: 22, speed: 0.35, fps: 4, air: true },
});

/** A baleeira: the Azorean whaling boat turned fishing boat, pointed at both ends (colours come from the legend). */
const BOAT: readonly string[] = [
  '..........m.............',
  '..........m......k......',
  '..........m......s......',
  '.f........m.....ttt...f.',
  '.ffbbbbbbbbbbbbbbbbbbff.',
  '..rrrrrrrrrrrrrrrrrrrr..',
  '..yyyyyyyyyyyyyyyyyyyy..',
  '...rrrrrrrrrrrrrrrrrr...',
];

registerCritter('floripa-baleeira', {
  frames: [BOAT],
  legend: { m: 'brownDk', k: 'brownDk', s: 'skin', t: 'orange', f: 'paper', b: 'brown', r: 'blue', y: 'yellow' },
  motion: { ax: 30, speed: 0.06, bob: 1 },
});

registerCritter('floripa-baleeira-praia', {
  frames: [BOAT.map((r) => r.replace(/[kst]/g, '.'))],
  legend: { m: 'brownDk', f: 'paper', b: 'brown', r: 'red', y: 'grass' },
  shadow: [26, 5],
});

registerCritter('floripa-surfista', {
  frames: [
    [
      '......hh......',
      '......ss......',
      '....aassaa....',
      '......tt......',
      '......tt......',
      '.....l..l.....',
      '....l....l....',
      '..bbbbbbbbbb..',
      '.wwwwwwwwwwwww',
      'wwccwwccwwccww',
    ],
    [
      '......hh......',
      '...a..ss..a...',
      '....aassaa....',
      '......tt......',
      '......tt......',
      '.....l..l.....',
      '.....l..l.....',
      '..bbbbbbbbbb..',
      'wwwwwwwwwwwww.',
      'wccwwccwwccwww',
    ],
  ],
  legend: { h: 'brownDk', s: 'skin', a: 'skin', t: 'red', l: 'skinDk', b: 'yellow', w: 'paper', c: 'celeste' },
  motion: { ax: 46, speed: 0.22, fps: 2, bob: 1 },
});
