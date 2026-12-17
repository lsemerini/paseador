import { describe, expect, it } from 'vitest';
import { MILESTONES, MILESTONE_MUL, PRESTIGE, UNITS, unitDef } from '../src/config/empire';
import { STAGE } from '../src/config/stages';
import {
  affordable,
  bonesFor,
  createEmpire,
  empireRates,
  legacyMul,
  milestoneMul,
  nextMilestone,
  stepEmpire,
  unitCost,
} from '../src/sim/empire';
import { SAVE_VERSION, parseSave, restore, retiredSave, serialize } from '../src/sim/save';
import { earnGoal } from './helpers';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';

describe('empire engine', () => {
  it('prices units geometrically, in bulk too', () => {
    const d = unitDef('drone');
    expect(unitCost('drone', 0)).toBe(Math.floor(d.baseCost));
    expect(unitCost('drone', 5)).toBe(Math.floor(d.baseCost * d.growth ** 5));
    let sum = 0;
    for (let i = 3; i < 13; i++) sum += d.baseCost * d.growth ** i;
    expect(unitCost('drone', 3, 10) / sum).toBeCloseTo(1, 6);
  });

  it('knows how many units money buys', () => {
    expect(affordable('globo', 0, 0)).toBe(0);
    expect(affordable('globo', 0, unitCost('globo', 0))).toBe(1);
    const n = affordable('globo', 4, 1e12);
    expect(unitCost('globo', 4, n)).toBeLessThanOrEqual(1e12);
    expect(unitCost('globo', 4, n + 1)).toBeGreaterThan(1e12);
  });

  it('doubles output at each milestone', () => {
    expect(milestoneMul(0)).toBe(1);
    expect(milestoneMul(MILESTONES[0] - 1)).toBe(1);
    expect(milestoneMul(MILESTONES[0])).toBe(MILESTONE_MUL);
    expect(milestoneMul(MILESTONES[2])).toBe(MILESTONE_MUL ** 3);
    expect(nextMilestone(0)).toBe(MILESTONES[0]);
    expect(nextMilestone(MILESTONES.at(-1)!)).toBeNull();
    const e = createEmpire();
    e.units.globo.count = 10;
    const d = unitDef('globo');
    expect(empireRates(e, 1).incomePerSec).toBeCloseTo(10 * d.walksPerSec * d.payPerWalk * 2);
    expect(empireRates(e, 3).incomePerSec).toBeCloseTo(3 * 10 * d.walksPerSec * d.payPerWalk * 2);
  });

  it('producers build units, and units earn', () => {
    const e = createEmpire();
    e.units.hangar.count = 4;
    const per = unitDef('hangar').makes!.perSec;
    for (let i = 0; i < 100; i++) stepEmpire(e, 1, 1);
    expect(e.units.drone.count).toBeCloseTo(4 * per * 100, 6);
    expect(e.units.drone.bought).toBe(0);
    e.units.drone.count = 3;
    const r = stepEmpire(e, 2, 1);
    expect(r.walks).toBeGreaterThan(0);
    expect(r.earned).toBeCloseTo(3 * unitDef('drone').walksPerSec * unitDef('drone').payPerWalk * 2);
  });

  it('golden bones grow with what a run earned', () => {
    expect(bonesFor(0)).toBe(0);
    expect(bonesFor(PRESTIGE.scale)).toBe(0);
    expect(bonesFor(1e12)).toBe(1);
    expect(bonesFor(4.4e25, true)).toBe(21);
    expect(bonesFor(4.4e25, true, 60)).toBe(27);
    expect(bonesFor(4.4e25, true, 69, 6)).toBe(21);
    expect(bonesFor(PRESTIGE.scale * 1000)).toBeGreaterThan(bonesFor(PRESTIGE.scale));
    expect(legacyMul({ bones: 0, retirements: 0, earned: 0 })).toBe(1);
    expect(legacyMul({ bones: 20, retirements: 1, earned: 0 })).toBeCloseTo(1 + 20 * PRESTIGE.mulPerBone);
  });

  it('every layer unit belongs to an empire stage', () => {
    for (const u of UNITS) expect(u.stage).toBeGreaterThanOrEqual(STAGE.nordelta);
  });
});

