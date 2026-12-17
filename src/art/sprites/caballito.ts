import type { Legend, Matrix } from '../pixelMatrix';
import type { SheetDef } from './sheet';

/**
 * Caballito's sprites: the Tranvía Histórico (a lane vehicle), the plátanos
 * (plane trees with their mottled bark), the calesita of Parque Rivadavia,
 * readers at the book stalls, and the tram stop sign. Built procedurally on
 * a char grid; bottom-centre anchored, facing RIGHT.
 */

/** A little char canvas: fill rects / pixels, then read the rows. */
function grid(w: number, h: number) {
  const g: string[][] = Array.from({ length: h }, () => Array<string>(w).fill('.'));
  const set = (x: number, y: number, c: string) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < w && y < h) g[y]![x] = c;
  };
  const fill = (x: number, y: number, fw: number, fh: number, c: string) => {
    for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) set(x + i, y + j, c);
  };
  const get = (x: number, y: number) => g[y]?.[x] ?? '.';
  return { set, fill, get, rows: (): Matrix => g.map((r) => r.join('')) };
}

function noise(x: number, y: number, s = 0): number {
  let h = (Math.imul(x + s * 31, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// =============================================================================
// Tranvía Histórico: a wooden car, green below and cream above, clerestory
// roof, trolley pole trailing back to the wire, open platforms at both ends.
// =============================================================================

function tranvia(frame: number): Matrix {
  const W = 64;
  const H = 36;
  const t = grid(W, H);
  // Trolley pole (trails behind, up to the overhead wire) with its little wheel.
  for (let i = 0; i <= 12; i++) t.set(38 - i, 9 - Math.round(i * 0.7), 'k');
  t.fill(25, 0, 3, 2, 'k');
  t.fill(35, 9, 5, 1, 'k');
  // Clerestory (the raised centre of the roof) with its little windows.
  t.fill(11, 9, 42, 1, 'f');
  t.fill(11, 10, 42, 2, 's');
  for (let x = 13; x < 51; x += 4) t.fill(x, 10, 2, 1, 'G');
  // Main roof, overhanging both platforms.
  t.fill(2, 12, 60, 1, 'f');
  t.fill(1, 13, 62, 1, 's');
  // Cream upper body (the saloon) between the platforms.
  t.fill(7, 14, 50, 9, 'c');
  t.fill(7, 14, 50, 1, 'C');
  // Saloon windows: arched tops, wooden posts, a glint.
  for (let k = 0; k < 7; k++) {
    const x = 9 + k * 7;
    t.fill(x, 16, 5, 6, 'n');
    t.set(x, 16, 'c');
    t.set(x + 4, 16, 'c');
    t.fill(x + 1, 17, 1, 3, 'G');
    t.fill(x, 21, 5, 1, 'w');
  }
  // Platforms: posts, the dashboard (lower half) and front windows.
  for (const [x0, front] of [[2, false], [57, true]] as const) {
    t.fill(x0, 14, 5, 9, 'n');
    t.fill(x0 + (front ? 4 : 0), 14, 1, 9, 'w');
    t.fill(x0 + (front ? 0 : 4), 14, 1, 9, 'w');
    t.fill(x0 + 1, 15, 2, 1, 'G');
  }
  // The motorman at the front, the conductor at the back.
  t.fill(59, 16, 2, 2, 'p');
  t.fill(58, 15, 3, 1, 'k');
  t.fill(59, 18, 2, 4, 'N');
  t.fill(3, 17, 2, 2, 'p');
  t.fill(3, 16, 2, 1, 'k');
  t.fill(3, 19, 2, 3, 'N');
  // Destination box over the front platform.
  t.fill(56, 12, 7, 2, 'y');
  t.fill(57, 12, 5, 1, 'k');
  // Belt rail, then the green lower body with lined panels.
  t.fill(1, 23, 62, 1, 'y');
  t.fill(1, 24, 62, 6, 'g');
  t.fill(1, 24, 62, 1, 'd');
  for (let x = 9; x < 55; x += 9) {
    t.fill(x, 25, 7, 4, 'd');
    t.fill(x + 1, 26, 5, 2, 'g');
  }
  t.fill(31, 26, 2, 2, 'y');
  // Dashboards at the ends (lower body continues), headlamp in front, a red tail lamp.
  t.fill(62, 25, 2, 2, 'y');
  t.set(63, 25, 'w');
  t.fill(0, 25, 1, 2, 'r');
  t.fill(1, 30, 62, 1, 'k');
  // Underframe, the two trucks, the wheels (spokes turn between frames).
  t.fill(4, 31, 56, 1, 'S');
  for (const cx of [15, 48]) {
    t.fill(cx - 8, 31, 17, 2, 'k');
    for (const wx of [cx - 5, cx + 5]) {
      t.fill(wx - 2, 32, 5, 4, 'k');
      t.fill(wx - 1, 32, 3, 3, 'S');
      if (frame === 0) t.fill(wx, 32, 1, 3, 'k');
      else t.fill(wx - 1, 33, 3, 1, 'k');
    }
  }
  // Salvavidas (the wooden lifeguard tray) under both ends.
  t.fill(59, 32, 5, 1, 'b');
  t.fill(60, 34, 4, 1, 'b');
  t.fill(0, 32, 4, 1, 'b');
  t.fill(0, 34, 3, 1, 'b');
  return t.rows();
}

const TRANVIA_LEGEND: Legend = {
  k: 'night', f: 'fog', s: 'slate', S: 'asphalt', c: 'cream', C: 'creamDk', n: 'navy', G: 'celeste', w: 'brownDk',
  p: 'skin', N: 'navy', y: 'yellow', g: 'leaf', d: 'grassDk', r: 'red', b: 'brown',
};

// =============================================================================
// Plátano: the plane tree of every Caballito vereda (mottled pale bark,
// broad light-green crown with sunny highlights).
// =============================================================================

function platano(): Matrix {
  const W = 34;
  const H = 48;
  const t = grid(W, H);
  // Crown: clusters of leaves, darker underneath.
  const blobs: [number, number, number, number][] = [
    [17, 15, 15, 11], [9, 18, 8, 7], [25, 18, 8, 7], [12, 9, 8, 7], [23, 9, 8, 7], [17, 6, 7, 5],
  ];
  for (const [cx, cy, rx, ry] of blobs)
    for (let y = cy - ry; y <= cy + ry; y++)
      for (let x = cx - rx; x <= cx + rx; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d > 1 + (noise(x, y, 3) - 0.5) * 0.35) continue;
        const n = noise(x, y);
        // Light from the top-left: lit rim, mid body, shadowed bottom-right.
        const shade = dy * 0.8 + dx * 0.35 + (n - 0.5) * 0.6;
        t.set(x, y, shade < -0.55 ? (n < 0.2 ? 'Y' : 'h') : shade < 0.1 ? 'l' : shade < 0.55 ? 'L' : 'm');
      }
  // Branches showing through the crown, and the trunk: pale, mottled.
  for (const [x0, y0, x1, y1] of [[16, 34, 10, 20], [18, 34, 25, 21], [17, 34, 17, 16]] as const) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n);
      const y = Math.round(y0 + ((y1 - y0) * i) / n);
      if (y > 26 || noise(x, y, 9) < 0.55) t.fill(x, y, 2, 1, noise(x, y, 5) < 0.5 ? 'b' : 'B');
    }
  }
  for (let y = 27; y < H; y++)
    for (let x = 15; x <= 19; x++) {
      const n = noise(Math.floor(x / 2), Math.floor(y / 2), 7);
      t.set(x, y, x === 19 ? 'T' : n < 0.3 ? 'B' : n < 0.55 ? 'b' : n < 0.8 ? 'o' : 'T');
    }
  // Root flare on the vereda.
  t.fill(13, H - 2, 9, 2, 'T');
  t.fill(14, H - 2, 6, 1, 'b');
  return t.rows();
}

