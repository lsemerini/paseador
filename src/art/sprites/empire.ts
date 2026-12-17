import type { Legend, Matrix } from '../pixelMatrix';
import type { PaletteName } from '../palette';
import { withBottomRows } from '../pixelMatrix';

/**
 * Sprites for the irrational late game: robot walkers, drones, rockets,
 * limos, space helmets and the golden bone.
 */

/**
 * Robo-paseador: steel body, antenna with a red tip, dark visor with
 * celeste glowing eyes. Same 10x16 layout and frame order as walkerFrames()
 * so WalkerView (and WALKER_HAND) drive it unchanged.
 *
 *   A antenna tip  a antenna  m steel  M steel shade  v visor  e eye glow
 *   d joints/hands  c chest light  l legs  f feet
 *   h helmet plate  b chest plate (painted in a working robot's circuit colour)
 */
export const ROBOT_LEGEND: Legend = {
  A: 'red',
  a: 'stone',
  m: 'fog',
  M: 'stone',
  h: 'fog',
  b: 'fog',
  v: 'night',
  e: 'celeste',
  d: 'slate',
  c: 'yellow',
  g: 'grass',
  l: 'asphaltLt',
  f: 'slate',
};

/**
 * A robot on a circuit you recorded wears its circuit's colour (helmet and
 * chest, the same colour as its dashed line), like the hoodie of the walker it
 * replaced. `shade` darkens the chest plate's edge.
 */
export const robotWorkingLegend = (color: PaletteName, shade: PaletteName): Legend => ({ ...ROBOT_LEGEND, h: color, b: color, M: shade });

/**
 * A robot with no circuit yet: switched off. Bare steel, antenna and eyes dark,
 * chest light off. It stands at the stop until you record it a circuit.
 */
export const ROBOT_IDLE_LEGEND: Legend = { ...ROBOT_LEGEND, A: 'slate', e: 'slate', c: 'asphalt', g: 'asphalt', h: 'stone', b: 'stone' };

const ROBOT_FRONT: Matrix = [
  '....A.....',
  '....a.....',
  '..hhhhhh..',
  '.hhhhhhhh.',
  '.mvvvvvvm.',
  '.mvevvevm.',
  '.MmmmmmmM.',
  '...dddd...',
  '.mbbbbbbm.',
  'mMbbbbbbMm',
  'mMbcgbbbMm',
  'd.MMMMMM.d',
  '..ll..ll..',
  '..ll..ll..',
  '..ll..ll..',
  '.fff..fff.',
];

const ROBOT_BACK: Matrix = [
  '.....A....',
  '.....a....',
  '..hhhhhh..',
  '.hhhhhhhh.',
  '.mmmmmmmm.',
  '.mmMMMMmm.',
  '.MmmmmmmM.',
  '...dddd...',
  '.mbbbbbbm.',
  'mMbdddbbMm',
  'mMbdddbbMm',
  'd.MMMMMM.d',
  '..ll..ll..',
  '..ll..ll..',
  '..ll..ll..',
  '.fff..fff.',
];

const ROBOT_SIDE: Matrix = [
  '....A.....',
  '....a.....',
  '..hhhhhh..',
  '..hhhhhhh.',
  '..mmmvvvv.',
  '..Mmmvvev.',
  '..MMmmmmm.',
  '....dd....',
  '...bbbb...',
  '..mbbbbm..',
  '..mMbbbd..',
  '...MMMM...',
  '...lll....',
  '...lll....',
  '...lll....',
  '...ffff...',
];

const R_FRONT_WALK_A = ['..ll..ll..', '..ll..ll..', '..ll..fff.', '.fff......'];
const R_FRONT_WALK_B = ['..ll..ll..', '..ll..ll..', '.fff..ll..', '......fff.'];
const R_SIDE_WALK_A = ['...llll...', '..ll..ll..', '.ll....ll.', 'ff.....fff'];
const R_SIDE_WALK_B = ['...lll....', '...lll....', '...lll....', '...ffff...'];

/** Frame order matches walkerFrames(): down(stand,a,b) up(stand,a,b) side(stand,a,b). */
export function robotFrames(): Matrix[] {
  return [
    ROBOT_FRONT,
    withBottomRows(ROBOT_FRONT, R_FRONT_WALK_A),
    withBottomRows(ROBOT_FRONT, R_FRONT_WALK_B),
    ROBOT_BACK,
    withBottomRows(ROBOT_BACK, R_FRONT_WALK_B),
    withBottomRows(ROBOT_BACK, R_FRONT_WALK_A),
    ROBOT_SIDE,
    withBottomRows(ROBOT_SIDE, R_SIDE_WALK_A),
    withBottomRows(ROBOT_SIDE, R_SIDE_WALK_B),
  ];
}

