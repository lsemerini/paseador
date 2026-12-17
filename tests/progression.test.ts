import { describe, expect, it } from 'vitest';
import { TUNING } from '../src/config/tuning';
import { STAGE, STAGES } from '../src/config/stages';
import { AUTOMATION, EFFECT, hireCost, UPGRADES, upgradeCost } from '../src/config/upgrades';
import { blockLoop, runBot } from '../src/sim/bot';
import { walkPay } from '../src/sim/clients';
import { checkRoute } from '../src/sim/route';
import { nStar } from '../src/sim/circuits';
import { nice } from '../src/config/progression';
import { infraCost } from '../src/config/local';
import { parseSave, restore, serialize } from '../src/sim/save';
import type { Vec } from '../src/sim/vec';
import { SimWorld } from '../src/sim/world';
import { TILE } from '../src/world/types';
import { WORLD as VILLA_DEL_PARQUE } from '../src/world/map';

const DT = TUNING.sim.dt;
const t = (x: number, y: number): Vec => ({ x: x * TILE, y: y * TILE });
const closed = (r: Vec[]) => [...r, r[0]!];
/** Around the first core block, and around the second (open loops; closed() closes them). */
const ROUTE_A: Vec[] = [t(21.5, 11.8), t(21.5, 3.8), t(3.8, 3.8), t(3.8, 11.8)];
const ROUTE_B: Vec[] = blockLoop(VILLA_DEL_PARQUE.blocks[1]!).slice(0, 4);
const PALERMO_BLOCK = VILLA_DEL_PARQUE.blocks.find((bl) => bl.x > 80)!;
const ROUTES = [ROUTE_A, ROUTE_B];

describe('upgrades', () => {
  it('cost floor(base * growth^level) and growth rates differ', () => {
    for (const u of UPGRADES) {
      expect(upgradeCost(u.id, 0)).toBe(u.baseCost);
      expect(upgradeCost(u.id, 3)).toBe(Math.floor(u.baseCost * u.growth ** 3));
    }
    expect(new Set(UPGRADES.map((u) => u.growth)).size).toBeGreaterThan(4);
    expect(upgradeCost('zapatillas', 0)).toBe(10); // first upgrade: $10
  });

  it('buying spends money, applies the effect and respects max level', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 1);
    expect(sim.buy('correas')).toBe('money');
    sim.business.money = 1e9;
    expect(sim.buy('correas')).toBe('ok');
    expect(sim.business.capacity).toBe(2);
    expect(sim.business.money).toBe(1e9 - upgradeCost('correas', 0));
    expect(sim.buy('reputacion')).toBe('locked');
    sim.openStage(STAGE.cuadra);
    for (let i = 0; i < 10; i++) sim.buy('reputacion');
    expect(sim.business.upgrades.reputacion).toBe(2);
    expect(sim.buy('reputacion')).toBe('max');
  });

  it('Reputación unlocks premium clients that pay more', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 1);
    sim.business.totalWalks = 1000;
    sim.unlockClients();
    const premium = sim.clients.filter((c) => c.tier > 0);
    expect(premium.length).toBeGreaterThan(0);
    expect(premium.every((c) => c.status === 'locked')).toBe(true);
    sim.business.money = 1e9;
    sim.openStage(STAGE.cuadra);
    sim.business.openedAt.cuadra = 0;
    sim.unlockClients();
    sim.buy('reputacion');
    const villaPremium = premium.filter((c) => c.tier === 1 && c.district === 'villa');
    expect(villaPremium.length).toBeGreaterThan(0);
    expect(villaPremium.every((c) => c.status === 'available')).toBe(true);
    expect(walkPay(sim.business, 1, 1, 'villa')).toBeGreaterThan(walkPay(sim.business, 1, 0, 'villa'));
    expect(walkPay(sim.business, 1, 0, 'palermo')).toBeGreaterThan(walkPay(sim.business, 1, 0, 'cuadra'));
  });

  it('Zapatillas makes the walker (and the pack) faster', () => {
    const lap = (level: number) => {
      const sim = new SimWorld(VILLA_DEL_PARQUE, 2);
      sim.business.upgrades.zapatillas = level;
      const goal = t(4, 12);
      let s = 0;
      while (Math.hypot(sim.walker.pos.x - goal.x, sim.walker.pos.y - goal.y) > 3 && s < 20) {
        sim.step(DT, { target: goal, dir: null });
        s += DT;
      }
      return s;
    };
    expect(lap(4)).toBeLessThan(lap(0) / (EFFECT.speed(4) * 0.95));
  });
});