const PLATANO_LEGEND: Legend = {
  Y: 'yellow', h: 'grass', l: 'grass', L: 'grassDk', m: 'leaf', b: 'bone', B: 'fog', o: 'sand', T: 'stone',
};

// =============================================================================
// La calesita: striped roof, mirrored drum, horses going round (4 frames that
// loop seamlessly: each frame turns 1/16, four frames bring the next horse).
// =============================================================================

function horse(t: ReturnType<typeof grid>, x: number, y: number, body: string, flip: boolean): void {
  const s = flip ? -1 : 1;
  t.fill(x - 3, y, 7, 3, body);
  t.fill(x - 3, y + 1, 7, 1, body);
  // Neck and head (towards the direction of travel), tail behind.
  t.fill(x + 3 * s, y - 2, 1, 3, body);
  t.set(x + 4 * s, y - 3, body);
  t.set(x + 5 * s, y - 2, body);
  t.set(x + 4 * s, y - 2, 'k');
  t.set(x - 4 * s, y + 1, 'k');
  // Legs (galloping pose) and the saddle.
  t.set(x - 2, y + 3, 'k');
  t.set(x + 2, y + 3, 'k');
  t.set(x - 3 * s, y + 4, 'k');
  t.set(x + 3 * s, y + 4, 'k');
  t.fill(x - 1, y, 2, 1, 'r');
}

