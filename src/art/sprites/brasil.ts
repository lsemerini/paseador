import { registerCritter } from '../critters';

/**
 * Animated life of Brasil's north (registered critters; see art/critters.ts):
 * Manaus' recreio boats, canoes, botos, macaws and the afternoon shower;
 * Brasília's flowering ipês; Recife's frevo dancers, crabs and jangadas;
 * Salvador's drummers, baianas, capoeira and saveiros. Facing RIGHT.
 */

type Grid = string[][];
const grid = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill('.'));
const rows = (g: Grid): string[] => g.map((r) => r.join(''));
const noise = (x: number, y: number, s: number) => {
  const v = Math.sin(x * 12.9898 + y * 78.233 + s * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

// --- Manaus -------------------------------------------------------------------

/** Recreio: the two-deck river boat, hammocks of every colour slung on both decks. */
const RECREIO = [
  '.......bbbbbbbbbbbbbbbbbbbb.......',
  '.......wwwwwwwwwwwwwwwwwwwww......',
  '.......wnrnynnngnnrnnynnhnnw......',
  '.......wnrnynnngnnrnnynnhnnw......',
  '.....bbbbbbbbbbbbbbbbbbbbbbbbbb...',
  '.....wwwwwwwwwwwwwwwwwwwwwwwwwww..',
  '.....wnnhnngnnrnnnynnhnnngnnrnnw..',
  '.....wnnhnngnnrnnnynnhnnngnnrnnw..',
  '..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  '..bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.',
  '...wwwwwwwwwwwwwwwwwwwwwwwwwwwwwww.',
  '....fffffffffffffffffffffffffffff..',
  '.....ccccc..cccc..cccc..ccc..cc....',
];
registerCritter('manaus-recreio', {
  frames: [RECREIO, RECREIO.map((r, i) => (i === 12 ? '......cccc..cccc..ccc..cccc..ccc..' : r))],
  legend: { b: 'blue', w: 'paper', n: 'night', r: 'red', y: 'yellow', g: 'grass', h: 'orange', f: 'fog', c: 'stone' },
  motion: { ax: 70, speed: 0.04, bob: 1, fps: 2 },
});

registerCritter('manaus-canoa', {
  frames: [
    ['.......h.....', '......sss....', '.....jjjjk...', 'bbbbbbbbbbbbb', '.bbbbbbbbbbb.'],
    ['.......h.....', '......sss....', '....kjjjj....', 'bbbbbbbbbbbbb', '.bbbbbbbbbbb.'],
  ],
  legend: { h: 'night', s: 'skinDk', j: 'red', k: 'brown', b: 'brownDk' },
  outline: true,
  motion: { ax: 46, speed: 0.08, bob: 1, fps: 2 },
});

/** The pink river dolphin: a ripple, its back arching out, a splash. */
registerCritter('manaus-boto', {
  frames: [
    ['..........', '..........', '..........', '..........', '.c..cc..c.'],
    ['..........', '..........', '...pppp...', '..pRRRRp..', '.cpRRRRpc.'],
    ['....ppp...', '..pRRRRp..', '.pRR..RRp.', '.p......p.', 'c........c'],
    ['..........', '..........', '.....pp...', '.c..pRRp..', 'cc.cc..cc.'],
    ['..........', '..........', '..........', '..........', '..........'],
    ['..........', '..........', '..........', '..........', '..........'],
  ],
  legend: { p: 'rose', R: 'peach', c: 'stone' },
  motion: { fps: 2 },
});

/** Scarlet macaw flapping round the palms. */
registerCritter('manaus-arara', {
  frames: [
    ['..yy.......', '.bryy......', 'rrrrrrrrk..', '...rrr.rrrr', '.....rr....'],
    ['...........', '...rrr.....', 'rrrrrrrrk..', '..byy..rrrr', '...yy......'],
  ],
  legend: { r: 'red', y: 'yellow', b: 'blue', k: 'paper' },
  outline: true,
  motion: { path: 'circle', ax: 46, ay: 14, speed: 0.7, fps: 6, air: true },
});

/** A passing tropical shower: falling streaks. */
function rain(f: number): string[] {
  const W = 56;
  const H = 46;
  const g = grid(W, H);
  for (let k = 0; k < 26; k++) {
    const x0 = Math.floor(noise(k, 1, 3) * W);
    const y0 = (Math.floor(noise(1, k, 3) * H) + f * 15) % H;
    for (let i = 0; i < 4; i++) {
      const x = x0 - Math.floor((y0 + i) / 3);
      const y = (y0 + i) % H;
      if (x >= 0 && x < W) g[y]![x] = i === 3 ? 'b' : 'c';
    }
  }
  return rows(g);
}
registerCritter('manaus-chuva', {
  frames: [rain(0), rain(1), rain(2)],
  legend: { c: 'celeste', b: 'bone' },
  motion: { fps: 9, air: true, ax: 8, speed: 0.3, flip: false },
});

// --- Brasília -----------------------------------------------------------------

/** Ipê in bloom: a crooked trunk under a cloud of yellow (or pink) flowers. */
function ipe(): string[] {
  const W = 24;
  const H = 28;
  const g = grid(W, H);
  for (let y = 14; y < H; y++) g[y]![11 + (y < 20 ? 0 : y < 24 ? 1 : 0)] = 't', g[y]![12] = 'T';
  for (let y = 15; y < 19; y++) g[y]![9 - (y - 15)] = 't';
  for (let y = 0; y < 17; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x - 12) / 11.5;
      const dy = (y - 8) / 8.5;
      const d = dx * dx + dy * dy;
      if (d > 1 || noise(x, y, 4) < 0.08 + d * 0.25) continue;
      g[y]![x] = y > 11 && noise(x, y, 5) < 0.5 ? 'F' : noise(x, y, 6) < 0.15 ? 'L' : 'f';
    }
  return rows(g);
}
const IPE = ipe();
registerCritter('brasilia-ipe', {
  frames: [IPE],
  legend: { t: 'brown', T: 'brownDk', f: 'yellow', F: 'orange', L: 'paper' },
  shadow: [20, 6],
});
registerCritter('brasilia-ipe-rosa', {
  frames: [IPE],
  legend: { t: 'brown', T: 'brownDk', f: 'rose', F: 'lilac', L: 'paper' },
  shadow: [20, 6],
});

// --- Recife -------------------------------------------------------------------

/** Frevo dancer: the little four-colour umbrella up, legs kicking. */
registerCritter('recife-frevo', {
  frames: [
    ['..ryby...', '.rrybbg..', '....k....', '....k.h..', '....hh...', '...yyyh..', '..syyy...', '...ggg...', '..g...g..', '.s.....s.'],
    ['...gryb..', '..ggrybb.', '....k....', '..h.k....', '...hh....', '..hyyy...', '...yyys..', '...ggg...', '...g.g...', '..s...s..'],
  ],
  legend: { r: 'red', y: 'yellow', b: 'blue', g: 'grass', k: 'night', h: 'brownDk', s: 'skinDk' },
  outline: true,
  motion: { ax: 8, speed: 0.9, fps: 4 },
  shadow: [9, 3],
});

registerCritter('recife-caranguejo', {
  frames: [
    ['r.....r', '.r.o.r.', '.ooooo.', 'r.r.r.r'],
    ['.r...r.', 'r..o..r', '.ooooo.', '.r.r.r.'],
  ],
  legend: { r: 'red', o: 'orange' },
  outline: true,
  motion: { ax: 12, speed: 0.5, fps: 5, flip: false },
});

/** Jangada: a raft of logs under a big triangular sail. */
const JANGADA = [
  '.....w.......',
  '.....ww......',
  '.....wwr.....',
  '.....wwww....',
  '.....wwwwr...',
  '.....wwwwww..',
  '.....wwwwwww.',
  '.....wwwwwww.',
  '.....wwwwrwww',
  '.....k.......',
  '..h..k.......',
  '..s..k.......',
  'bbbbbbbbbbbbb',
  '.BBBBBBBBBBB.',
];
registerCritter('recife-jangada', {
  frames: [JANGADA],
  legend: { w: 'paper', r: 'red', k: 'brown', h: 'night', s: 'skinDk', b: 'sand', B: 'brown' },
  motion: { ax: 6, ay: 44, speed: 0.05, bob: 1, flip: false },
});

// --- Salvador -----------------------------------------------------------------

/** Drummer of the Pelourinho: a big painted drum, sticks up, sticks down. */
registerCritter('salvador-olodum', {
  frames: [
    ['.k.......k.', '..k.hhh.k..', '...khhhk...', '....sss....', '...ssss....', '..yyggyy...', '.s.yggyy.s.', '..wwwwwww..', '..rgrgrgr..', '..ryyyyyr..', '..rgrgrgr..', '...bb.bb...', '...bb.bb...', '...s...s...'],
    ['...........', '....hhh....', '...hhhh....', '....sss....', '..k.sss.k..', '..ykggyky..', '.s.ykgykys.', '..wwwwwww..', '..rgrgrgr..', '..ryyyyyr..', '..rgrgrgr..', '...bb.bb...', '...bb.bb...', '...s...s...'],
  ],
  legend: { k: 'brown', h: 'night', s: 'brownDk', w: 'paper', y: 'yellow', r: 'red', g: 'grass', b: 'navy' },
  outline: true,
  motion: { fps: 5 },
  shadow: [12, 4],
});

/** Baiana de acarajé: white lace dress and turban, beads, her tray and pan. */
registerCritter('salvador-baiana', {
  frames: [
    ['....ww......', '...www......', '...sss......', '...rys......', '..wwwww.....', '..swwws.....', '.wwwwwwwoooo', '.wwwwwwwkkkk', 'wwwwwwwww.k.', 'wwwwwwwww...', '.wwwwwwww...'],
    ['....ww......', '...www....c.', '...sss...c..', '...rys......', '..wwwww.....', '..swwwsoooo.', '.wwwwwwwoooo', '.wwwwwwwkkkk', 'wwwwwwwww.k.', 'wwwwwwwww...', '.wwwwwwww...'],
  ],
  legend: { w: 'paper', s: 'brownDk', r: 'red', y: 'yellow', o: 'orange', k: 'slate', c: 'fog' },
  outline: true,
  motion: { fps: 0 },
  shadow: [14, 4],
});

/** Capoeira: two players in the ginga, a kick (meia-lua) over a ducking head. */
registerCritter('salvador-capoeira', {
  frames: [
    ['...h..........h...', '...s.........s....', '..sww.......wws...', '.s.ww.......ww.s..', '...ww.......ww....', '..w..w.....w..w...', '.s....s...s....s..'],
    ['...h..............', '...s..........h...', '..sww.........s...', '.s.ww....ssssww....', '...ww.....w.ww....', '..w..w......ww....', '.s....s.....w.s...'],
    ['..................', '...h......h.......', '..sww....s........', '.ssww...sww..s....', '..ww.....wwsss....', '.w..w...w.........', 's....s..s.........'],
  ],
  legend: { h: 'night', s: 'brownDk', w: 'paper' },
  outline: true,
  motion: { fps: 2 },
  shadow: [26, 5],
});

/** Saveiro: the bay's wooden sailing boat with its big brown sail. */
const SAVEIRO = [
  '........k.........',
  '........kss.......',
  '........ksss......',
  '........kssss.....',
  '........ksssss....',
  '........kssssss...',
  '.......ckssssss...',
  '......cckssssss...',
  '.....ccckssssss...',
  '....cccckssssss...',
  '........k.........',
  '.wwwwwwwwwwwwwwwww',
  '..rrrrrrrrrrrrrrr.',
  '...bbbbbbbbbbbbb..',
];
registerCritter('salvador-saveiro', {
  frames: [SAVEIRO],
  legend: { k: 'brownDk', s: 'brown', c: 'sand', w: 'paper', r: 'red', b: 'navy' },
  motion: { ax: 36, speed: 0.04, bob: 1 },
});
