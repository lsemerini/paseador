import { BREEDS } from '../config/breeds';
import { TUNING } from '../config/tuning';
import type { BreedId } from '../art/sprites/dogs';
import type { GameEvent } from './events';
import type { CollisionGrid } from './grid';
import { rollPersonality, type Personality } from './personality';
import type { Rng } from './rng';
import type { Trail } from './trail';
import type { Vec } from './vec';
import type { WalkerState } from './walker';

/**
 * Dog following.
 *
 * Formation: every dog owns a slot (row behind the walker + sideways
 * column). Eager dogs get front slots — the most eager walk *ahead* of the
 * walker — loyal dogs stay close, lazy ones drift to the back.
 *
 * Movement: the slot is a point on the walker's breadcrumb trail, so the
 * pack bends around corners. Dogs steer toward it, keep an elliptical
 * personal space (resolved hard if they overlap), and the leash holds them.
 *
 * Personality: a few 0..1 traits drive what interrupts the walk — sniffing
 * trees, chasing pigeons, sitting down, greeting packmates. A distracted dog
 * strains its leash, and that tension tugs the walker: one dog barely
 * matters, twenty dogs is controlled chaos.
 */

export type DogBehavior = 'follow' | 'sniff' | 'look' | 'interest' | 'stop' | 'chase' | 'greet';
export type DogAnim = 'stand' | 'walk' | 'sniff' | 'jump';
export type EmoteKind = 'alert' | 'question' | 'heart' | 'sleep' | 'sniff';

export interface DogState {
  id: number;
  breed: BreedId;
  collar: number;
  personality: Personality;
  pos: Vec;
  vel: Vec;
  faceLeft: boolean;
  /** Formation: distance along the trail (negative = ahead of the walker) and sideways offset. */
  followDist: number;
  lateral: number;
  leash: number;
  /** Idle ring slot when the walker stands still. */
  idleAngle: number;
  idleRadius: number;
  /** Per-dog random seed for stable jitter. */
  seed: number;
  behavior: DogBehavior;
  behaviorT: number;
  thinkT: number;
  /** Where an `interest` / `chase` / `greet` behaviour is heading. */
  goal: Vec | null;
  /** Dog being greeted, if any. */
  buddy: number | null;
  /** Flock being chased, if any. */
  flock: number | null;
  hopT: number;
  /** Seconds of focus left after a "¡Vamos!" (no new distractions). */
  focusT: number;
  stuckT: number;
  /** Current leash overstretch in pixels (0 when slack). */
  strain: number;
  /** Distance credited as genuine walking. */
  walked: number;
  /** Client this dog belongs to (null for sandbox test dogs). */
  clientId: number | null;
  /** Distance needed to complete the walk (Infinity for test dogs). */
  required: number;
  done: boolean;
  odometer: number;
  anim: DogAnim;
  /** Debug: current steering target. */
  target: Vec;
}

export interface Flock {
  x: number;
  y: number;
  /** Sim time until which the pigeons are away. */
  awayUntil: number;
}

/** Something worth a detour. The carnicería is special. */
export interface Poi extends Vec {
  tag?: 'butcher';
}

export interface DogContext {
  walker: WalkerState;
  trail: Trail;
  grid: CollisionGrid;
  pois: readonly Poi[];
  flocks: Flock[];
  rng: Rng;
  time: number;
  events: GameEvent[];
  /** Leader's speed multiplier (Zapatillas): the pack keeps pace. */
  paceMul?: number;
  /** Walking-credit multiplier at a position (the plaza bonus). */
  walkBonus: (x: number, y: number) => number;
  /** True on the tick the walker starts moving after standing still. */
  justStarted: boolean;
  /** Emote budget, refilled over time (shared across the pack). */
  emoteBudget: { value: number };
}

const D = TUNING.dog;

