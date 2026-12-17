import { describe, expect, it } from 'vitest';
import { PaceMetrics } from '../scripts/paceMetrics';
import { STAGE } from '../src/config/stages';
import { companyIncome } from '../src/sim/inbox';
import { parseSave, restore, retiredSave, serialize } from '../src/sim/save';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';
import { earnGoal } from './helpers';

function game(): SimWorld {
  const sim = new SimWorld(WORLD, 5);
  sim.openStage(STAGE.robots);
  sim.business.money = 1e16;
  sim.business.device = 4;
  return sim;
}

function reload(sim: SimWorld, t = 0): SimWorld {
  const fresh = new SimWorld(WORLD, 5);
  fresh.time = t;
  restore(fresh, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
  return fresh;
}

describe('live economy continuity', () => {
  it('keeps an active order, its actual payout, and the original expiry of the rolling ledger', () => {
    const sim = game();
    sim.time = 530;
    sim.earn(500, true, 'ground', 'villa');
    sim.earn(100, true, 'sky');
    sim.earn(50, false, 'engine');
    sim.earn(50, false, 'hand', 'villa');
    sim.time = 540;
    sim.inbox.items.push({
      kind: 'pedido', id: 21, t: 500, area: 'villa', from: { home: 0, breed: 'mestizo' },
      done: 13, count: 14, window: 90, deadline: 570, reward: { seconds: 12 }, state: 'active',
    });
    const back = reload(sim);
    for (const s of [sim, back]) {
      expect(companyIncome(s.business, s.time)).toBe(600);
      s.earn(10, true, 'ground', 'villa');
      s.inbox.onWalk('villa', 'mestizo');
      expect(s.inbox.paid.pedido).toBe(122);
      expect(companyIncome(s.business, s.time + 51)).toBe(10);
    }
  });

  it('freezes the same Caballito ceiling without a warmup after loading', () => {
    const sim = game();
    expect(sim.buyPlace('caballito')).toBe('ok');
    earnGoal(sim, 'caballito');
    sim.earn(244, true, 'ground', 'villa');
    const back = reload(sim, 300);
    for (const s of [sim, back]) {
      expect(s.buyInfra('caballito')).toBe('ok');
      s.time += 100;
      expect(s.local.placeCeiling('caballito')).toBeCloseTo(162.66666667);
    }
  });

  it('preserves the next unannounced fiesta, active rush-hour blocks, visitors and walk history', () => {
    const sim = game();
    for (const a of ['belgrano', 'microcentro', 'laboca', 'palermo'] as const) earnGoal(sim, a);
    sim.time = 540;
    expect(reload(sim).inbox.fiestaIn()).toBe(180);
    sim.time = 690;
    sim.business.capCircuits.villa = ['caniles'];
    sim.caps.step();
    sim.caps.onWalk('villa', 301);
    sim.caps.canilTokens.set('villa', 0.5);
    const orders = sim.caps.orders.get('villa')!;
    const index = [...orders.keys()][0]!;
    orders.set(index, true);
    const back = reload(sim, 12);
    expect(back.caps.mediodia()).toEqual(sim.caps.mediodia());
    expect(back.caps.visitors).toEqual(sim.caps.visitors);
    expect(back.caps.orders).toEqual(sim.caps.orders);
    expect(back.caps.canilTokens.get('villa')).toBe(0.5);
    expect(back.caps.walkIncome('villa')).toBe(301);
    back.caps.step();
    expect(back.caps.orders.get('villa')!.get(index)).toBe(true);
    back.time += 61;
    expect(back.caps.walkIncome('villa')).toBe(0);
  });

  it('retains demand history and a partial production tick without earning twice', () => {
    const sim = game();
    sim.openStage(STAGE.globos);
    sim.earn(1e15, true, 'ground', 'villa');
    sim.business.empire.units.globo.count = 2;
    sim.stepEconomy(1);
    sim.stepEconomy(0.25);
    const back = reload(sim);
    expect(back.demand.toSave()).toEqual(sim.demand.toSave());
    expect(back.economyTick().earned).toBeGreaterThan(0);
    expect(back.economyTick()).toEqual(sim.economyTick());
    for (const s of [sim, back]) s.stepEconomy(0.75);
    expect(back.business.totalEarned).toBe(sim.business.totalEarned);
    expect(retiredSave(sim).economy).toBeUndefined();
  });

  it('keeps a previous author mark if saved during a second trial', () => {
    const sim = game();
    earnGoal(sim, 'caballito');
    expect(sim.hire('villa')).toBe('ok');
    const e = sim.employees[0]!;
    e.author = { stars: 2, gain: 0.18 };
    expect(sim.startTrial(e.id, [...e.route!, e.route![0]!]).ok).toBe(true);
    expect(reload(sim).employees[0]!.author).toEqual(e.author);
  });

  it('isolates direct effects, stacking and manual bonuses on the same delivery', () => {
    const sim = game();
    earnGoal(sim, 'palermo');
    earnGoal(sim, 'recoleta');
    sim.business.capCircuits.villa = ['caniles', 'premium'];
    sim.caps.step();
    const client = sim.clients.find(c => c.area === 'villa' && c.tier >= 1)!;
    expect(sim.caps.walkMul(client, true, undefined, 100)).toBe(3);
    expect(sim.caps.walkCash).toMatchObject({ base: 100, direct: 150, interaction: 50 });
    expect(sim.caps.walkMul(client, false, undefined, 100)).toBe(1.5);
    expect(sim.caps.stats.premium).toEqual({ base: 100, extra: 50 });
    expect(sim.caps.stats.caniles).toEqual({ base: 100, extra: 100 });
    expect(sim.caps.manualExtra.premium).toBe(50);
  });

  it('tops up a new ceiling once when loading a v12 save without any previous income data', () => {
    const sim = game();
    expect(sim.buyPlace('caballito')).toBe('ok');
    earnGoal(sim, 'caballito');
    expect(sim.hire('villa')).toBe('ok');
    const back = new SimWorld(WORLD, 5);
    restore(back, parseSave({ ...serialize(sim), version: 12 })!);
    expect(back.buyInfra('caballito')).toBe('ok');
    back.time = 20;
    const resumed = reload(back);
    resumed.time = 40;
    resumed.earn(300, true, 'ground', 'villa');
    resumed.stepEconomy(1);
    expect(resumed.local.placeCeiling('caballito')).toBeCloseTo(200);
    resumed.earn(300, true, 'ground', 'villa');
    resumed.stepEconomy(1);
    expect(resumed.local.placeCeiling('caballito')).toBeCloseTo(200);
  });

  it('collects fractional windows once and distinguishes total and automated revenue', () => {
    const sim = game();
    const m = new PaceMetrics(sim, 29.5);
    sim.onIncome = m.book;
    sim.earn(20, false, 'hand', 'villa');
    sim.earn(60, true, 'ground', 'villa');
    sim.earn(20, false, 'engine');
    m.close(30);
    sim.earn(200, true, 'sky');
    m.close(31);
    expect(m.windows(30, 30.5)).toMatchObject([
      { from: 29.5, to: 30, total: 100, engine: 20, rewardsPctAutomation: 33.3, partial: true },
      { from: 30, to: 30.5, total: 200, engine: 0, partial: true },
    ]);
    expect(m.sum(29.5, 30.5).total).toBe(sim.business.totalEarned);
    expect(m.rules(30.5).caniles!.by30).toEqual([null, null]);
  });

  it('separates first rewards from recurring payments without counting either twice', () => {
    const sim = game();
    sim.inbox.firstPaid.fiesta = 6;
    sim.inbox.paid.fiesta = 6;
    const m = new PaceMetrics(sim, 0);
    sim.onIncome = m.book;
    sim.earn(60, true, 'ground', 'villa');
    sim.earn(40, false, 'engine');
    sim.inbox.paid.fiesta += 20;
    sim.inbox.paid.oportunidad += 20;
    sim.inbox.firstPaid.oportunidad += 10;
    m.close(1);
    expect(m.sum(0, 1)).toMatchObject({ total: 100, engine: 40, recurringPctTotal: 30, firstPctTotal: 10 });
  });

  it('weights estimated and observed effects by the same cash base', () => {
    const sim = game();
    earnGoal(sim, 'laboca');
    const m = new PaceMetrics(sim, 0);
    sim.caps.onWalk('villa', 100);
    sim.caps.addExtra('postal', 50);
    m.close(1);
    sim.time = 301;
    sim.caps.onWalk('villa', 900);
    sim.caps.addExtra('postal', 90);
    m.close(6);
    expect(m.rules(6).postal).toMatchObject({ estimate: 1.14, measured: 1.14, by30: [1.14] });
  });

  it('accepts a v12 save with no history and rejects invalid ledger entries', () => {
    const sim = game();
    const raw = serialize(sim);
    expect(parseSave({ ...raw, version: 12 })!.economy).toBeUndefined();
    raw.economy!.ledger.push({ t: 10, amount: 1000, auto: true, src: 'ground' });
    restore(sim, parseSave(raw)!);
    expect(sim.business.ledger).toEqual([]);
  });
});
