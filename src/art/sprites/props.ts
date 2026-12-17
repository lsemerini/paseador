import type { Legend, Matrix } from '../pixelMatrix';

/** Street furniture, vehicles, neighbours and small FX. All bottom-centre anchored. */

/** Tiny integer hash (0..1) so the generated trees are the same every run. */
function noise(x: number, y: number, salt: number): number {
  let h = (Math.imul(x + salt * 131, 374761393) + Math.imul(y - salt * 71, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

interface TreeSpec {
  w: number;
  h: number;
  /** Crown blobs: centre x, centre y, radius (x is stretched by `squash`). */
  blobs: [number, number, number][];
  squash: number;
  /** Trunk: base centre x, top y, width; plus the branches that fork into the crown. */
  trunkTop: number;
  trunkW: number;
  branches: [number, number, number, number][];
  /** 'mottled' plátano bark, or 'plain' (jacarandá). */
  bark: 'mottled' | 'plain';
  salt: number;
}

/**
 * A street tree, drawn from clustered blobs lit from the top-left: highlight
 * ('H'), light ('h'), mid ('l'), shade ('L') and a dark rim ('m') underneath.
 * Leaf clumps (3x3 noise cells) give it the lumpy, leafy crown of the reference.
 */
function makeTree(t: TreeSpec): string[] {
  const g: string[][] = Array.from({ length: t.h }, () => Array<string>(t.w).fill('.'));
  const cx = Math.floor(t.w / 2);
  const ground = t.h - 1;
  // Trunk (and the flare at its foot).
  const bark = (x: number, y: number, edge: 'l' | 'r' | 'm'): string => {
    if (t.bark === 'plain') return edge === 'r' ? 'T' : edge === 'l' ? 'u' : noise(x, y, t.salt) < 0.2 ? 'T' : 't';
    // Plátano: big cream / olive / grey patches (2x3 cells), shaded on the right.
    if (edge === 'r') return noise(x >> 1, Math.floor(y / 3), t.salt + 5) < 0.5 ? 'o' : 's';
    const n = noise((x + 1) >> 1, Math.floor((y + (x & 1)) / 3), t.salt + 9);
    return n < 0.42 ? 'b' : n < 0.72 ? 'o' : n < 0.9 ? 'f' : 'B';
  };
  for (let y = t.trunkTop; y <= ground; y++) {
    const flare = y >= ground - 1 ? 1 : 0;
    const x0 = cx - Math.floor(t.trunkW / 2) - flare;
    const x1 = cx + Math.ceil(t.trunkW / 2) - 1 + flare;
    for (let x = x0; x <= x1; x++) g[y]![x] = bark(x, y, x === x1 ? 'r' : x === x0 ? 'l' : 'm');
  }
  for (const [x0, y0, x1, y1] of t.branches) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n);
      const y = Math.round(y0 + ((y1 - y0) * i) / n);
      g[y]![x] = bark(x, y, 'm');
      if (g[y]![x + 1] !== undefined) g[y]![x + 1] = bark(x + 1, y, 'r');
    }
  }
  // Crown: the blobs give its outline; leaf clumps (small balls lit from the top-left)
  // fill it, lower ones drawn last because they are nearer the viewer.
  const inCrown = (x: number, y: number): boolean =>
    t.blobs.some(([bx, by, r]) => ((x - bx) / t.squash) ** 2 + (y - by) ** 2 < r * r);
  const top = Math.min(...t.blobs.map((b) => b[1] - b[2]));
  const bottom = Math.max(...t.blobs.map((b) => b[1] + b[2]));
  const clumps: [number, number, number][] = [];
  for (let y = top + 1; y <= bottom; y += 3)
    for (let x = (y % 2) * 2; x < t.w; x += 4) {
      const jx = x + Math.round((noise(x, y, t.salt + 1) - 0.5) * 3);
      const jy = y + Math.round((noise(x, y, t.salt + 2) - 0.5) * 2);
      if (inCrown(jx, jy)) clumps.push([jx, jy, 2.3 + noise(x, y, t.salt + 3) * 1.3]);
    }
  clumps.sort((p, q) => p[1] - q[1]);
  const tone: number[][] = Array.from({ length: t.h }, () => Array<number>(t.w).fill(-1));
  for (const [kx, ky, r] of clumps) {
    // The crown is lit from the top-left: clumps low and to the right are darker.
    const base = Math.min(3, Math.max(1, Math.floor(((ky - top) / (bottom - top)) * 2.3 + (kx / t.w) * 1.1 + 0.45 + noise(kx, ky, t.salt + 4) * 0.6)));
    for (let y = Math.floor(ky - r); y <= Math.ceil(ky + r); y++)
      for (let x = Math.floor(kx - r); x <= Math.ceil(kx + r); x++) {
        if (y < 0 || y >= t.h || x < 0 || x >= t.w) continue;
        const dx = x - kx;
        const dy = y - ky;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > r) continue;
        const side = (dx + dy) / r;
        const local = side < -0.55 ? -1 : side > 0.55 && d > r - 1.3 ? 1 : 0;
        tone[y]![x] = Math.max(0, Math.min(3, base + local));
      }
  }
  const CH = ['H', 'h', 'l', 'L'];
  for (let y = 0; y < t.h; y++)
    for (let x = 0; x < t.w; x++) {
      const v = tone[y]![x]!;
      if (v < 0) continue;
      // A dark rim only along the underside of the crown.
      const under = (tone[y + 1]?.[x] ?? -1) < 0 && y > (top + bottom) / 2;
      g[y]![x] = under ? 'm' : CH[v]!;
    }
  return g.map((r) => r.join(''));
}

