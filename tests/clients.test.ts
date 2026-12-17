import { describe, expect, it } from 'vitest';
import { ECONOMY } from '../src/config/economy';
import { TUNING } from '../src/config/tuning';
import { incomePerMinute } from '../src/sim/clients';
import type { Vec } from '../src/sim/vec';
import { SimWorld } from '../src/sim/world';
import { TILE } from '../src/world/types';
import { WORLD as VILLA_DEL_PARQUE } from '../src/world/map';

const DT = TUNING.sim.dt;

/** Hold the "mouse" on `target` until reached or `until` is true. Returns seconds spent. */
function walkTo(sim: SimWorld, target: Vec, until?: () => boolean, maxSeconds = 30): number {
  let t = 0;
  while (t < maxSeconds) {
    sim.step(DT, { target, dir: null });
    t += DT;
    if (until?.()) break;
    if (!until && Math.hypot(sim.walker.pos.x - target.x, sim.walker.pos.y - target.y) < 3) break;
  }
  return t;
}

/** A simple player: fetch the nearest dog, pace the sidewalk until it's done, bring it home. */
function playOneWalk(sim: SimWorld): number {
  let t = 0;
  const client = sim.clients.find((c) => c.status === 'available')!;
  t += walkTo(sim, client.door, () => client.status === 'walking');
  const dog = sim.dogs.find((d) => d.clientId === client.id)!;
  const a = { x: 5 * TILE, y: client.door.y + 8 };
  const b = { x: 20.5 * TILE, y: client.door.y + 8 };
  let leg = Math.abs(sim.walker.pos.x - a.x) > Math.abs(sim.walker.pos.x - b.x) ? a : b;
  while (!dog.done && t < 120) {
    t += walkTo(sim, leg, () => dog.done || Math.hypot(sim.walker.pos.x - leg.x, sim.walker.pos.y - leg.y) < 3);
    leg = leg === a ? b : a;
  }
  const money = sim.business.money;
  t += walkTo(sim, client.door, () => sim.business.money > money);
  return t;
}

describe('clients and the core loop', () => {
  it('starts with one available client, capacity 1 and no money', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 1);
    expect(sim.clients.length).toBeGreaterThanOrEqual(12);
    expect(sim.clients.filter((c) => c.status === 'available')).toHaveLength(1);
    expect(sim.business.capacity).toBe(1);
    expect(sim.business.money).toBe(0);
  });

  it('first walk earns the first reward in roughly 10–15 seconds', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 1);
    const seconds = playOneWalk(sim);
    expect(sim.business.money).toBeGreaterThanOrEqual(ECONOMY.baseReward);
    expect(sim.business.totalWalks).toBe(1);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(17);
  });

  it('pays only once per walk, then the client rests and a new client joins', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 2);
    playOneWalk(sim);
    const money = sim.business.money;
    const first = sim.clients[0]!;
    expect(first.status).toBe('cooldown');
    // Hanging around the door must not pay again.
    for (let i = 0; i < 60 * 3; i++) sim.step(DT, { target: first.door, dir: null });
    expect(sim.business.money).toBe(money);
    expect(sim.clients.filter((c) => c.status === 'available').length).toBeGreaterThanOrEqual(1);
  });

  it('respects capacity and never hands out the same dog twice', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 3);
    for (const c of sim.clients) c.status = 'available';
    const visitAll = () => {
      for (const c of sim.clients) {
        sim.placeWalker({ x: c.door.x, y: c.door.y + 6 });
        for (let i = 0; i < 10; i++) sim.step(DT, { target: null, dir: null });
      }
    };
    visitAll();
    expect(sim.dogs.length).toBe(1);
    sim.business.capacity = 5;
    visitAll();
    expect(sim.dogs.length).toBe(5);
    const ids = sim.dogs.map((d) => d.clientId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(sim.clients.filter((c) => c.status === 'walking')).toHaveLength(5);
  });

  it('does not return an unfinished dog', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 4);
    const c = sim.clients[0]!;
    walkTo(sim, c.door, () => c.status === 'walking');
    for (let i = 0; i < 60 * 4; i++) sim.step(DT, { target: c.door, dir: null });
    expect(sim.dogs).toHaveLength(1);
    expect(sim.business.money).toBe(0);
  });

  it('reports income per minute over a sliding window', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 5);
    sim.business.ledger.push({ t: 0, amount: 10, auto: false, src: 'hand' }, { t: 30, amount: 20, auto: true, src: 'ground' });
    expect(incomePerMinute(sim.business, 40, 'auto')).toBe(20);
    expect(incomePerMinute(sim.business, 40)).toBe(30);
    expect(incomePerMinute(sim.business, 75)).toBe(20);
  });

  it('sandbox test dogs do not use client capacity', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 6);
    for (let i = 0; i < 5; i++) sim.addDog();
    const c = sim.clients.find((cl) => cl.status === 'available')!;
    walkTo(sim, c.door, () => c.status === 'walking');
    expect(c.status).toBe('walking');
    expect(sim.clientDogs()).toBe(1);
  });

  it('reports walkDone exactly once per walk', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 7);
    let done = 0;
    const c = sim.clients.find((cl) => cl.status === 'available')!;
    walkTo(sim, c.door, () => c.status === 'walking');
    const dog = sim.dogs[0]!;
    const a = { x: 5 * TILE, y: c.door.y + 8 };
    const b = { x: 20.5 * TILE, y: c.door.y + 8 };
    for (let lap = 0; lap < 6; lap++) {
      walkTo(sim, lap % 2 ? a : b);
      done += sim.events.filter((e) => e.type === 'walkDone').length;
      sim.events.length = 0;
    }
    expect(dog.done).toBe(true);
    expect(done).toBe(1);
  });

  it('walking in the plaza counts extra', () => {
    const walkIn = (y: number) => {
      const sim = new SimWorld(VILLA_DEL_PARQUE, 8);
      sim.business.capacity = 0;
      const dog = sim.addDog('golden');
      sim.placeWalker({ x: 29 * TILE, y });
      for (let i = 0; i < 30; i++) sim.step(DT, { target: null, dir: null });
      dog.walked = 0;
      const start = sim.walker.odometer;
      walkTo(sim, { x: 42 * TILE, y });
      return dog.walked / (sim.walker.odometer - start);
    };
    const plaza = walkIn(21.5 * TILE); // the brick-dust path across the plaza
    const street = walkIn(16.8 * TILE); // the vereda just north of it
    expect(plaza).toBeGreaterThan(street * 1.2);
  });
});
