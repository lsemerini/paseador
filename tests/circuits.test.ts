import { describe, expect, it } from 'vitest';
import { CRATER_IDS } from '../src/config/craters';
import { STAGE, type AreaId } from '../src/config/stages';
import { areaAt, districtAt } from '../src/sim/clients';
import { TILE } from '../src/world/types';
import { checkRoute } from '../src/sim/route';
import { blockLoop, circuitTarget, nStar, nextCircuit, shapeCount, standardCircuits } from '../src/sim/circuits';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';
import { earnGoal } from './helpers';

/** Every place open, everything affordable (as tests/saveMigration.test.ts). */
function everywhere(): SimWorld {
  const sim = new SimWorld(WORLD, 3);
  sim.business.money = 1e40;
  sim.openStage(STAGE.espacio);
  sim.openEveryPlace();
  // Coverage is measured after each crater is available to automation.
  for (const c of CRATER_IDS) {
    sim.business.openedAt[c] = sim.business.totalWalks;
    earnGoal(sim, c);
  }
  sim.fenceDistricts();
  // Mars needs a rocket (or the Moon's infrastructure) to be in reach.
  sim.business.upgrades.cohete = 1;
  sim.unlockAllClients();
  sim.events.length = 0;
  return sim;
}

/** ALTURA earned (Bolivia's capability): ida y vuelta lines. */
function altura(sim: SimWorld): void {
  sim.business.local.bolivia = { infra: true, walks: 0, earned: 0, adopted: 0, floor: 0, goal: 80, cap: true };
}

/** Share of an area's doors that are on one of its standard circuits. */
function onLine(sim: SimWorld, a: AreaId): number {
  const on = new Set<number>();
  for (const c of standardCircuits(sim, a)) for (const id of c.doors) on.add(id);
  return on.size / sim.clients.filter((c) => c.area === a).length;
}

/** LA LÍNEA in M1: Caballito inaugurated. */
function laLinea(sim: SimWorld): void {
  sim.business.local.caballito = { infra: true, walks: 0, earned: 0, adopted: 0, floor: 0, goal: 80, cap: true };
}

describe('standard circuits (La Línea)', () => {
  it('every place has min(circuitTarget, shapes) standard circuits (at least 5), each one assignRoute accepts', () => {
    const sim = everywhere();
    for (const withAltura of [false, true]) {
      if (withAltura) altura(sim);
      const small: string[] = [];
      for (const a of sim.openAreas()) {
        const list = standardCircuits(sim, a);
        expect(list.length, a).toBe(Math.min(circuitTarget(sim, a), shapeCount(sim, a)));
        if (list.length < 5) small.push(`${a}: ${list.length}`);
        expect(new Set(list.map((c) => c.id)).size, a).toBe(list.length);
        for (const c of list) {
          expect(c.area).toBe(a);
          expect(c.id).toMatch(new RegExp(`^${a}:c\\d+$`));
          expect(c.doors.length, c.id).toBeGreaterThan(0);
          const check = checkRoute(c.points, sim.grid);
          expect(check.ok, c.id).toBe(true);
          expect(check.points.every((p) => areaAt(sim.location, p) === a), c.id).toBe(true);
          const e = sim.addEmployee(null, a);
          expect(sim.assignRoute(e.id, c.points).ok, c.id).toBe(true);
          expect([...e.eligible].sort((x, y) => x - y), c.id).toEqual([...c.doors].sort((x, y) => x - y));
        }
      }
      expect(small, 'places with fewer than 5 standard circuits').toEqual([]);
    }
    // La Boca and Belgrano have 5 shapes on today's map.
    expect(shapeCount(sim, 'laboca')).toBe(5);
    expect(shapeCount(sim, 'belgrano')).toBe(5);
  });

  it('N* is clamp(round(doors / 25), 6, 12): 6 everywhere, Colombia 7, Brasil 10, Argentina 12', () => {
    const sim = everywhere();
    const odd: Record<string, number> = {};
    for (const a of sim.openAreas()) if (nStar(sim, a) !== 6) odd[a] = nStar(sim, a);
    expect(odd).toEqual({ colombia: 7, brasil: 10, argentina: 12 });
    // On the Moon each inaugurated crater base adds 2.
    const n = circuitTarget(sim, 'luna');
    sim.business.local.tycho = { infra: true, walks: 0, earned: 0, adopted: 0, floor: 0, goal: 0, cap: true };
    expect(circuitTarget(sim, 'luna')).toBe(n + 2);
  });

  it('doors on standard circuits: at least 90% everywhere but four places, which hold today\'s numbers', () => {
    const sim = everywhere();
    // Without ALTURA, loops only: Chile (71%) and the Guianas (74%) are under 90% too.
    const before: Record<string, number> = { belgrano: 0.7, bolivia: 0.86, peru: 0.8, luna: 0.34, chile: 0.69, guianas: 0.72 };
    for (const a of sim.openAreas()) expect(onLine(sim, a), a).toBeGreaterThanOrEqual(before[a] ?? 0.9);
    altura(sim);
    const after: Record<string, number> = { belgrano: 0.7, bolivia: 0.86, peru: 0.8, luna: 0.62 };
    for (const a of sim.openAreas()) expect(onLine(sim, a), a).toBeGreaterThanOrEqual(after[a] ?? 0.9);
  });

  it('on the Moon a crater base is never chained with another district', () => {
    const sim = everywhere();
    altura(sim);
    const loc = sim.location;
    for (const c of standardCircuits(sim, 'luna')) {
      for (const i of c.blocks) {
        const b = loc.blocks[i]!;
        expect(districtAt(loc, { x: (b.x + b.w / 2) * TILE, y: (b.y + b.h) * TILE }), c.id).toBe(c.district);
      }
    }
    expect(standardCircuits(sim, 'luna').some((c) => c.district !== 'luna')).toBe(true);
  });

  it('blockLoop is still exported by the bot for old imports', async () => {
    const bot = await import('../src/sim/bot');
    expect(bot.blockLoop).toBe(blockLoop);
  });

  it('before La Línea a hire has no route; after it, the hire comes with a standard circuit', () => {
    const sim = new SimWorld(WORLD, 5);
    sim.business.money = 1e9;
    sim.openStage(STAGE.empleados);
    sim.unlockAllClients();
    expect(sim.standardCircuitsOn()).toBe(false);
    expect(sim.hire()).toBe('ok');
    expect(sim.employees[0]!.route).toBeNull();
    expect(sim.employees[0]!.circuit).toBeNull();

    laLinea(sim);
    expect(sim.standardCircuitsOn()).toBe(true);
    expect(sim.hire()).toBe('ok');
    const e = sim.employees[1]!;
    expect(e.route).not.toBeNull();
    expect(e.circuit).toMatch(/^villa:c\d+$/);
    expect(e.eligible.size).toBeGreaterThan(0);
    // The one hired before gets a free circuit by itself within a second.
    for (let i = 0; i < 70; i++) sim.step(1 / 60, { target: null, dir: null });
    expect(sim.employees[0]!.circuit).not.toBeNull();
    expect(sim.employees[0]!.circuit).not.toBe(e.circuit);
  });

  it('nextCircuit takes the free circuit with the most unserved doors and never a taken one', () => {
    const sim = everywhere();
    laLinea(sim);
    const seen = new Set<string>();
    const n = standardCircuits(sim, 'palermo').length;
    for (let i = 0; i < n; i++) {
      const c = nextCircuit(sim, 'palermo')!;
      expect(c).not.toBeNull();
      expect(seen.has(c.id)).toBe(false);
      seen.add(c.id);
      const e = sim.addEmployee(null, 'palermo');
      expect(sim.giveCircuit(e)).toBe(true);
      expect(e.circuit).toBe(c.id);
    }
    expect(nextCircuit(sim, 'palermo')).toBeNull();
  });
});

