import { describe, expect, it } from 'vitest';
import { STAGE } from '../src/config/stages';
import { signedTowers } from '../src/sim/caps/contratos';
import { parseSave, restore, serialize } from '../src/sim/save';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';
import { earnGoal } from './helpers';

function world() {
  const sim = new SimWorld(WORLD, 1);
  sim.openStage(STAGE.robots);
  sim.openEveryPlace();
  return sim;
}

function reload(sim: SimWorld) {
  const back = new SimWorld(WORLD, 1);
  restore(back, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
  return back;
}

describe('capability clocks and payouts', () => {
  it('pays all four towers from a complete minute of deliveries at the exact close', () => {
    const sim = world();
    const area = 'puertomadero';
    earnGoal(sim, 'microcentro');
    earnGoal(sim, area);
    sim.local.state(area).infra = true;
    sim.business.capCircuits[area] = ['contratos'];
    for (let t = 120.5; t < 180; t++) {
      sim.time = t;
      sim.caps.onWalk(area, 1);
      sim.caps.step();
    }
    const towers = signedTowers(sim.caps, area);
    expect(towers).toHaveLength(4);
    for (const tower of towers) sim.caps.orders.get(area)!.set(tower.block, true);
    for (const s of [sim, reload(sim)]) {
      s.time += 0.5;
      expect(s.caps.clock).toBe(180);
      expect(s.caps.walksPerMin(area)).toBe(60);
      expect(s.caps.walkIncome(area)).toBe(60);
      s.caps.step();
      expect(s.caps.abonos.get(area)).toEqual({ paid: 4, of: 4, amount: 80 });
      s.time += 0.5;
      expect(s.caps.walksPerMin(area)).toBe(59);
    }
  });

  it('keeps simultaneous deliveries and expires only those a full minute old', () => {
    const sim = world();
    sim.time = 0.25;
    sim.caps.onWalk('villa', 1e24);
    sim.caps.onWalk('villa', 5);
    sim.time = 0.75;
    sim.caps.onWalk('villa', 3);
    sim.time = 60;
    expect(sim.caps.walksPerMin('villa')).toBe(3);
    sim.time = 60.25;
    expect(sim.caps.walkIncome('villa')).toBe(3);
    expect(sim.caps.walksPerMin('villa')).toBe(1);
    sim.time = 60.75;
    expect(sim.caps.walkIncome('villa')).toBe(0);
  });

  it('opens orders on first activation during rush hour and keeps captured blocks on reload', () => {
    const sim = world();
    sim.time = 149;
    sim.caps.step();
    expect(sim.caps.orders.size).toBe(0);
    earnGoal(sim, 'microcentro');
    sim.time = 150;
    sim.caps.step();
    const orders = sim.caps.orders.get('villa')!;
    expect(orders.size).toBeGreaterThan(0);
    const block = [...orders.keys()][0]!;
    orders.set(block, true);
    const back = reload(sim);
    back.time += 1;
    back.caps.step();
    expect(back.caps.orders.get('villa')?.get(block)).toBe(true);
  });

  it('reads early v13 buckets, including empty slots, and recovers a missing active order list', () => {
    const sim = world();
    sim.time = 150;
    const save = sim.caps.toSave();
    save.phase = 'on';
    save.walks.villa = {
      t: [12, 13, 14, 15, -Infinity, 9],
      amount: [10, 20, 30, 40, 0, 50],
      n: [1, 2, 3, 4, 0, 5],
    };
    const back = world();
    back.caps.fromSave(JSON.parse(JSON.stringify(save)));
    earnGoal(back, 'microcentro');
    expect(back.caps.walkIncome('villa')).toBe(100);
    expect(back.caps.walksPerMin('villa')).toBe(10);
    back.caps.step();
    expect(back.caps.orders.size).toBeGreaterThan(0);
    back.time = 30;
    expect(back.caps.walkIncome('villa')).toBe(90);
  });
});
