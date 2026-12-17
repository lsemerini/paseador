import { describe, expect, it } from 'vitest';
import { createEmpire, empireRates, unitRate } from '../src/sim/empire';
import { estimateGainPerMin, recentIncome } from '../src/sim/estimate';
import { airPurchaseGain, forecastHandRate, runBot } from '../src/sim/bot';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';
import { canilCapacity } from '../src/sim/caps/caniles';
import { hasPier } from '../src/sim/caps/lanchas';
import { standardCircuits } from '../src/sim/circuits';
import { ruleLines } from '../src/ui/capInfo';
import { earnGoal } from './helpers';
import { STAGE } from '../src/config/stages';

describe('ledger-based forecasts', () => {
  it('quotes only the affected dollars and leaves point upgrades out of cash', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.espacio);
    sim.earn(90, true, 'sky');
    sim.earn(10, true, 'ground', 'villa');
    sim.earn(5, false, 'hand', 'villa');
    sim.earn(5, false, 'engine');
    // A sky milestone after those receipts must not erase earlier map income.
    sim.business.empire.units.drone.count = 1000;
    for (const id of ['galpon', 'cohete', 'escotilla'] as const)
      expect(estimateGainPerMin(sim, id)).toBeCloseTo(10);
    expect(estimateGainPerMin(sim, 'propulsores')).toBe(0);
    expect(estimateGainPerMin(sim, 'clonacion')).toBeCloseTo(15);
    expect(estimateGainPerMin(sim, 'bano')).toBeCloseTo(15 * 0.3);
    expect(estimateGainPerMin(sim, 'combustible')).toBe(0);
    expect(estimateGainPerMin(sim, 'marte')).toBe(0);
  });

  it('uses receipts in each affected area and drops expired income', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.earn(70, true, 'ground', 'luna');
    sim.time = 61;
    sim.earn(10, true, 'ground', 'luna');
    sim.earn(5, false, 'hand', 'marte');
    sim.earn(4, false, 'hand', 'brasil');
    sim.earn(23, true, 'ground', 'brasil');
    sim.earn(100, false, 'engine', 'brasil');
    expect(estimateGainPerMin(sim, 'combustible')).toBeCloseTo(7.5);
    expect(estimateGainPerMin(sim, 'firuBrasil')).toBeCloseTo(27);
    expect(recentIncome(sim).ground).toBe(33);
    sim.earn(2, true, 'ground', 'luna');
    expect(recentIncome(sim).ground).toBe(35);
    sim.time += 61;
    expect(recentIncome(sim).ground).toBe(0);
  });

  it('never counts a reward or air payment as walk pay', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.earn(50, true, 'sky');
    sim.earn(100, false, 'engine');
    for (const id of ['galpon', 'tarifa', 'clonacion', 'propinas', 'volantes', 'zapatillas', 'premios', 'propulsores'] as const)
      expect(estimateGainPerMin(sim, id), id).toBe(0);
  });

  it('counts one dog per delivery, including local success, unmet demand and base pay', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.business.capacity = 12;
    sim.local.state('caballito').infra = true;
    sim.local.state('caballito').ceiling = 600_000;
    expect(forecastHandRate(sim, 'caballito', 36, 100)).toBeCloseTo(180_000);
    expect(forecastHandRate(sim, 'caballito', 36, 100, 0.5)).toBeCloseTo(270_000);
    sim.local.atendida = () => 0.75;
    expect(forecastHandRate(sim, 'caballito', 36, 100)).toBeCloseTo(45_000);
    expect(forecastHandRate(sim, 'caballito', 36, 2000)).toBeCloseTo(72_000);
  });
});

describe('air purchasing alternatives', () => {
  it('pays for the short head start before a free drone reaches the same milestone', () => {
    const e = createEmpire();
    e.units.drone.count = 999;
    e.units.hangar.count = 43;
    const rate = unitRate(e, 'hangar', 1).makesPerSec;
    const before = empireRates(e, 1).incomePerSec * 60;
    const after = structuredClone(e);
    after.units.drone.count++;
    const atMilestone = empireRates(after, 1).incomePerSec * 60;
    const gain = airPurchaseGain(e, 'drone', 1, Infinity, 1);
    const expected = (atMilestone - before) / rate / 600 + (1 - 1 / rate / 600) * atMilestone / 1000;
    expect(gain / expected).toBeCloseTo(1, 8);
    expect(gain).toBeLessThan((atMilestone - before) / 100);
    expect(e.units.drone.count).toBe(999);
  });

  it('keeps unused capacity out of both producer and earner purchases', () => {
    const e = createEmpire();
    e.units.globo.count = 2;
    const capacity = empireRates(e, 1).incomePerSec * 60;
    expect(airPurchaseGain(e, 'drone', 1, capacity, 1)).toBe(0);
    expect(airPurchaseGain(e, 'taller', 10, capacity, 1)).toBe(0);
    expect(airPurchaseGain(e, 'taller', 10, Infinity, 1)).toBeGreaterThan(0);
    expect(airPurchaseGain(e, 'globo', 1, capacity + 250, 1)).toBeCloseTo(250);
  });
});