describe('El celu: hiring from anywhere', () => {
  it('a remote hire is locked without the celu, and needs the place inaugurated with it', () => {
    const sim = new SimWorld(WORLD, 5);
    sim.business.money = 1e12;
    sim.openStage(STAGE.palermo);
    sim.openEveryPlace();
    expect(sim.area).toBe('villa');
    expect(sim.canHire('villa')).toBe('ok');
    expect(sim.canHire('palermo')).toBe('locked');
    expect(sim.hireLock('palermo')).toBe('away');
    expect(sim.canBuyDevice('celu')).toBe('locked');

    laLinea(sim);
    expect(sim.canBuyDevice('celu')).toBe('ok');
    expect(sim.buyDevice('celu')).toBe('ok');
    expect(sim.hasDevice('celu')).toBe(true);
    expect(sim.business.device).toBe(1);
    expect(sim.canBuyDevice('celu')).toBe('max');
    // Palermo is not inaugurated yet: still locked from afar.
    expect(sim.hireLock('palermo')).toBe('infra');
    expect(sim.canHire('palermo')).toBe('locked');
    // Caballito is: hire there from Villa, onto a standard circuit.
    expect(sim.canHire('caballito')).toBe('ok');
    expect(sim.hire('caballito')).toBe('ok');
    const e = sim.employeesIn('caballito')[0]!;
    expect(e.route).not.toBeNull();
    expect(e.circuit).toMatch(/^caballito:/);
  });

  it('with the celu you can travel without the stop', () => {
    const sim = new SimWorld(WORLD, 5);
    sim.business.money = 1e12;
    sim.openStage(STAGE.palermo);
    sim.openEveryPlace();
    expect(sim.atStop()).toBe(false);
    expect(sim.canTravelNow()).toBe(false);
    laLinea(sim);
    sim.buyDevice('celu');
    expect(sim.canTravelNow()).toBe(true);
  });

  it('the celu costs what the progression node says', async () => {
    const { price } = await import('../src/config/progression');
    const sim = new SimWorld(WORLD, 5);
    expect(sim.devicePrice('celu')).toBe(price('dev:celu'));
    expect(price('dev:celu')).toBe(40000);
    expect(price('stage:palermo')).toBe(100000);
  });
});

describe('the demand meter', () => {
  it('reads low for an unstaffed place and fills as walkers work its circuits', () => {
    const sim = everywhere();
    laLinea(sim);
    const d0 = sim.demand.of('belgrano');
    expect(d0.staffed).toBe(0);
    expect(d0.circuits).toBeGreaterThan(0);
    expect(d0.atendida).toBeLessThan(0.2);
    for (let i = 0; i < d0.circuits; i++) sim.giveCircuit(sim.addEmployee(null, 'belgrano'));
    for (let i = 0; i < 60 * 70; i++) sim.step(1 / 60, { target: null, dir: null });
    const d1 = sim.demand.of('belgrano');
    expect(d1.staffed).toBe(d0.circuits);
    expect(d1.atendida).toBeGreaterThan(d0.atendida);
  });

  it('recording a ruta de autor over a standard hire makes it a hand route (circuit null)', () => {
    const sim = everywhere();
    laLinea(sim);
    const e = sim.addEmployee(null, 'palermo');
    expect(sim.giveCircuit(e)).toBe(true);
    expect(e.circuit).not.toBeNull();
    const other = standardCircuits(sim, 'palermo').find((c) => c.id !== e.circuit)!;
    expect(sim.assignRoute(e.id, other.points).ok).toBe(true);
    expect(e.circuit).toBeNull();
  });
});
