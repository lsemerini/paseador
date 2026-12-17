import type { Legend, Matrix } from '../pixelMatrix';
import { withBottomRows } from '../pixelMatrix';

/**
 * The paseador: cap, orange hoodie, jeans, white sneakers and the classic
 * riñonera (bum bag) full of treats and bags. 10x16, three views; the side
 * view faces right and is flipped for left.
 *
 *   c cap  h hair  s skin  e eye  j hoodie  J hoodie shade  k riñonera
 *   p jeans  w sneakers
 */
export const WALKER_LEGEND: Legend = {
  c: 'navy',
  h: 'brownDk',
  s: 'skin',
  S: 'skinDk',
  e: 'ink',
  j: 'orange',
  J: 'brick',
  k: 'night',
  p: 'blue',
  w: 'bone',
};

/**
 * Hired walkers: same body, their own hoodie and cap so you can tell them apart.
 * The hoodie colour `j` is also their circuit's line and, in the Robots era,
 * their robot's paint (all different, so a line always points to one walker).
 */
export const EMPLOYEE_LOOKS: Legend[] = [
  { j: 'grass', J: 'leaf', c: 'red' },
  { j: 'celeste', J: 'blue', c: 'night' },
  { j: 'lilac', J: 'lilacDk', c: 'brownDk' },
  { j: 'yellow', J: 'sand', c: 'leaf', h: 'ink' },
  { j: 'red', J: 'brickDk', c: 'bone', h: 'brown' },
  { j: 'rose', J: 'brick', c: 'navy', p: 'slate' },
  { j: 'pink', J: 'rose', c: 'red', h: 'ink' },
  { j: 'navy', J: 'night', c: 'yellow', h: 'sand', S: 'brownDk', s: 'brown' },
  { j: 'sand', J: 'brown', c: 'grassDk', p: 'navy' },
  { j: 'orange', J: 'brick', c: 'celeste', h: 'brick' },
  { j: 'grassDk', J: 'leaf', c: 'orange', h: 'brownDk', s: 'peach' },
  { j: 'lilacDk', J: 'night', c: 'lilac', p: 'asphalt' },
];

const FRONT: Matrix = [
  '...cccc...',
  '..cccccc..',
  '.cccccccc.',
  '..hssssh..',
  '..hesseh..',
  '...sSSs...',
  '.jjjjjjjj.',
  'jjjjjjjjjj',
  'jJjjjjjjJj',
  'sjjkkkkjjs',
  '.jjjjjjjj.',
  '..pppppp..',
  '..pp..pp..',
  '..pp..pp..',
  '..pp..pp..',
  '.www..www.',
];

const BACK: Matrix = [
  '...cccc...',
  '..cccccc..',
  '..cccccc..',
  '..hhhhhh..',
  '..hhhhhh..',
  '...ssss...',
  '.jjjjjjjj.',
  'jjjjjjjjjj',
  'jJjjjjjjJj',
  'sjjkkkkjjs',
  '.jjjjjjjj.',
  '..pppppp..',
  '..pp..pp..',
  '..pp..pp..',
  '..pp..pp..',
  '.www..www.',
];

const SIDE: Matrix = [
  '...cccc...',
  '..cccccc..',
  '..cccccccc',
  '..hhssss..',
  '..hhsses..',
  '...sssS...',
  '...jjjj...',
  '..jjjjjj..',
  '..jJjjjj..',
  '..jJjjkk..',
  '..jjjsj...',
  '...pppp...',
  '...ppp....',
  '...ppp....',
  '...ppp....',
  '...wwww...',
];

const FRONT_WALK_A = ['..pp..pp..', '..pp..pp..', '..pp..www.', '.www......'];
const FRONT_WALK_B = ['..pp..pp..', '..pp..pp..', '.www..pp..', '......www.'];
const SIDE_WALK_A = ['...pppp...', '..pp..pp..', '.pp....pp.', 'ww.....www'];
const SIDE_WALK_B = ['...ppp....', '...ppp....', '...ppp....', '...wwww...'];

/** Frame order: down(stand,a,b) up(stand,a,b) side(stand,a,b). */
export function walkerFrames(): Matrix[] {
  return [
    FRONT,
    withBottomRows(FRONT, FRONT_WALK_A),
    withBottomRows(FRONT, FRONT_WALK_B),
    BACK,
    withBottomRows(BACK, FRONT_WALK_B),
    withBottomRows(BACK, FRONT_WALK_A),
    SIDE,
    withBottomRows(SIDE, SIDE_WALK_A),
    withBottomRows(SIDE, SIDE_WALK_B),
  ];
}

export const WALKER_FRAME = { down: 0, up: 3, side: 6 } as const;

/** Where leashes attach, relative to the sprite's feet (bottom-centre), per view. */
export const WALKER_HAND = {
  down: { x: 4, y: -6 },
  up: { x: -4, y: -6 },
  side: { x: 1, y: -6 },
} as const;