export function createDog(id: number, breed: BreedId, collar: number, pos: Vec, rng: Rng): DogState {
  return {
    id,
    breed,
    collar,
    personality: rollPersonality(BREEDS[breed].temperament, rng),
    pos: { ...pos },
    vel: { x: 0, y: 0 },
    faceLeft: rng.chance(0.5),
    followDist: D.followBase,
    lateral: 0,
    leash: D.leashMin,
    idleAngle: 0,
    idleRadius: D.idleRadius,
    seed: rng.next(),
    behavior: 'follow',
    behaviorT: 0,
    thinkT: rng.range(D.thinkMin, D.thinkMax),
    goal: null,
    buddy: null,
    flock: null,
    hopT: D.hopTime,
    focusT: 0,
    stuckT: 0,
    strain: 0,
    walked: 0,
    clientId: null,
    required: Infinity,
    done: false,
    odometer: rng.range(0, 10),
    anim: 'jump',
    target: { ...pos },
  };
}

/** Columns per row grow with the pack, so big packs get wider instead of endlessly long. */
export function columnsFor(n: number): number {
  return n <= 2 ? 1 : n <= 6 ? 2 : n <= 14 ? 3 : n <= 28 ? 4 : 5;
}

/**
 * Hand out formation slots. Eager and loyal dogs take the front rows, the
 * very eager lead from in front of the walker, lazy dogs bring up the rear.
 */
export function assignFormation(dogs: DogState[]): void {
  const order = [...dogs].sort((a, b) => frontness(b) - frontness(a));
  const cols = columnsFor(dogs.length);
  let ahead = 0;
  let slot = 0;
  for (const dog of order) {
    const jitter = (dog.seed - 0.5) * 2;
    if (dog.personality.eagerness > 0.75 && ahead < D.maxAhead && dogs.length > 1) {
      // Leaders walk in front, slightly to one side.
      dog.followDist = -D.aheadDistance - jitter * 3;
      dog.lateral = (ahead === 0 ? 1 : -1) * (6 + jitter * 2);
      ahead++;
    } else {
      const row = Math.floor(slot / cols);
      const col = slot % cols;
      const stagger = row % 2 === 1 && cols > 1 ? D.colGap / 2 : 0;
      dog.followDist = D.followBase + row * D.rowGap + Math.abs(jitter) * D.followJitter;
      dog.lateral = (col - (cols - 1) / 2) * D.colGap + stagger - (cols > 1 ? D.colGap / 4 : 0) + jitter * 2;
      slot++;
    }
    dog.leash = Math.max(D.leashMin, Math.hypot(dog.followDist, dog.lateral) + D.leashSlack);
  }
  // Idle ring: spread evenly around the walker (golden angle), outer rings for more dogs.
  dogs.forEach((dog, i) => {
    dog.idleAngle = i * 2.39996 + dog.seed;
    dog.idleRadius = D.idleRadius + Math.sqrt(i) * D.idleRadiusPerRank;
  });
}

function frontness(d: DogState): number {
  const p = d.personality;
  return p.eagerness * 0.6 + p.loyalty * 0.4 - p.laziness * 0.5;
}

export function stepDogs(dogs: DogState[], ctx: DogContext, dt: number): void {
  ctx.emoteBudget.value = Math.min(2, ctx.emoteBudget.value + D.emoteRate * dt);
  const herders = dogs.filter((d) => BREEDS[d.breed].herder);
  for (const dog of dogs) stepDog(dog, dogs, herders, ctx, dt);
  resolveOverlaps(dogs, ctx.grid);
}

/** Total leash pull on the walker this tick (world px/s), capped so the player stays in control. */
export function leashTug(dogs: readonly DogState[], walker: WalkerState): Vec {
  const T = TUNING.tug;
  let x = 0;
  let y = 0;
  for (const d of dogs) {
    if (d.strain <= 0) continue;
    const dx = d.pos.x - walker.pos.x;
    const dy = d.pos.y - walker.pos.y;
    const l = Math.hypot(dx, dy) || 1;
    const k = T[d.behavior === 'look' ? 'follow' : d.behavior] * Math.min(d.strain, 10) * T.perPixel;
    x += (dx / l) * k;
    y += (dy / l) * k;
  }
  const max = TUNING.walker.speed * T.maxFraction;
  const m = Math.hypot(x, y);
  return m > max ? { x: (x / m) * max, y: (y / m) * max } : { x, y };
}

