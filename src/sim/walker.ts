import { TUNING } from '../config/tuning';
import type { CollisionGrid } from './grid';
import type { Vec } from './vec';

export type Facing = 'down' | 'up' | 'side';

export interface WalkerState {
  pos: Vec;
  vel: Vec;
  facing: Facing;
  faceLeft: boolean;
  /** Seconds since the walker last moved meaningfully. */
  stillTime: number;
  /** Distance moved during the last tick (after collisions). */
  stepDist: number;
  /** Total distance walked; drives the walk animation. */
  odometer: number;
}

/** Either a world-space point to walk toward (mouse / touch) or a direction (keyboard). */
export interface MoveInput {
  target: Vec | null;
  dir: Vec | null;
}

export const NO_INPUT: MoveInput = { target: null, dir: null };

export function createWalker(x: number, y: number): WalkerState {
  return { pos: { x, y }, vel: { x: 0, y: 0 }, facing: 'down', faceLeft: false, stillTime: 0, stepDist: 0, odometer: 0 };
}

/**
 * `tug` is the leash tension from the pack (px/s). It bends and slows the
 * walker's path; while standing still the walker only half-gives in.
 */
export function stepWalker(
  w: WalkerState,
  input: MoveInput,
  grid: CollisionGrid,
  dt: number,
  speedMul = 1,
  tug: Vec = { x: 0, y: 0 },
): void {
  const T = TUNING.walker;
  const speed = T.speed * speedMul;
  let dx = 0;
  let dy = 0;
  if (input.dir && (input.dir.x !== 0 || input.dir.y !== 0)) {
    const l = Math.hypot(input.dir.x, input.dir.y);
    dx = (input.dir.x / l) * speed;
    dy = (input.dir.y / l) * speed;
  } else if (input.target) {
    const tx = input.target.x - w.pos.x;
    const ty = input.target.y - w.pos.y;
    const d = Math.hypot(tx, ty);
    if (d > T.arriveRadius) {
      const s = speed * Math.min(1, d / T.slowRadius);
      dx = (tx / d) * s;
      dy = (ty / d) * s;
    }
  }

  const steering = dx !== 0 || dy !== 0;
  const give = steering ? 1 : 0.5;
  dx += tug.x * give;
  dy += tug.y * give;
  if (!steering && Math.hypot(dx, dy) < 6) {
    dx = 0;
    dy = 0;
  }

  // Accelerate toward the desired velocity (snappy, but not instant).
  const wantsMove = dx !== 0 || dy !== 0;
  const maxDelta = (wantsMove ? T.accel : T.decel) * dt;
  const ex = dx - w.vel.x;
  const ey = dy - w.vel.y;
  const el = Math.hypot(ex, ey);
  if (el <= maxDelta) {
    w.vel.x = dx;
    w.vel.y = dy;
  } else {
    w.vel.x += (ex / el) * maxDelta;
    w.vel.y += (ey / el) * maxDelta;
  }

  const ox = w.pos.x;
  const oy = w.pos.y;
  grid.move(w.pos, w.vel.x * dt, w.vel.y * dt, T.radius);
  const mx = w.pos.x - ox;
  const my = w.pos.y - oy;
  w.stepDist = Math.hypot(mx, my);
  // Keep velocity honest when sliding along a wall.
  if (dt > 0) {
    w.vel.x = mx / dt;
    w.vel.y = my / dt;
  }
  w.odometer += w.stepDist;

  if (w.stepDist > 0.05 && steering) {
    w.stillTime = 0;
    if (Math.abs(mx) > Math.abs(my) * 0.8) {
      w.facing = 'side';
      w.faceLeft = mx < 0;
    } else {
      w.facing = my > 0 ? 'down' : 'up';
    }
  } else if (!steering) {
    w.stillTime += dt;
  }
}