/** Plátano: London plane, the big street tree of Buenos Aires, with its mottled bark. */
export const TREE: Matrix = makeTree({
  w: 28,
  h: 34,
  blobs: [
    [14, 11, 9],
    [7, 14, 6],
    [21, 13, 6.5],
    [10, 7, 6],
    [18, 7, 6],
    [14, 6, 6.5],
    [14, 17, 7],
    [4, 11, 3.5],
    [24, 9, 3.5],
  ],
  squash: 1.1,
  trunkTop: 18,
  trunkW: 4,
  branches: [[13, 20, 9, 15], [14, 20, 19, 14]],
  bark: 'mottled',
  salt: 3,
});
export const TREE_LEGEND: Legend = {
  H: 'lime', h: 'grass', l: 'grassDk', L: 'leaf', m: 'night',
  b: 'bone', o: 'olive', f: 'fog', B: 'sand', s: 'stone',
  t: 'brown', T: 'brownDk', u: 'brown',
};

/** Jacarandá in bloom: a wide, flat, lilac crown on a dark, twisting trunk. */
export const JACARANDA: Matrix = makeTree({
  w: 30,
  h: 32,
  blobs: [
    [15, 10, 8],
    [7, 12, 6],
    [23, 11, 6],
    [11, 6, 5.5],
    [20, 6, 5.5],
    [15, 5, 5.5],
    [3, 13, 3],
    [27, 12, 3],
    [15, 14, 6],
  ],
  squash: 1.25,
  trunkTop: 16,
  trunkW: 3,
  branches: [[14, 18, 8, 13], [15, 18, 22, 12], [15, 17, 15, 12]],
  bark: 'plain',
  salt: 11,
});
export const JACARANDA_LEGEND: Legend = {
  H: 'lilacLt', h: 'lilac', l: 'lilac', L: 'lilacDk', m: 'leaf',
  b: 'bone', o: 'olive', f: 'fog', B: 'sand', s: 'stone',
  t: 'brown', T: 'brownDk', u: 'sand',
};

/** Farol: the dark green-black street lamp. */
export const LAMP: Matrix = [
  '..kkk..',
  '.kyyyk.',
  '.kyyyk.',
  '..kkk..',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '..kkk..',
  '.kkkkk.',
];
export const LAMP_LEGEND: Legend = { k: 'night', y: 'paper' };

export const BENCH: Matrix = [
  '.gggggggggggggggg.',
  '.GGGGGGGGGGGGGGGG.',
  '.gggggggggggggggg.',
  '.k..............k.',
  'gggggggggggggggggg',
  'GGGGGGGGGGGGGGGGGG',
  '.k..............k.',
  '.k..............k.',
];
export const BENCH_LEGEND: Legend = { g: 'grass', G: 'leaf', k: 'ink' };

/** Flag pole on its plinth; the flag itself is a separate animated sprite. */
export const FLAGPOLE: Matrix = [
  '......y.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '......f.....',
  '..bbbbbbbb..',
  '.bBBBBBBBBb.',
  '.bBBByyBBBb.',
  '.bBBBBBBBBb.',
  'bbbbbbbbbbbb',
  'ssssssssssss',
];
export const FLAGPOLE_LEGEND: Legend = { y: 'yellow', f: 'fog', b: 'bone', B: 'fog', s: 'stone' };

/** Argentine flag, straight. Waving frames are derived by column offsets. */
export const FLAG: Matrix = [
  'cccccccccccc',
  'cccccccccccc',
  'wwwwwyywwwww',
  'wwwwwyywwwww',
  'cccccccccccc',
  'cccccccccccc',
];
export const FLAG_LEGEND: Legend = { c: 'celeste', w: 'paper', y: 'yellow' };