function stepDog(dog: DogState, dogs: DogState[], herders: DogState[], ctx: DogContext, dt: number): void {
  const { walker: w, grid, rng } = ctx;
  const stats = BREEDS[dog.breed];
  const walkerMoving = w.stillTime < D.idleDelay;
  const herded = herders.some((h) => h !== dog && dist2(h.pos, dog.pos) < D.herderRadius ** 2);

  dog.hopT = Math.max(0, dog.hopT - dt);
  dog.focusT = Math.max(0, dog.focusT - dt);
  if (ctx.justStarted && rng.chance(0.15 + dog.personality.eagerness * 0.3)) hop(dog, ctx);

  // --- decide what to do -------------------------------------------------
  dog.thinkT -= dt;
  if (dog.thinkT <= 0) think(dog, dogs, ctx, walkerMoving, herded);
  if (dog.behavior !== 'follow') {
    dog.behaviorT -= dt;
    if (dog.behaviorT <= 0) endBehavior(dog);
  }
  if (dog.behavior === 'chase' && dog.flock !== null && ctx.time < ctx.flocks[dog.flock]!.awayUntil) {
    // The pigeons got away. Stand there, baffled.
    endBehavior(dog);
    setBehavior(dog, 'look', 0.8);
  }

  const toWalker = Math.hypot(w.pos.x - dog.pos.x, w.pos.y - dog.pos.y);
  // A distracted dog eventually gives in when the leash stays taut.
  const giveUp = 1.05 + dog.personality.laziness * 0.25 + (dog.behavior === 'chase' ? 0.15 : 0);
  if (dog.behavior !== 'follow' && dog.behavior !== 'chase' && toWalker > dog.leash * giveUp) {
    if (dog.behavior === 'sniff' || dog.behavior === 'stop') {
      hop(dog, ctx);
      ctx.events.push({ type: 'yank', dog: dog.id, x: dog.pos.x, y: dog.pos.y });
    }
    endBehavior(dog);
  }

  // --- where to go -------------------------------------------------------
  let target: Vec;
  let speedBoost = 1;
  switch (dog.behavior) {
    case 'sniff':
    case 'look':
    case 'stop':
      target = dog.pos;
      break;
    case 'chase':
      target = dog.goal ?? dog.pos;
      speedBoost = 1.5;
      break;
    case 'greet': {
      const buddy = dogs.find((d) => d.id === dog.buddy);
      if (!buddy) {
        endBehavior(dog);
        target = dog.pos;
        break;
      }
      // Nose to tail.
      target = { x: buddy.pos.x + (buddy.faceLeft ? 6 : -6), y: buddy.pos.y };
      if (dist2(target, dog.pos) < 9) {
        setBehavior(dog, 'sniff', rng.range(0.8, 1.4));
        dog.faceLeft = buddy.pos.x < dog.pos.x;
      }
      break;
    }
    case 'interest':
      target = dog.goal ?? dog.pos;
      if (dist2(target, dog.pos) < 16) {
        setBehavior(dog, 'sniff', rng.range(0.8, 1.6) + dog.personality.curiosity);
        dog.goal = null;
      }
      break;
    default:
      target = walkerMoving ? slotTarget(dog, ctx) : idleTarget(dog, ctx);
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
  const lazy = 1 - dog.personality.laziness * 0.15;
  const maxSpeed =
    D.speed * (ctx.paceMul ?? 1) * stats.speedMul * lazy * speedBoost * (td > D.catchUpDistance ? D.catchUp : 1);
  const want = td < 0.75 ? 0 : Math.min(maxSpeed, td * 6);
  let desX = td > 0 ? (tx / td) * want : 0;
  let desY = td > 0 ? (ty / td) * want : 0;

  // Elliptical personal space within the pack and around the walker's feet.
  for (const other of dogs) {
    if (other === dog) continue;
    const ox = dog.pos.x - other.pos.x;
    const oy = dog.pos.y - other.pos.y;
    const nx = ox / D.spaceX;
    const ny = oy / D.spaceY;
    const nd = Math.hypot(nx, ny);
    if (nd >= 1) continue;
    const push = (1 - nd) * D.separationStrength;
    if (nd < 0.01) {
      const a = dog.id * 2.39996;
      desX += Math.cos(a) * push;
      desY += Math.sin(a) * push;
    } else {
      desX += (nx / nd) * push;
      desY += (ny / nd) * push;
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
  // How far it was overstretched is the strain the walker feels.
  const lx = w.pos.x - dog.pos.x;
  const ly = w.pos.y - dog.pos.y;
  const ld = Math.hypot(lx, ly);
  dog.strain = Math.max(0, ld - dog.leash);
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
  if (w.stepDist > 0 && after <= dog.leash + 2) {
    dog.walked += Math.min(moved, w.stepDist * 1.25) * ctx.walkBonus(dog.pos.x, dog.pos.y);
    if (!dog.done && dog.walked >= dog.required) {
      dog.done = true;
      ctx.events.push({ type: 'walkDone', dog: dog.id, x: dog.pos.x, y: dog.pos.y });
    }
  }

  if (Math.abs(mx) > 0.08) dog.faceLeft = mx < 0;
  const speed = moved / dt;
  dog.anim = dog.hopT > 0 ? 'jump' : speed > 7 ? 'walk' : dog.behavior === 'sniff' ? 'sniff' : 'stand';
}

/** Personality decides what (if anything) interrupts the walk. */
function think(dog: DogState, dogs: DogState[], ctx: DogContext, walkerMoving: boolean, herded: boolean): void {
  const { rng } = ctx;
  const p = dog.personality;
  dog.thinkT = rng.range(D.thinkMin, D.thinkMax);
  if (dog.behavior !== 'follow' || dog.focusT > 0) return;
  // Loyal dogs ignore most temptations; a herder nearby calms everyone down.
  const focus = (1.25 - p.loyalty) * (herded ? 0.5 : 1);

  // Pigeons beat everything.
  if (p.prey > 0.3) {
    const flock = nearestFlock(dog, ctx);
    if (flock !== null && rng.chance(p.prey * 0.8)) {
      const f = ctx.flocks[flock]!;
      dog.goal = { x: f.x, y: f.y };
      dog.flock = flock;
      setBehavior(dog, 'chase', 2.5);
      emote(dog, 'alert', ctx, true);
      return;
    }
  }

  if (walkerMoving) {
    let r = rng.next();
    if ((r -= p.laziness * 0.16) < 0) {
      setBehavior(dog, 'stop', rng.range(1, 1.6) + p.laziness * 1.6);
      emote(dog, 'sleep', ctx);
      return;
    }
    if ((r -= p.curiosity * 0.22 * focus) < 0) {
      const poi = nearestPoi(dog, ctx, D.interestRadius * (0.6 + p.curiosity));
      if (poi) {
        dog.goal = { x: poi.x, y: poi.y };
        setBehavior(dog, 'interest', poi.tag === 'butcher' ? 3.2 : 2.4);
        if (poi.tag === 'butcher') ctx.events.push({ type: 'butcherStare', dog: dog.id, x: dog.pos.x, y: dog.pos.y });
        else if (p.curiosity > 0.7) emote(dog, 'sniff', ctx);
      } else {
        setBehavior(dog, 'sniff', rng.range(0.4, 0.9));
      }
      return;
    }
    if ((r -= p.sociability * 0.06 * focus) < 0) {
      if (startGreet(dog, dogs, ctx)) return;
    }
    if ((r -= 0.05 * focus) < 0) {
      dog.faceLeft = !dog.faceLeft;
      setBehavior(dog, 'look', rng.range(0.3, 0.6));
      if (rng.chance(0.3)) emote(dog, 'question', ctx);
    }
    return;
  }

  // Walker standing still: mill around, sniff, greet, look about.
  if (rng.chance(0.35)) dog.idleAngle += rng.range(-0.6, 0.6);
  let r = rng.next();
  if ((r -= p.curiosity * 0.3) < 0) return setBehavior(dog, 'sniff', rng.range(0.8, 2));
  if ((r -= p.sociability * 0.15) < 0 && startGreet(dog, dogs, ctx)) return;
  if ((r -= p.laziness * 0.2) < 0) {
    setBehavior(dog, 'stop', rng.range(2, 4));
    emote(dog, 'sleep', ctx);
    return;
  }
  if ((r -= 0.12) < 0) {
    dog.faceLeft = !dog.faceLeft;
    return setBehavior(dog, 'look', rng.range(0.6, 1.2));
  }
  if ((r -= p.loyalty * 0.06) < 0) {
    hop(dog, ctx);
    emote(dog, 'heart', ctx);
  }
}

/** "¡Vamos!": everyone drops what they're doing and falls in. Returns how many were distracted. */
export function callPack(dogs: DogState[], ctx: Pick<DogContext, 'events' | 'rng'>, focus: number): number {
  let distracted = 0;
  for (const dog of dogs) {
    if (dog.behavior !== 'follow') distracted++;
    endBehavior(dog);
    dog.focusT = focus * (0.8 + ctx.rng.next() * 0.4);
    if (dog.hopT <= 0) {
      dog.hopT = D.hopTime;
      ctx.events.push({ type: 'hop', dog: dog.id, x: dog.pos.x, y: dog.pos.y });
    }
  }
  return distracted;
}

function startGreet(dog: DogState, dogs: DogState[], ctx: DogContext): boolean {
  let best: DogState | null = null;
  let bestD = 26 ** 2;
  for (const o of dogs) {
    if (o === dog || o.behavior === 'chase') continue;
    const d = dist2(o.pos, dog.pos);
    if (d < bestD) {
      best = o;
      bestD = d;
    }
  }
  if (!best) return false;
  dog.buddy = best.id;
  setBehavior(dog, 'greet', 2);
  emote(dog, 'heart', ctx);
  return true;
}

function setBehavior(dog: DogState, b: DogBehavior, t: number): void {
  dog.behavior = b;
  dog.behaviorT = t;
}

function endBehavior(dog: DogState): void {
  dog.behavior = 'follow';
  dog.behaviorT = 0;
  dog.goal = null;
  dog.buddy = null;
  dog.flock = null;
}

function hop(dog: DogState, ctx: DogContext): void {
  if (dog.hopT > 0) return;
  dog.hopT = D.hopTime;
  ctx.events.push({ type: 'hop', dog: dog.id, x: dog.pos.x, y: dog.pos.y });
}

/** Emotes are rationed across the pack so twenty dogs don't become a wall of icons. */
function emote(dog: DogState, kind: EmoteKind, ctx: DogContext, force = false): void {
  if (!force && ctx.emoteBudget.value < 1) return;
  ctx.emoteBudget.value = Math.max(0, ctx.emoteBudget.value - 1);
  ctx.events.push({ type: 'emote', dog: dog.id, kind, x: dog.pos.x, y: dog.pos.y });
}

/** The dog's formation slot: a point on the trail (or ahead of the walker), offset sideways. */
function slotTarget(dog: DogState, ctx: DogContext): Vec {
  const { walker: w, trail, grid, time } = ctx;
  let base: Vec;
  let dir: Vec;
  if (dog.followDist < 0) {
    const sp = Math.hypot(w.vel.x, w.vel.y);
    if (sp < 5) return trail.sampleBack(w.pos, 10).p;
    dir = { x: w.vel.x / sp, y: w.vel.y / sp };
    base = { x: w.pos.x - dir.x * dog.followDist, y: w.pos.y - dir.y * dog.followDist };
    if (grid.boxBlocked(base.x, base.y, D.radius) || !grid.clearLine(w.pos, base)) return trail.sampleBack(w.pos, 10).p;
  } else {
    const s = trail.sampleBack(w.pos, dog.followDist);
    base = s.p;
    dir = s.dir;
  }
  const sway = Math.sin(time * 0.9 + dog.seed * 40) * 2;
  const lat = dog.lateral + sway;
  for (const f of [1, 0.6, 0.25]) {
    const c = { x: base.x - dir.y * lat * f, y: base.y + dir.x * lat * f };
    if (!grid.boxBlocked(c.x, c.y, D.radius) && grid.clearLine(base, c)) return c;
  }
  return base;
}

/** Idle slot on a ring around the walker, kept out of the spot right in front so the walker stays visible. */
function idleTarget(dog: DogState, ctx: DogContext): Vec {
  const { walker: w, grid } = ctx;
  const front = Math.PI / 2;
  const cone = 0.7;
  const t = (((dog.idleAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
  const a = front + cone + t * (Math.PI * 2 - cone * 2);
  const radius = dog.idleRadius * (1.15 - dog.personality.loyalty * 0.35);
  for (const f of [1, 0.7, 0.45]) {
    const r = radius * f;
    const c = { x: w.pos.x + Math.cos(a) * r, y: w.pos.y + Math.sin(a) * r * 0.7 };
    if (!grid.boxBlocked(c.x, c.y, D.radius) && grid.clearLine(w.pos, c)) return c;
  }
  return { x: w.pos.x, y: w.pos.y };
}

function visibleTrailPoint(dog: DogState, ctx: DogContext): Vec | null {
  const { walker: w, trail, grid } = ctx;
  const from = Math.max(0, dog.followDist);
  // Prefer points nearer the walker first, then further back along the trail.
  for (let k = from; k >= 0; k -= 8) {
    const p = trail.sampleBack(w.pos, k).p;
    if (grid.clearLine(dog.pos, p)) return p;
  }
  const max = Math.min(trail.length, from + 240);
  for (let k = from + 8; k <= max; k += 8) {
    const p = trail.sampleBack(w.pos, k).p;
    if (grid.clearLine(dog.pos, p)) return p;
  }
  return null;
}

function nearestPoi(dog: DogState, ctx: DogContext, radius: number): Poi | null {
  let best: Poi | null = null;
  let bestD = radius ** 2;
  const reach = (dog.leash * 1.1) ** 2;
  for (const p of ctx.pois) {
    const d = dist2(p, dog.pos);
    if (d < bestD && dist2(p, ctx.walker.pos) < reach && ctx.grid.clearLine(dog.pos, p)) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

function nearestFlock(dog: DogState, ctx: DogContext): number | null {
  let best: number | null = null;
  let bestD = (D.chaseRadius * (0.6 + dog.personality.prey * 0.6)) ** 2;
  ctx.flocks.forEach((f, i) => {
    if (ctx.time < f.awayUntil) return;
    const d = dist2(f, dog.pos);
    if (d < bestD && ctx.grid.clearLine(dog.pos, f)) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/** Push apart dogs that still overlap after steering, so each stays readable. */
function resolveOverlaps(dogs: DogState[], grid: CollisionGrid): void {
  const min = D.hardSpace;
  for (let i = 0; i < dogs.length; i++) {
    const a = dogs[i]!;
    for (let j = i + 1; j < dogs.length; j++) {
      const b = dogs[j]!;
      const nx = (a.pos.x - b.pos.x) / D.spaceX;
      const ny = (a.pos.y - b.pos.y) / D.spaceY;
      const nd = Math.hypot(nx, ny);
      if (nd >= min) continue;
      const ux = nd > 0.001 ? nx / nd : Math.cos(a.id * 2.39996);
      const uy = nd > 0.001 ? ny / nd : Math.sin(a.id * 2.39996);
      const half = ((min - nd) / 2) * 0.5;
      grid.move(a.pos, ux * half * D.spaceX, uy * half * D.spaceY, D.radius);
      grid.move(b.pos, -ux * half * D.spaceX, -uy * half * D.spaceY, D.radius);
    }
  }
}

function rescue(dog: DogState, ctx: DogContext): void {
  const { walker: w, trail, grid } = ctx;
  const p = trail.sampleBack(w.pos, Math.min(Math.max(dog.followDist, 8), 16)).p;
  const spot = !grid.boxBlocked(p.x, p.y, D.radius) ? p : w.pos;
  ctx.events.push({ type: 'rescue', dog: dog.id, x: dog.pos.x, y: dog.pos.y });
  dog.pos.x = spot.x;
  dog.pos.y = spot.y;
  dog.vel.x = 0;
  dog.vel.y = 0;
  dog.stuckT = 0;
  dog.strain = 0;
  endBehavior(dog);
  hop(dog, ctx);
}

function dist2(a: Vec, b: Vec): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}