describe('routes', () => {
  const sim = new SimWorld(VILLA_DEL_PARQUE, 1);

  it('accepts a closed circuit along the sidewalks', () => {
    const r = checkRoute(closed(ROUTES[0]!), sim.grid);
    expect(r.ok).toBe(true);
    expect(r.points.length).toBe(4);
    expect(r.length).toBeGreaterThan(700);
  });

  it('rejects short, open and building-crossing routes', () => {
    expect(checkRoute([t(5, 12), t(6, 12), t(5, 12)], sim.grid).problem).toBe('tooShort');
    expect(checkRoute([t(4, 12), t(21, 12), t(21, 4)], sim.grid).problem).toBe('notClosed');
    // Straight through block A.
    expect(checkRoute([t(12, 3.8), t(12, 12), t(14, 12), t(14, 3.8), t(12, 3.8)], sim.grid).problem).toBe('blocked');
  });

  it('simplifies a densely recorded walk without cutting corners', () => {
    const raw: Vec[] = [];
    const corners = closed(ROUTES[0]!);
    for (let i = 0; i < corners.length - 1; i++) {
      const a = corners[i]!;
      const b = corners[i + 1]!;
      for (let s = 0; s < 1; s += 0.05) raw.push({ x: a.x + (b.x - a.x) * s + (s * 37) % 2, y: a.y + (b.y - a.y) * s });
    }
    raw.push({ ...corners[0]! });
    const r = checkRoute(raw, sim.grid);
    expect(r.ok).toBe(true);
    expect(r.points.length).toBeLessThan(raw.length / 4);
    expect(r.points.length).toBeGreaterThanOrEqual(4);
  });

  it('records a route by walking it, closing the loop automatically', () => {
    const s = new SimWorld(VILLA_DEL_PARQUE, 3);
    s.openStage(STAGE.empleados);
    s.addEmployee();
    const start = t(21.5, 11.8);
    s.placeWalker(start);
    s.startRecording(1);
    for (const wp of [t(21.5, 3.8), t(3.8, 3.8), t(3.8, 11.8), t(20.5, 11.8), start]) {
      for (let i = 0; i < 60 * 20 && s.recording; i++) {
        s.step(DT, { target: wp, dir: null });
        if (Math.hypot(s.walker.pos.x - wp.x, s.walker.pos.y - wp.y) < 3) break;
      }
    }
    expect(s.recording).toBeNull();
    expect(s.events.some((e) => e.type === 'routeResult' && e.ok)).toBe(true);
    expect(s.employees[0]!.route).not.toBeNull();
    expect(s.employees[0]!.eligible.size).toBeGreaterThan(3);
  });
});

