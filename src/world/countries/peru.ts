import { AREA_W, type AreaGenerator } from '../areaGen';
import { generate as lima } from '../cities/lima';
import { compose, sections } from './compose';
import { AREQUIPA_PLAZA, generate as arequipa } from './peru/arequipa';
import { CUSCO_PLAZA, generate as cusco } from './peru/cusco';

/**
 * Perú, west to east (3 x 1 sections of 72 x 42):
 *
 *   Lima (old map, district 'lima', home) | Cusco | Arequipa
 *
 * Lima keeps its seed and district: the Malecón glide and the beach below
 * (sim/local.ts) are measured from its anchor. Cusco's and Arequipa's edge
 * streets meet Lima's on rows 0..28 (Lima's cliff and beach lie below).
 */
export const size = sections(3, 1);

export const generate: AreaGenerator = (seed) =>
  compose(seed, [[{ gen: lima, district: 'lima', seed: 9600 }, { gen: cusco }, { gen: arequipa }]]);

const at = (col: number, r: { x: number; y: number; w: number; h: number }) => ({ x: r.x + col * AREA_W, y: r.y, w: r.w, h: r.h });

/**
 * Places a rule extension could use, in AREA tile coords (Perú's own top-left).
 * Lima's glide keeps its own rects (sim/local.ts, from the 'lima' anchor).
 */
export const RULE_SPOTS = {
  /** Cusco's Plaza de Armas (lawns and stone paths). */
  cuscoPlaza: at(1, CUSCO_PLAZA),
  /** Arequipa's Plaza de Armas (palms, the fountain). */
  arequipaPlaza: at(2, AREQUIPA_PLAZA),
} as const;
