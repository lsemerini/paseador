import type { Legend, Matrix } from '../pixelMatrix';
import { COLECTIVO } from './props';

/**
 * Buenos Aires life around the landmarks: FAUBA's cows, the Rosedal's swan
 * pedal boats, sailboats, kayaks and the lancha colectiva in Nordelta, the
 * choripán cart, and the professional paseador with his huge pack. All
 * bottom-centre anchored, drawn facing RIGHT.
 */

/** Holando-argentina cow: grazing, then head up chewing. */
export const COW: Matrix[] = [
  [
    '....................',
    '..kwwwkkwww.........',
    '.kwwwkkkwwwwk.......',
    't.kwwwwwkkwwwk......',
    't.kkwwwwwwwkwwk.hh..',
    '..kwwwwkkwwwwwkhwwh.',
    '..kpppwkkwwwwwkkwwk.',
    '...k.k.....k.k..kpp.',
    '...k.k.....k.k......',
    '...h.h.....h.h......',
  ],
  [
    '................hh..',
    '..kwwwkkwww....hwwh.',
    '.kwwwkkkwwwwk..kwwk.',
    't.kwwwwwkkwwwkkkkpp.',
    't.kkwwwwwwwkwwkk....',
    '..kwwwwkkwwwwwk.....',
    '..kpppwkkwwwwwk.....',
    '...k.k.....k.k......',
    '...k.k.....k.k......',
    '...h.h.....h.h......',
  ],
];
export const COW_LEGEND: Legend = { k: 'ink', w: 'paper', p: 'rose', t: 'night', h: 'slate' };

/** Pedal boat shaped like a swan (the Lagos de Palermo classic). */
export const SWAN: Matrix[] = [
  [
    '...........ww...',
    '..........wwko..',
    '..........ww....',
    '..........w.....',
    '...ww.....w.....',
    '..wwwwwwwwww....',
    '.wwffwwwwwwwf...',
    '.wwwwwwwwwwwf...',
    '..ffffffffff....',
    '.cc.cccc.cc.cc..',
  ],
  [
    '...........ww...',
    '..........wwko..',
    '..........ww....',
    '..........w.....',
    '...ww.....w.....',
    '..wwwwwwwwww....',
    '.wwffwwwwwwwf...',
    '.wwwwwwwwwwwf...',
    '..ffffffffff....',
    '..cc.cccc.cc.c..',
  ],
];
export const SWAN_LEGEND: Legend = { w: 'paper', f: 'fog', k: 'ink', o: 'orange', c: 'celeste' };

/** Small sailboat on Bahía Grande. */
export const SAILBOAT: Matrix = [
  '.........k............',
  '.........kw...........',
  '.........kww..........',
  '........rkwww.........',
  '........rkwwww........',
  '.......rrkwwwww.......',
  '.......rrkwwwwww......',
  '......rrrkwwwwwww.....',
  '......rrrkwwwwwwww....',
  '.....rrrrkwwwwwwwww...',
  '.....rrrrkwwwwwwwwww..',
  '....rrrrrkwwwwwwwwwww.',
  '.........k............',
  'nnnnnnnnnnnnnnnnnnnnnn',
  '.nppppppppppppppppppn.',
  '..nnnnnnnnnnnnnnnnnn..',
  '.cc...cccc...cccc..cc.',
];
export const SAILBOAT_LEGEND: Legend = { k: 'night', w: 'paper', r: 'red', n: 'navy', p: 'paper', c: 'celeste' };

/** Kayak with a paddler; the paddle dips left and right. */
export const KAYAK: Matrix[] = [
  [
    '.....hh.........',
    'p....ss.........',
    '.p..bbbb........',
    '..p.bbbbp.......',
    '.yyyyyyyyyyyyy..',
    'yyyyyyyyyyyyyyy.',
    '.cc..cccc..cc...',
  ],
  [
    '.....hh.........',
    '.....ss....p....',
    '....bbbb..p.....',
    '...pbbbb.p......',
    '.yyyyyyyyyyyyy..',
    'yyyyyyyyyyyyyyy.',
    '.cc..cccc..cc...',
  ],
];
export const KAYAK_LEGEND: Legend = { h: 'brownDk', s: 'skin', b: 'red', p: 'night', y: 'yellow', c: 'celeste' };

/** Lancha colectiva of the Delta: varnished wooden hull, white cabin, flag at the stern. */
export const LANCHA: Matrix = [
  'r.......................................',
  'rcc.....................................',
  'k...wwwwwwwwwwwwwwwwwwwwwwwwwwwwww......',
  'k..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww.....',
  'k..wnnwnnwnnwnnwnnwnnwnnwnnwnnwnnwgg....',
  'k..wnnwnnwnnwnnwnnwnnwnnwnnwnnwnnwggg...',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.',
  'sssssssssssssssssssssssssssssssssssssss.',
  '.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb..',
  '..BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB...',
  '.cc..ccc...cccc...ccc...cccc...ccc..cc..',
];
export const LANCHA_LEGEND: Legend = { r: 'celeste', c: 'paper', k: 'night', w: 'paper', n: 'navy', g: 'celeste', b: 'brown', s: 'sand', B: 'brownDk' };

