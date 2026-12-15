import type { Legend, Matrix } from '../pixelMatrix';

/** Street furniture, vehicles, neighbours and small FX. All bottom-centre anchored. */

const CANOPY: Matrix = [
  '......hhhh.hhh......',
  '....hhhllhhllhhh....',
  '...hhllllllllllllh..',
  '..hlllllllllllllllL.',
  '.hlllhllllllllllllL.',
  '.hllhhllllllllllllLL',
  'hlllllllllllllllllLL',
  'llllllllllllLlllllLL',
  'lllllllllllLLllllLLL',
  'LllllllllllllllLLLLL',
  'LLlllllllllllllLLLLm',
  '.LLlllllllllLLLLLLm.',
  '.mLLLlllLLLLLLLLLmm.',
  '..mLLLLLLLLLLLLLmm..',
  '...mmLLLLLLLLLmmm...',
  '.....mmmmttmmmm.....',
  '.........tT.........',
  '.........tT.........',
  '.........tT.........',
  '.........tT.........',
  '.........tT.........',
  '.........tT.........',
  '........ttTT........',
];
export const TREE = CANOPY;
export const TREE_LEGEND: Legend = { h: 'grass', l: 'grassDk', L: 'leaf', m: 'night', t: 'brown', T: 'brownDk' };
export const JACARANDA_LEGEND: Legend = { h: 'lilac', l: 'lilac', L: 'lilacDk', m: 'leaf', t: 'brown', T: 'brownDk' };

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

/** Verdulería crates on the sidewalk. */
export const CRATES: Matrix = [
  'ooRoRooo.gGgggG.',
  'oRoooRoo.gggGgg.',
  'dddddddd.dddddd.',
  'dDdDdDdd.dDdDdd.',
  'dddddddd.dddddd.',
];
export const CRATES_LEGEND: Legend = { o: 'orange', R: 'red', g: 'grass', G: 'leaf', d: 'sand', D: 'brown' };

export const SHADOW_SMALL: Matrix = ['.kkkkkk.', 'kkkkkkkk', '.kkkkkk.'];
export const SHADOW_LARGE: Matrix = ['..kkkkkkkk..', 'kkkkkkkkkkkk', '..kkkkkkkk..'];
export const SHADOW_LEGEND: Legend = { k: 'ink' };

export const HEART: Matrix = ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'];
export const HEART_LEGEND: Legend = { r: 'red' };

export const DUST: Matrix = ['.s.', 'sss', '.s.'];
export const DUST_LEGEND: Legend = { s: 'bone' };

export const PETAL: Matrix = ['pp'];
export const PETAL_LEGEND: Legend = { p: 'lilac' };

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
