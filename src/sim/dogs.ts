import { BREEDS } from '../config/breeds';
import { TUNING } from '../config/tuning';
import type { BreedId } from '../art/sprites/dogs';
import type { CollisionGrid } from './grid';
import type { Rng } from './rng';
import type { Trail } from './trail';
import type { Vec } from './vec';
import type { WalkerState } from './walker';

/**
 * Dog following: each dog chases a point on the walker's breadcrumb trail
 * (its own follow distance + sideways offset), steers toward it, keeps a
 * soft distance from other dogs, and is held by a leash constraint. Small
 * random behaviours (sniff, look around, run ahead, inspect a tree) give
 * personality without fighting the player.
 */

export type DogBehavior = 'follow' | 'sniff' | 'ahead' | 'look' | 'interest' | 'stop';
export type DogAnim = 'stand' | 'walk' | 'sniff' | 'jump';

export interface DogState {
  id: number;
  breed: BreedId;
  name: string;
  collar: number;
  pos: Vec;
  vel: Vec;
  faceLeft: boolean;
  /** Formation slot. */
  rank: number;
  followDist: number;
  lateral: number;
  leash: number;
  idleAngle: number;
  idleRadius: number;
  /** Per-dog random seeds so formation is stable when the pack changes size. */
  seedA: number;
  seedB: number;
  behavior: DogBehavior;
  behaviorT: number;
  thinkT: number;
  interest: Vec | null;
  hopT: number;
  stuckT: number;
  /** Distance credited as genuine walking (used for walk progress in Phase 2). */
  walked: number;
  odometer: number;
  anim: DogAnim;
  /** Debug: current steering target. */
  target: Vec;
}

export type DogEventType = 'rescue' | 'yank' | 'hop';
export interface DogEvent {
  type: DogEventType;
  dog: number;
  x: number;
  y: number;
}

export interface DogContext {
  walker: WalkerState;
  trail: Trail;
  grid: CollisionGrid;
  pois: readonly Vec[];
  rng: Rng;
  time: number;
  events: DogEvent[];
  /** True on the tick the walker starts moving after standing still. */
  justStarted: boolean;
}

const D = TUNING.dog;

export function createDog(
  id: number,
  breed: BreedId,
  name: string,
  collar: number,
  pos: Vec,
  rng: Rng,
): DogState {
  return {
    id,
    breed,
    name,
    collar,
    pos: { ...pos },
    vel: { x: 0, y: 0 },
    faceLeft: rng.chance(0.5),
    rank: 0,
    followDist: D.followBase,
    lateral: 0,
    leash: D.leashMin,
    idleAngle: rng.range(0, Math.PI * 2),
    idleRadius: rng.range(D.idleRadiusMin, D.idleRadiusMax),
    seedA: rng.next(),
    seedB: rng.range(-1, 1),
    behavior: 'follow',
    behaviorT: 0,
    thinkT: rng.range(D.thinkMin, D.thinkMax),
    interest: null,
    hopT: D.hopTime,
    stuckT: 0,
    walked: 0,
    odometer: rng.range(0, 10),
    anim: 'jump',
    target: { ...pos },
  };
}

/** Assign loose formation slots: early dogs close, later ones further and wider. */
export function assignFormation(dogs: DogState[]): void {
  dogs.forEach((dog, i) => {
    dog.rank = i;
    dog.followDist = D.followBase + i * D.followPerRank + dog.seedA * D.followJitter;
    const spread = Math.min(D.lateralMax, 4 + i * 0.9);
    dog.lateral = dog.seedB * spread;
    dog.leash = Math.max(D.leashMin, dog.followDist + D.leashSlack);
  });
}

export function stepDogs(dogs: DogState[], ctx: DogContext, dt: number): void {
  const herders = dogs.filter((d) => BREEDS[d.breed].herder);
  for (const dog of dogs) stepDog(dog, dogs, herders, ctx, dt);
}

