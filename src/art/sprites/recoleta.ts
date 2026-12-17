import type { Legend, Matrix } from '../pixelMatrix';
import type { SheetDef } from './sheet';

/**
 * Recoleta's sprites: the gomero de La Biela (a huge rubber tree whose long
 * arms rest on crutches), café tables with porteños having a cortado, and the
 * cemetery cats. Behaviour: render/landmarks/recoleta.ts (registerAmbient).
 */

function hash(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The gomero, built pixel by pixel: a wide glossy dome, a gnarled grey trunk, arms on crutches. */
function gomero(): Matrix {
  const W = 96;
  const H = 70;
  const m: string[][] = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  const put = (x: number, y: number, c: string) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < W && y < H) m[y]![x] = c;
  };
  const cx = W / 2;
  // Crutches (muletas) under the long arms, drawn first: the arms rest on them.
  for (const [x, top] of [[9, 44], [21, 41], [75, 41], [87, 44]] as const) {
    for (let y = top; y < H - 1; y++) put(x, y, 'p'), put(x + 1, y, 'P');
    put(x - 1, top, 'P'), put(x + 2, top, 'P');
    put(x - 1, H - 1, 'P'), put(x + 2, H - 1, 'P'), put(x, H - 1, 'P'), put(x + 1, H - 1, 'P');
  }
  // Long low arms, sagging a little to the crutches.
  const arm = (x0: number, x1: number, y0: number, thick: number) => {
    const n = Math.abs(x1 - x0);
    for (let i = 0; i <= n; i++) {
      const x = x0 + Math.sign(x1 - x0) * i;
      const t = i / n;
      const y = y0 + Math.sin(t * Math.PI * 0.9) * -2 + t * 3;
      const th = Math.max(2, Math.round(thick * (1 - t * 0.5)));
      for (let k = 0; k < th; k++) put(x, y + k, k === 0 ? 'b' : k === th - 1 ? 's' : 'B');
    }
  };
  arm(cx - 6, 6, 39, 5);
  arm(cx + 6, W - 6, 39, 5);
  arm(cx - 4, 18, 35, 4);
  arm(cx + 4, W - 18, 35, 4);
  // The trunk: several fused stems, dark and gnarled, flaring into buttress roots.
  for (let y = 28; y < H; y++) {
    const t = (y - 28) / (H - 28);
    const half = 5 + Math.round(t ** 3 * 12);
    for (let x = -half; x <= half; x++) {
      const stem = Math.abs(((x + 40 + Math.round(Math.sin(y * 0.25) * 1.5)) % 6) - 3) < 1;
      const lit = x < -half + 3;
      const n = hash(x + 40, y);
      put(cx + x, y, Math.abs(x) === half ? 's' : stem ? 's' : lit ? (n < 0.3 ? 'B' : 'b') : x > half - 4 ? 's' : n < 0.2 ? 'b' : 'B');
    }
  }
  // Aerial roots hanging from the arms.
  for (const x of [14, 27, 33, 62, 69, 82]) for (let y = 41; y < 41 + 6 + (x % 5); y++) put(x, y, 's');
  // Canopy: a broad dome of big glossy leaves, darker underneath.
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x + 0.5 - cx) / 47;
      const dy = (y + 0.5 - 23) / 23;
      const wob = 0.09 * Math.sin(x * 0.55) + 0.07 * Math.cos(y * 0.9 + x * 0.3);
      const d = dx * dx + dy * dy * (dy > 0 ? 2.3 : 1);
      if (d > 1 + wob) continue;
      const n = hash(x, y + 7);
      // Leaf clusters: lit tops facing the sun (up-left), shade below.
      const cl = hash(Math.floor(x / 5) + Math.floor(y / 4) * 31, 3);
      const lit = y - 4 * Math.sin(x * 0.2) < 14 + cl * 10 && x < cx + 30;
      let c = d > 0.85 + wob ? 'L' : lit ? (n < 0.55 ? 'h' : 'd') : n < 0.6 ? 'd' : 'L';
      if (!lit && y > 30 && n < 0.35) c = 'L';
      put(x, y, c);
    }
  // A few lit leaf rims, the gloss of a ficus.
  for (let k = 0; k < 90; k++) {
    const x = Math.floor(hash(k, 11) * W);
    const y = Math.floor(hash(k, 13) * 32);
    if (m[y]![x] === 'd' || m[y]![x] === 'L') {
      put(x, y, 'h');
      if (m[y]![x + 1] && m[y]![x + 1] !== '.') put(x + 1, y, 'd');
    }
  }
  // Glimpses of the arms through the lower leaves.
  for (let x = 20; x < W - 20; x++) if (hash(x, 99) < 0.3 && m[34]![x] !== '.') put(x, 34, 's');
  return m.map((row) => row.join(''));
}