/** Carrito de choripán: grill, smoke, a striped awning. */
export const CHORIPAN: Matrix[] = [
  [
    '....f.....f.......',
    '...f.....f..f.....',
    '..rwrwrwrwrwrwr...',
    '.rwrwrwrwrwrwrwr..',
    '..k...........k...',
    '..k.ccooccoocck...',
    '.kkkkkkkkkkkkkkk..',
    '.wwwwwwwwwwwwwwwk.',
    '.wrrrrrrrrrrrrrwk.',
    '.wrrryyrrryyrrrwk.',
    '.wwwwwwwwwwwwwwwk.',
    '.kkkkkkkkkkkkkkkk.',
    '..oo.........oo...',
    '.oKKo.......oKKo..',
    '..oo.........oo...',
  ],
  [
    '...f......f..f....',
    '....f..f....f.....',
    '..rwrwrwrwrwrwr...',
    '.rwrwrwrwrwrwrwr..',
    '..k...........k...',
    '..k.oocooccoock...',
    '.kkkkkkkkkkkkkkk..',
    '.wwwwwwwwwwwwwwwk.',
    '.wrrrrrrrrrrrrrwk.',
    '.wrrryyrrryyrrrwk.',
    '.wwwwwwwwwwwwwwwk.',
    '.kkkkkkkkkkkkkkkk.',
    '..oo.........oo...',
    '.oKKo.......oKKo..',
    '..oo.........oo...',
  ],
];
export const CHORIPAN_LEGEND: Legend = { f: 'fog', r: 'red', w: 'paper', k: 'night', c: 'brownDk', o: 'brick', y: 'yellow', K: 'slate' };

// --- the paseador profesional and his pack -------------------------------------

type Grid = string[][];
const grid = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill('.'));
const stamp = (g: Grid, m: readonly string[], x: number, y: number) =>
  m.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== '.' && g[y + j]?.[x + i] !== undefined) g[y + j]![x + i] = row[i]!;
  });

/** A dog in coat colour `c` (`d` for its shade and legs), facing right, pulling ahead. */
function dog(c: string, d: string, step: number): string[] {
  return [
    `.......${d}..`,
    `......${c}${c}${c}.`,
    `${c}....${c}${c}${c}${c}k`,
    `.${c}${c}${c}${c}${c}${c}${c}..`,
    `.${d}${c}${c}${c}${c}${c}${d}..`,
    step ? `.${d}..${d}.${d}..${d}` : `..${d}.${d}..${d}.${d}`.slice(0, 10),
  ];
}

/** The paseador: cap, celeste shirt, a fistful of leashes, walking behind the pack. */
function man(step: number): string[] {
  return [
    '.nnn..',
    'nnnnn.',
    '.sss..',
    '.ssk..',
    'eeeee.',
    'eeeees',
    'eeeee.',
    '.jjj..',
    step ? '.j.j..' : 'j...j.',
    step ? '.j.j..' : 'j...j.',
    step ? '.z.z..' : 'z...z.',
  ];
}

function pack(step: number): string[] {
  const W = 64;
  const H = 22;
  const g = grid(W, H);
  const hand = { x: 7, y: 16 };
  // Dogs ahead of him: [x, y, coat, shade, leash colour].
  const dogs: [number, number, string, string, string][] = [
    [14, 1, 'a', 'A', 'r'], [27, 3, 'b', 'B', 'y'], [41, 1, 'c', 'C', 'g'], [53, 4, 'q', 'Q', 'r'],
    [19, 9, 'd', 'D', 'u'], [33, 10, 'b', 'B', 'r'], [47, 11, 'a', 'A', 'y'], [12, 16, 'c', 'C', 'g'],
    [26, 16, 'q', 'Q', 'u'], [40, 16, 'd', 'D', 'r'],
  ];
  dogs.forEach(([x, y, c, d, leash], i) => {
    const cx = x + 1;
    const cy = y + 3;
    const n = Math.max(Math.abs(cx - hand.x), Math.abs(cy - hand.y));
    for (let k = 1; k < n; k++) {
      const lx = Math.round(hand.x + ((cx - hand.x) * k) / n);
      const ly = Math.round(hand.y + ((cy - hand.y) * k) / n);
      if (g[ly]?.[lx] === '.') g[ly]![lx] = leash;
    }
    stamp(g, dog(c, d, (step + i) % 2), x, y);
  });
  stamp(g, man(step), 2, 11);
  return g.map((r) => r.join(''));
}
export const PACK: Matrix[] = [pack(0), pack(1)];
export const PACK_LEGEND: Legend = {
  n: 'navy', s: 'skin', e: 'celeste', j: 'blue', z: 'night', k: 'ink', r: 'red', y: 'yellow', g: 'grassDk', u: 'blue',
  a: 'sand', A: 'brown', b: 'paper', B: 'stone', c: 'night', C: 'ink', d: 'brown', D: 'brownDk', q: 'orange', Q: 'brick',
};

// --- colectivo fileteado ---------------------------------------------------------

/**
 * A colectivo dressed in fileteado porteño: the same body as the others, a
 * striped filete band under the windows and scrolls painted along the skirt.
 */
export const COLECTIVO_FILETE: Matrix[] = COLECTIVO.map((frame) =>
  frame.map((row, j) => {
    const chars = [...row];
    if (j === 0) return chars.map((ch, i) => (ch === 'c' && i % 6 === 3 ? 'R' : ch)).join('');
    if (j === 5) return chars.map((ch, i) => (ch === 'B' ? 'RYPY'[i % 4]! : ch)).join('');
    if (j === 7 || j === 8)
      return chars
        .map((ch, i) => {
          if (ch !== 'b' || i < 3 || i > 30) return ch;
          const k = (i + (j === 8 ? 3 : 0)) % 7;
          return k === 0 ? 'Y' : k === 1 ? 'R' : k === 4 && j === 7 ? 'P' : ch;
        })
        .join('');
    return row;
  }),
);
export const COLECTIVO_FILETE_LEGEND: Legend = {
  c: 'cream', s: 'yellow', g: 'navy', G: 'celeste', b: 'blue', l: 'paper', d: 'navy', w: 'ink', h: 'fog',
  R: 'red', Y: 'yellow', P: 'paper',
};
