import { AREA_W } from '../areaGen';
import type { AreaGenerator } from '../areaGen';
import { compose, sections } from './compose';
import { CARACAS_SPOTS, generate as caracas } from './venezuela/caracas';
import { generate as maracaibo } from './venezuela/maracaibo';

/**
 * Venezuela, west to east: Maracaibo (the lake and the Urdaneta bridge) |
 * Caracas (home: the Ávila, its teleférico and the Cota Mil promenade).
 */
export const size = sections(2, 1);

/** Caracas is the second section. */
const CARACAS_X = AREA_W;

/**
 * What the Venezuelan local rule needs, in area tile coords:
 *   cotaMil     the brick promenade at the foot of the Ávila (walking there with the pack)
 *   teleferico  the Maripérez station door on the Cota Mil (push into it to ride the teleférico up)
 */
export const RULE_SPOTS = {
  cotaMil: { ...CARACAS_SPOTS.cotaMil, x: CARACAS_SPOTS.cotaMil.x + CARACAS_X },
  teleferico: { x: CARACAS_SPOTS.teleferico.x + CARACAS_X, y: CARACAS_SPOTS.teleferico.y },
} as const;

export const generate: AreaGenerator = (seed) => compose(seed, [[{ gen: maracaibo }, { gen: caracas }]], [1, 0]);