/**
 * Delivery drone, seen slightly from the side, 16x8, drawn with its own ink
 * edges (no generated outline, so the rotors stay thin). Two frames spin the
 * rotors. The hook is under the centre: hang a dog from (x=6..7, y=8), the
 * bottom-centre of the frame.
 */
export const DRONE_LEGEND: Legend = {
  h: 'fog',
  k: 'ink',
  m: 'paper',
  M: 'stone',
  r: 'red',
  g: 'grass',
  v: 'celeste',
};
const DRONE_BODY: Matrix = [
  '..kk........kk..',
  '.kMMMMkkkkMMMMk.',
  '...kmmmmmmmmk...',
  '...rmmmmmmmmg...',
  '....kMMvvMMk....',
  '.......k........',
  '......kk........',
];
export const DRONE: Matrix[] = [
  ['hhhhhh....hhhhhh', ...DRONE_BODY],
  ['..hh........hh..', ...DRONE_BODY],
];

/** Retro rocket, 9x20, with a porthole: a dog peeks out. Nose up. */
export const ROCKET_LEGEND: Legend = {
  r: 'red',
  R: 'brickDk',
  w: 'paper',
  W: 'fog',
  s: 'stone',
  b: 'celeste',
  n: 'brown',
  k: 'ink',
  d: 'slate',
};
export const ROCKET: Matrix = [
  '....r....',
  '...rrr...',
  '...rrr...',
  '..Rrrrr..',
  '..Wwwww..',
  '.WwwwwWw.',
  '.WwssswW.',
  '.WsbnnsW.',
  '.WsnknsW.',
  '.WwssswW.',
  '.Wwwwwww.',
  '.Wwwwwww.',
  '.Rrrrrrr.',
  '.Wwwwwww.',
  'rWwwwwwwr',
  'rrwwwwwrr',
  'rr.www.rr',
  'rR.ddd.Rr',
  'r..ddd..r',
  '...d.d...',
];

/** Rocket exhaust, 5x6, three flickering frames (hangs under the nozzle). */
export const FLAME_LEGEND: Legend = { y: 'yellow', o: 'orange', r: 'red', w: 'paper' };
export const FLAME: Matrix[] = [
  ['.yyy.', 'oywyo', 'oyyyo', '.oyo.', '.ror.', '..r..'],
  ['.yyy.', 'oywyo', '.oyo.', '.oyo.', '..r..', '.....'],
  ['.yyy.', 'oywyo', 'oyyyo', 'oyyyo', '.oro.', '.r.r.'],
];

/** Black stretch limo, facing right, 40x12. Same conventions as TAXI (2 frames spin the hubcaps). */
export const LIMO_LEGEND: Legend = {
  k: 'night',
  K: 'slate',
  g: 'navy',
  G: 'asphaltLt',
  c: 'fog',
  r: 'red',
  l: 'paper',
  w: 'ink',
  h: 'fog',
};
const LIMO_BODY: string[] = [
  '.......kkkkkkkkkkkkkkkkkkkkkkkkkk.......',
  '......kGgggkgggggkgggggkgggggkgGgk......',
  '.....kGggggkgggggkgggggkgggggkggGgk.....',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
  'rkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkl',
  'kccccccccccccccccccccccccccccccccccccccc',
  'kkkkkkkkKkkkkkkKkkkkkkKkkkkkkKkkkkkkkkkk',
  'kkkkkkkkKkkkkkkKkkkkkkKkkkkkkKkkkkkkkkkk',
  'kkkwwwkkkkkkkkkkkkkkkkkkkkkkkkkkkkwwwkkk',
];
export const LIMO: Matrix[] = [
  [...LIMO_BODY, '.kwwhwwkkkkkkkkkkkkkkkkkkkkkkkkkwwhwwkk.', '..wwwww.......................wwwww.....', '...www.........................www......'],
  [...LIMO_BODY, '.kwwwwwkkkkkkkkkkkkkkkkkkkkkkkkkwwwwwkk.', '..wwhww.......................wwhww.....', '...www.........................www......'],
];

/** Glass space helmet, 8x7: a celeste ring with a shine, open (transparent) inside. */
export const HELMET_LEGEND: Legend = { o: 'celeste', h: 'paper', s: 'stone', S: 'fog' };
export const HELMET: Matrix = [
  '..oooo..',
  '.oh...o.',
  'oh.....o',
  'oh.....o',
  'o......o',
  'o......o',
  'sSSSSSSs',
];

/** Golden bone, 10x5 (prestige currency). */
export const GOLD_BONE_LEGEND: Legend = { y: 'yellow', Y: 'paper', s: 'sand' };
export const GOLD_BONE: Matrix = [
  '.yy....yy.',
  'yYyyyyyyyy',
  '..yyyyyy..',
  'yyssssssys',
  '.ss....ss.',
];