function stepDog(dog: DogState, dogs: DogState[], herders: DogState[], ctx: DogContext, dt: number): void {
  const { walker: w, grid, rng } = ctx;
  const stats = BREEDS[dog.breed];
  const walkerMoving = w.stillTime < D.idleDelay;
  const herded = herders.some((h) => h !== dog && dist2(h.pos, dog.pos) < D.herderRadius ** 2);

  dog.hopT = Math.max(0, dog.hopT - dt);
  if (ctx.justStarted && rng.chance(0.25)) hop(dog, ctx);

  // --- decide what to do -------------------------------------------------
  dog.thinkT -= dt;
  if (dog.thinkT <= 0) think(dog, ctx, walkerMoving, herded);
  if (dog.behavior !== 'follow') {
    dog.behaviorT -= dt;
    if (dog.behaviorT <= 0) endBehavior(dog);
  }

  const toWalker = Math.hypot(w.pos.x - dog.pos.x, w.pos.y - dog.pos.y);
  // A distracted dog gets yanked back when the leash goes taut.
  if (dog.behavior !== 'follow' && dog.behavior !== 'ahead' && toWalker > dog.leash * 0.92) {
    if (dog.behavior === 'sniff' || dog.behavior === 'stop') {
      hop(dog, ctx);
      ctx.events.push({ type: 'yank', dog: dog.id, x: dog.pos.x, y: dog.pos.y });
    }
    endBehavior(dog);
  }

  // --- where to go -------------------------------------------------------
  let target: Vec;
  switch (dog.behavior) {
    case 'sniff':
    case 'look':
    case 'stop':
      target = dog.pos;
      break;
    case 'ahead':
      target = aheadTarget(dog, ctx);
      break;
    case 'interest':
      target = dog.interest ?? dog.pos;
      if (dist2(target, dog.pos) < 16) {
        dog.behavior = 'sniff';
        dog.behaviorT = rng.range(0.9, 1.6);
        dog.interest = null;
      }
      break;
    default:
      target = walkerMoving ? trailTarget(dog, ctx) : idleTarget(dog, ctx);
  }

  // Around corners: if the target is hidden behind a building, aim for the
  // most advanced trail point the dog can actually see.
  if (target !== dog.pos && !grid.clearLine(dog.pos, target)) {
    const waypoint = visibleTrailPoint(dog, ctx);
    if (waypoint) {
      target = waypoint;
      dog.stuckT = Math.max(0, dog.stuckT - dt);
    } else {
      dog.stuckT += dt;
    }
  } else {
    dog.stuckT = Math.max(0, dog.stuckT - dt * 2);
  }
  dog.target = target;

  // --- steering ----------------------------------------------------------
  const tx = target.x - dog.pos.x;
  const ty = target.y - dog.pos.y;
  const td = Math.hypot(tx, ty);
  const maxSpeed = D.speed * stats.speedMul * (td > D.catchUpDistance ? D.catchUp : 1);
  const want = td < 0.75 ? 0 : Math.min(maxSpeed, td * 6);
  let desX = td > 0 ? (tx / td) * want : 0;
  let desY = td > 0 ? (ty / td) * want : 0;

  // Soft separation from the pack and from the walker's feet.
  for (const other of dogs) {
    if (other === dog) continue;
    const ox = dog.pos.x - other.pos.x;
    const oy = dog.pos.y - other.pos.y;
    const od = Math.hypot(ox, oy);
    if (od >= D.separationRadius) continue;
    const push = (1 - od / D.separationRadius) * D.separationStrength;
    if (od < 0.01) {
      // Perfect overlap: split them deterministically.
      const a = dog.id * 2.39996;
      desX += Math.cos(a) * push;
      desY += Math.sin(a) * push;
    } else {
      desX += (ox / od) * push;
      desY += (oy / od) * push * 0.7;
    }
  }
  if (toWalker < D.walkerPersonalSpace && toWalker > 0.01) {
    const push = (1 - toWalker / D.walkerPersonalSpace) * D.separationStrength;
    desX += ((dog.pos.x - w.pos.x) / toWalker) * push;
    desY += ((dog.pos.y - w.pos.y) / toWalker) * push;
  }

  const k = Math.min(1, D.steer * (herded ? 1.6 : 1) * dt);
  dog.vel.x += (desX - dog.vel.x) * k;
  dog.vel.y += (desY - dog.vel.y) * k;

  const ox = dog.pos.x;
  const oy = dog.pos.y;
  grid.move(dog.pos, dog.vel.x * dt, dog.vel.y * dt, D.radius);

  // Leash: never further than its length (pulled along, still respecting walls).
  const lx = w.pos.x - dog.pos.x;
  const ly = w.pos.y - dog.pos.y;
  const ld = Math.hypot(lx, ly);
  if (ld > dog.leash) {
    const pull = ld - dog.leash;
    grid.move(dog.pos, (lx / ld) * pull, (ly / ld) * pull, D.radius);
  }

  // --- rescue: never permanently stuck ------------------------------------
  const after = Math.hypot(w.pos.x - dog.pos.x, w.pos.y - dog.pos.y);
  if (after > dog.leash + 6) dog.stuckT += dt;
  if (dog.stuckT > D.stuckRescue) {
    rescue(dog, ctx);
    return;
  }

  const mx = dog.pos.x - ox;
  const my = dog.pos.y - oy;
  const moved = Math.hypot(mx, my);
  dog.odometer += moved;
  // Only genuine travel alongside the walker counts as walking.
  if (w.stepDist > 0 && after <= dog.leash + 2) dog.walked += Math.min(moved, w.stepDist * 1.25);

  if (Math.abs(mx) > 0.08) dog.faceLeft = mx < 0;
  const speed = moved / dt;
  dog.anim = dog.hopT > 0 ? 'jump' : speed > 7 ? 'walk' : dog.behavior === 'sniff' ? 'sniff' : 'stand';
}

