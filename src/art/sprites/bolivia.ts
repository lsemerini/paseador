import { registerCritter } from '../critters';
import { CABLE } from '../../world/countries/bolivia';
import { bloomTree, LAPACHO_LEGEND } from './paraguay';

/**
 * Animated life of Bolivia (registered critters; see art/critters.ts):
 *   teleferico  a red Mi Teleférico cabin riding its cable (La Paz <-> El Alto)
 *   tajibo      Santa Cruz's tajibo in yellow bloom (static)
 *   tajiboRosa  ...and in pink
 */

const CABIN = [
  '.....kk.....',
  '....kssk....',
  '.....kk.....',
  '.....kk.....',
  '.....kk.....',
  '..rrrrrrrr..',
  '.rRRRRRRRRr.',
  '.rcccrrcccr.',
  '.rcwcrrcwcr.',
  '.rcccrrcccr.',
  '.rRRRRRRRRr.',
  '.rrrrrrrrrr.',
  '..yyyyyyyy..',
];
registerCritter('teleferico', {
  frames: [CABIN],
  legend: { k: 'night', s: 'stone', r: 'red', R: 'brickDk', c: 'celeste', w: 'paper', y: 'yellow' },
  outline: true,
  motion: { path: 'linear', speed: 0.06, ax: (CABLE.x1 - CABLE.x0) / 2, ay: (CABLE.y1 - CABLE.y0) / 2, flip: false, air: true },
});

registerCritter('tajibo', { frames: [bloomTree(30, 36, 11)], legend: { ...LAPACHO_LEGEND, a: 'orange', b: 'yellow', c: 'orange', d: 'yellow' }, shadow: [26, 5] });
registerCritter('tajiboRosa', { frames: [bloomTree(26, 32, 17)], legend: { ...LAPACHO_LEGEND, a: 'brick', b: 'rose', c: 'peach', d: 'paper' }, shadow: [22, 5] });
