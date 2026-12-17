import { registerCritter } from '../critters';

/**
 * Life of the Guianas (art/critters.ts): Victoria lilies and a manatee in
 * Georgetown's canals, hoatzins (the canje pheasant) on the banks, korjalen
 * (dugout canoes with painted bows) on the rivers, scarlet ibises flying
 * over, and the tall royal palms of Cayenne's Place des Palmistes.
 */

/** Victoria amazonica: a giant round pad with an upturned rim, and its flower. */
registerCritter('guianas-lily', {
  frames: [[
    '....rrrrrrrr....',
    '..rrggggggggrr..',
    '.rgGgggppggggGr.',
    'rgggGggpPpgGgggr',
    '.rgggGgggggGgggr',
    '..rrgggggggggrr.',
    '....rrrrrrrrr...',
  ]],
  legend: { r: 'brickDk', g: 'grass', G: 'grassDk', p: 'rose', P: 'paper' },
});

/** A West Indian manatee's back and snout breaking the surface (they keep the canals clear). */
registerCritter('guianas-manatee', {
  frames: [
    ['.....ssssss.......', '...ssSSSSSSss..ww.', '.wsSSSSSSSSSSsww..', 'wwwwwwwwwwwwwwwww.'],
    ['.....ssssss.......', '...ssSSSSSSss.....', '.wsSSSSSSSSSSssw..', 'wwwwwwwwwwwwwwwwww'],
  ],
  legend: { s: 'stone', S: 'slate', w: 'tile' },
  motion: { ax: 28, speed: 0.12, bob: 1, fps: 1 },
});

/** Hoatzin (canje pheasant, Guyana's bird): spiky crest, blue face, chestnut wings. */
registerCritter('guianas-hoatzin', {
  frames: [
    [
      '..y.y....',
      '...yy....',
      '..bbB....',
      '..rBB....',
      '...BBbb..',
      '..cBBBBb.',
      '..cBBBBBb',
      '...ooBBb.',
      '....l.l..',
      '....l.l..',
    ],
    [
      '..y.y....',
      '...yy....',
      '..bbB....',
      '..rBB....',
      '..cBBbb..',
      '.ccBBBBb.',
      '..cBBBBBb',
      '...ooBBb.',
      '....l.l..',
      '....l.l..',
    ],
  ],
  legend: { y: 'sand', b: 'celeste', r: 'red', B: 'brown', c: 'orange', o: 'cream', l: 'brownDk' },
  outline: true,
  shadow: [8, 3],
});

const KORJAAL = [
  [
    '..........h...........',
    '.........hhh..........',
    '.........jjj..........',
    '....p....jjj..........',
    'rrybbbbbbbbbbbbbbbbyrr',
    '.ryBBBBBBBBBBBBBBBByr.',
    '..wwwwwwwwwwwwwwwwww..',
  ],
  [
    '..........h...........',
    '.........hhh..........',
    '.........jjj...p......',
    '.........jjj..........',
    'rrybbbbbbbbbbbbbbbbyrr',
    '.ryBBBBBBBBBBBBBBBByr.',
    '..wwwwwwwwwwwwwwwwww..',
  ],
];
const KORJAAL_LEGEND = { h: 'brownDk', j: 'yellow', p: 'brown', r: 'red', y: 'yellow', b: 'brown', B: 'brownDk', w: 'tile' } as const;

/** A korjaal (dugout canoe, its bow carved and painted) going along the river. */
registerCritter('guianas-korjaal', {
  frames: KORJAAL,
  legend: KORJAAL_LEGEND,
  motion: { ax: 56, speed: 0.1, bob: 1, fps: 1.5 },
});

/** The same, paddling up and down a border river (the river runs north-south). */
registerCritter('guianas-pirogue', {
  frames: KORJAAL,
  legend: KORJAAL_LEGEND,
  motion: { ay: 56, speed: 0.08, bob: 1, fps: 1.5, flip: false },
});

/** Scarlet ibis on the wing, circling over the water. */
registerCritter('guianas-ibis', {
  frames: [
    ['...rr.......', '..rrrr......', 'brrrrrrrrr..', '.b...rrrRRR.', '.......rr...'],
    ['............', '.....rr.....', 'brrrrrrrrRR.', '.b..rrrr....', '...rrr......'],
  ],
  legend: { r: 'red', R: 'brickDk', b: 'ink' },
  outline: false,
  motion: { path: 'circle', ax: 40, ay: 14, speed: 0.5, fps: 4, air: true },
});

/** Royal palm: a tall straight pale trunk, a green crownshaft, a crown of fronds. */
function royalPalm(): string[] {
  const W = 21;
  const H = 58;
  const g = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  const put = (x: number, y: number, c: string) => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (g[yi] && xi >= 0 && xi < W) g[yi]![xi] = c;
  };
  const cx = 10;
  // Trunk: smooth, pale grey, a little swollen near the base.
  for (let y = 18; y < H; y++) {
    const w = y > H - 8 ? 2 : 1;
    for (let i = -w; i <= w; i++) put(cx + i, y, i < 0 ? 'T' : i === w ? 'S' : 't');
    if (y % 6 === 0) put(cx, y, 'S');
  }
  // Crownshaft: smooth green.
  for (let y = 12; y < 19; y++) for (let i = -1; i <= 1; i++) put(cx + i, y, i < 0 ? 'c' : 'C');
  // Fronds: arching out and down.
  const fronds: [number, number, number][] = [[-1, 9, 0.7], [1, 9, 0.7], [-1, 7, 1.4], [1, 7, 1.4], [-0.4, 5, 2], [0.4, 5, 2], [-1, 9, 0.2], [1, 9, 0.2]];
  for (const [dir, len, lift] of fronds)
    for (let t = 0; t <= len; t += 0.5) {
      const x = cx + dir * t;
      const y = 12 - lift * t + 0.09 * t * t * (2 - lift / 1.4);
      put(x, y, 'g');
      if (t > 1.5 && Math.round(t * 2) % 2 === 0) put(x, y + 1, 'L');
    }
  put(cx, 11, 'g');
  return g.map((r) => r.join('')).filter((r, i, all) => all.slice(0, i + 1).some((x) => x.includes('g')));
}

registerCritter('guianas-royalpalm', {
  frames: [royalPalm()],
  legend: { t: 'fog', T: 'bone', S: 'stone', c: 'grass', C: 'grassDk', g: 'grassDk', L: 'leaf' },
  shadow: [14, 4],
});