describe('employees', () => {
  it('only serve doors on their circuit, never take a dog twice, and earn money', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 4);
    sim.openStage(STAGE.empleados);
    sim.unlockAllClients();
    const e = sim.addEmployee(closed(ROUTES[0]!));
    const seen = new Set<number>();
    for (let i = 0; i < 60 * 120; i++) {
      sim.step(DT, { target: null, dir: null });
      for (const ev of sim.events) {
        if (ev.type === 'pickup') {
          expect(e.eligible.has(ev.client)).toBe(true);
          expect(seen.has(ev.dog)).toBe(false);
          seen.add(ev.dog);
        }
      }
      sim.events.length = 0;
      // A client is walked by at most one leash at a time.
      const walking = sim.allDogs().map((d) => d.clientId).filter((c) => c !== null);
      expect(new Set(walking).size).toBe(walking.length);
      expect(e.dogs.length).toBeLessThanOrEqual(sim.employeeCapacity());
    }
    expect(sim.business.stats.autoEarned).toBeGreaterThan(0);
    expect(sim.business.money).toBe(sim.business.stats.autoEarned);
  });

  it('replacing a route settles active walks without double payment', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 5);
    sim.unlockAllClients();
    const e = sim.addEmployee(closed(ROUTES[0]!));
    for (let i = 0; i < 60 * 30 && e.dogs.length < 2; i++) sim.step(DT, { target: null, dir: null });
    expect(e.dogs.length).toBeGreaterThan(0);
    e.dogs[0]!.walked = e.dogs[0]!.required;
    e.dogs[0]!.done = true;
    const before = sim.business.totalWalks;
    expect(sim.assignRoute(e.id, closed(ROUTES[1]!)).ok).toBe(true);
    expect(e.dogs.length).toBe(0);
    expect(sim.business.totalWalks).toBe(before + 1);
    expect(sim.clients.filter((c) => c.status === 'walking')).toHaveLength(0);
  });

  it('employees carry their own leashes: 3, plus one per Mochila level', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 4);
    sim.openStage(STAGE.empleados);
    sim.business.money = 1e12;
    while (sim.buy('correas') === 'ok');
    expect(sim.employeeCapacity()).toBe(3);
    // The Mochila's node needs a first hire (M2: every node's requires is checked).
    expect(sim.canBuy('mochila')).toBe('locked');
    sim.addEmployee(null, 'villa');
    sim.buy('mochila');
    sim.buy('mochila');
    expect(sim.employeeCapacity()).toBe(5);
    // The player's Correas never limit the staff.
    expect(sim.business.capacity).toBe(1 + UPGRADES.find((u) => u.id === 'correas')!.maxLevel);
  });

  it('finds their way onto a route from across the neighbourhood, then keeps looping', () => {
    // Before detours, this start left the paseador walking into the block forever.
    const sim = new SimWorld(VILLA_DEL_PARQUE, 1);
    const e = sim.addEmployee();
    sim.placeEmployee(e.id, t(45, 9));
    expect(sim.assignRoute(e.id, closed(ROUTES[0]!)).ok).toBe(true);
    let stillSeconds = 0;
    let last = e.walker.odometer;
    for (let s = 0; s < 40; s++) {
      for (let i = 0; i < 60; i++) sim.step(DT, { target: null, dir: null });
      stillSeconds = e.walker.odometer - last < 4 ? stillSeconds + 1 : 0;
      expect(stillSeconds).toBeLessThan(3);
      last = e.walker.odometer;
    }
    expect(e.wp).not.toBe(0);
  });

  it('hiring needs the Empleados stage and money; Villa keeps its own ladder of four, every other place a flat price (M3)', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 6);
    expect(sim.canHire()).toBe('locked');
    sim.openStage(STAGE.empleados);
    expect(sim.canHire()).toBe('money');
    expect(sim.canHire('palermo')).toBe('locked');
    sim.business.money = 1e12;
    // Villa: the first four on the x1.75 ladder, counted over Villa's own robots.
    for (let i = 0; i < AUTOMATION.slotsPerArea; i++) {
      expect(sim.hireCost('villa')).toBe(hireCost(i));
      expect(sim.hire()).toBe('ok');
    }
    expect(hireCost(1)).toBeGreaterThan(hireCost(0));
    // Four until the Coordinador.
    expect(sim.canHire()).toBe('max');
    sim.openStage(STAGE.palermo);
    // A remote hire needs the celu (docs/core/07-proposal.md M1): go to Palermo first.
    expect(sim.canHire('palermo')).toBe('locked');
    expect(sim.hireLock('palermo')).toBe('away');
    expect(sim.travel('palermo')).toBe(true);
    // M4: there, but its pioneer goal is yours to walk first (robots would take its dogs).
    expect(sim.hireLock('palermo')).toBe('goal');
    expect(sim.canHire('palermo')).toBe('locked');
    sim.local.addGoal('palermo', 1e6);
    expect(sim.hireLock('palermo')).toBeNull();
    // Palermo: a flat price, nice(0.38 x its infrastructure / N*), the same for every robot there.
    const flat = sim.hireCost('palermo');
    expect(flat).toBe(nice((0.38 * infraCost('palermo')) / nStar(sim, 'palermo')));
    expect(sim.hire('palermo')).toBe('ok');
    expect(sim.employeesIn('palermo')).toHaveLength(1);
    expect(sim.hireCost('palermo')).toBe(flat);
    // ...and Palermo's robots don't move Villa's ladder.
    expect(sim.hireCost('villa')).toBe(sim.hireCost('caballito'));
  });

  it('a route must stay in the employee\'s neighbourhood', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 6);
    sim.openStage(STAGE.palermo);
    const e = sim.addEmployee(null, 'palermo');
    expect(sim.assignRoute(e.id, closed(ROUTE_A)).problem).toBe('wrongArea');
    expect(sim.assignRoute(e.id, blockLoop(PALERMO_BLOCK)).ok).toBe(true);
  });
});

