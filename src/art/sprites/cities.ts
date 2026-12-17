import type { Legend, Matrix } from '../pixelMatrix';
import { remap } from '../pixelMatrix';
import { TAXI, TAXI_LEGEND } from './props';

/**
 * Props and vehicles of the franchise cities: palms, feria stalls, coconut
 * stands, napping quiltros, paragliders, TransMilenio, ciclovía bikes and
 * plain cars. All bottom-centre anchored, drawn facing RIGHT.
 */

type Grid = string[][];
const grid = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill('.'));
const plot = (g: Grid, x: number, y: number, c: string, over = true) => {
  const row = g[Math.round(y)];
  const xi = Math.round(x);
  if (!row || xi < 0 || xi >= row.length) return;
  if (over || row[xi] === '.') row[xi] = c;
};
const rows = (g: Grid): string[] => g.map((r) => r.join(''));

/** Palm: a curved ringed trunk under drooping fronds, coconuts in the middle. */
function palm(): string[] {
  const W = 26;
  const H = 40;
  const g = grid(W, H);
  const cx = 13;
  const cy = 8;
  // Trunk, gently curved.
  for (let y = cy + 1; y < H; y++) {
    const t = (y - cy) / (H - cy);
    const x = cx - 1 + Math.round(2 * Math.sin(t * Math.PI));
    const ring = y % 3 === 0;
    plot(g, x, y, ring ? 'T' : 't');
    plot(g, x + 1, y, 'T');
  }
  // Fronds: [direction, length, lift, droop].
  const fronds: [number, number, number, number][] = [
    [-1, 12, 0.75, 0.085], [1, 12, 0.75, 0.085], [-1, 9, 1.4, 0.2], [1, 9, 1.4, 0.2],
    [-1, 11, 0.15, 0.06], [1, 11, 0.15, 0.06], [-0.35, 6, 1.6, 0.25], [0.35, 6, 1.6, 0.25],
  ];
  for (const [dir, len, lift, droop] of fronds) {
    for (let t = 0; t <= len; t += 0.5) {
      const x = cx + dir * t;
      const y = cy - lift * t + droop * t * t;
      plot(g, x, y, 'g');
      plot(g, x, y + 1, 'L', false);
      if (t > 2 && Math.round(t * 2) % 3 === 0) plot(g, x, y + 2, 'L', false);
    }
  }
  plot(g, cx - 1, cy + 1, 'c');
  plot(g, cx + 1, cy + 1, 'c');
  plot(g, cx, cy + 2, 'C');
  plot(g, cx, cy, 'g');
  return rows(g).filter((r, i, all) => all.slice(0, i + 1).some((x) => x.includes('g')));
}
export const PALM: Matrix = palm();
export const PALM_LEGEND: Legend = { g: 'grass', L: 'leaf', c: 'brown', C: 'brownDk', t: 'sand', T: 'brown' };

/** Feria stall: striped awning on poles over a table of fruit, veg and stuff. */
export const STALL: Matrix = [
  'aabbaabbaabbaabbaabbaabb',
  'aabbaabbaabbaabbaabbaabb',
  'aabbaabbaabbaabbaabbaabb',
  '.a..a..b..a..b..a..b..b.',
  '.k....................k.',
  '.k....................k.',
  '.k....................k.',
  '.k..oo..rr.gg..yy.oo..k.',
  '.kooorrrrggggyyyyoooorrk',
  'wwwwwwwwwwwwwwwwwwwwwwww',
  'WWWWWWWWWWWWWWWWWWWWWWWW',
  '.kdddddddddddddddddddddk',
  '.kdDdddDdddDdddDdddDdddk',
  '.kdddddddddddddddddddddk',
  '.k....................k.',
];
const STALL_BASE: Legend = { k: 'night', o: 'orange', r: 'red', g: 'grass', y: 'yellow', w: 'bone', W: 'fog' };
export const STALL_LEGENDS: Legend[] = [
  { ...STALL_BASE, a: 'red', b: 'paper', d: 'celeste', D: 'blue' },
  { ...STALL_BASE, a: 'blue', b: 'paper', d: 'cream', D: 'creamDk' },
  { ...STALL_BASE, a: 'grassDk', b: 'yellow', d: 'rose', D: 'brick' },
];