/** Doña Marta, sipping mate at her door. Two frames: holding / sipping. */
export const NEIGHBOR_MATE: Matrix[] = [
  [
    '...GGGG.....',
    '..GGGGGG....',
    '..GssssG....',
    '..GesseG....',
    '...ssss.....',
    '..rrrrrr....',
    '.rrrrrrrr...',
    '.rRrrfrRr...',
    '.rrsoosrr...',
    '..nnnnnn..tt',
    '..nnnnnn..tT',
    '.kknnnnkk.tT',
    '.k.ssss.k.tT',
    '.k.s..s.k.tt',
    '.k.b..b.k...',
    '.k......k...',
  ],
  [
    '...GGGG.....',
    '..GGGGGG....',
    '..GssssG....',
    '..GessfG....',
    '...ssoo.....',
    '..rrrsrr....',
    '.rrrrrrrr...',
    '.rRrrrrRr...',
    '.rrrrrrrr...',
    '..nnnnnn..tt',
    '..nnnnnn..tT',
    '.kknnnnkk.tT',
    '.k.ssss.k.tT',
    '.k.s..s.k.tt',
    '.k.b..b.k...',
    '.k......k...',
  ],
];
export const NEIGHBOR_LEGEND: Legend = {
  G: 'fog',
  s: 'skin',
  e: 'ink',
  r: 'rose',
  R: 'brick',
  f: 'stone',
  o: 'brown',
  n: 'navy',
  k: 'stone',
  b: 'brownDk',
  t: 'grass',
  T: 'leaf',
};

/** Black-and-yellow taxi, facing right. Two frames spin the hubcaps. */
const TAXI_BODY: string[] = [
  '........ssss............',
  '.....yyyyyyyyy..........',
  '....yGggyGgggyy.........',
  '...yGgggyGggggyy........',
  '.kkkkkkkkkkkkkkkkkkkkkk.',
  'rkkkkkkkkkkkkkkkkkkkkkkl',
  'kkkkkkkKkkkkkKkkkkkkkkkk',
  'kkkkkkkkkkkkkkkkkkkkkkkk',
  'kkkwwwkkkkkkkkkkkwwwkkkk',
];
export const TAXI: Matrix[] = [
  [...TAXI_BODY, '.kwwhwwkkkkkkkkkwwhwwkk.', '..wwwww.........wwwww...', '...www...........www....'],
  [...TAXI_BODY, '.kwwwwwkkkkkkkkkwwwwwkk.', '..wwhww.........wwhww...', '...www...........www....'],
];
export const TAXI_LEGEND: Legend = {
  s: 'paper',
  y: 'yellow',
  g: 'celeste',
  G: 'paper',
  k: 'night',
  K: 'slate',
  r: 'red',
  l: 'paper',
  w: 'ink',
  h: 'fog',
};

/** Colectivo, built from repeated window bays. */
function colectivo(hubRow: 0 | 1): string[] {
  const windows = (pattern: string) => 'c' + pattern.repeat(6) + 'ggggggGc' + 'c';
  const wheelTop = 'bbbbbb' + 'www' + 'b'.repeat(22) + 'www' + 'bbbbbb';
  const wheelMid = (hub: boolean) => {
    const w = hub ? 'wwhww' : 'wwwww';
    return '.' + 'bbbb' + w + 'b'.repeat(20) + w + 'bbbb' + '.';
  };
  return [
    '.' + 'c'.repeat(38) + '.',
    'c'.repeat(33) + 'sssss' + 'cc',
    windows('gggGc'),
    windows('Ggggc'),
    windows('ggggc'),
    'B'.repeat(40),
    'b'.repeat(39) + 'l',
    'b'.repeat(33) + 'dgggd' + 'bb',
    'b'.repeat(33) + 'dgggd' + 'bb',
    wheelTop,
    wheelMid(hubRow === 0),
    '.....' + (hubRow === 1 ? 'wwhww' : 'wwwww') + '.'.repeat(20) + (hubRow === 1 ? 'wwhww' : 'wwwww') + '.....',
    '......www......................www......',
  ];
}
export const COLECTIVO: Matrix[] = [colectivo(0), colectivo(1)];
export const COLECTIVO_LEGENDS: Legend[] = [
  { c: 'bone', s: 'yellow', g: 'navy', G: 'celeste', B: 'navy', b: 'red', l: 'paper', d: 'brickDk', w: 'ink', h: 'fog' },
  { c: 'paper', s: 'yellow', g: 'navy', G: 'celeste', B: 'orange', b: 'grassDk', l: 'paper', d: 'leaf', w: 'ink', h: 'fog' },
];

export const PIGEON: Matrix[] = [
  ['...gk', '.ggGg', 'ggGg.', '.o.o.'],
  ['.....', '.ggg.', 'ggGgk', '.o.o.'],
  ['g...g', '.gGg.', '..gg.', '.....'],
];
export const PIGEON_LEGEND: Legend = { g: 'stone', G: 'fog', k: 'ink', o: 'orange' };

export const BALL: Matrix = ['.ww.', 'wkww', 'wwkw', '.ww.'];
export const BALL_LEGEND: Legend = { w: 'paper', k: 'ink' };

/** A small football goal in the plaza: every plaza has a potrero. */
export const GOAL: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wf.f.f.f.f.f.f.w',
  'w.f.f.f.f.f.f.fw',
  'wf.f.f.f.f.f.f.w',
  'w.f.f.f.f.f.f.fw',
  'wf.f.f.f.f.f.f.w',
  'w..............w',
  'w..............w',
];
export const GOAL_LEGEND: Legend = { w: 'paper', f: 'fog' };

