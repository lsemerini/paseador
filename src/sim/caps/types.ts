import type { CapId } from '../../config/capabilities';
import type { AreaId } from '../../config/stages';
import type { Client } from '../clients';
import type { Employee, SimWorld } from '../world';
import type { Caps } from './index';

/**
 * A capability's rule (docs/core/07-proposal.md §10.4 M5): one file per rule in
 * src/sim/caps/. When a rule ships, `CAPS[area].flat` becomes false in the same
 * change and the flat number stops being applied (clients.ts capabilityMul,
 * circuitMul).
 */
export interface CapRule {
  id: CapId;
  /** Once a sim second, while the capability is earned: clocks (mediodía, fiestas), visitors, buckets. */
  step?(caps: Caps, sim: SimWorld): void;
  /** Per walk delivered: what it multiplies the walk's pay by (1: nothing). `e`: the robot, when auto. */
  walkMul?(caps: Caps, sim: SimWorld, c: Client, auto: boolean, e: Employee | undefined): number;
  /**
   * Its average factor on the company's walk income now (1 + what it adds), for
   * the bot, the fit and the acceptance check: a key or rate over every place, a
   * circuit over the places where it is bought.
   */
  estimate(caps: Caps, sim: SimWorld): number;
  /** Circuit kinds: what it would add to a place's walk income if bought there (0: nothing; null: not offered there). */
  placeGain?(caps: Caps, sim: SimWorld, area: AreaId): number | null;
}
