import { CAP_RULES } from '../../config/capRules';
import { TILE } from '../../world/types';
import { RIACHUELO } from '../../world/barrios/laboca';
import { FRAGATA, PUENTE_MUJER } from '../../world/barrios/puertomadero';
import { areaAt } from '../clients';
import type { Vec } from '../vec';
import type { SimWorld } from '../world';
import type { CapRule } from './types';

/** LANCHAS. Water along an ordinary route or a boarding point on a quay
 * gives the line a pier. These four stops bridge the inland avenue between
 * the routes and the existing boats, frigate and bridge. */
const boardingPoints = {
  laboca: [
    { x: 9, y: RIACHUELO.y0 - 1 },
    { x: 64, y: RIACHUELO.y0 - 1 },
  ],
  puertomadero: [
    { x: FRAGATA.x + FRAGATA.w / 2, y: FRAGATA.y },
    { x: PUENTE_MUJER.x + PUENTE_MUJER.w / 2, y: PUENTE_MUJER.y + PUENTE_MUJER.h + 1 },
  ],
};

function boardingStops(sim: SimWorld, start: Vec): Vec[] {
  const area = areaAt(sim.location, start);
  if (area !== 'laboca' && area !== 'puertomadero') return [];
  const rect = sim.location.areas.find(a => a.id === area)?.rect;
  return rect ? boardingPoints[area].map(p => ({ x: (rect.x + p.x) * TILE, y: (rect.y + p.y) * TILE })) : [];
}

const L = CAP_RULES.lanchas;

const piers = new WeakMap<readonly Vec[], boolean>();

/** Routes are immutable once assigned, so geometry only needs checking once. */
export function hasPier(sim: SimWorld, route: readonly Vec[] | null): boolean {
  if (!route || route.length < 2) return false;
  const hit = piers.get(route);
  if (hit !== undefined) return hit;
  const g = sim.location.ground;
  const water = (x: number, y: number) => g[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] === 'W';
  const stops = boardingStops(sim, route[0]!);
  const quayRadius2 = (L.quayReach * TILE) ** 2;
  const r = L.reach;
  let found = false;
  outer: for (let i = 0; i < route.length; i++) {
    const a = route[i]!;
    const b = route[(i + 1) % route.length]!;
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8));
    for (let k = 0; k <= steps; k++) {
      const x = a.x + ((b.x - a.x) * k) / steps;
      const y = a.y + ((b.y - a.y) * k) / steps;
      if (stops.some(p => (x - p.x) ** 2 + (y - p.y) ** 2 <= quayRadius2)) {
        found = true;
        break outer;
      }
      for (let dy = -r; dy <= r; dy += 8) for (let dx = -r; dx <= r; dx += 8) if (dx * dx + dy * dy <= r * r && water(x + dx, y + dy)) {
        found = true;
        break outer;
      }
    }
  }
  piers.set(route, found);
  return found;
}

export const LANCHAS: CapRule = {
  id: 'lanchas',
  walkMul(caps, sim, c, auto, e) {
    if (!auto || !e || !caps.live(c.area) || !hasPier(sim, e.route)) return 1;
    return L.mul;
  },
  estimate(caps, sim) {
    // The share of the company's robots on a line with a pier, weighted by what their place walks.
    let base = 0;
    let extra = 0;
    for (const e of sim.employees) {
      if (!e.route || !caps.live(e.area)) continue;
      const n = sim.employees.filter((o) => o.area === e.area && o.route).length;
      const inc = caps.walkIncome(e.area) / Math.max(1, n);
      const pier = hasPier(sim, e.route);
      base += pier ? inc / L.mul : inc;
      if (pier) extra += inc - inc / L.mul;
    }
    return base > 0 ? 1 + extra / base : 1;
  },
};