/** Coconut stand (Rio): striped parasol over a cart of green coconuts. */
export const COCO: Matrix = [
  '......rrwwrr......',
  '...rrwwrrwwrrww...',
  '.rrwwrrwwrrwwrrww.',
  'rwwrrwwrrwwrrwwrrw',
  '........k.........',
  '........k.........',
  '..gGg...k..gGg....',
  '.gGgGg.gGg.gGgGg..',
  'kkkkkkkkkkkkkkkkkk',
  '.yyyyyyyyyyyyyyyy.',
  '.ynnnnnnnnnnnnnny.',
  '.yyyyyyyyyyyyyyyy.',
  '..kk..........kk..',
  '..kk..........kk..',
];
export const COCO_LEGEND: Legend = { r: 'orange', w: 'paper', k: 'night', g: 'grass', G: 'leaf', y: 'yellow', n: 'celeste' };

/** Quiltro asleep on the vereda, chin on the paws. Two frames: breathe out / in. */
export const QUILTRO: Matrix[] = [
  [
    '................',
    '...........dd...',
    '....bbbbbb.dbbd.',
    '..bbbbbbbbbbbbbb',
    '.bbbbbbbbbbbkkbn',
    'tbbbbbbbbbbbbbll',
    '.tllllbbbbblllll',
  ],
  [
    '....bbbbb.......',
    '...bbbbbbb.dd...',
    '..bbbbbbbbbdbbd.',
    '..bbbbbbbbbbbbbb',
    '.bbbbbbbbbbbkkbn',
    'tbbbbbbbbbbbbbll',
    '.tllllbbbbblllll',
  ],
];
export const QUILTRO_LEGENDS: Legend[] = [
  { b: 'sand', d: 'brown', l: 'cream', k: 'brownDk', n: 'ink', t: 'sand' },
  { b: 'brown', d: 'brownDk', l: 'sand', k: 'brownDk', n: 'ink', t: 'brown' },
  { b: 'slate', d: 'night', l: 'bone', k: 'night', n: 'ink', t: 'slate' },
];

/** Paraglider: a curved two-colour wing, lines and a tiny pilot. */
export const PARAGLIDER: Matrix = [
  '....AAABBBBBBAAA....',
  '..AABBBAAAAAABBBAA..',
  '.AA..............AA.',
  'A.k..............k.A',
  '...k............k...',
  '....k..........k....',
  '.....k........k.....',
  '......k......k......',
  '.......k....k.......',
  '........k..k........',
  '.........hh.........',
  '.........ss.........',
  '........jjjj........',
  '.........jj.........',
  '.........nn.........',
];
const GLIDER_BASE: Legend = { k: 'stone', h: 'night', s: 'skin', n: 'navy' };
export const PARAGLIDER_LEGENDS: Legend[] = [
  { ...GLIDER_BASE, A: 'red', B: 'yellow', j: 'blue' },
  { ...GLIDER_BASE, A: 'blue', B: 'celeste', j: 'red' },
  { ...GLIDER_BASE, A: 'orange', B: 'paper', j: 'grassDk' },
];

