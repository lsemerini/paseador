import { registerCritter } from '../critters';
import type { Legend } from '../pixelMatrix';

/**
 * Animated life of Paraguay (registered critters; see art/critters.ts):
 *   lapacho  a flowering lapacho rosado (static, Asunción's pink in winter)
 *   terere   a neighbour on a folding chair in the shade: guampa, bombilla,
 *            the thermos of iced water with its yuyos (the Paraguay local rule
 *            stops here for a tereré break)
 */

/** A flowering tree: clustered blossom crown on a forked trunk (exported for Bolivia's tajibo). */
export function bloomTree(w: number, h: number, seed: number): string[] {
  const g = Array.from({ length: h }, () => Array<string>(w).fill('.'));
  const put = (x: number, y: number, c: string) => {
    const r = g[Math.round(y)];
    const xi = Math.round(x);
    if (r && xi >= 0 && xi < w) r[xi] = c;
  };
  const rnd = (i: number) => {
    let t = (i * 2654435761 + seed * 97) >>> 0;
    t ^= t >>> 13;
    t = Math.imul(t, 1274126177) >>> 0;
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
  const cx = w / 2;
  const crownH = Math.round(h * 0.62);
  // Trunk and two branches.
  for (let y = crownH - 4; y < h; y++) {
    put(cx - 1, y, 'k');
    put(cx, y, 't');
    if (y > h - 3) put(cx - 2, y, 'k'), put(cx + 1, y, 't');
  }
  for (let i = 0; i < 6; i++) {
    put(cx - 1 - i, crownH - 3 - i * 0.7, 'k');
    put(cx + 1 + i, crownH - 4 - i * 0.6, 't');
  }
  // Crown: overlapping blossom clusters.
  const blobs: [number, number, number][] = [];
  for (let i = 0; i < 12; i++) blobs.push([cx + (rnd(i) - 0.5) * (w - 12), 5 + rnd(i + 20) * (crownH - 11), 4.5 + rnd(i + 40) * 3.5]);
  blobs.push([cx, crownH * 0.5, w * 0.36]);
  blobs.push([cx - w * 0.2, crownH * 0.6, w * 0.22]);
  blobs.push([cx + w * 0.2, crownH * 0.6, w * 0.22]);
  for (let y = 0; y < crownH; y++)
    for (let x = 0; x < w; x++) {
      let inside = false;
      let edge = 0;
      for (const [bx, by, r] of blobs) {
        const d = Math.hypot((x - bx) / 1.15, y - by) / r;
        if (d < 1) inside = true;
        edge = Math.max(edge, (by - y) / r);
      }
      if (!inside) continue;
      const n = rnd(x * 31 + y * 17);
      const c = n < 0.12 ? 'a' : edge > 0.35 && n < 0.7 ? 'd' : n < 0.45 ? 'b' : 'c';
      put(x, y, c);
    }
  // Dark underside of the crown.
  for (let x = 0; x < w; x++)
    for (let y = crownH - 1; y > 0; y--) {
      if (g[y]![x] !== '.' && g[y]![x] !== 'k' && g[y]![x] !== 't') {
        g[y]![x] = 'a';
        if (y > 0 && g[y - 1]![x] !== '.') g[y - 1]![x] = rnd(x + y) < 0.5 ? 'a' : 'b';
        break;
      }
    }
  // Fallen petals on the ground.
  for (let i = 0; i < 7; i++) put(cx + (rnd(i + 90) - 0.5) * (w - 4), h - 1 - Math.floor(rnd(i + 99) * 2), 'c');
  return g.map((r) => r.join(''));
}

export const LAPACHO_LEGEND: Legend = { k: 'brownDk', t: 'brown', a: 'brick', b: 'rose', c: 'peach', d: 'paper' };

registerCritter('lapacho', { frames: [bloomTree(30, 36, 3)], legend: { ...LAPACHO_LEGEND, c: 'rose', b: 'red', d: 'peach' }, shadow: [26, 5] });

/** Sitting on a folding chair, guampa in hand, the thermos with yuyos at the feet. */
const TERERE = [
  [
    '....GGGG..........',
    '...GGGGGG.........',
    '...GssssG.........',
    '...GesseG.........',
    '....ssss..........',
    '...rrrrrr.........',
    '..rrrrrrrr........',
    '..rRrrrrRr.ww.....',
    '..rrrsrrrr.wq.....',
    '...sgg.nnnnwq.....',
    '...sgg.nnnn.......',
    '..kkknnnnkkk..TTT.',
    '..k..ssss..k.TbbbT',
    '..k..s..s..k.TBBBT',
    '..k..s..s..k.TbybT',
    '..k..b..b..k.TBBBT',
    '..k........k..TTT.',
  ],
  [
    '....GGGG..........',
    '...GGGGGG.........',
    '...GssssG.........',
    '...GessfG.........',
    '....sggs..........',
    '...rrggrr.........',
    '..rrrsrrrr........',
    '..rRrrrrRr.ww.....',
    '..rrrrrrrr.wq.....',
    '.......nnnnwq.....',
    '.......nnnn.......',
    '..kkknnnnkkk..TTT.',
    '..k..ssss..k.TbbbT',
    '..k..s..s..k.TBBBT',
    '..k..s..s..k.TbybT',
    '..k..b..b..k.TBBBT',
    '..k........k..TTT.',
  ],
];
registerCritter('terere', {
  frames: TERERE,
  legend: { G: 'night', s: 'skinDk', e: 'ink', f: 'ink', r: 'paper', R: 'red', n: 'navy', k: 'slate', b: 'brown', B: 'brownDk', T: 'ink', y: 'yellow', g: 'grassDk', w: 'grass', q: 'leaf' },
  outline: true,
  shadow: [22, 5],
});