describe('SimWorld empire', () => {
  it('buys units only once their stage is open', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.business.money = 1e30;
    expect(sim.buyUnit('globo')).toBe('locked');
    sim.openStage(STAGE.globos);
    expect(sim.unitsOpen()).toEqual(['globo', 'taller']);
    const cost = sim.unitPrice('globo', 5).cost;
    expect(sim.buyUnit('globo', 5)).toBe('ok');
    expect(sim.business.money).toBe(1e30 - cost);
    expect(sim.business.empire.units.globo).toEqual({ count: 5, bought: 5 });
    expect(sim.buyUnit('drone')).toBe('locked');
    sim.business.money = 0;
    expect(sim.canBuyUnit('globo')).toBe('money');
  });

  it('books empire income, also when fast-forwarding', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.globos);
    sim.business.empire.units.globo.count = 10;
    const perSec = empireRates(sim.business.empire, 1).incomePerSec;
    sim.stepEconomy(1);
    expect(sim.business.empire.earned).toBe(0);
    const budget = perSec * 1000;
    sim.earn(budget, true, 'ground', 'villa');
    for (let i = 0; i < 10; i++) sim.stepEconomy(1);
    expect(sim.business.money).toBeCloseTo(budget + perSec * 10, 0);
    expect(sim.time).toBe(11);
  });

  it('only ground service on Earth funds flights, including in a running world', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.espacio);
    sim.business.empire.units.drone.count = 1000;
    sim.earn(1e6, true, 'ground', 'luna');
    sim.earn(1e6, true, 'ground', 'marte');
    sim.earn(1e6, false, 'engine');
    sim.earn(1e6, true, 'sky');
    sim.earn(1e6, false, 'hand', 'villa');
    expect(sim.airLimit()).toBe(0);
    sim.earn(600, true, 'ground', 'villa');
    for (let i = 0; i < 60; i++) sim.step(1/60, {target:null, dir:null});
    expect(sim.business.empire.earned).toBeCloseTo(3, 5);
    sim.time += 61;
    expect(sim.airLimit()).toBe(0);
  });

  it('can retire only from the Robots stage on', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.business.totalEarned = PRESTIGE.scale * 1000;
    sim.openStage(STAGE.nordelta);
    expect(sim.canRetire()).toBe(false);
    sim.openStage(STAGE.robots);
    expect(sim.canRetire()).toBe(true);
    expect(sim.bonesNow()).toBe(bonesFor(PRESTIGE.scale * 1000));
  });
});