/** Black plastic tanque de agua on a rooftop stand. */
export const WATER_TANK: Matrix = [
  '..kkkkkk..',
  '.kKkkkkkk.',
  '.kKkkkkkk.',
  '.kKkkkkkk.',
  '.kKkkkkkk.',
  '..kkkkkk..',
  '..s....s..',
  '.ssssssss.',
];
export const WATER_TANK_LEGEND: Legend = { k: 'night', K: 'slate', s: 'stone' };

export const LAUNDRY: Matrix = [
  'k..............k',
  'kffffffffffffffk',
  'k.rr..cc...yy..k',
  'k.rr..cc...yy..k',
  'k..........y...k',
];
export const LAUNDRY_LEGEND: Legend = { k: 'slate', f: 'fog', r: 'red', c: 'celeste', y: 'yellow' };

/** "Se busca" lost-dog poster, stuck on lamps and trees. */
export const POSTER: Matrix = ['pppppp', 'pkkkkp', 'pbbbpp', 'pbbbbp', 'pkpkpp', 'pppppp'];
export const POSTER_LEGEND: Legend = { p: 'paper', k: 'ink', b: 'brown' };

/** Verdulería cajones on the sidewalk: oranges, and a crate of lemons stacked on the apples. */
export const CRATES: Matrix = [
  '.........YyY....',
  '........yYyyY...',
  '........yyYyyyy.',
  '........ddddddd.',
  '..oOo...dDdDdDd.',
  '.oOooO..ddddddd.',
  'ooOoooo.DDDDDDD.',
  'ddddddd.RrRRrRR.',
  'dDdDdDd.dDdDdDd.',
  'ddddddd.ddddddd.',
  'DDDDDDD.DDDDDDD.',
];
export const CRATES_LEGEND: Legend = { o: 'orange', O: 'yellow', y: 'yellow', Y: 'paper', R: 'red', r: 'pink', d: 'sand', D: 'brown' };

export const SHADOW_LEGEND: Legend = { k: 'ink' };

export const HEART: Matrix = ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'];
export const HEART_LEGEND: Legend = { r: 'red' };

export const DUST: Matrix = ['.s.', 'sss', '.s.'];
export const DUST_LEGEND: Legend = { s: 'bone' };

export const PETAL: Matrix = ['pp'];
export const PETAL_LEGEND: Legend = { p: 'lilac' };

/** Walk finished: a green tick over the dog. */
export const CHECK: Matrix = ['....g', '...gg', 'g.gg.', 'ggg..', '.g...'];
export const CHECK_LEGEND: Legend = { g: 'grass' };

/** "Take me home": bobbing arrow over the door, tinted with the dog's collar colour. */
export const HOME_ARROW: Matrix = ['..www..', '..www..', 'wwwwwww', '.wwwww.', '..www..', '...w...'];
export const WHITE_LEGEND: Legend = { w: 'paper' };

/** A hire's drop-off: a small house in their hoodie colour (yours is the big arrow). */
export const HIRE_HOME: Matrix = ['..w..', '.www.', 'wwwww', '.w.w.', '.www.'];

export const COIN: Matrix = ['.yyy.', 'yyyoy', 'yyyoy', 'yyyoy', '.yyy.'];
export const COIN_LEGEND: Legend = { y: 'yellow', o: 'orange' };

/** HUD speaker (sound on) and the muted variant. */
export const SPEAKER: Matrix = ['...w...', '..ww.w.', 'www.w.w', 'www.w.w', 'www.w.w', '..ww.w.', '...w...'];
export const SPEAKER_OFF: Matrix = ['...w...', '..ww...', 'www.w.w', 'www..w.', 'www.w.w', '..ww...', '...w...'];

export const PAW_CURSOR: Matrix = ['.o.o.', 'o...o', '..o..', '.ooo.', '.ooo.'];
export const PAW_LEGEND: Legend = { o: 'paper' };

/** Rooftop parrilla: brick BBQ with its little chimney. */
export const PARRILLA: Matrix = [
  '...rr.....',
  '...RR.....',
  'rrrrrrrrrr',
  'rkkkkkkkkr',
  'rkgkgkgkkr',
  'rrrrrrrrrr',
  'RRRRRRRRRR',
];
export const PARRILLA_LEGEND: Legend = { r: 'brick', R: 'brickDk', k: 'ink', g: 'fog' };

/** Macetas on a terrace. */
export const PLANTS: Matrix = [
  '.n...nN...n.',
  'nNn.nNnn.nNn',
  '.n..nNn...n.',
  'ooo.oooo.ooo',
  '.o...oo...o.',
];
export const PLANTS_LEGEND: Legend = { n: 'grass', N: 'leaf', o: 'orange' };

// --- emotes -----------------------------------------------------------------