export const GOMERO_LEGEND: Legend = {
  L: 'leaf', d: 'grassDk', h: 'grass', y: 'bone',
  b: 'fog', B: 'stone', s: 'slate', f: 'bone',
  p: 'brown', P: 'brownDk',
};

/** A marble café table, two bentwood chairs, two porteños: chatting, then a sip. */
const CAFE: Matrix[] = [
  [
    '..HHH..............hhh..',
    '.HHHss............sshhh.',
    '.HHsss............sssh..',
    '..sss..............sss..',
    '.kaaaa............bbbbk.',
    '.kaaaa............bbbbk.',
    '.kaaaasss.c..c..ssbbbbk.',
    '.kaaaa.wwwwwwwwww.bbbbk.',
    '.kttttfwwwwwwwwwwfttttk.',
    '.kkkkk.ffffffffff.kkkkk.',
    '.k.tt.k....nn....k.tt.k.',
    '.k.tt.k....nn....k.tt.k.',
    '.k.oo.k....nn....k.oo.k.',
    '.k....k...nnnn...k....k.',
  ],
  [
    '..HHH..............hhh..',
    '.HHHss............sshhh.',
    '.HHsssc...........sssh..',
    '..sssss............sss..',
    '.kaaaas...........bbbbk.',
    '.kaaaa............bbbbk.',
    '.kaaaa.......c..ssbbbbk.',
    '.kaaaa.wwwwwwwwww.bbbbk.',
    '.kttttfwwwwwwwwwwfttttk.',
    '.kkkkk.ffffffffff.kkkkk.',
    '.k.tt.k....nn....k.tt.k.',
    '.k.tt.k....nn....k.tt.k.',
    '.k.oo.k....nn....k.oo.k.',
    '.k....k...nnnn...k....k.',
  ],
];
const CAFE_BASE: Legend = { s: 'skin', k: 'brownDk', w: 'paper', f: 'fog', n: 'night', c: 'bone', t: 'night', o: 'ink' };
const CAFE_LOOKS: Legend[] = [
  { ...CAFE_BASE, H: 'brownDk', h: 'yellow', a: 'navy', b: 'red' },
  { ...CAFE_BASE, H: 'night', h: 'fog', a: 'grassDk', b: 'lilacDk' },
  { ...CAFE_BASE, H: 'brown', h: 'night', a: 'cream', b: 'blue', t: 'slate' },
];

/** A cemetery cat napping on the warm marble; now and then the tail flicks. */
const CAT: Matrix[] = [
  [
    '.........c.c',
    '.........ccc',
    '.........eae',
    '...ccccccccp',
    '..cdcccdccc.',
    't.ccccccccc.',
    'tt.c.c..c.c.',
  ],
  [
    '.........c.c',
    '.........ccc',
    '.........eae',
    't..ccccccccp',
    't.cdcccdccc.',
    '.tccccccccc.',
    '...c.c..c.c.',
  ],
];
const CAT_LOOKS: Legend[] = [
  { c: 'night', d: 'slate', e: 'yellow', a: 'night', p: 'rose', t: 'night' },
  { c: 'orange', d: 'brown', e: 'grassDk', a: 'orange', p: 'rose', t: 'orange' },
  { c: 'paper', d: 'fog', e: 'celeste', a: 'paper', p: 'rose', t: 'stone' },
];

export const SPRITES: SheetDef[] = [
  { key: 'recoleta-gomero', frames: [gomero()], legend: GOMERO_LEGEND },
  ...CAFE_LOOKS.map((legend, i) => ({ key: `recoleta-cafe-${i}`, frames: CAFE, legend })),
  ...CAT_LOOKS.map((legend, i) => ({ key: `recoleta-cat-${i}`, frames: CAT, legend, outline: true })),
];
