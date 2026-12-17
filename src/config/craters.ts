/**
 * Bases lunares: crater bases on the Moon, opened one at a time in the
 * Espacio era. Each one is a district inside the 'luna' area (its own domes
 * around a big crater, world/places/luna.ts) and goes through the same cycle
 * as a barrio or a country (sim/local.ts):
 *
 *   1. You found the base (`city:<crater>`): its fence comes down. The first
 *      needs the Moon's own infrastructure (Botas magnéticas), each next one
 *      the previous base's.
 *   2. You are its pioneer: walks by hand from its domes pay pioneer pay,
 *      robots there earn LOCAL.preInfraAutoMul.
 *   3. Its infrastructure (`infra:<crater>`) inaugurates it: robots there work
 *      fully (x autoBonus), every walk on the Moon pays x moonMul (the Moon's
 *      own pay since M3, no longer every walk in the empire), and the Moon
 *      gets `slots` more circuits.
 *
 * Why districts and not areas: the Moon stays one area (one map, one rocket
 * stop, one save id); the bases only add domes (appended, so no existing
 * client id moves) and per-base state in Business.local. Prices and planned
 * minutes live in config/progression.ts (CRATER_PLACES).
 */
import { node, price } from './progression';

export type CraterId = 'copernico' | 'kepler' | 'tycho' | 'shackleton';

/** In the order they open. */
export const CRATER_IDS: readonly CraterId[] = ['copernico', 'kepler', 'tycho', 'shackleton'];

export const isCrater = (d: string): d is CraterId => (CRATER_IDS as readonly string[]).includes(d);

export interface CraterDef {
  id: CraterId;
  /** i18n key of its infrastructure's name. */
  key: `infra.${CraterId}`;
  /** Pay of its walks (DISTRICTS mirrors it; tests/pace.test.ts checks they match). */
  payMul: number;
  /** Multiplier on the Moon's own walks (its crater bases included) once inaugurated (M3: was every walk in the empire). */
  moonMul: number;
  /** Robots there after the infrastructure. */
  autoBonus: number;
  /** Standard circuits (robot slots) the Moon gains when it is inaugurated. */
  slots: number;
  /** Planned minute of its infrastructure (config/progression.ts). */
  plannedMinute: number;
}

const def = (id: CraterId, payMul: number, moonMul: number, autoBonus = 1.25): CraterDef => ({
  id, key: `infra.${id}`, payMul, moonMul, autoBonus, slots: 2, plannedMinute: node(`infra:${id}`).minute,
});

export const CRATERS: Readonly<Record<CraterId, CraterDef>> = {
  // Pay: the fold of M3 (docs/core/07-proposal.md, "Starting values: the fold"), then fitted.
  copernico: def('copernico', 190500, 1.25),
  kepler: def('kepler', 204000, 1.25),
  tycho: def('tycho', 217500, 1.25),
  shackleton: def('shackleton', 237000, 1.25),
};

/** What must be inaugurated before a base can be founded: the Moon, then the previous base. */
export function craterAfter(id: CraterId): 'luna' | CraterId {
  const i = CRATER_IDS.indexOf(id);
  return i <= 0 ? 'luna' : CRATER_IDS[i - 1]!;
}

/** Price to found a base: its `city:<crater>` node. */
export function craterCost(id: CraterId): number {
  return price(`city:${id}`);
}

/** Price of its infrastructure: its `infra:<crater>` node. */
export function craterInfraCost(id: CraterId): number {
  return price(`infra:${id}`);
}