describe('player-constrained policies', () => {
  it('paces shop visits and leaves only a visible reserve', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.business.money = 1e6;
    const times: number[] = [];
    const report = runBot(sim, 48, undefined, { profile: 'interface', onBuy: p => times.push(p.t) });
    expect(times.length).toBeGreaterThan(1);
    for (let i = 1; i < times.length; i++) expect(times[i]! - times[i - 1]!).toBeGreaterThanOrEqual(14.999);
    expect([0, 'gate']).toContain(sim.reserve);
    expect(report.motionMinutes).toBeGreaterThan(0);
    expect(report.motionMinutes).toBeLessThanOrEqual(48 / 60 + 1e-6);
    expect(report.openingMotionMinutes).toBeLessThanOrEqual(report.onFoot);
  });

  it.each(['no-inbox', 'default'] as const)('uses inbox offers only when requested by %s', (profile) => {
    const sim = new SimWorld(WORLD, 2);
    sim.business.device = 4;
    const common = { area: 'villa', t: 0, from: { home: 0, breed: 'mestizo' }, deadline: 60, reward: { seconds: 12 } } as const;
    sim.inbox.items.push(
      { ...common, kind: 'pedido', id: 10, state: 'offered', done: 0, count: 100, window: 60 },
      { ...common, kind: 'oportunidad', id: 11, type: 'vip' },
    );
    runBot(sim, 2, undefined, { profile });
    expect(sim.inbox.pedidos('active')).toHaveLength(profile === 'default' ? 1 : 0);
    expect(sim.inbox.oportunidades(true)).toHaveLength(profile === 'default' ? 0 : 1);
  });
});

describe('Buenos Aires service coverage', () => {
  it('shows eligible pier circuits before hiring without expanding the global water radius', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.robots);
    sim.openEveryPlace();
    earnGoal(sim, 'tigre');
    for (const area of ['laboca', 'puertomadero'] as const) {
      earnGoal(sim, area);
      sim.local.state(area).infra = true;
      const lines = standardCircuits(sim, area);
      const eligible = lines.flatMap((c, i) => hasPier(sim, c.points) ? [i + 1] : []);
      expect(eligible.length).toBe(2);
      expect(eligible.length).toBeLessThan(lines.length);
      expect(sim.employeesIn(area)).toHaveLength(0);
      expect(ruleLines(sim, area).find(r => r.id === 'muelles')?.long).toContain(eligible.join(','));
    }
    for (const c of standardCircuits(sim, 'microcentro')) expect(hasPier(sim, c.points)).toBe(false);
    expect(standardCircuits(sim, 'palermo').filter(c => hasPier(sim, c.points))).toHaveLength(4);
  });

  it('keeps ordinary capacity and opens limited overflow in high-volume places', () => {
    const sim = new SimWorld(WORLD, 1);
    earnGoal(sim, 'palermo');
    sim.business.capCircuits.villa = ['caniles'];
    expect(canilCapacity(sim.caps, 'villa')).toBe(40);
    for (let i = 0; i < 160; i++) sim.caps.onWalk('villa', 100);
    expect(canilCapacity(sim.caps, 'villa')).toBe(40);
    for (let i = 0; i < 40; i++) sim.caps.onWalk('villa', 100);
    expect(canilCapacity(sim.caps, 'villa')).toBe(50);
    for (let i = 0; i < 120; i++) sim.caps.onWalk('villa', 100);
    expect(canilCapacity(sim.caps, 'villa')).toBe(60);
    expect(ruleLines(sim, 'villa').find(r => r.id === 'canil')?.long).toContain('60');
    sim.time = 61;
    expect(canilCapacity(sim.caps, 'villa')).toBe(40);
  });
});
