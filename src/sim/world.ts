import { BREED_IDS, COLLAR_COLORS, type BreedId } from '../art/sprites/dogs';
import { BREED_NAMES, DOG_NAME_POOL } from '../config/breeds';
import { TUNING } from '../config/tuning';
import { TILE, type LocationDef } from '../world/types';
import { assignFormation, createDog, stepDogs, type DogEvent, type DogState } from './dogs';
import { CollisionGrid } from './grid';
import { Rng } from './rng';
import { Trail } from './trail';
import type { Vec } from './vec';
import { createWalker, stepWalker, type MoveInput, type WalkerState } from './walker';

/** Everything that moves, independent of rendering. Advanced in fixed steps. */
export class SimWorld {
  readonly grid: CollisionGrid;
  readonly walker: WalkerState;
  readonly trail: Trail;
  readonly dogs: DogState[] = [];
  readonly pois: Vec[];
  readonly rng: Rng;
  /** Events produced since the renderer last drained them. */
  events: DogEvent[] = [];
  time = 0;
  private nextId = 1;
  private wasStill = true;

  constructor(readonly location: LocationDef, seed = 7) {
    this.rng = new Rng(seed);
    this.grid = CollisionGrid.fromGround(location.ground, TILE);
    this.walker = createWalker(location.spawn.x * TILE, location.spawn.y * TILE);
    this.trail = new Trail(TUNING.trail.spacing, TUNING.trail.maxPoints);
    this.trail.reset(this.walker.pos);
    this.pois = location.props
      .filter((p) => p.kind === 'tree' || p.kind === 'jacaranda' || p.kind === 'lamp' || p.kind === 'bench')
      .map((p) => ({ x: p.x * TILE, y: p.y * TILE + 2 }));
  }

  step(dt: number, input: MoveInput): void {
    stepWalker(this.walker, input, this.grid, dt);
    this.trail.record(this.walker.pos);
    const still = this.walker.stillTime >= TUNING.dog.idleDelay;
    const justStarted = this.wasStill && !still;
    this.wasStill = still;
    stepDogs(
      this.dogs,
      {
        walker: this.walker,
        trail: this.trail,
        grid: this.grid,
        pois: this.pois,
        rng: this.rng,
        time: this.time,
        events: this.events,
        justStarted,
      },
      dt,
    );
    this.time += dt;
  }

  addDog(breed?: BreedId, at?: Vec): DogState {
    const b = breed ?? this.rng.pick(BREED_IDS);
    const sameBreed = this.dogs.filter((d) => d.breed === b).length;
    const name = sameBreed === 0 ? BREED_NAMES[b] : this.rng.pick(DOG_NAME_POOL);
    const w = this.walker.pos;
    const spot = at ?? this.freeSpotNear(w);
    const dog = createDog(this.nextId++, b, name, this.dogs.length % COLLAR_COLORS.length, spot, this.rng);
    this.dogs.push(dog);
    assignFormation(this.dogs);
    return dog;
  }

  removeDog(id: number): void {
    const i = this.dogs.findIndex((d) => d.id === id);
    if (i >= 0) this.dogs.splice(i, 1);
    assignFormation(this.dogs);
  }

  clearDogs(): void {
    this.dogs.length = 0;
  }

  /** Teleport the walker (debug) and restart the trail so dogs regroup. */
  placeWalker(p: Vec): void {
    this.walker.pos.x = p.x;
    this.walker.pos.y = p.y;
    this.trail.reset(p);
    for (const d of this.dogs) {
      const s = this.freeSpotNear(p);
      d.pos.x = s.x;
      d.pos.y = s.y;
    }
  }

  private freeSpotNear(p: Vec): Vec {
    for (let i = 0; i < 12; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const r = this.rng.range(6, 18);
      const c = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
      if (!this.grid.boxBlocked(c.x, c.y, TUNING.dog.radius) && this.grid.clearLine(p, c)) return c;
    }
    return { x: p.x, y: p.y };
  }
}

/** Converts variable frame time into a whole number of fixed simulation steps. */
export class FixedStepper {
  private acc = 0;
  constructor(readonly dt = TUNING.sim.dt) {}

  steps(frameSeconds: number, speed = 1): number {
    this.acc += Math.min(frameSeconds, 0.25) * speed;
    let n = Math.floor(this.acc / this.dt);
    const max = TUNING.sim.maxStepsPerFrame;
    if (n > max) {
      n = max;
      this.acc = 0;
    } else {
      this.acc -= n * this.dt;
    }
    return n;
  }
}
