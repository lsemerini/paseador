import { CAP_RULES } from '../../config/capRules';
import type { AreaId } from '../../config/stages';
import type { CapRule } from './types';

/** LA POSTAL. Visitor groups accumulate at landmarks, up to maxGroups.
 * A staffed route or the player's full-sized pack can collect them. Each group
 * pays walksPerGroup local walk equivalents, once regardless of overlap. */
const P = CAP_RULES.postal;

export const POSTAL: CapRule = {
  id: 'postal',
  step(caps, sim) {
    const add = 1 / P.groupEvery;
    const r2 = P.reach * P.reach;
    for (const [area, marks] of caps.landmarks) {
      if (!caps.live(area) || !sim.areaOpen(area)) continue;
      let groups = caps.visitors.get(area);
      if (!groups) caps.visitors.set(area, (groups = marks.map(() => 0)));
      for (let i = 0; i < marks.length; i++) groups[i] = Math.min(P.maxGroups, groups[i]! + add);
      const value = caps.walkValue(area);
      if (value <= 0) continue;
      const cash = (i: number, auto: boolean) => {
        const n = Math.floor(groups![i]!);
        if (n < 1) return;
        groups![i]! -= n;
        caps.pay('postal', area, n * P.walksPerGroup * value, marks[i]!, auto);
      };
      for (const e of sim.employees) {
        if (e.area !== area || e.dogs.length === 0) continue;
        const p = e.walker.pos;
        for (let i = 0; i < marks.length; i++) {
          const m = marks[i]!;
          if ((p.x - m.x) ** 2 + (p.y - m.y) ** 2 <= r2) cash(i, true);
        }
      }
      if (sim.area === area && sim.clientDogs() >= P.minPack) {
        const p = sim.walker.pos;
        for (let i = 0; i < marks.length; i++) {
          const m = marks[i]!;
          if ((p.x - m.x) ** 2 + (p.y - m.y) ** 2 <= r2) cash(i, false);
        }
      }
    }
  },
  estimate(caps) {
    return caps.recentFactor('postal');
  },
};

/** Visitors waiting at a place's landmarks now (groups). */
export function visitorsIn(caps: { visitors: Map<AreaId, number[]> }, area: AreaId): number {
  return (caps.visitors.get(area) ?? []).reduce((s, g) => s + Math.floor(g), 0);
}