/** 3x5 letters for the banner. */
const BANNER_GLYPHS: Record<string, readonly string[]> = {
  P: ['##.', '#.#', '##.', '#..', '#..'],
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
};

/**
 * Plane-towed banner reading PASEADOR, 41x8. The tow rope is on the left
 * (attach the plane/drone at x=0, y=4). Two frames ripple the cloth.
 */
export const BANNER_LEGEND: Legend = { c: 'paper', C: 'bone', t: 'red', e: 'stone', r: 'brownDk' };
function bannerMatrix(frame: 0 | 1): string[] {
  const text = 'PASEADOR';
  const textW = text.length * 4 - 1;
  const clothW = textW + 4;
  const rope = 6;
  const h = 7;
  const cloth: string[][] = Array.from({ length: h }, (_, y) =>
    Array.from({ length: clothW }, (_, x) => (x === 0 ? 'e' : (x + y + frame) % 7 === 0 ? 'C' : 'c')),
  );
  [...text].forEach((ch, i) => {
    BANNER_GLYPHS[ch]!.forEach((row, gy) => {
      [...row].forEach((p, gx) => {
        if (p === '#') cloth[1 + gy]![2 + i * 4 + gx] = 't';
      });
    });
  });
  // Ripple: every other 2-letter (8-column) group drops a pixel, alternating by frame.
  const out: string[][] = Array.from({ length: h + 1 }, () => Array<string>(rope + clothW).fill('.'));
  for (let x = 0; x < clothW; x++) {
    const o = x < 3 || Math.floor((x - 2) / 8) % 2 === frame ? 1 : 0;
    for (let y = 0; y < h; y++) out[y + o]![rope + x] = cloth[y]![x]!;
  }
  for (let x = 0; x < rope; x++) out[4]![x] = 'r';
  return out.map((r) => r.join(''));
}
export const BANNER: Matrix[] = [bannerMatrix(0), bannerMatrix(1)];

/**
 * Hot-air balloon with a striped envelope and a wicker basket full of dogs,
 * 20x29, drawn with its own ink edges (register without outline). Two frames
 * flicker the burner. Colour variants only change the stripe legend.
 *
 *   a/A stripe colour + shade  b/B second stripe + shade  h shine  k ink
 *   y/o flame  d burner  n/s/w dog heads  e eyes  c/C wicker
 */
const BALLOON_HALF_WIDTHS = [3, 5, 7, 8, 9, 9, 10, 10, 10, 10, 9, 9, 8, 7, 6, 5, 4, 4, 3];
function balloonMatrix(frame: 0 | 1): string[] {
  const w = 20;
  const inside = (x: number, y: number) => {
    const hw = BALLOON_HALF_WIDTHS[y];
    return hw !== undefined && x >= 0 && x < w && Math.abs(x + 0.5 - w / 2) <= hw;
  };
  const rows: string[] = BALLOON_HALF_WIDTHS.map((hw, y) => {
    let row = '';
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) {
        row += '.';
        continue;
      }
      if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) {
        row += 'k';
        continue;
      }
      const u = (x + 0.5 - w / 2) / hw;
      const band = Math.min(4, Math.floor(((u + 1) / 2) * 5));
      const shade = !inside(x + 2, y) || y >= BALLOON_HALF_WIDTHS.length - 3;
      const c = band % 2 === 0 ? 'a' : 'b';
      if ((y === 3 || y === 4) && band === 1 && u < -0.3) row += 'h';
      else row += shade ? c.toUpperCase() : c;
    }
    return row;
  });
  return [
    ...rows,
    frame === 0 ? '.......k.yy.k.......' : '.......koyyok.......',
    '......k..dd..k......',
    '......k......k......',
    '......kn.s.w.k......',
    '......kenesewk......',
    '......knnsswwk......',
    '.....kCCCCCCCCk.....',
    '.....kcCcCcCcCk.....',
    '.....kCcCcCcCck.....',
    '......kkkkkkkk......',
  ];
}
export const BALLOON: Matrix[] = [balloonMatrix(0), balloonMatrix(1)];
const BALLOON_BASE: Legend = {
  h: 'paper', k: 'ink', y: 'yellow', o: 'orange', d: 'slate',
  n: 'brown', s: 'sand', w: 'bone', e: 'ink', c: 'sand', C: 'brown',
};
/** Envelope colourways: celeste/bone (default), red/yellow, lilac/paper. */
export const BALLOON_LEGENDS: Legend[] = [
  { ...BALLOON_BASE, a: 'celeste', A: 'blue', b: 'bone', B: 'fog' },
  { ...BALLOON_BASE, a: 'red', A: 'brickDk', b: 'yellow', B: 'sand' },
  { ...BALLOON_BASE, a: 'lilac', A: 'lilacDk', b: 'paper', B: 'fog' },
];