describe('save', () => {
  it('round-trips progress, upgrades and routes', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 7);
    sim.business.money = 1e6;
    sim.buy('correas');
    sim.buy('zapatillas');
    sim.advance();
    sim.advance();
    sim.hire();
    sim.assignRoute(1, closed(ROUTES[0]!));
    sim.business.discovered.push('golden');
    const json = JSON.parse(JSON.stringify(serialize(sim)));

    const fresh = new SimWorld(VILLA_DEL_PARQUE, 7);
    restore(fresh, parseSave(json)!);
    expect(fresh.business.money).toBe(sim.business.money);
    expect(fresh.business.capacity).toBe(2);
    expect(fresh.business.upgrades.zapatillas).toBe(1);
    expect(fresh.business.stage).toBe(STAGE.empleados);
    expect(fresh.business.discovered).toContain('golden');
    expect(fresh.employees).toHaveLength(1);
    expect(fresh.employees[0]!.route).toEqual(sim.employees[0]!.route);
  });

  it('keeps the neighbourhood: stage, area, Palermo staff', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 8);
    sim.openStage(STAGE.palermo);
    sim.addEmployee(blockLoop(PALERMO_BLOCK), 'palermo');
    expect(sim.travel('palermo')).toBe(true);
    const fresh = new SimWorld(VILLA_DEL_PARQUE, 8);
    restore(fresh, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
    expect(fresh.business.stage).toBe(STAGE.palermo);
    expect(fresh.area).toBe('palermo');
    expect(fresh.employees[0]!.area).toBe('palermo');
    expect(fresh.employees[0]!.route).not.toBeNull();
  });

  it('migrates version 1 saves: automation means the Empleados stage', () => {
    const v1 = { version: 1, money: 500, totalWalks: 300, totalEarned: 9000, upgrades: { correas: 3 }, discovered: ['firulais'], automation: true, employees: [{ route: null }] };
    const d = parseSave(v1)!;
    expect(d.stage).toBe(STAGE.empleados);
    const fresh = new SimWorld(VILLA_DEL_PARQUE, 9);
    restore(fresh, d);
    expect(fresh.business.capacity).toBe(4);
    expect(fresh.employees).toHaveLength(1);
    expect(fresh.area).toBe('villa');
  });

  it('rejects garbage and unknown versions', () => {
    expect(parseSave(null)).toBeNull();
    expect(parseSave({ version: 99, money: 1 })).toBeNull();
    expect(parseSave({ version: 1, money: 'lots' })).toBeNull();
  });
});

describe('stages and neighbourhoods', () => {
  it('the next stage is a purchase that opens the fenced blocks', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 1);
    const cuadra = VILLA_DEL_PARQUE.districts.find((d) => d.id === 'cuadra')!.rects[0]!;
    // Some street tile of La cuadra that is open ground on the base map.
    let probe: [number, number] | null = null;
    for (let y = cuadra.y; y < cuadra.y + cuadra.h && !probe; y++)
      for (let x = cuadra.x; x < cuadra.x + cuadra.w && !probe; x++)
        if (!'BR'.includes(VILLA_DEL_PARQUE.ground[y]![x]!)) probe = [x, y];
    expect(probe).not.toBeNull();
    expect(sim.grid.isSolidTile(...probe!)).toBe(true);
    expect(sim.advance()).toBe('money');
    sim.business.money = STAGES[1]!.gateCost;
    expect(sim.advance()).toBe('ok');
    expect(sim.business.stage).toBe(STAGE.cuadra);
    expect(sim.business.money).toBe(0);
    expect(sim.grid.isSolidTile(...probe!)).toBe(false);
    expect(sim.events.some((e) => e.type === 'stage')).toBe(true);
  });

  it('the colectivo takes you to Palermo once it opens, and dogs on the leash go home unpaid', () => {
    const sim = new SimWorld(VILLA_DEL_PARQUE, 2);
    expect(sim.canTravel()).toBe(false);
    expect(sim.travel()).toBe(false);
    sim.openStage(STAGE.palermo);
    sim.unlockAllClients();
    const c = sim.clients.find((cl) => cl.area === 'villa' && cl.status === 'available')!;
    for (let i = 0; i < 60 * 30 && sim.dogs.length === 0; i++) sim.step(DT, { target: c.door, dir: null });
    expect(sim.dogs.length).toBeGreaterThan(0);
    for (const d of sim.dogs) d.walked = d.required;
    const money = sim.business.money;
    expect(sim.travel('palermo')).toBe(true);
    expect(sim.business.money).toBe(money);
    expect(sim.area).toBe('palermo');
    expect(sim.dogs).toHaveLength(0);
    expect(sim.clients.filter((cl) => cl.status === 'walking')).toHaveLength(0);
    const palermo = VILLA_DEL_PARQUE.areas.find((a) => a.id === 'palermo')!.rect;
    expect(sim.walker.pos.x / TILE).toBeGreaterThan(palermo.x);
    expect(sim.travel('villa')).toBe(true);
    expect(sim.area).toBe('villa');
  });
});

describe('economy simulator', () => {
  it('opens each stage near its planned minute and never gets stuck', () => {
    const r = runBot(new SimWorld(VILLA_DEL_PARQUE, 1), 82 * 60);
    expect(r.firstUpgrade!).toBeLessThan(60);
    expect(r.firstCapacity!).toBeLessThan(90);
    // The map stages (1-4); the irrational layers are checked by scripts/economySim.ts.
    STAGES.forEach((st, i) => {
      if (i === 0 || i > STAGE.agencia) return;
      const at = r.stageAt[i];
      expect(at, st.id).not.toBeNull();
      // Within ±15% of the plan (bun run pace checks the whole run).
      expect(at! / 60, st.id).toBeGreaterThan(st.plannedStart * 0.85);
      expect(at! / 60, st.id).toBeLessThan(st.plannedStart * 1.15);
    });
    expect(r.autoEarned).toBeGreaterThan(0);
    expect(r.longestDrought).toBeLessThan(60);
  }, 120_000);
});
