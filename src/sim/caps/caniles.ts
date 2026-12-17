import { CAP_RULES } from '../../config/capRules';
import type { AreaId } from '../../config/stages';
import type { Caps } from './index';
import type { CapRule } from './types';

/**
 * CANILES (Palermo, circuit; flat +0.3 where bought). Bought in a place, it
 * builds a canil in its biggest plaza (two in a place of 12 circuits): the
 * robots send their dogs through it and each one that runs there pays x2.
 * Each canil refills at 40 slots per minute, or up to 60 in a busy area.
 * The stored burst is unchanged. A place with
 * no plaza has no canil (not offered). By hand, Palermo's canil rule as before.
 */
const C = CAP_RULES.caniles;

/** Shared area capacity. Above 160 walks/min per canil, open overflow slots.
 * Walk counts are independent of pay, so bonus cash cannot feed back into the limit. */
export function canilCapacity(caps: Caps, area: AreaId): number {
  const n = caps.canilsIn(area).length;
  return Math.min(n * C.peakDogsPerMin, Math.max(n * C.dogsPerMin, Math.floor(caps.walksPerMin(area) * C.peakShare)));
}

/** Dogs through the canils of a place in the last minute. */
export function canilServed(caps: Caps, area: AreaId): number {
  return (caps.canilServed.get(area) ?? []).length;
}

export const CANILES: CapRule = {
  id: 'caniles',
  step(caps, sim) {
    const now = sim.time;
    for (const [a, list] of Object.entries(sim.business.capCircuits) as [AreaId, string[]][]) {
      if (!list.includes('caniles') || !caps.live(a)) continue;
      const cap = canilCapacity(caps, a);
      const burst = caps.canilsIn(a).length * C.burst;
      caps.canilTokens.set(a, Math.min(burst, (caps.canilTokens.get(a) ?? burst) + cap / 60));
      const served = caps.canilServed.get(a);
      if (served) while (served.length && now - served[0]! > 60) served.shift();
    }
  },
  walkMul(caps, sim, c, auto) {
    if (!auto || !caps.bought('caniles', c.area) || !caps.live(c.area)) return 1;
    const tokens = caps.canilTokens.get(c.area) ?? 0;
    if (tokens < 1) return 1;
    caps.canilTokens.set(c.area, tokens - 1);
    let served = caps.canilServed.get(c.area);
    if (!served) caps.canilServed.set(c.area, (served = []));
    served.push(sim.time);
    return C.mul;
  },
  placeGain(caps, _sim, area) {
    const cap = canilCapacity(caps, area);
    if (cap === 0) return null;
    const walks = caps.walksPerMin(area);
    // Before the first walk, use the planned six-robot throughput (100–200/min).
    return (C.mul - 1) * Math.min(1, cap / (walks > 0 ? walks : 150));
  },
  estimate(caps, sim) {
    let base = 0;
    let extra = 0;
    for (const [a, list] of Object.entries(sim.business.capCircuits) as [AreaId, string[]][]) {
      if (!list.includes('caniles') || !caps.live(a)) continue;
      // Walk income already carries the canil's x2: take it out of the base.
      const g = CANILES.placeGain!(caps, sim, a) ?? 0;
      const inc = caps.walkIncome(a) / (1 + g);
      base += inc;
      extra += inc * g;
    }
    return base > 0 ? 1 + extra / base : 1 + (CANILES.placeGain!(caps, sim, 'palermo') ?? 0);
  },
};