/** TransMilenio: red articulated bus, two bodies and the accordion joint. Frames spin the hubs. */
function transmilenio(hubRow: 0 | 1): string[] {
  const sec = 33;
  const windows = (p: string) => 'c' + p.repeat(6) + 'cc';
  const body: string[] = [
    '.' + 'c'.repeat(sec - 2) + '.',
    'c'.repeat(sec),
    windows('ggGgg'),
    windows('gGggg'),
    windows('ggggg'),
    'B'.repeat(sec),
    'b'.repeat(sec),
    'b'.repeat(4) + 'dgd' + 'b'.repeat(sec - 7),
    'b'.repeat(4) + 'dgd' + 'b'.repeat(sec - 7),
  ];
  const wheel = (hub: boolean) => (hub ? 'wwhww' : 'wwwww');
  const lower = (front: boolean): string[] => {
    const a = front ? 24 : 4;
    const pad = (s: string, at: number) => '.'.repeat(at) + s + '.'.repeat(sec - at - s.length);
    return [
      'b'.repeat(a) + 'www' + 'b'.repeat(sec - a - 3),
      '.' + 'b'.repeat(a - 2) + wheel(hubRow === 0) + 'b'.repeat(sec - a - 4),
      pad(wheel(hubRow === 1), a - 1),
      pad('www', a),
    ];
  };
  const joint = ['...', 'kKk', 'KkK', 'kKk', 'KkK', 'kKk', 'KkK', 'kKk', 'KkK', 'kKk', '...', '...', '...'];
  const back = [...body, ...lower(false)];
  const front = [...body.map((r, i) => (i >= 2 && i <= 4 ? r.slice(0, sec - 5) + 'GgggG'.slice(0, 4) + 'c' : r)), ...lower(true)];
  front[1] = 'c'.repeat(sec - 6) + 'ssssc' + 'c';
  front[6] = 'b'.repeat(sec - 1) + 'l';
  return back.map((r, i) => r + joint[i] + front[i]);
}
export const TRANSMILENIO: Matrix[] = [transmilenio(0), transmilenio(1)];
export const TRANSMILENIO_LEGEND: Legend = {
  c: 'red', s: 'paper', g: 'navy', G: 'celeste', B: 'paper', b: 'red', l: 'yellow', d: 'brickDk', w: 'ink', h: 'fog', k: 'night', K: 'slate',
};

/** Cyclist on the ciclovía. Two frames: pedals up / down. */
function bike(frame: 0 | 1): string[] {
  const g = grid(16, 14);
  const line = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) plot(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  };
  const wheel = (cx: number) => {
    for (const [dx, dy] of [[-1, -2], [0, -2], [1, -2], [-2, -1], [2, -1], [-2, 0], [2, 0], [-2, 1], [2, 1], [-1, 2], [0, 2], [1, 2]] as const)
      plot(g, cx + dx, 11 + dy, 'k');
  };
  wheel(2);
  wheel(13);
  line(2, 11, 7, 11, 'k'); // chain stay
  line(7, 11, 6, 7, 'k'); // seat tube
  line(6, 7, 11, 7, 'k'); // top tube
  line(11, 6, 13, 11, 'k'); // fork
  line(7, 11, 11, 7, 'k'); // down tube
  // Rider.
  plot(g, 9, 0, 'h'); plot(g, 10, 0, 'h'); plot(g, 11, 0, 'h');
  plot(g, 10, 1, 's'); plot(g, 11, 1, 's');
  line(9, 2, 6, 5, 'j');
  line(8, 2, 6, 4, 'j');
  line(9, 3, 11, 6, 's');
  plot(g, 6, 6, 'n'); plot(g, 7, 6, 'n');
  if (frame === 0) {
    line(7, 6, 9, 8, 'n');
    line(9, 8, 8, 11, 'n');
  } else {
    line(6, 6, 6, 9, 'n');
    line(6, 9, 6, 12, 'n');
  }
  return rows(g);
}
export const BIKE: Matrix[] = [bike(0), bike(1)];
const BIKE_BASE: Legend = { k: 'night', s: 'skin', n: 'navy' };
export const BIKE_LEGENDS: Legend[] = [
  { ...BIKE_BASE, h: 'yellow', j: 'red' },
  { ...BIKE_BASE, h: 'red', j: 'yellow' },
  { ...BIKE_BASE, h: 'blue', j: 'grass' },
];

/** Plain cars: the taxi body without its roof sign, in several colours. */
export const CAR: Matrix[] = TAXI.map((f) => remap(f, { s: '.' }));
const car = (body: 'paper' | 'fog' | 'red' | 'blue' | 'slate', shade: 'fog' | 'stone' | 'brickDk' | 'navy' | 'night'): Legend => ({
  ...TAXI_LEGEND, y: body, k: shade === 'night' ? 'slate' : body, K: shade,
});
export const CAR_LEGENDS: Legend[] = [car('paper', 'fog'), car('fog', 'stone'), car('red', 'brickDk'), car('blue', 'navy'), car('slate', 'night')];