function calesita(frame: number): Matrix {
  const W = 50;
  const H = 48;
  const cx = 25;
  const t = grid(W, H);
  // Flag on top.
  t.fill(cx, 0, 1, 7, 'k');
  t.fill(cx + 1, 0, 5, 1, 'G');
  t.fill(cx + 1, 1, 5, 1, 'w');
  t.fill(cx + 1, 2, 5, 1, 'G');
  // Conical roof with turning stripes.
  for (let y = 7; y <= 19; y++) {
    const half = Math.round(2 + (y - 7) * 1.75);
    for (let x = cx - half; x <= cx + half; x++) {
      const a = Math.atan2(x - cx, (y - 5) * 1.6);
      const k = Math.floor(((a / Math.PI) * 6 + frame * 0.75 + 12) % 2);
      t.set(x, y, y === 19 ? 'Y' : k === 0 ? 'r' : 'w');
    }
  }
  // Scalloped valance with light bulbs.
  for (let x = cx - 23; x <= cx + 23; x++) {
    const sc = Math.floor((x - cx + 23) / 4) % 2 === 0 ? 'y' : 'r';
    t.set(x, 20, sc);
    if ((x - cx + 23) % 4 !== 0) t.set(x, 21, sc);
    if ((x - cx + 23) % 4 === 2) t.set(x, 22, sc);
    if ((x - cx + 21) % 4 === 0) t.set(x, 20, (x + frame) % 8 < 4 ? 'w' : 'y');
  }
  // The mirrored drum around the centre pole.
  t.fill(cx - 6, 21, 13, 17, 'c');
  for (let y = 23; y < 37; y += 4) for (let x = cx - 5; x <= cx + 5; x += 3) t.fill(x, y, 2, 3, 'G');
  t.fill(cx - 6, 21, 13, 1, 'y');
  t.fill(cx - 6, 37, 13, 1, 'y');
  // Horses (and a little car) going round: the far ones first.
  const riders = [0, 1, 2, 3, 4, 5].map((k) => {
    const a = ((k / 6 + frame / 24) % 1) * Math.PI * 2;
    return { k, x: cx + Math.sin(a) * 19, front: Math.cos(a), bob: Math.round(Math.sin(a * 3) * 1.5) };
  });
  riders.sort((a, b) => a.front - b.front);
  const bodies = ['w', 'b', 'p', 'w', 'n', 'b'];
  for (const r of riders) {
    if (r.front < -0.2 && Math.abs(r.x - cx) < 8) continue; // behind the drum
    const x = Math.round(r.x);
    t.fill(x, 22, 1, 17, 'y'); // brass pole
    horse(t, x, 28 + r.bob + (r.front > 0 ? 2 : 0), bodies[r.k]!, false);
  }
  // The platform and its skirt.
  for (let y = 38; y <= 43; y++) {
    const half = y <= 40 ? 24 : 24 - (y - 40) * 2;
    for (let x = cx - half; x <= cx + half; x++) t.set(x, y, y === 38 ? 'B' : y === 39 ? 'b' : (x + y) % 6 < 3 ? 'r' : 'R');
  }
  t.fill(cx - 4, 44, 9, 2, 'B');
  return t.rows();
}