function think(dog: DogState, ctx: DogContext, walkerMoving: boolean, herded: boolean): void {
  const { rng } = ctx;
  const s = BREEDS[dog.breed];
  dog.thinkT = rng.range(D.thinkMin, D.thinkMax);
  if (dog.behavior !== 'follow') return;
  const calm = herded ? 0.5 : 1;
  let r = rng.next();
  if (walkerMoving) {
    if ((r -= s.stopRate) < 0) return setBehavior(dog, 'stop', rng.range(1.0, 2.2));
    if ((r -= s.sniffRate * calm) < 0) return setBehavior(dog, 'sniff', rng.range(0.5, 1.2));
    if ((r -= s.aheadRate) < 0) return setBehavior(dog, 'ahead', rng.range(0.8, 1.8));
    if ((r -= s.lookRate) < 0) return setBehavior(dog, 'look', rng.range(0.3, 0.7));
    if ((r -= 0.06 * calm) < 0) {
      const poi = nearestPoi(dog, ctx);
      if (poi) {
        dog.interest = poi;
        setBehavior(dog, 'interest', 2.2);
      }
    }
    return;
  }
  // Walker standing still: mill around, sniff, look about.
  if (rng.chance(0.45)) dog.idleAngle += rng.range(-1.2, 1.2);
  if (rng.chance(0.2)) dog.idleRadius = rng.range(D.idleRadiusMin, D.idleRadiusMax);
  if ((r -= 0.22) < 0) return setBehavior(dog, 'sniff', rng.range(0.8, 2));
  if ((r -= 0.15) < 0) {
    dog.faceLeft = !dog.faceLeft;
    return setBehavior(dog, 'look', rng.range(0.6, 1.2));
  }
  if ((r -= 0.03) < 0) hop(dog, ctx);
}

function setBehavior(dog: DogState, b: DogBehavior, t: number): void {
  dog.behavior = b;
  dog.behaviorT = t;
}

function endBehavior(dog: DogState): void {
  dog.behavior = 'follow';
  dog.behaviorT = 0;
  dog.interest = null;
}

function hop(dog: DogState, ctx: DogContext): void {
  if (dog.hopT > 0) return;
  dog.hopT = D.hopTime;
  ctx.events.push({ type: 'hop', dog: dog.id, x: dog.pos.x, y: dog.pos.y });
}

