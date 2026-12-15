import { describe, expect, it } from 'vitest';
import { TUNING } from '../src/config/tuning';
import type { Vec } from '../src/sim/vec';
import { SimWorld } from '../src/sim/world';
import { TILE } from '../src/world/types';
import { VILLA_DEL_PARQUE } from '../src/world/villaDelParque';

const DT = TUNING.sim.dt;

/** Walk the walker through waypoints (as if holding the mouse on each). */
function walkRoute(sim: SimWorld, route: Vec[], onTick?: () => void): void {
  for (const wp of route) {
    for (let i = 0; i < 60 * 20; i++) {
      sim.step(DT, { target: wp, dir: null });
      onTick?.();
      if (Math.hypot(sim.walker.pos.x - wp.x, sim.walker.pos.y - wp.y) < 4) break;
    }
  }
}

const t = (x: number, y: number): Vec => ({ x: x * TILE, y: y * TILE });
// Around block A on its sidewalks.
const AROUND_BLOCK = [t(21.5, 11.8), t(21.5, 3.8), t(3.8, 3.8), t(3.8, 11.8), t(12, 11.8)];

describe('dog following', () => {
  it('keeps 20 dogs out of buildings, on the leash and spread out while walking around a block', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 3);
    for (let i = 0; i < 20; i++) sim.addDog();
    let violations = 0;
    walkRoute(sim, AROUND_BLOCK, () => {
      for (const d of sim.dogs) if (sim.grid.boxBlocked(d.pos.x, d.pos.y, TUNING.dog.radius)) violations++;
    });
    // Let the pack settle.
    for (let i = 0; i < 120; i++) sim.step(DT, { target: null, dir: null });

    expect(violations).toBe(0);
    for (const d of sim.dogs) {
      const dist = Math.hypot(d.pos.x - sim.walker.pos.x, d.pos.y - sim.walker.pos.y);
      expect(dist).toBeLessThanOrEqual(d.leash + 6);
    }
    // No two dogs stacked on the same spot.
    let stacked = 0;
    for (let i = 0; i < sim.dogs.length; i++)
      for (let j = i + 1; j < sim.dogs.length; j++) {
        const a = sim.dogs[i]!.pos;
        const b = sim.dogs[j]!.pos;
        if (Math.hypot(a.x - b.x, a.y - b.y) < 2) stacked++;
      }
    expect(stacked).toBeLessThanOrEqual(2);
  });

  it('credits walking distance only when the walker actually travels', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 5);
    sim.addDog('firulais');
    for (let i = 0; i < 60 * 5; i++) sim.step(DT, { target: null, dir: null });
    expect(sim.dogs[0]!.walked).toBe(0);

    const start = { ...sim.walker.pos };
    walkRoute(sim, [t(20, 11.8)]);
    const travelled = Math.hypot(sim.walker.pos.x - start.x, sim.walker.pos.y - start.y);
    const walked = sim.dogs[0]!.walked;
    expect(walked).toBeGreaterThan(travelled * 0.6);
    expect(walked).toBeLessThanOrEqual(sim.walker.odometer * 1.25 + 1);
  });

  it('rescues a dog that ends up on the wrong side of a building', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 9);
    const dog = sim.addDog('rocco', t(12, 3.8)); // north side of block A; walker is south
    for (let i = 0; i < 60 * 4; i++) sim.step(DT, { target: null, dir: null });
    const d = Math.hypot(dog.pos.x - sim.walker.pos.x, dog.pos.y - sim.walker.pos.y);
    expect(d).toBeLessThanOrEqual(dog.leash + 6);
    expect(sim.grid.boxBlocked(dog.pos.x, dog.pos.y, TUNING.dog.radius)).toBe(false);
  });

  it('is deterministic for a given seed', () => {
    const run = () => {
      const sim = new SimWorld(VILLA_DEL_PARQUE, 11);
      for (let i = 0; i < 8; i++) sim.addDog();
      walkRoute(sim, AROUND_BLOCK.slice(0, 2));
      return sim.dogs.map((d) => [Math.round(d.pos.x * 100), Math.round(d.pos.y * 100)]);
    };
    expect(run()).toEqual(run());
  });
});
