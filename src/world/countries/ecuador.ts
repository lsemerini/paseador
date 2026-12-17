import type { AreaGenerator } from '../areaGen';
import { AREA_W } from '../areaGen';
import type { TileRect } from '../types';
import { compose, sections } from './compose';
import { generate as cuenca } from './ecuador/cuenca';
import { generate as guayaquil } from './ecuador/guayaquil';
import { QUITO_SPOTS, generate as quito } from './ecuador/quito';

/**
 * Ecuador, west (the coast) to east: Guayaquil | Quito (home) | Cuenca.
 *
 * Local rule (spec, sim/local.ts): EL PANECILLO. Quito sits at 2,850 m on
 * steep streets: robots run out of breath there (10%). By hand, take the pack
 * up the Panecillo's escalinata (RULE_SPOTS.panecilloStairs): every tile your
 * dogs climb there counts double, and reaching the mirador at the Virgin's
 * feet (RULE_SPOTS.panecilloMirador) with dogs on the leash pays them x2
 * (pioneer pay). Infra: "Funicular del Panecillo": robots ride up and get the
 * same mirador bonus.
 */
export const size = sections(3, 1);

const QUITO_X = AREA_W;
const shift = (r: TileRect, ox: number): TileRect => ({ ...r, x: r.x + ox });

/** Area-relative spots of the local rule (tiles). */
export const RULE_SPOTS = {
  panecilloStairs: shift(QUITO_SPOTS.stairs, QUITO_X),
  panecilloMirador: shift(QUITO_SPOTS.mirador, QUITO_X),
} as const;

export const generate: AreaGenerator = (seed) => compose(seed, [[{ gen: guayaquil }, { gen: quito }, { gen: cuenca }]], [1, 0]);