describe('save v3', () => {
  const played = () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.robots);
    sim.business.money = 1e15;
    sim.business.totalEarned = 1e16;
    sim.business.discovered = ['bulldog', 'salchicha'] as typeof sim.business.discovered;
    sim.buyUnit('globo', 12);
    sim.buyUnit('hangar', 2);
    sim.business.empire.units.drone.count = 7.5;
    sim.business.legacy = { bones: 3, retirements: 1, earned: 5e12, stars: { villa: 3 }, firsts: { fiestas: [], oportunidades: ['vip'] } };
    return sim;
  };

  it('round-trips the empire and the legacy', () => {
    const sim = played();
    const data = parseSave(JSON.parse(JSON.stringify(serialize(sim))))!;
    const back = new SimWorld(WORLD, 2);
    restore(back, data);
    expect(back.business.stage).toBe(STAGE.robots);
    expect(back.business.empire.units).toEqual(sim.business.empire.units);
    expect(back.business.legacy).toEqual(sim.business.legacy);
    expect(back.business.money).toBe(sim.business.money);
  });

  it('migrates v2 saves with no units and no bones', () => {
    const v2 = { ...serialize(played()), version: 2 } as Record<string, unknown>;
    delete v2.empire;
    delete v2.legacy;
    const data = parseSave(v2)!;
    expect(data.version).toBe(SAVE_VERSION);
    expect(Object.values(data.empire.units).every((u) => u.count === 0 && u.bought === 0)).toBe(true);
    expect(data.legacy).toEqual({ bones: 0, retirements: 0, earned: 0, stars: {}, firsts: { fiestas: [], oportunidades: [] } });
  });

  it('rejects broken empire numbers', () => {
    const raw = JSON.parse(JSON.stringify(serialize(played())));
    raw.empire.units.globo = { count: 'x', bought: -4 };
    raw.legacy.bones = null;
    const data = parseSave(raw)!;
    expect(data.empire.units.globo).toEqual({ count: 0, bought: 0 });
    expect(data.legacy.bones).toBe(0);
  });

  it('keeps a known place, pays each ten stars once and restores the desk on paid inauguration', () => {
    const sim = played();
    sim.business.legacy.stars = { villa: 31, caballito: 31 };
    const next = new SimWorld(WORLD, 3);
    restore(next, parseSave(JSON.parse(JSON.stringify(retiredSave(sim))))!);
    expect(next.hasDevice('celu')).toBe(true);
    expect(next.hasDevice('compu')).toBe(false);
    next.openStage(STAGE.robots);
    next.business.totalEarned = sim.business.totalEarned;
    expect(next.bonesNow()).toBe(sim.bonesNow() - 1);
    next.business.money = 1e9;
    expect(next.buyPlace('caballito')).toBe('ok');
    expect(next.local.goalDone('caballito')).toBe(true);
    expect(next.standardCircuitsOn()).toBe(false);
    expect(next.buyInfra('caballito')).toBe('ok');
    expect(next.hasDevice('compu')).toBe(true);
    expect(next.standardCircuitsOn()).toBe(true);
    expect(next.local.goalDone('palermo')).toBe(false);
  });

  it('counts a tenth star before the next tick without consuming the star notification', () => {
    const sim = played();
    sim.business.legacy.stars = { villa: 31, palermo: 15 };
    const before = sim.bonesNow();
    expect(sim.buyPlace('caballito')).toBe('ok');
    earnGoal(sim, 'caballito');
    expect(sim.bonesNow()).toBe(before + 1);
    const data = retiredSave(sim);
    expect(data.legacy.bones).toBe(sim.business.legacy.bones + before + 1);
    expect(data.legacy.known).toContain('caballito');
    expect(data.legacy.starAwards).toBe(1);
    expect(sim.business.legacy.stars.caballito).toBeUndefined();
  });

  it('reuses a winning route once and falls back to a circuit when its points are invalid', () => {
    const sim = played();
    earnGoal(sim, 'caballito');
    expect(sim.hire('villa')).toBe('ok');
    const original = sim.employees[0]!;
    original.author = { stars: 3, gain: 0.25 };
    const data = retiredSave(sim);
    for (const invalid of [false, true]) {
      if (invalid) data.legacy.routes!.villa!.points = [{ x: -10, y: -10 }, { x: -20, y: -20 }];
      const next = new SimWorld(WORLD, 3);
      restore(next, parseSave(JSON.parse(JSON.stringify(data)))!);
      next.openStage(STAGE.robots);
      next.business.money = 1e12;
      earnGoal(next, 'caballito');
      expect(next.hire('villa')).toBe('ok');
      const first = next.employees[0]!;
      if (invalid) {
        expect(first.author).toBeUndefined();
        expect(first.circuit).toBeTruthy();
      } else {
        expect(first.author).toEqual(original.author);
        expect(first.route).toEqual(original.route);
      }
      expect(next.hire('villa')).toBe('ok');
      expect(next.employees[1]!.author).toBeUndefined();
    }
  });

  it('retiring keeps bones and breeds and resets spending', () => {
    const sim = played();
    const bones = sim.bonesNow();
    expect(bones).toBeGreaterThan(0);
    const data = retiredSave(sim);
    expect(data.legacy.bones).toBe(3 + bones);
    expect(data.legacy.retirements).toBe(2);
    expect(data.legacy.earned).toBe(5e12 + 1e16);
    expect(data.discovered).toEqual(['bulldog', 'salchicha']);
    expect(data.money).toBe(0);
    expect(data.stage).toBe(0);
    expect(data.totalEarned).toBe(0);
    expect(Object.values(data.empire.units).every((u) => u.count === 0)).toBe(true);
    const next = new SimWorld(WORLD, 3);
    restore(next, parseSave(JSON.parse(JSON.stringify(data)))!);
    expect(next.business.stage).toBe(0);
    expect(legacyMul(next.business.legacy)).toBeCloseTo(1 + (3 + bones) * PRESTIGE.mulPerBone);
  });
});
