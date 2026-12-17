import { AUTOMATION } from '../config/upgrades';
import { TUNING } from '../config/tuning';
import type { CollisionGrid } from './grid';
import type { Vec } from './vec';

/**
 * Route recording. The walker's real positions are sampled while recording,
 * so every raw segment is walkable. Simplification only drops points when the
 * straight shortcut is still clear for a walker-sized box, so a simplified
 * route never cuts through a building.
 */

export type RouteProblem = 'tooShort' | 'notClosed' | 'blocked' | 'noClients' | 'wrongArea';

export interface RouteCheck {
  ok: boolean;
  problem?: RouteProblem;
  /** Simplified closed circuit (first point is not repeated at the end). */
  points: Vec[];
  length: number;
}

export function pathLength(pts: readonly Vec[], closed = false): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  if (closed && pts.length > 1) {
    const a = pts[pts.length - 1]!;
    const b = pts[0]!;
    len += Math.hypot(a.x - b.x, a.y - b.y);
  }
  return len;
}

/** How far a simplified segment may stray from the path actually walked. */
const MAX_DEVIATION = 6;

/**
 * Greedy simplification: extend each segment while the shortcut stays close
 * to the walked path and clear of buildings. It never cuts a corner (or, on
 * a closed loop, jumps straight back to the start).
 */
export function simplify(pts: readonly Vec[], grid: CollisionGrid): Vec[] {
  if (pts.length <= 2) return pts.map((p) => ({ ...p }));
  const r = TUNING.walker.radius;
  const out: Vec[] = [{ ...pts[0]! }];
  let i = 0;
  while (i < pts.length - 1) {
    let j = i + 1;
    for (let k = i + 2; k < pts.length; k++) {
      let straight = true;
      for (let m = i + 1; m < k && straight; m++) straight = segDistance(pts[m]!, pts[i]!, pts[k]!) <= MAX_DEVIATION;
      if (!straight || !grid.clearLine(pts[i]!, pts[k]!, r)) break;
      j = k;
    }
    out.push({ ...pts[j]! });
    i = j;
  }
  return out;
}

function segDistance(p: Vec, a: Vec, b: Vec): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const l2 = abx * abx + aby * aby;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / l2)) : 0;
  return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
}

/** Validate a recording and turn it into a closed circuit. */
export function checkRoute(raw: readonly Vec[], grid: CollisionGrid): RouteCheck {
  const length = pathLength(raw);
  if (raw.length < 3 || length < AUTOMATION.minRouteLength) return { ok: false, problem: 'tooShort', points: [], length };
  const first = raw[0]!;
  const last = raw[raw.length - 1]!;
  if (Math.hypot(first.x - last.x, first.y - last.y) > AUTOMATION.closeDistance) {
    return { ok: false, problem: 'notClosed', points: [], length };
  }
  const pts = simplify(raw, grid);
  // Drop the closing point when it duplicates the start.
  const end = pts[pts.length - 1]!;
  if (pts.length > 2 && Math.hypot(end.x - first.x, end.y - first.y) < 4) pts.pop();
  const r = TUNING.walker.radius;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    if (!grid.clearLine(a, b, r)) return { ok: false, problem: 'blocked', points: [], length };
  }
  return { ok: true, points: pts, length: pathLength(pts, true) };
}

/** Distance from p to the closed polyline. */
export function distanceToRoute(p: Vec, pts: readonly Vec[]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    best = Math.min(best, segDistance(p, a, b));
  }
  return best;
}

/** Index of the route point nearest to p (where an employee rejoins the circuit). */
export function nearestIndex(p: Vec, pts: readonly Vec[]): number {
  let best = 0;
  let bd = Infinity;
  pts.forEach((q, i) => {
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}