function trailTarget(dog: DogState, ctx: DogContext): Vec {
  const { walker: w, trail, grid, time } = ctx;
  const s = trail.sampleBack(w.pos, dog.followDist);
  const sway = Math.sin(time * 0.9 + dog.seedA * 12) * 2.5;
  const lat = dog.lateral + sway;
  // Perpendicular to the trail direction.
  for (const f of [1, 0.5]) {
    const c = { x: s.p.x - s.dir.y * lat * f, y: s.p.y + s.dir.x * lat * f };
    if (!grid.boxBlocked(c.x, c.y, D.radius) && grid.clearLine(s.p, c)) return c;
  }
  return s.p;
}

/** Angle for milling around, nudged out of the spot right in front of the walker so they stay visible. */
function idleAngle(dog: DogState): number {
  const a = ((dog.idleAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const front = Math.PI / 2;
  const cone = 0.7;
  if (Math.abs(a - front) < cone) return a < front ? front - cone : front + cone;
  return a;
}

function idleTarget(dog: DogState, ctx: DogContext): Vec {
  const { walker: w, grid } = ctx;
  const a = idleAngle(dog);
  for (const f of [1, 0.6, 0.3]) {
    const r = dog.idleRadius * f;
    const c = { x: w.pos.x + Math.cos(a) * r, y: w.pos.y + Math.sin(a) * r * 0.75 };
    if (!grid.boxBlocked(c.x, c.y, D.radius) && grid.clearLine(w.pos, c)) return c;
  }
  return { x: w.pos.x, y: w.pos.y };
}

function aheadTarget(dog: DogState, ctx: DogContext): Vec {
  const { walker: w, grid } = ctx;
  const sp = Math.hypot(w.vel.x, w.vel.y);
  if (sp < 1) return trailTarget(dog, ctx);
  const fx = w.vel.x / sp;
  const fy = w.vel.y / sp;
  const lat = dog.lateral * 0.6;
  const c = { x: w.pos.x + fx * 16 - fy * lat, y: w.pos.y + fy * 16 + fx * lat };
  if (!grid.boxBlocked(c.x, c.y, D.radius) && grid.clearLine(w.pos, c)) return c;
  return trailTarget(dog, ctx);
}

function visibleTrailPoint(dog: DogState, ctx: DogContext): Vec | null {
  const { walker: w, trail, grid } = ctx;
  // Prefer points nearer the walker first, then further back along the trail.
  for (let k = dog.followDist; k >= 0; k -= 8) {
    const p = trail.sampleBack(w.pos, k).p;
    if (grid.clearLine(dog.pos, p)) return p;
  }
  const max = Math.min(trail.length, dog.followDist + 240);
  for (let k = dog.followDist + 8; k <= max; k += 8) {
    const p = trail.sampleBack(w.pos, k).p;
    if (grid.clearLine(dog.pos, p)) return p;
  }
  return null;
}

function nearestPoi(dog: DogState, ctx: DogContext): Vec | null {
  let best: Vec | null = null;
  let bestD = D.interestRadius ** 2;
  for (const p of ctx.pois) {
    const d = dist2(p, dog.pos);
    if (d < bestD && dist2(p, ctx.walker.pos) < (dog.leash * 0.8) ** 2 && ctx.grid.clearLine(dog.pos, p)) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

function rescue(dog: DogState, ctx: DogContext): void {
  const { walker: w, trail, grid } = ctx;
  const p = trail.sampleBack(w.pos, Math.min(dog.followDist, 16)).p;
  const spot = !grid.boxBlocked(p.x, p.y, D.radius) ? p : w.pos;
  ctx.events.push({ type: 'rescue', dog: dog.id, x: dog.pos.x, y: dog.pos.y });
  dog.pos.x = spot.x;
  dog.pos.y = spot.y;
  dog.vel.x = 0;
  dog.vel.y = 0;
  dog.stuckT = 0;
  endBehavior(dog);
  hop(dog, ctx);
}

function dist2(a: Vec, b: Vec): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}
