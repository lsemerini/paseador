/**
 * Shared test helpers (not a test file). M2 (docs/core/07-proposal.md §10.4):
 * a place's infrastructure is locked until its pioneer goal is done, so every
 * test that buys one earns the goal first.
 */
import { goalOf } from '../src/config/capabilities';
import type { CraterId } from '../src/config/craters';
import type { RuleArea } from '../src/config/local';
import type { SimWorld } from '../src/sim/world';

/** Complete a place's (or crater base's) pioneer goal: its `goal` and `cap`. */
export function earnGoal(sim: SimWorld, area: RuleArea | CraterId): void {
  const st = sim.local.state(area);
  st.goal = goalOf(area);
  st.cap = true;
}