const BUBBLE: Matrix = [
  '.ppppppp.',
  'ppppppppp',
  'ppppppppp',
  'ppppppppp',
  'ppppppppp',
  'ppppppppp',
  'ppppppppp',
  '.ppppppp.',
  '..pp.....',
  '..p......',
];
const EMOTE_SYMBOLS = {
  alert: { at: [3, 1], m: ['.r.', '.r.', '.r.', '...', '.r.'] },
  question: { at: [3, 1], m: ['kk.', '..k', '.k.', '...', '.k.'] },
  heart: { at: [2, 1], m: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'] },
  sleep: { at: [2, 2], m: ['bbbb', '..b.', '.b..', 'bbbb'] },
  sniff: { at: [2, 3], m: ['k.k.k'] },
  /** A client is waiting: a little dog face. */
  client: { at: [2, 2], m: ['n...n', 'nnnnn', 'nknkn', '.nkn.'] },
  /** Pack full: the client has to wait. */
  wait: { at: [2, 2], m: ['sssss', '.sss.', '..s..', '.sss.', 'sssss'] },
  /** A walker with no circuit yet: the red record button (record them one). */
  record: { at: [2, 1], m: ['.rrr.', 'rrrrr', 'rrrrr', 'rrrrr', '.rrr.'] },
} as const;
export type EmoteName = keyof typeof EMOTE_SYMBOLS;
export const EMOTE_NAMES = Object.keys(EMOTE_SYMBOLS) as EmoteName[];
export const EMOTE_LEGEND: Legend = { p: 'paper', r: 'red', k: 'ink', b: 'blue', n: 'brown', s: 'sand' };

export function emoteMatrix(name: EmoteName): string[] {
  const { at, m } = EMOTE_SYMBOLS[name];
  return BUBBLE.map((row, y) =>
    [...row]
      .map((c, x) => {
        const sy = y - at[1];
        const sx = x - at[0];
        const s = m[sy]?.[sx];
        return s && s !== '.' ? s : c;
      })
      .join(''),
  );
}

/** Flat ellipse used for contact shadows of any width. */
export function ellipseMatrix(w: number, h: number): string[] {
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const nx = (x + 0.5 - w / 2) / (w / 2);
      const ny = (y + 0.5 - h / 2) / (h / 2);
      row += nx * nx + ny * ny <= 1 ? 'k' : '.';
    }
    rows.push(row);
  }
  return rows;
}

/** Cement planter on the vereda. */
export const PLANTER: Matrix = [
  '...n....nn....',
  '.nnNn..nNnn.n.',
  'nNnnnnnnnNnnNn',
  'ssssssssssssss',
  'sffffffffffffs',
  'sffffffffffffs',
  'sSSSSSSSSSSSSs',
];
export const PLANTER_LEGEND: Legend = { n: 'grass', N: 'leaf', s: 'stone', f: 'fog', S: 'slate' };

/** The big green contenedor de basura found on every porteño corner. */
export const CONTAINER: Matrix = [
  '..gggggggggggggggggg..',
  '.gGGGGGGGGGGGGGGGGGGg.',
  'gggggggggggggggggggggg',
  'gdggggggwwwwwwggggggdg',
  'gdggggggwkkkkwggggggdg',
  'gdggggggwwwwwwggggggdg',
  'gdggggggggggggggggggdg',
  'gdggggggggggggggggggdg',
  'gggggggggggggggggggggg',
  'GGGGGGGGGGGGGGGGGGGGGG',
  '.kk................kk.',
  '.kk................kk.',
];
export const CONTAINER_LEGEND: Legend = { g: 'grassDk', G: 'leaf', d: 'leaf', w: 'paper', k: 'ink' };

/** Colectivo stop: a blue sign with a bus on a pole. */
export const BUS_STOP: Matrix = [
  'kkkkkkkkk',
  'kbbbbbbbk',
  'kbwwwwwbk',
  'kbwbwbwbk',
  'kbwwwwwbk',
  'kbbkbkbbk',
  'kyyyyyyyk',
  'kkkkkkkkk',
  '....k....',
  '....k....',
  '....k....',
  '....k....',
  '....k....',
  '....k....',
  '....k....',
  '....k....',
  '....k....',
  '....k....',
  '...kkk...',
];
export const BUS_STOP_LEGEND: Legend = { k: 'ink', b: 'blue', w: 'paper', y: 'yellow' };

/** A construction fence (valla) segment for districts that haven't opened. */
export const FENCE: Matrix = [
  'yyyykkkkyyyykkkk',
  'kkkkyyyykkkkyyyy',
  'yyyykkkkyyyykkkk',
  's..............s',
  's..............s',
  's..............s',
];
export const FENCE_LEGEND: Legend = { y: 'yellow', k: 'ink', s: 'stone' };

// --- HUD icons (9x9, drawn in paper/ink and a couple of accents) ----------

