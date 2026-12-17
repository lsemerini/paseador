import type { AreaGenerator } from '../areaGen';
import { generate as rio } from '../cities/rio';
import { generate as saopaulo } from '../cities/saopaulo';
import { generate as bh } from './brasil/bh';
import { generate as brasilia } from './brasil/brasilia';
import { generate as curitiba } from './brasil/curitiba';
import { generate as floripa } from './brasil/floripa';
import { generate as manaus } from './brasil/manaus';
import { generate as recife } from './brasil/recife';
import { generate as salvador } from './brasil/salvador';
import { BH } from './brasil/bh';
import { FLORIPA } from './brasil/floripa';
import { compose, sections } from './compose';

/**
 * Brasil, north up, east right (3 x 3 sections of 72 x 42):
 *
 *   Manaus         | Brasília        | Recife
 *   Curitiba       | Belo Horizonte  | Salvador
 *   Florianópolis  | São Paulo (old) | Rio (old, home: you land on Copacabana)
 *
 * Rio and São Paulo are the old city maps: same seeds and districts, so their
 * doors and local rules (the beach, the towers) stay where they were.
 * Left out for room: Fortaleza and Porto Alegre.
 */
export const size = sections(3, 3);

export const generate: AreaGenerator = (seed) =>
  compose(
    seed,
    [
      [{ gen: manaus }, { gen: brasilia }, { gen: recife }],
      [{ gen: curitiba }, { gen: bh }, { gen: salvador }],
      [{ gen: floripa }, { gen: saopaulo, district: 'saopaulo', seed: 9400 }, { gen: rio, district: 'rio', seed: 9500 }],
    ],
    [2, 2],
  );

/**
 * Spots for Brasil's local rules (sim/local.ts), in area tile coords (sections are 72 x 42:
 * column i, row j starts at (72 i, 42 j)). Rio's beach and São Paulo's towers are measured
 * from their districts' anchors; these are the newer sections' candidates.
 */
export const RULE_SPOTS = {
  /** Joaquina's sand in Florianópolis (section 0,2): more beach for the beach rule. */
  floripaSand: { x: FLORIPA.areia.x, y: 84 + FLORIPA.areia.y, w: FLORIPA.areia.w, h: FLORIPA.areia.h },
  /** The Lagoa da Pampulha's bounding rect in Belo Horizonte (section 1,1). */
  pampulha: { x: 72 + BH.lagoa.x, y: 42 + BH.lagoa.y, w: BH.lagoa.w, h: BH.lagoa.h },
} as const;
