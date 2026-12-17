import { describe, expect, it } from 'vitest';
import { TUNING } from '../src/config/tuning';
import { assignFormation, createDog, type DogState } from '../src/sim/dogs';
import type { Personality } from '../src/sim/personality';
import { Rng } from '../src/sim/rng';
import type { Vec } from '../src/sim/vec';
import { SimWorld } from '../src/sim/world';
import { TILE } from '../src/world/types';
import { WORLD as VILLA_DEL_PARQUE } from '../src/world/map';

const DT = TUNING.sim.dt;
const t = (x: number, y: number): Vec => ({ x: x * TILE, y: y * TILE });
const calm: Personality = { curiosity: 0, eagerness: 0.3, loyalty: 0.5, prey: 0, laziness: 0, sociability: 0 };

function dogWith(id: number, p: Partial<Personality>): DogState {
  const d = createDog(id, 'mestizo', 0, { x: 0, y: 0 }, new Rng(id));
  d.personality = { ...calm, ...p };
  return d;
}

/** Walk straight along the north sidewalk of block A for `seconds`; returns walker pace as a fraction. */
function pace(sim: SimWorld, seconds: number): number {
  const start = { ...sim.walker.pos };
  for (let i = 0; i < seconds * 60; i++) sim.step(DT, { target: t(21.5, 3.8), dir: null });
  return Math.hypot(sim.walker.pos.x - start.x, sim.walker.pos.y - start.y) / (seconds * TUNING.walker.speed);
}

describe('personalities', () => {
  it('puts eager dogs in front of the walker and lazy dogs at the back', () => {
    const pack = [
      dogWith(1, {}),
      dogWith(2, { eagerness: 0.95 }),
      dogWith(3, { laziness: 1, eagerness: 0 }),
      dogWith(4, { loyalty: 1 }),
      dogWith(5, {}),
    ];
    assignFormation(pack);
    const [, leader, lazy, velcro] = pack;
    expect(leader!.followDist).toBeLessThan(0);
    expect(Math.max(...pack.map((d) => d.followDist))).toBe(lazy!.followDist);
    expect(velcro!.followDist).toBeLessThan(lazy!.followDist);
  });

  it('a pigeon hunter goes after the plaza pigeons and scares them off', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 4);
    const flock = sim.flocks[0]!;
    sim.placeWalker({ x: flock.x - 48, y: flock.y });
    const dog = sim.addDog('border');
    dog.personality = { ...calm, prey: 1 };
    let alerted = false;
    for (let i = 0; i < 60 * 10 && flock.awayUntil === 0; i++) {
      sim.step(DT, { target: null, dir: null });
      if (sim.events.some((e) => e.type === 'emote' && e.kind === 'alert')) alerted = true;
      sim.events.length = 0;
    }
    expect(alerted).toBe(true);
    expect(flock.awayUntil).toBeGreaterThan(0);
  });

  it('distractions tug the walker, but the walker always stays in control', () => {
    const solo = new SimWorld(VILLA_DEL_PARQUE, 6);
    solo.placeWalker(t(4, 3.8));
    solo.addDog('golden');
    const pack = new SimWorld(VILLA_DEL_PARQUE, 6);
    pack.placeWalker(t(4, 3.8));
    for (let i = 0; i < 20; i++) pack.addDog();
    const soloPace = pace(solo, 4);
    const packPace = pace(pack, 4);
    expect(soloPace).toBeGreaterThan(0.85);
    expect(packPace).toBeLessThan(soloPace);
    expect(packPace).toBeGreaterThan(0.5);
  });

  it('"¡Vamos!" snaps every distracted dog back, with a cooldown', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 8);
    for (let i = 0; i < 10; i++) sim.addDog();
    for (const d of sim.dogs) {
      d.behavior = 'sniff';
      d.behaviorT = 5;
    }
    expect(sim.call()).toBe(true);
    expect(sim.dogs.every((d) => d.behavior === 'follow' && d.focusT > 0)).toBe(true);
    expect(sim.call()).toBe(false);
    for (let i = 0; i < 60 * TUNING.call.cooldown + 1; i++) sim.step(DT, { target: null, dir: null });
    expect(sim.call()).toBe(true);
  });

  it('keeps a pack of 10 readable: dogs almost never overlap', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 12);
    for (let i = 0; i < 10; i++) sim.addDog();
    let overlaps = 0;
    let ticks = 0;
    for (const wp of [t(21.5, 11.8), t(21.5, 3.8), t(3.8, 3.8)]) {
      for (let i = 0; i < 60 * 20; i++) {
        sim.step(DT, { target: wp, dir: null });
        ticks++;
        for (let a = 0; a < sim.dogs.length; a++)
          for (let b = a + 1; b < sim.dogs.length; b++) {
            const p = sim.dogs[a]!.pos;
            const q = sim.dogs[b]!.pos;
            if (Math.hypot((p.x - q.x) / TUNING.dog.spaceX, (p.y - q.y) / TUNING.dog.spaceY) < 0.5) overlaps++;
          }
        if (Math.hypot(sim.walker.pos.x - wp.x, sim.walker.pos.y - wp.y) < 4) break;
      }
    }
    expect(overlaps / ticks).toBeLessThan(0.1);
  });
});