export const ICON_LEGEND: Legend = {
  w: 'paper', k: 'ink', o: 'orange', r: 'red', y: 'yellow', g: 'grass', b: 'celeste', n: 'brown', s: 'stone', l: 'lilac',
};

export const ICONS = {
  zapatillas: ['.........', '.........', '.rr......', '.rrr.....', '.rrrrr...', '.rrrrrrr.', '.wwwwwwww', '.wwwwwwww', '.........'],
  correas: ['...yyy...', '..y...y..', '..y...y..', '...yyy...', '....y....', '....y....', '....y....', '...yyy...', '...y.y...'],
  premios: ['.........', '.ww...ww.', 'wwww.wwww', '.wwwwwww.', '..wwwww..', '.wwwwwww.', 'wwww.wwww', '.ww...ww.', '.........'],
  silbato: ['.........', '.........', '..ssssss.', '.ssssssss', 'sss.sssss', 'ssssssss.', '.sss.....', '..s......', '.........'],
  propinas: ['.........', '.ggggggg.', 'gg.....gg', 'g..ggg..g', 'g..g....g', 'g..ggg..g', 'gg.....gg', '.ggggggg.', '.........'],
  volantes: ['.wwwwww..', '.wkkkkw..', '.wwwwwww.', '.wkkkkkw.', '.wwwwwww.', '.wkkkw.w.', '.wwwwwww.', '..wwwwww.', '.........'],
  reputacion: ['....y....', '....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.', '.........'],
  staff: ['...bbb...', '..bbbbb..', '...www...', '...www...', '..ggggg..', '.ggggggg.', '.g.ggg.g.', '...g.g...', '...g.g...'],
  lock: ['...sss...', '..s...s..', '..s...s..', '.sssssss.', '.sssssss.', '.sss.sss.', '.sssssss.', '.sssssss.', '.........'],
  collection: ['.n.....n.', '.nn...nn.', '.nnnnnnn.', '.nwnnnwn.', '.nnnnnnn.', '..nnknn..', '..nnnnn..', '...nnn...', '.........'],
  stats: ['.........', '.......g.', '.......g.', '....y..g.', '....y..g.', '.r..y..g.', '.r..y..g.', '.r..y..g.', 'wwwwwwwww'],
  settings: ['...w.w...', '.wwwwwww.', '.ww...ww.', 'www...www', '.w.....w.', 'www...www', '.ww...ww.', '.wwwwwww.', '...w.w...'],
  record: ['.........', '..rrrrr..', '.rrrrrrr.', '.rrrrrrr.', '.rrrrrrr.', '.rrrrrrr.', '.rrrrrrr.', '..rrrrr..', '.........'],
  star: ['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.y.....y.', '.........', '.........'],
  // Paseo largo: a clock.
  paseoLargo: ['..wwwww..', '.w.....w.', 'w...k...w', 'w...k...w', 'w...kkk.w', 'w.......w', '.w.....w.', '..wwwww..', '.........'],
  // Mochila: a backpack.
  mochila: ['...ooo...', '..o...o..', '.ooooooo.', '.oonnnoo.', '.ooooooo.', '.oonnnoo.', '.ooooooo.', '.oo...oo.', '.........'],
  // Capacitación: a graduation cap.
  capacitacion: ['.........', '....k....', '..kkkkk..', 'kkkkkkkkk', '..kkkkk.y', '..kkkkk.y', '...kkk..y', '.........', '.........'],
  // Baño: a bubble bath.
  bano: ['.......b.', '.b...b...', '...b..b..', 'bbbbbbbbb', 'wwwwwwwww', 'wwwwwwwww', '.wwwwwww.', '.k.....k.', '.........'],
  // Adiestramiento: a ball.
  adiestramiento: ['.........', '...rrr...', '..rrrrr..', '.rrwrrrr.', '.rrrrrrr.', '.rrrrrrr.', '..rrrrr..', '...rrr...', '.........'],
  // VIP: a diamond.
  vip: ['.........', '..bbbbb..', '.bwbbbwb.', 'bbbbbbbbb', '.bbbbbbb.', '..bbbbb..', '...bbb...', '....b....', '.........'],
  // Tarifa: a price tag.
  tarifa: ['.....yyy.', '....yyyyy', '...yyyky.', '..yyyyyy.', '.yyyyyy..', 'yyyyyy...', '.yyyy....', '..yy.....', '.........'],
  // Coordinador: a clipboard.
  coordinador: ['...nnn...', '.nnnnnnn.', '.nwwwwwn.', '.nwkkkwn.', '.nwwwwwn.', '.nwkkkwn.', '.nwwwwwn.', '.nnnnnnn.', '.........'],
  // Bicicleta.
  bicicleta: ['.........', '.....kk..', '..k..k...', '..kkkk...', '.sss.sss.', 's..ks..ks', 's...s...s', '.sss.sss.', '.........'],
  // Peluquería: scissors.
  peluqueria: ['.s.....s.', '..s...s..', '...s.s...', '....s....', '...s.s...', '.rr...rr.', 'r..r.r..r', '.rr...rr.', '.........'],
  // Guardería: a little house.
  guarderia: ['....r....', '...rrr...', '..rrrrr..', '.rrrrrrr.', '..wwwww..', '..wkwbw..', '..wkwww..', '..wkwww..', '.........'],
  // Next stage: an arrow up.
  stage: ['....y....', '...yyy...', '..yyyyy..', '.yyyyyyy.', '...yyy...', '...yyy...', '...yyy...', '...yyy...', '.........'],
  // Colectivo.
  bus: ['.........', '.bbbbbbb.', '.bwwbwwb.', '.bwwbwwb.', '.bbbbbbb.', '.byybbbb.', '.bbbbbbb.', '..k...k..', '.........'],
  // Empire units (late game).
  // Mansión: two storeys, slate roof.
  mansion: ['....s....', '..sssss..', 'sssssssss', 'wbwbwbwbw', 'wwwwwwwww', 'wbwbwbwbw', 'wwwwnwwww', 'wwwwnwwww', 'ggggggggg'],
  // Country: a house and a tree behind the gate.
  country: ['.gg......', 'gggg..r..', 'gggg.rrr.', '.gg.rrrrr', '.n...wbw.', '.n...wnw.', 's.s.s.s.s', 'sssssssss', 's.s.s.s.s'],
  // Robo-paseador: a robot head.
  robot: ['....r....', '....s....', '.sssssss.', '.sbbsbbs.', '.sssssss.', '.ssyyyss.', '.sssssss.', '..s...s..', '.ss...ss.'],
  // Fábrica: sawtooth roof, chimney and smoke.
  fabrica: ['.......w.', '.ss...w..', '.ss......', '.ss.s.s.s', '.ssssssss', 'sssssssss', 'sysysysys', 'sssnnnsss', 'sssnnnsss'],
  // Drone with a dog dangling.
  drone: ['sss...sss', '..s...s..', '.sssssss.', '.rsssssg.', '..sssss..', '....s....', '...n.n...', '...nnnn..', '...n..n..'],
  // Hangar: arched shed with an open door.
  hangar: ['.........', '..sssss..', '.sssssss.', 'sssssssss', 'sssksssss', 'sskkkkkss', 'sskkkkkss', 'sskkkkkss', 'yyyyyyyyy'],
  // Franquicia: a storefront with a striped awning.
  franquicia: ['.........', 'rwrwrwrwr', 'rwrwrwrwr', '.wwwwwww.', '.wbbwnww.', '.wbbwnww.', '.wwwwnww.', '.wwwwnww.', 'sssssssss'],
  // Holding: a glass tower.
  holding: ['....y....', '...bbb...', '...bwb...', '.bbbbbbb.', '.bwbwbwb.', '.bbbbbbb.', '.bwbwbwb.', '.bbbnbbb.', '.bbbnbbb.'],
  // Clon: two identical dog faces.
  clon: ['....n...n', '....nnnnn', '....nknkn', '....nnnnn', 'n...nnkn.', 'nnnnn....', 'nknkn....', 'nnnnn....', '.nkn.....'],
  // Laboratorio: a flask with green goo.
  laboratorio: ['...sss...', '...wbw...', '...wbw...', '..wbbbw..', '.wbbbbbw.', '.wgggggw.', 'wggwggggw', 'wgggggwgw', '.wwwwwww.'],
  // Cohete.
  cohete: ['....r....', '...rwr...', '...wbw...', '...www...', '...www...', '..rwwwr..', '.rr.w.rr.', '...oyo...', '....o....'],
  // Colonia: a glass dome on Mars.
  colonia: ['.........', '...bbb...', '..bwbbb..', '.bbbbbbb.', '.bbbkbbb.', 'ooooooooo', 'oonoooono', 'ooooonooo', '.........'],
  // Upgrades of the robot/clone/space eras (reuse the closest unit art).
  galpon: ['.........', '....b....', '...bbb...', '..bbbbb..', '.bbbbbbb.', '.bwwwwwb.', '.bw...wb.', '.bw...wb.', '.bbbbbbb.'],
  clonacion: ['...sss...', '...wbw...', '...wbw...', '..wbbbw..', '.wbbbbbw.', '.wgggggw.', 'wggwggggw', 'wgggggwgw', '.wwwwwww.'],
  marte: ['.........', '...bbb...', '..bwbbb..', '.bbbbbbb.', '.bbbkbbb.', 'ooooooooo', 'oonoooono', 'ooooonooo', '.........'],
  // Clonar razas: three identical dog heads in a row.
  clonLine: ['.........', 'n.n......', 'nnn.n.n..', 'kkn.nnn..', 'nnn.kkn.n', '....nnn.n', '........n', '.....kkkn', '.....nnnn'],
  // Firulaisear: a Firulais face (brown and white) and its little flag.
  firu: ['......r..', '......rr.', '.n...nr..', '.nnnnnr..', '.nwnwnr..', '.nnnnn...', '.nnkkn...', '..nnn....', '.........'],
  // Combustible de yerba: a mate gourd with its bombilla.
  combustible: ['......s..', '.....s...', '..ggs....', '.gggggg..', '.nnnnnn..', '.nnnnnn..', '.nnnnnn..', '..nnnn...', '.........'],
  // Escotilla perruna: the round dog door on a rocket's hull.
  escotilla: ['.wwwwwww.', '.wsssssw.', '.ss.n.ss.', '.s.nnn.s.', '.s.nkn.s.', '.s.nnn.s.', '.ss...ss.', '.wsssssw.', '.wwwwwww.'],
  // Propulsores: a booster's nozzle and its flame.
  propulsores: ['...sss...', '...sws...', '...sss...', '..sssss..', '..s...s..', '..ooooo..', '...yyy...', '...oyo...', '....o....'],
  // Imperio: a crown.
  empire: ['.........', 'y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yryybyyry', 'yyyyyyyyy', 'yyyyyyyyy', '.........', '.........'],
  // Jubilarse: a golden bone.
  retire: ['.........', '.........', 'yy.....yy', 'ywyyyyyyy', '.yyyyyyy.', 'yyyyyyyyy', 'yy.....yy', '.........', '.........'],
  // Globo: a striped hot-air balloon.
  globo: ['..bwbwb..', '.bbwbwbb.', '.bbwbwbb.', '.bbwbwbb.', '..bwbwb..', '...bwb...', '...k.k...', '...nnn...', '...nnn...'],
  // Taller: a sewing machine (balloons are sewn by hand).
  taller: ['......rr.', '..sssssss', '..sssssss', '..s....ss', '..k....ss', 'sssssssss', 'nnnnnnnnn', '.n.....n.', '.n.....n.'],
  // The world map (toolbar, M0): a folded map with a red pin on it.
  map: ['....r....', '...rrr...', '...rwr...', 'gggbrbbww', 'gwgbrbbwb', 'ggwbbbwbb', 'gggwbbbbb', 'gwggbbwbb', '.........'],
  // El celu (toolbar, M1): a phone with a celeste screen and a green message.
  celu: ['..sssss..', '..sbbbs..', '..sgbbs..', '..sbbbs..', '..sbbgs..', '..sbbbs..', '..sssss..', '..ssyss..', '..sssss..'],
  // M4 desk. La compu: a little monitor on its stand.
  compu: ['sssssssss', 'sbbbbbbbs', 'sbwbbbbbs', 'sbbbbgbbs', 'sbbgbbbbs', 'sbbbbbbbs', 'sssssssss', '...sss...', '.sssssss.'],
  // La Guía: a street guide with a red spine and a map on its yellow cover.
  guia: ['.........', 'rryyyyyy.', 'rryyyyyy.', 'rrybgbby.', 'rrygbbgy.', 'rrybbgby.', 'rryyyyyy.', 'rrwwwwww.', '.........'],
  // GuauSap: a green chat bubble with a paw.
  guausap: ['.ggggggg.', 'gggwgwggg', 'ggwgggwgg', 'gggwwwggg', 'gggwwwggg', '.ggggggg.', '.gg......', 'gg.......', '.........'],
  // A star not earned yet (the stars of a place).
  starOff: ['....s....', '...sss...', 'sssssssss', '.sssssss.', '..sssss..', '.sss.sss.', '.s.....s.', '.........', '.........'],
  // Figurita: a sticker card with a dog on it.
  figurita: ['.wwwwwww.', '.wbbbbbw.', '.wbnnbbw.', '.wnnnnbw.', '.wbnbnbw.', '.wgggggw.', '.wwwwwww.', '.wrrrrrw.', '.wwwwwww.'],
  // The gates' parts (M2). Pabellón: the Lab's building in Villa, a red light on the roof.
  part_pabellon: ['....r....', '...www...', '..wwwww..', '.wwwwwww.', '.wbwbwbw.', '.wwwwwww.', '.wbwkwbw.', '.wwwkwww.', 'sssssssss'],
  // Incubadora: El Doble's silhouette in a glass capsule.
  part_incubadora: ['..bbbbb..', '.b..l..b.', '.b.lll.b.', '.b..l..b.', '.b.lll.b.', '.b..l..b.', '.b.l.l.b.', '.bbbbbbb.', '.sssssss.'],
  // Rampa: the launch ramp at Kourou.
  part_rampa: ['.......s.', '......ss.', '.....s.s.', '....s..s.', '...s...s.', '..s....s.', '.s.....s.', 'sssssssss', '.k.k.k.k.'],
  // Tanque: a fuel tank, red bands.
  part_tanque: ['...www...', '..wwwww..', '..wrrrw..', '..wwwww..', '..wwwww..', '..wrrrw..', '..wwwww..', '..s...s..', '.ss...ss.'],
} as const;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];