const CALESITA_LEGEND: Legend = {
  k: 'night', G: 'celeste', w: 'paper', r: 'red', R: 'brickDk', y: 'yellow', Y: 'orange', c: 'bone', b: 'brown', B: 'brownDk', p: 'rose', n: 'slate',
};

// =============================================================================
// Readers at the puestos de libros (browsing, turning a page), three looks.
// =============================================================================

function reader(frame: number): Matrix {
  const t = grid(11, 20);
  // Hair, face, body, legs; the open book in their hands.
  t.fill(3, 0, 5, 2, 'h');
  t.fill(3, 2, 5, 3, 's');
  t.set(3, 2, 'h');
  t.fill(2, 5, 7, 7, 'c');
  t.fill(3, 12, 5, 6, 'l');
  t.fill(4, 15, 1, 3, '.');
  t.fill(3, 18, 2, 2, 'k');
  t.fill(6, 18, 2, 2, 'k');
  t.fill(5, 7, 5, 4, 'w');
  t.fill(7, 7, 1, 4, 'C');
  if (frame === 1) t.fill(8, 6, 2, 3, 'w');
  t.fill(4, 8, 1, 2, 's');
  t.fill(9, 9, 1, 2, 's');
  return t.rows();
}

const READER_LOOKS: Legend[] = [
  { h: 'brownDk', s: 'skin', c: 'grassDk', l: 'navy', k: 'night', w: 'paper', C: 'fog' },
  { h: 'stone', s: 'skin', c: 'rose', l: 'slate', k: 'night', w: 'bone', C: 'tileLn' },
  { h: 'night', s: 'skinDk', c: 'orange', l: 'brownDk', k: 'night', w: 'paper', C: 'fog' },
];

// =============================================================================
// Parada del tranvía: a green post with an enamel sign (a tram on it).
// =============================================================================

const TRAM_STOP: Matrix = [
  '.kkkkkkkkkkk.',
  'kwwwwwwwwwwwk',
  'kwgggggggggwk',
  'kwgcncncncgwk',
  'kwgggggggggwk',
  'kwwkwwwwwkwwk',
  'kwwwwwwwwwwwk',
  '.kkkkkkkkkkk.',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '......g......',
  '.....ggg.....',
  '....kkkkk....',
];
const TRAM_STOP_LEGEND: Legend = { k: 'night', w: 'paper', g: 'leaf', c: 'cream', n: 'navy' };

export const KEYS = {
  tranvia: 'caballito-tranvia',
  platano: 'caballito-platano',
  calesita: 'caballito-calesita',
  reader: 'caballito-reader',
  tramStop: 'caballito-tram-stop',
} as const;

export const SPRITES: SheetDef[] = [
  { key: KEYS.tranvia, frames: [tranvia(0), tranvia(1)], legend: TRANVIA_LEGEND, outline: true },
  { key: KEYS.platano, frames: [platano()], legend: PLATANO_LEGEND },
  { key: KEYS.calesita, frames: [0, 1, 2, 3].map(calesita), legend: CALESITA_LEGEND },
  ...READER_LOOKS.map((legend, i) => ({ key: `${KEYS.reader}-${i}`, frames: [reader(0), reader(1)], legend, outline: true })),
  { key: KEYS.tramStop, frames: [TRAM_STOP], legend: TRAM_STOP_LEGEND },
];
