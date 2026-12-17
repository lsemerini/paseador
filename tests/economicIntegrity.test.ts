import { describe, expect, it } from 'vitest';
import { STAGE } from '../src/config/stages';
import { SimWorld, TRIAL } from '../src/sim/world';
import { parseSave, restore, retiredSave, serialize } from '../src/sim/save';
import { standardCircuits } from '../src/sim/circuits';
import { runBot } from '../src/sim/bot';
import { NO_INPUT } from '../src/sim/walker';
import { WORLD } from '../src/world/map';
import { earnGoal } from './helpers';

function ready(stage: number) {
  const sim = new SimWorld(WORLD, 1);
  sim.openStage(stage);
  const b = sim.business;
  b.device = 4;
  b.money = 1e30;
  b.totalWalks = 50000;
  b.upgrades.coordinador = 1;
  b.upgrades.reputacion = 2;
  earnGoal(sim, 'caballito');
  sim.unlockClients();
  return sim;
}

describe('signature route economics', () => {
  it('clears a remembered author only after a valid ordinary replacement, including on future hires and retirements', () => {
    const first = ready(STAGE.robots);
    first.hire('villa');
    const winner = first.employees[0]!;
    winner.circuit = null;
    winner.author = { stars: 3, gain: 0.25 };
    const sim = new SimWorld(WORLD, 1);
    restore(sim, parseSave(JSON.parse(JSON.stringify(retiredSave(first))))!);
    sim.openStage(STAGE.empleados);
    sim.business.money = 1e12;
    expect(sim.hasDevice('guia')).toBe(false);
    expect(sim.hire('villa')).toBe('ok');
    const e = sim.employees[0]!;
    expect(sim.assignRoute(e.id, []).ok).toBe(false);
    expect(sim.authorBonus(e)).toBe(1.25);
    expect(sim.business.legacy.routes?.villa).toBeDefined();
    expect(sim.startRecording(e.id)).toBe(true);
    sim.recording!.points = standardCircuits(sim, 'villa').find(c => c.doors.length !== e.eligible.size)!.points;
    expect(sim.finishRecording().ok).toBe(true);
    expect(e.author).toBeUndefined();
    expect(sim.authorBonus(e)).toBe(1);
    expect(sim.hire('villa')).toBe('ok');
    expect(sim.employees[1]!.author).toBeUndefined();
    expect(retiredSave(sim).legacy.routes?.villa).toBeUndefined();
  });

  it('scores the identical author path at par and retains its premium through tiny improvements and failed retries', () => {
    const sim = ready(STAGE.robots);
    sim.hire('villa');
    const e = sim.employees[0]!;
    e.circuit = null;
    const mark = { stars: 3 as const, gain: 0.25 };
    e.author = { ...mark };
    const same = [...e.route!, e.route![0]!];
    expect(sim.startTrial(e.id, same).ok).toBe(true);
    const tr = sim.trial!;
    sim.stepEconomy(TRIAL.seconds);
    expect(tr.before).toBeGreaterThan(0);
    expect(tr.after).toBe(tr.before);
    expect(e.author).toEqual(mark);
    expect(sim.events).toContainEqual(expect.objectContaining({ type: 'trial', kept: true, ...mark }));
    for (const score of [101, 80]) {
      expect(sim.startTrial(e.id, same).ok).toBe(true);
      expect(e.author).toEqual(mark);
      sim.trial!.control = () => 100;
      sim.trial!.candidate = () => score;
      sim.stepEconomy(TRIAL.seconds);
      expect(e.author).toEqual(mark);
      expect(sim.authorBonus(e)).toBe(1.25);
    }
  });

  it('an immediate replay is a tie even if a new hire, a model and a cash windfall arrive during it', () => {
    const sim = ready(STAGE.robots);
    expect(sim.hire('villa')).toBe('ok');
    const e = sim.employees[0]!;
    const old = e.circuit;
    expect(sim.startTrial(e.id, [...e.route!, e.route![0]!]).ok).toBe(true);
    expect(sim.buy('galpon')).toBe('ok');
    expect(sim.hire('villa')).toBe('ok');
    expect(sim.employees[1]!.circuit).not.toBe(old);
    sim.earn(1e10, true, 'ground', 'villa');
    for (let i = 0; i < 60 * TRIAL.seconds; i++) sim.step(1 / 60, NO_INPUT);
    expect(sim.trial).toBeNull();
    expect(e.author).toEqual({ stars: 1, gain: 0 });
    expect(sim.authorBonus(e)).toBe(1);
    expect(sim.authorBonus(sim.employees[1]!)).toBe(1);
  });

  it('awards only the route premium and restores the existing author if saved mid-retrial', () => {
    const sim = ready(STAGE.robots);
    sim.hire('villa');
    const e = sim.employees[0]!;
    const circuits = standardCircuits(sim, 'villa');
    sim.startTrial(e.id, circuits[0]!.points);
    sim.trial!.control = () => 100;
    sim.trial!.candidate = () => 200;
    sim.stepEconomy(TRIAL.seconds);
    expect(e.author).toEqual({ stars: 3, gain: TRIAL.cap });
    expect(sim.authorBonus(e)).toBe(1.25);
    sim.hire('villa');
    const old = e.route;
    sim.startTrial(e.id, circuits[1]!.points);
    const loaded = new SimWorld(WORLD, 1);
    restore(loaded, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
    expect(loaded.employees[0]!.route).toEqual(old);
    expect(loaded.authorBonus(loaded.employees[0]!)).toBe(1.25);
    expect(loaded.authorBonus(loaded.employees[1]!)).toBe(1);
  });
});

describe('purchase integrity', () => {
  it('respects the gate reserve even at the Villa price jump', () => {
    const sim = ready(STAGE.agencia);
    sim.hire('villa');
    sim.hire('villa');
    sim.reserve = 'gate';
    sim.business.money = sim.reserveAmount() + 61250;
    const quote = sim.bulkPlan('villa');
    expect(quote.n).toBe(1);
    expect(quote.cost).toBe(30625);
    expect(sim.hireAll('villa')).toBe(1);
    expect(sim.business.money - sim.reserveAmount()).toBe(30625);
  });

  it('matches the Villa quote at every headcount, including the transition to flat prices', () => {
    for (let n = 0; n <= 6; n++) {
      const sim = ready(STAGE.agencia);
      for (let i = 0; i < n; i++) sim.hire('villa');
      sim.reserve = 1e6;
      sim.business.money = 1e9;
      const quote = sim.bulkPlan('villa');
      sim.business.money = sim.reserve + quote.cost;
      expect(sim.hireAll('villa')).toBe(quote.n);
      expect(sim.business.money).toBe(sim.reserve);
    }
  });

  it('requires the purchased producer parents and both Mars prerequisites before spending', () => {
    const sim = ready(STAGE.espacio);
    for (const [unit, parent] of [['taller', 'globo'], ['hangar', 'drone']] as const) {
      expect(sim.buyUnit(unit, 'max')).toBe('locked');
      expect(sim.business.empire.units[unit].bought).toBe(0);
      expect(sim.buyUnit(parent)).toBe('ok');
      expect(sim.buyUnit(unit)).toBe('ok');
    }
    sim.openEveryPlace();
    expect(sim.travel('guianas')).toBe(true);
    expect(sim.buy('cohete')).toBe('ok');
    earnGoal(sim, 'marte');
    expect(sim.buyInfra('marte')).toBe('locked');
    expect(sim.buy('marte')).toBe('locked');
    earnGoal(sim, 'luna');
    expect(sim.buyInfra('luna')).toBe('ok');
    expect(sim.buyInfra('marte')).toBe('ok');
    for (let i = 0; i < 15; i++) expect(sim.buy('domo')).toBe('ok');
    // Older builds allowed a dome without the boots. Preserve that purchase
    // but require the missing infrastructure to finish the run.
    sim.business.local.luna!.infra = false;
    expect(sim.missing('up:marte')).toEqual(['infra:luna']);
    expect(sim.buy('marte')).toBe('locked');
    sim.business.local.luna!.infra = true;
    expect(sim.buy('marte')).toBe('ok');
  });
});

it('lets the bot walk Tycho and Shackleton on a staffed Moon and releases their routes on completion', () => {
  const sim = ready(STAGE.espacio);
  earnGoal(sim, 'palermo');
  earnGoal(sim, 'luna');
  earnGoal(sim, 'bolivia');
  expect(sim.buyInfra('luna')).toBe('ok');
  for (const base of ['copernico', 'kepler'] as const) {
    expect(sim.buyCrater(base)).toBe('ok');
    earnGoal(sim, base);
    expect(sim.buyCraterInfra(base)).toBe('ok');
  }
  expect(sim.hireAll('luna')).toBeGreaterThan(0);
  sim.stepEconomy(1);
  expect(sim.buyCrater('tycho')).toBe('ok');
  sim.stepEconomy(1);
  const doors = sim.clients.filter(c => c.district === 'tycho');
  expect(doors.length).toBeGreaterThan(0);
  expect(doors.every(c => sim.employees.every(e => !e.eligible.has(c.id)))).toBe(true);
  expect(standardCircuits(sim, 'luna').some(c => c.district === 'tycho')).toBe(false);
  const b = sim.business;
  b.upgrades.propulsores = 1;
  b.upgrades.zapatillas = 8;
  b.upgrades.premios = 6;
  b.upgrades.correas = 11;
  b.capacity = 12;
  sim.travel('luna');
  b.money = 0;
  runBot(sim, 45);
  expect(sim.local.goalDone('tycho')).toBe(true);
  expect(standardCircuits(sim, 'luna').some(c => c.district === 'tycho')).toBe(true);
  b.money = 1e30;
  expect(sim.buyCraterInfra('tycho')).toBe('ok');
  expect(sim.buyCrater('shackleton')).toBe('ok');
  sim.travel('luna');
  b.money = 0;
  runBot(sim, 100);
  expect(sim.local.goalDone('shackleton')).toBe(true);
}, 15000);
