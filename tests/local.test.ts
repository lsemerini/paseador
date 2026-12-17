import { describe, expect, it } from 'vitest';
import { CITIES } from '../src/config/cities';
import { INFRA, LOCAL, RULE_AREAS, infraCost, type RuleArea } from '../src/config/local';
import { CAPS } from '../src/config/capabilities';
import { STAGE, type AreaId } from '../src/config/stages';
import { TUNING } from '../src/config/tuning';
import { walkPay } from '../src/sim/clients';
import { areasNeedingInfra, buyInfra, isPioneering, ruleGoal } from '../src/sim/local';
import { parseSave, restore, serialize } from '../src/sim/save';
import { NO_INPUT } from '../src/sim/walker';
import { centre } from '../src/sim/localSpots';
import type { DogState } from '../src/sim/dogs';
import { SimWorld } from '../src/sim/world';
import { AREA_ORIGIN } from '../src/world/layout';
import { WORLD, districtAnchor } from '../src/world/map';
import { TILE } from '../src/world/types';
import { earnGoal } from './helpers';

const DT = TUNING.sim.dt;

/** A world with every place open (Espacio, every franchise, Mars). */
function everywhere(seed = 3): SimWorld {
  const sim = new SimWorld(WORLD, seed);
  sim.business.money = 1e40;
  sim.openStage(STAGE.espacio);
  (sim.business.upgrades as Record<string, number>)['cohete'] = 1;
  sim.openEveryPlace();
  sim.business.money = 0;
  sim.events.length = 0;
  return sim;
}

const clientIn = (sim: SimWorld, a: AreaId) => sim.clients.find((c) => c.area === a)!;
const go = (sim: SimWorld, a: AreaId) => {
  if (sim.area !== a) expect(sim.travel(a)).toBe(true);
};
/** Automatic income of `perMin` $/min in the ledger window. */
const autoIncome = (sim: SimWorld, perMin: number) => sim.business.ledger.push({ t: sim.time, amount: perMin, auto: true, src: 'ground' });
const giveInfra = (sim: SimWorld, a: RuleArea) => {
  earnGoal(sim, a);
  sim.business.money += infraCost(a);
  expect(sim.buyInfra(a)).toBe('ok');
};
const clientDog = (sim: SimWorld, a: AreaId) => {
  const c = sim.clients.find((x) => x.area === a && x.status !== 'walking')!;
  const d = sim.addDog('mestizo');
  d.clientId = c.id;
  return d;
};

describe('pioneer goals (M2)', () => {
  it('the infrastructure is locked until the goal; the goal earns the capability once', () => {
    const sim = everywhere();
    sim.business.money = 1e40;
    expect(sim.canBuyInfra('recoleta')).toBe('locked');
    expect(sim.local.goalProgress('recoleta')).toEqual({ points: 0, need: 80 });
    sim.local.addGoal('recoleta', 79);
    expect(sim.canBuyInfra('recoleta')).toBe('locked');
    sim.local.addGoal('recoleta', 5);
    expect(sim.local.goalProgress('recoleta')).toEqual({ points: 80, need: 80 });
    expect(sim.events.filter((e) => e.type === 'capability' && e.area === 'recoleta')).toEqual([{ type: 'capability', area: 'recoleta', id: 'premium' }]);
    sim.local.addGoal('recoleta', 5);
    expect(sim.events.filter((e) => e.type === 'capability')).toHaveLength(1);
    expect(sim.canBuyInfra('recoleta')).toBe('ok');
    // Crater bases too (CRATER_GOAL).
    giveInfra(sim, 'luna');
    sim.business.money = 1e40;
    expect(sim.buyCrater('copernico')).toBe('ok');
    expect(sim.canBuyCraterInfra('copernico')).toBe('locked');
    sim.local.addGoal('copernico', 12);
    expect(sim.canBuyCraterInfra('copernico')).toBe('ok');
  });

  it('a goal counts dogs: 80 plain dogs or 27 that did the local thing', () => {
    const sim = everywhere();
    go(sim, 'palermo');
    const c = clientIn(sim, 'palermo');
    for (let i = 0; i < 79; i++) sim.local.pay(c, 10_000 + i, false, 1000);
    expect(sim.local.goalDone('palermo')).toBe(false);
    sim.local.pay(c, 20_000, false, 1000);
    expect(sim.local.goalDone('palermo')).toBe(true);
    // Robots never count.
    const other = everywhere();
    const oc = clientIn(other, 'palermo');
    for (let i = 0; i < 200; i++) other.local.pay(oc, 10_000 + i, true, 1000);
    expect(other.local.goalProgress('palermo').points).toBe(0);
    // Dogs that ran through the canil: 3 points each.
    go(other, 'palermo');
    const canil = other.local.canils[0]!;
    for (let i = 0; i < 27; i++) {
      expect(other.local.goalDone('palermo'), `dog ${i}`).toBe(false);
      const d = clientDog(other, 'palermo');
      d.pos = { x: canil.x + canil.w / 2, y: canil.y + canil.h / 2 };
      other.local.step(DT, NO_INPUT);
      expect(other.local.didLocal(d.id)).toBe(true);
      other.local.pay(other.clientOf(d)!, d.id, false, 1000);
      other.removeDog(d.id);
    }
    expect(other.local.goalDone('palermo')).toBe(true);
    // La Biela's tip is not Recoleta's rule.
    expect(sim.local.didLocal(424242)).toBe(false);
  });

  it('Chile: each adoption is 3 points', () => {
    const sim = everywhere();
    sim.local.addGoal('chile', 0);
    const before = sim.local.goalProgress('chile').points;
    (sim.local as unknown as { adopt: (q: unknown[], at: unknown) => void }).adopt([sim.local.quiltros[0]!], clientIn(sim, 'chile'));
    expect(sim.local.goalProgress('chile').points).toBe(before + 3);
  });
});

describe('local rules: economics', () => {
  it('automation earns 10% in a place without its infrastructure, fully (plus the bonus) after', () => {
    const sim = everywhere();
    for (const a of RULE_AREAS) {
      const c = clientIn(sim, a);
      expect(sim.local.pay(c, 1, true, 1000).amount, a).toBeCloseTo(1000 * LOCAL.preInfraAutoMul);
      giveInfra(sim, a);
      expect(sim.local.pay(c, 1, true, 1000).amount, a).toBeCloseTo(1000 * INFRA[a].autoBonus);
    }
    // Villa del Parque has no rule: automation always pays in full.
    expect(sim.local.pay(clientIn(sim, 'villa'), 1, true, 1000).amount).toBe(1000);
  });

  it('a hand pack pays 6 s of what the place lacks (each dog its share), never less than normal; the ceiling freezes at the inauguration (M3)', () => {
    const sim = everywhere();
    sim.business.capacity = 6;
    // Brasil's planned share is 0.5: while you open it its ceiling is the ground income elsewhere.
    const worth = (ceiling: number) => (ceiling * LOCAL.pioneerSeconds) / 60 / 6;
    const c = clientIn(sim, 'brasil');
    expect(sim.local.pay(c, 1, false, 500)).toEqual({ amount: 500, pioneer: true });
    autoIncome(sim, 6e12);
    expect(sim.local.pay(c, 1, false, 500).amount).toBeCloseTo(worth(6e12));
    autoIncome(sim, 6e12);
    expect(sim.local.pay(c, 1, false, 500).amount).toBeCloseTo(worth(12e12));
    // Hand pay (booked as 'hand'), the sky and the engine never raise it: no feedback loop, no squatting on balloons.
    sim.earn(1e15, false);
    sim.earn(1e15, true, 'sky');
    sim.earn(1e15, false, 'engine');
    expect(sim.local.handWorth('brasil')).toBeCloseTo(worth(12e12));
    // A walk that pays more than its hand worth keeps its pay.
    expect(sim.local.pay(c, 1, false, 1e13).amount).toBe(1e13);
    expect(sim.business.local.brasil!.walks).toBe(4);
    giveInfra(sim, 'brasil');
    expect(sim.business.local.brasil!.ceiling).toBeCloseTo(12e12);
    // After the infrastructure: no longer a pioneer walk, the same pay that day...
    expect(sim.local.pay(c, 1, false, 500)).toEqual({ amount: worth(12e12), pioneer: false });
    // ...and it never follows the empire again.
    autoIncome(sim, 1e14);
    expect(sim.local.pay(c, 1, false, 500).amount).toBeCloseTo(worth(12e12));
    expect(sim.local.pay(c, 1, false, 1e13).amount).toBe(1e13);
    // Villa pays the normal walk.
    expect(sim.local.pay(clientIn(sim, 'villa'), 1, false, 500)).toEqual({ amount: 500, pioneer: false });
  });

  it('an unstaffed old place pays by hand no more than its frozen ceiling (M3)', () => {
    const sim = everywhere();
    sim.business.capacity = 6;
    autoIncome(sim, 3e9);
    giveInfra(sim, 'palermo');
    const frozen = sim.business.local.palermo!.ceiling!;
    expect(frozen).toBeGreaterThan(0);
    const cap = (frozen * LOCAL.pioneerSeconds) / 60 / 6;
    // The empire grows a thousandfold: a pack walked in Palermo is still worth 6 s of its frozen ceiling.
    autoIncome(sim, 3e12);
    const c = clientIn(sim, 'palermo');
    expect(sim.local.handWorth('palermo')).toBeLessThanOrEqual(cap * 1.000001);
    expect(sim.local.pay(c, 1, false, 1).amount).toBeLessThanOrEqual(cap * 1.000001);
    // A place being opened now (Brasil, share 0.5) is worth the live empire instead.
    expect(sim.local.handWorth('brasil')).toBeGreaterThan(cap * 100);
  });

  it('a real delivery by an employee pays 10% before the Canil propio', () => {
    const sim = new SimWorld(WORLD, 4);
    sim.openStage(STAGE.palermo);
    const e = sim.addEmployee(null, 'palermo');
    const c = clientIn(sim, 'palermo');
    sim.placeEmployee(e.id, c.door);
    c.status = 'available';
    e.eligible = new Set([c.id]);
    sim.step(DT, NO_INPUT);
    const dog = e.dogs[0]!;
    expect(dog).toBeDefined();
    dog.done = true;
    const before = sim.business.money;
    sim.step(DT, NO_INPUT);
    const paid = sim.business.money - before;
    const full = walkPay(sim.business, 1, c.tier, c.district);
    expect(paid).toBeGreaterThan(0);
    expect(paid).toBeLessThanOrEqual(full * 0.1 * 1.5 * 1.01 * 3); // 10% (breed, tier, tip and growth aside)
    expect(sim.events.some((ev) => ev.type === 'deliver' && ev.employee === e.id && ev.pioneer === false)).toBe(true);
  });

  it('buying the infrastructure costs its price and inaugurates the place; the capability, not the inauguration, lifts every walk (M3)', () => {
    const sim = everywhere();
    // Locked until its pioneer goal (M2), then only money stands in the way.
    expect(sim.buyInfra('brasil')).toBe('locked');
    const before = walkPay(sim.business, 1, 0, 'villa');
    earnGoal(sim, 'brasil');
    // HUBS earned: the company's lift (config/capabilities.ts), on every walk.
    const lifted = walkPay(sim.business, 1, 0, 'villa');
    expect(lifted).toBe(Math.round(before * CAPS.brasil.lift!));
    expect(sim.buyInfra('brasil')).toBe('money');
    sim.business.money = infraCost('brasil');
    expect(buyInfra(sim, 'brasil')).toBe('ok');
    expect(sim.business.money).toBe(0);
    expect(sim.buyInfra('brasil')).toBe('max');
    expect(sim.events.some((e) => e.type === 'infra' && e.area === 'brasil')).toBe(true);
    // The inauguration multiplies nothing elsewhere any more (its old ×inaugMul is folded into the place's own pay).
    expect(walkPay(sim.business, 1, 0, 'villa')).toBe(lifted);
    expect(sim.objectiveContext().citiesOpen).toBe(1);
    expect(areasNeedingInfra(sim)).not.toContain('brasil');
    expect(sim.buyInfra('villa')).toBe('max');
    // A place you can't reach yet can't be built in.
    const early = new SimWorld(WORLD, 1);
    early.business.money = 1e40;
    expect(early.buyInfra('nordelta')).toBe('locked');
    expect(isPioneering(early, 'palermo')).toBe(false);
  });

  it('every infrastructure has a positive price and a planned minute after its place opens', () => {
    for (const a of RULE_AREAS) {
      expect(infraCost(a), a).toBeGreaterThan(0);
      expect(INFRA[a].plannedMinute).toBeGreaterThan(0);
    }
    expect(infraCost('marte')).toBeGreaterThan(infraCost('palermo'));
  });
});

describe('local rules: by hand', () => {
  it('Palermo: a dog that runs through a canil pays x2; employees only once the canil is yours', () => {
    const sim = everywhere();
    go(sim, 'palermo');
    expect(sim.local.canils.length).toBeGreaterThan(0);
    const r = sim.local.canils[0]!;
    const d = clientDog(sim, 'palermo');
    d.pos.x = r.x + r.w / 2;
    d.pos.y = r.y + r.h / 2;
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(d.id)).toBe(INFRA.palermo.ruleMul);
    expect(sim.events.some((e) => e.type === 'local' && e.kind === 'canil')).toBe(true);
    expect(ruleGoal(sim).kind).toBe('canil');
  });

  it('Nordelta: a loop around the lake tags the pack x2', () => {
    const sim = everywhere();
    go(sim, 'nordelta');
    const d = clientDog(sim, 'nordelta');
    for (const m of sim.local.loopMarks) {
      sim.placeWalker(m);
      sim.local.step(DT, NO_INPUT);
      expect(sim.grid.boxBlocked(m.x, m.y, 4), `${m.x},${m.y}`).toBe(false);
    }
    expect(sim.local.tag(d.id)).toBe(INFRA.nordelta.ruleMul);
    expect(sim.events.some((e) => e.type === 'local' && e.kind === 'loopDone')).toBe(true);
  });

  it('Uruguay (Montevideo): the dog only comes out after a mate at the door, and pays x2', () => {
    const sim = everywhere();
    go(sim, 'uruguay');
    const c = sim.clients.find((x) => x.area === 'uruguay' && x.status === 'available')!;
    sim.placeWalker(c.door);
    sim.step(DT, NO_INPUT);
    expect(c.status).toBe('available');
    for (let s = 0; s < LOCAL.mateTime + 0.3; s += DT) sim.step(DT, NO_INPUT);
    expect(c.status).toBe('walking');
    expect(sim.local.tag(c.dogId!)).toBe(INFRA.uruguay.ruleMul);
  });

  it('Brasil (São Paulo): a tower door hands over every dog of the block', () => {
    const sim = everywhere();
    sim.business.capacity = 20;
    go(sim, 'brasil');
    const c = sim.clients.find((x) => x.district === 'saopaulo' && sim.clients.filter((o) => o.home?.key === x.home?.key).length > 1)!;
    const block = sim.clients.filter((o) => o.home?.key === c.home!.key);
    for (const o of block) o.status = 'available';
    sim.placeWalker(c.door);
    sim.step(DT, NO_INPUT);
    expect(block.every((o) => o.status === 'walking')).toBe(true);
    expect(sim.clientDogs()).toBe(block.length);
  });

  it('Chile (Santiago): quiltros follow you and are adopted at a door (paid, a new client)', () => {
    const sim = everywhere();
    go(sim, 'chile');
    expect(sim.local.quiltros.length).toBeGreaterThan(0);
    const q = sim.local.quiltros[0]!;
    sim.placeWalker(q.home);
    sim.local.step(DT, NO_INPUT);
    expect(q.state).toBe('follow');
    const locked = sim.clients.filter((c) => c.district === 'santiago' && c.status === 'locked').length;
    const door = sim.clients.filter((c) => c.area === 'chile').sort((a, b) => Math.hypot(b.door.x - q.home.x, b.door.y - q.home.y) - Math.hypot(a.door.x - q.home.x, a.door.y - q.home.y))[0]!.door;
    const money = sim.business.money;
    sim.placeWalker(door);
    sim.local.step(DT, NO_INPUT);
    expect(q.state).toBe('away');
    expect(sim.business.local.chile!.adopted).toBe(1);
    expect(sim.business.money).toBeGreaterThan(money);
    expect(sim.business.discovered).toContain('mestizo');
    if (locked > 0) expect(sim.clients.filter((c) => c.district === 'santiago' && c.status === 'locked').length).toBe(locked - 1);
    // After the Refugio, each adopted quiltro adds to robot pay there.
    giveInfra(sim, 'chile');
    expect(sim.local.pay(clientIn(sim, 'chile'), 1, true, 1000).amount).toBeCloseTo(1000 * 1.05);
  });

  it('Brasil (Rio): a dog that walks the sand pays x3; robots sink there until the tracks', () => {
    const sim = everywhere();
    go(sim, 'brasil');
    const rio = districtAnchor(WORLD, 'rio');
    const sand = { x: (rio.x + 30) * TILE, y: (rio.y + 37.5) * TILE };
    const robot = sim.addEmployee(null, 'brasil');
    robot.walker.pos.x = sand.x;
    robot.walker.pos.y = sand.y;
    expect(sim.local.speedMul(robot.walker, 'brasil', true)).toBe(LOCAL.robotSandSpeed);
    giveInfra(sim, 'brasil');
    expect(sim.local.speedMul(robot.walker, 'brasil', true)).toBe(1);
    const d = clientDog(sim, 'brasil');
    d.pos.x = sand.x;
    d.pos.y = sand.y;
    sim.local.step(DT, NO_INPUT);
    d.odometer += LOCAL.beachDistance + 1;
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(d.id)).toBe(INFRA.brasil.ruleMul);
  });

  it('Perú (Lima): pushing off the Malecón glides you down to the beach', () => {
    const sim = everywhere();
    go(sim, 'peru');
    const lima = districtAnchor(WORLD, 'lima');
    const start = { x: (lima.x + 36) * TILE, y: (lima.y + 30.5) * TILE };
    sim.placeWalker(start);
    for (let s = 0; s < 1.5; s += DT) sim.step(DT, { target: null, dir: { x: 0, y: 1 } });
    expect(sim.walker.pos.y / TILE - lima.y).toBeGreaterThan(36.5);
    expect(sim.events.some((e) => e.type === 'local' && e.kind === 'glide')).toBe(true);
  });

  it('Colombia (Bogotá): the ciclovía speeds you up and counts double; robots only with chargers', () => {
    const sim = everywhere();
    go(sim, 'colombia');
    const bog = districtAnchor(WORLD, 'bogota');
    const v = { x: (bog.x + 10) * TILE, y: (bog.y + 36.5) * TILE };
    expect(sim.location.ground[Math.floor(v.y / TILE)]![Math.floor(v.x / TILE)]).toBe('v');
    sim.placeWalker(v);
    expect(sim.local.speedMul(sim.walker, 'colombia', null)).toBe(LOCAL.cicloviaSpeed);
    expect(sim.local.walkBonus(v.x, v.y)).toBe(LOCAL.cicloviaWalk);
    expect(sim.local.speedMul(sim.walker, 'colombia', true)).toBe(1);
    giveInfra(sim, 'colombia');
    expect(sim.local.speedMul(sim.walker, 'colombia', true)).toBe(LOCAL.cicloviaSpeed);
  });

  it('Luna: pushing into a crater hops you over it', () => {
    const sim = everywhere();
    go(sim, 'luna');
    const o = AREA_ORIGIN.luna;
    const g = sim.location.ground;
    // A crater with regolith on both sides, pushing right.
    let spot: { x: number; y: number } | null = null;
    for (let y = o.y + 2; y < o.y + 40 && !spot; y++)
      for (let x = o.x + 2; x < o.x + 60 && !spot; x++)
        if (g[y]![x] === 'x' && g[y]![x - 1] === 'x' && g[y]![x + 1] === 'o' && g[y - 1]![x] === 'x' && g[y + 1]![x] === 'x') spot = { x, y };
    expect(spot).not.toBeNull();
    sim.placeWalker({ x: (spot!.x + 0.5) * TILE, y: (spot!.y + 0.5) * TILE });
    const x0 = sim.walker.pos.x;
    for (let s = 0; s < 1.2; s += DT) sim.step(DT, { target: null, dir: { x: 1, y: 0 } });
    expect(sim.events.some((e) => e.type === 'local' && e.kind === 'hop')).toBe(true);
    expect(sim.walker.pos.x - x0).toBeGreaterThan(2 * TILE);
  });

  it('Marte: a storm out in the open loses your dogs, but not at a dome door or after the Cúpula', () => {
    const s = LOCAL.storm;
    const storm = (sim: SimWorld) => {
      sim.local.stormT = s.calm + s.warn + 0.01;
      for (let k = 0; k < s.grace + 1; k += DT) sim.step(DT, NO_INPUT);
    };
    const sim = everywhere();
    go(sim, 'marte');
    clientDog(sim, 'marte');
    clientDog(sim, 'marte');
    storm(sim);
    expect(sim.clientDogs()).toBe(0);
    expect(sim.events.some((e) => e.type === 'local' && e.kind === 'stormLoss')).toBe(true);

    const sheltered = everywhere();
    go(sheltered, 'marte');
    sheltered.placeWalker({ x: sheltered.local.shelters[0]!.x + 4, y: sheltered.local.shelters[0]!.y + 4 });
    sheltered.business.capacity = 0; // don't pick up the dome's dog meanwhile
    clientDog(sheltered, 'marte');
    storm(sheltered);
    expect(sheltered.clientDogs()).toBe(1);

    const domed = everywhere();
    go(domed, 'marte');
    giveInfra(domed, 'luna');
    giveInfra(domed, 'marte');
    clientDog(domed, 'marte');
    storm(domed);
    expect(domed.clientDogs()).toBe(1);
  });
});

describe('local rules: buying the infrastructure is never a downgrade', () => {
  it('every place: by hand and automated walks pay at least as much right after buying it', () => {
    const sim = everywhere();
    autoIncome(sim, 6e9);
    for (const a of RULE_AREAS) {
      const c = clientIn(sim, a);
      const hand = sim.local.pay(c, 1, false, 500).amount;
      const auto = sim.local.pay(c, 1, true, 500).amount;
      expect(hand, a).toBeGreaterThan(500);
      giveInfra(sim, a);
      expect(sim.local.pay(c, 1, false, 500).amount, a).toBeGreaterThanOrEqual(hand);
      expect(sim.local.pay(c, 1, true, 500).amount, a).toBeGreaterThanOrEqual(auto);
      // M3: the place's ceiling is frozen that day, so its hand pay never drops below today's while it stays unstaffed.
      expect(sim.business.local[a]!.ceiling ?? 0, a).toBeGreaterThan(0);
      autoIncome(sim, 6e9);
      expect(sim.local.pay(c, 1, false, 500).amount, a).toBeGreaterThanOrEqual(hand);
    }
  });
});

/** A client dog of `a` on an employee's leash. */
const employeeDog = (sim: SimWorld, a: AreaId) => {
  const e = sim.addEmployee(null, a);
  e.robot = true;
  const d = clientDog(sim, a);
  sim.dogs.splice(sim.dogs.indexOf(d), 1);
  e.dogs.push(d);
  return { e, d };
};
const stepFor = (sim: SimWorld, s: number) => {
  for (let k = 0; k < s; k += DT) sim.local.step(DT, NO_INPUT);
};
const put = (d: DogState, p: { x: number; y: number }) => {
  d.pos.x = p.x;
  d.pos.y = p.y;
};
const walkTo = (sim: SimWorld, p: { x: number; y: number }, step = 1) => {
  sim.walker.pos.x = p.x;
  sim.walker.pos.y = p.y;
  sim.walker.stepDist = step;
  sim.local.step(DT, NO_INPUT);
};
const bonus = (sim: SimWorld, label: string) => sim.events.some((e) => e.type === 'local' && e.kind === 'bonus' && e.label === label);

describe('local rules: the new places', () => {
  it('every rule gives the bot a goal', () => {
    const sim = everywhere();
    for (const a of RULE_AREAS) expect(ruleGoal(sim, a).kind, a).not.toBe('none');
  });

  it('Caballito: board at a parada while the tram stops, ride to the next one, the dogs pay x2; the abono pays employees more', () => {
    const sim = everywhere();
    go(sim, 'caballito');
    sim.business.capacity = 0;
    const stops = sim.local.spots.caballito.stops;
    while (sim.local.tram()?.stop !== 0) sim.time += 0.05;
    sim.placeWalker(centre(stops[0]!));
    const d = clientDog(sim, 'caballito');
    sim.step(DT, NO_INPUT);
    expect(sim.local.tramRide).toEqual({ to: 1 });
    expect(sim.local.away()).toBe(true);
    for (let k = 0; k < 20 && sim.local.tramRide; k += DT) sim.step(DT, { target: null, dir: { x: 0, y: 1 } });
    expect(sim.local.tramRide).toBeNull();
    expect(Math.abs(sim.walker.pos.x - centre(stops[1]!).x)).toBeLessThan(4);
    expect(sim.local.tag(d.id)).toBe(2);
    expect(bonus(sim, 'tram')).toBe(true);
    giveInfra(sim, 'caballito');
    expect(INFRA.caballito.autoBonus).toBeGreaterThan(1);
    expect(sim.local.pay(clientIn(sim, 'caballito'), 999, true, 1000).amount).toBe(1000 * INFRA.caballito.autoBonus);
  });

  it('Recoleta: portico, Evita, portico pays x2; cats make the dogs pull until the Convenio', () => {
    const sim = everywhere();
    go(sim, 'recoleta');
    const s = sim.local.spots.recoleta;
    const d = clientDog(sim, 'recoleta');
    walkTo(sim, centre(s.portico));
    walkTo(sim, centre(s.evita));
    expect(sim.local.tag(d.id)).toBe(1);
    walkTo(sim, centre(s.portico));
    expect(sim.local.tag(d.id)).toBe(INFRA.recoleta.ruleMul);
    put(d, s.cats[0]!);
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.speedMul(sim.walker, 'recoleta', null)).toBe(LOCAL.cat.slow);
    giveInfra(sim, 'recoleta');
    sim.time += 10;
    put(d, s.cats[1]!);
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.speedMul(sim.walker, 'recoleta', null)).toBe(1);
  });

  it('Belgrano: the dragon (sim-owned) blesses dogs near it; after the Farolitos, robots under the arch', () => {
    const sim = everywhere();
    go(sim, 'belgrano');
    const y0 = sim.local.dragon().y;
    sim.time += 10;
    expect(sim.local.dragon().y).not.toBe(y0);
    const d = clientDog(sim, 'belgrano');
    put(d, sim.local.dragon());
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(d.id)).toBe(2);
    const { e, d: rd } = employeeDog(sim, 'belgrano');
    sim.placeEmployee(e.id, centre(sim.local.spots.belgrano.arco));
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(rd.id)).toBe(1);
    giveInfra(sim, 'belgrano');
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(rd.id)).toBe(2);
  });

  it('Microcentro: a red light keeps you off the avenue; crossing without standing still pays x2; Onda verde turns both halves green', () => {
    const sim = everywhere();
    go(sim, 'microcentro');
    const s = sim.local.spots.microcentro;
    const x = s.x0 + 9 * TILE;
    while (sim.local.avenueGreen(false)) sim.time += 0.1;
    sim.placeWalker({ x, y: s.north[0] - 6 });
    for (let k = 0; k < 0.4; k += DT) sim.step(DT, { target: null, dir: { x: 0, y: 1 } });
    expect(sim.walker.pos.y).toBeLessThan(s.north[0]);
    while (!sim.local.avenueGreen(false)) sim.time += 0.1;
    for (let k = 0; k < 0.4; k += DT) sim.step(DT, { target: null, dir: { x: 0, y: 1 } });
    expect(sim.walker.pos.y).toBeGreaterThan(s.north[0]);

    const d = clientDog(sim, 'microcentro');
    for (const y of [s.band[0] - 8, s.band[0] + 4, s.north[1] + 4, s.south[0] + 4, s.band[1] - 4, s.band[1] + 8]) walkTo(sim, { x, y });
    expect(sim.local.tag(d.id)).toBe(2);
    expect(bonus(sim, 'wave')).toBe(true);
    // Standing still on the island breaks the wave.
    const d2 = clientDog(sim, 'microcentro');
    walkTo(sim, { x, y: s.band[0] - 8 });
    walkTo(sim, { x, y: s.north[1] + 4 });
    sim.walker.stepDist = 0;
    stepFor(sim, LOCAL.waveStill + 0.1);
    walkTo(sim, { x, y: s.band[1] + 8 });
    expect(sim.local.tag(d2.id)).toBe(1);
    giveInfra(sim, 'microcentro');
    for (let t = 0; t < 12; t += 0.5) {
      sim.time = t;
      expect(sim.local.avenueGreen(true)).toBe(sim.local.avenueGreen(false));
    }
  });

  it('La Boca: dogs stop to watch the tango; through Caminito with no stall pays x2', () => {
    const sim = everywhere();
    go(sim, 'laboca');
    const s = sim.local.spots.laboca;
    const d = clientDog(sim, 'laboca');
    put(d, s.tango[2]!);
    sim.local.step(DT, NO_INPUT);
    expect(d.behavior).toBe('stop');
    expect(sim.events.some((e) => e.type === 'local' && e.kind === 'stall')).toBe(true);
    // A clean walk through: the dog kept away from the dancers.
    const far = { x: s.caminito.x + 4, y: s.caminito.y - 40 };
    for (let x = s.caminito.x + 2; x < s.caminito.x + s.caminito.w; x += 8) {
      put(d, far);
      walkTo(sim, { x, y: s.caminito.y + 2 }, 8);
    }
    walkTo(sim, { x: s.caminito.x + s.caminito.w + 20, y: s.caminito.y + 2 });
    expect(sim.local.tag(d.id)).toBe(2);
  });

  it('Puerto Madero: the bridge keeps a ~20 s cycle (robots or not); after the bell whoever is on the deck slides back; crossing with dogs pays x2', () => {
    const sim = everywhere();
    go(sim, 'puertomadero');
    const s = sim.local.spots.puertomadero;
    const deck = s.deck;
    const B = LOCAL.bridge;
    const br = sim.local.bridge;
    const solid = () => sim.grid.isSolidTile(s.deckTiles.x, s.deckTiles.y + 2);
    const until = (phase: string) => {
      for (let k = 0; k < 60 && br.phase !== phase; k += DT) sim.local.step(DT, NO_INPUT);
      expect(br.phase).toBe(phase);
    };
    const cycle = B.closed + B.warn + 2 * B.turn + B.open;
    expect(cycle).toBeGreaterThan(15);
    expect(cycle).toBeLessThan(25);
    // Closed, then the bell: still walkable while it rings.
    sim.placeWalker({ x: deck.x + deck.w / 2, y: deck.y - 30 });
    until('warn');
    expect(sim.events.some((e) => e.type === 'local' && e.kind === 'bridgeWarn')).toBe(true);
    expect(solid()).toBe(false);
    // A robot already on the deck doesn't stop it: it slides back to its side.
    const { e, d: rd } = employeeDog(sim, 'puertomadero');
    e.walker.pos.x = deck.x + deck.w / 2;
    e.walker.pos.y = deck.y + deck.h - 20;
    put(rd, { x: deck.x + 10, y: deck.y + deck.h - 12 });
    // You stepped on from the north with a dog, too late.
    const d = clientDog(sim, 'puertomadero');
    walkTo(sim, { x: deck.x + deck.w / 2, y: deck.y + 6 });
    walkTo(sim, { x: deck.x + deck.w / 2, y: deck.y + deck.h - 30 });
    put(d, { x: deck.x + 20, y: deck.y + 40 });
    until('turn');
    stepFor(sim, B.slide + DT);
    expect(sim.walker.pos.y).toBeLessThan(deck.y);
    expect(e.walker.pos.y).toBeGreaterThan(deck.y + deck.h);
    expect(d.pos.y).toBeLessThan(deck.y);
    expect(rd.pos.y).toBeGreaterThan(deck.y + deck.h);
    expect(sim.events.some((ev) => ev.type === 'local' && ev.kind === 'bridgePush')).toBe(true);
    expect(sim.local.bridgeOpen).toBe(true);
    expect(solid()).toBe(true);
    walkTo(sim, { x: deck.x + deck.w / 2, y: deck.y - 30 });
    expect(sim.local.tag(d.id)).toBe(1);
    until('open');
    expect(sim.local.bridgeTurn()).toBe(1);
    until('closed');
    expect(solid()).toBe(false);
    // Across while it's closed: x2.
    for (const y of [deck.y - 10, deck.y + 4, deck.y + deck.h - 4, deck.y + deck.h + 10]) walkTo(sim, { x: deck.x + deck.w / 2, y });
    expect(sim.local.tag(d.id)).toBe(2);
    expect(bonus(sim, 'bridge')).toBe(true);
    // After the bell robots wait at the quay instead of stepping on.
    until('warn');
    e.walker.pos.y = deck.y + deck.h - 2;
    sim.local.step(DT, NO_INPUT);
    expect(e.walker.pos.y).toBeGreaterThan(deck.y + deck.h);
    until('closed');

    // The key: it still turns, but waits for you to get off; robots cash the crossing.
    giveInfra(sim, 'puertomadero');
    until('warn');
    sim.placeWalker(centre(deck));
    stepFor(sim, B.warn + 2);
    expect(br.phase).toBe('warn');
    sim.placeWalker({ x: deck.x + deck.w / 2, y: deck.y + deck.h + 20 });
    until('turn');
    until('closed');
    const { e: r2, d: d2 } = employeeDog(sim, 'puertomadero');
    for (const y of [deck.y - 10, deck.y + 30, deck.y + deck.h + 10]) {
      r2.walker.pos.x = deck.x + deck.w / 2;
      r2.walker.pos.y = y;
      sim.local.step(DT, NO_INPUT);
    }
    expect(sim.local.tag(d2.id)).toBeGreaterThan(1);
  });

  it('Tigre: island walks pay x2; with the Lancha propia a pier takes you across', () => {
    const sim = everywhere();
    go(sim, 'tigre');
    const s = sim.local.spots.tigre;
    const d = clientDog(sim, 'tigre');
    put(d, centre(s.island));
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(d.id)).toBe(2);
    const [a, b] = s.piers[0]!;
    sim.placeWalker(centre(a));
    stepFor(sim, 1);
    expect(sim.walker.pos.y).toBeLessThan(b.y);
    giveInfra(sim, 'tigre');
    stepFor(sim, LOCAL.stopTime.pier + 0.1);
    expect(sim.walker.pos).toEqual(centre(b));
    stepFor(sim, 2);
    expect(sim.walker.pos).toEqual(centre(b));
  });

  it('Nordelta: petting a carpincho (sim-owned) counts as a lakeside flag', () => {
    const sim = everywhere();
    go(sim, 'nordelta');
    expect(sim.local.carpinchos.length).toBeGreaterThan(0);
    clientDog(sim, 'nordelta');
    const c = sim.local.carpinchos[0]!;
    sim.placeWalker(c.pos);
    sim.walker.stepDist = 0;
    stepFor(sim, 0.8);
    expect(sim.events.some((e) => e.type === 'local' && e.kind === 'pet')).toBe(true);
    expect(c.happyUntil).toBeGreaterThan(sim.time);
    const goal = ruleGoal(sim, 'nordelta');
    expect(goal.kind === 'loop' && goal.visited.length).toBe(1);
  });

  it('Argentina: a dog taken to another city pays x2; robots x1.25 after the Ruta 40', () => {
    const sim = everywhere();
    go(sim, 'argentina');
    const cities = sim.local.spots.argentina.cities;
    const d = clientDog(sim, 'argentina');
    const home = sim.clients.find((c) => c.id === d.clientId)!.door;
    const other = cities.find((c) => !(home.x >= c.rect.x && home.x < c.rect.x + c.rect.w && home.y >= c.rect.y && home.y < c.rect.y + c.rect.h) && c.name !== 'Ushuaia')!;
    put(d, centre(other.rect));
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(d.id)).toBe(2);
    giveInfra(sim, 'argentina');
    const { d: rd } = employeeDog(sim, 'argentina');
    put(rd, centre(other.rect));
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(rd.id)).toBe(1.25);
  });

  it('Paraguay: standing for a tereré pays x2', () => {
    const sim = everywhere();
    go(sim, 'paraguay');
    const d = clientDog(sim, 'paraguay');
    sim.placeWalker(sim.local.spots.paraguay.terere[0]!);
    sim.walker.stepDist = 0;
    stepFor(sim, LOCAL.stopTime.terere + 0.1);
    expect(sim.local.tag(d.id)).toBe(2);
  });

  it('Bolivia: the teleférico takes you to the other station, the dogs pay x2 and it counts as walked; robots crawl the zigzag until the pass', () => {
    const sim = everywhere();
    go(sim, 'bolivia');
    const [top, bottom] = sim.local.spots.bolivia.stations;
    const d = clientDog(sim, 'bolivia');
    sim.placeWalker(centre(top));
    sim.walker.stepDist = 0;
    stepFor(sim, LOCAL.stopTime.station + 0.1);
    expect(sim.walker.pos).toEqual(centre(bottom));
    expect(sim.local.tag(d.id)).toBe(2);
    expect(d.walked).toBeGreaterThan(10 * TILE);
    const robot = sim.addEmployee(null, 'bolivia');
    robot.walker.pos = centre(sim.local.spots.bolivia.zigzag[0]!);
    expect(sim.local.speedMul(robot.walker, 'bolivia', true)).toBe(LOCAL.zigzagRobotSpeed);
    giveInfra(sim, 'bolivia');
    expect(sim.local.speedMul(robot.walker, 'bolivia', true)).toBe(1);
  });

  it('Ecuador: the escalinata counts double; the mirador pays x2', () => {
    const sim = everywhere();
    go(sim, 'ecuador');
    const s = sim.local.spots.ecuador;
    const st = centre(s.stairs);
    expect(sim.local.walkBonus(st.x, st.y)).toBe(LOCAL.stairsWalk);
    const d = clientDog(sim, 'ecuador');
    walkTo(sim, centre(s.mirador));
    expect(sim.local.tag(d.id)).toBe(2);
  });

  it('Venezuela: up the Ávila from Maripérez: the walk is done and pays x2; the Cota Mil counts double', () => {
    const sim = everywhere();
    go(sim, 'venezuela');
    const s = sim.local.spots.venezuela;
    const c = centre(s.cotaMil);
    expect(sim.local.walkBonus(c.x, c.y)).toBe(LOCAL.stairsWalk);
    const d = clientDog(sim, 'venezuela');
    sim.placeWalker(s.station);
    sim.walker.stepDist = 0;
    stepFor(sim, 0.4);
    expect(sim.local.away()).toBe(true);
    expect(sim.local.input({ target: null, dir: { x: 1, y: 0 } })).toBe(NO_INPUT);
    expect(d.walked).toBeGreaterThanOrEqual(d.required);
    expect(sim.local.tag(d.id)).toBe(2);
  });

  it('Guianas: one border on a ferry x2, both x3', () => {
    const sim = everywhere();
    go(sim, 'guianas');
    const [a, b] = sim.local.spots.guianas.ferries;
    const d = clientDog(sim, 'guianas');
    put(d, centre(a!));
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(d.id)).toBe(2);
    put(d, centre(b!));
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(d.id)).toBe(3);
  });

  it('Perú, Brasil, Colombia: Plaza de Armas bonus, Lacerda elevator, nearest ciclovía', () => {
    const sim = everywhere();
    go(sim, 'peru');
    const d = clientDog(sim, 'peru');
    put(d, centre(sim.local.spots.peru.plazas[0]!));
    sim.local.step(DT, NO_INPUT);
    expect(sim.local.tag(d.id)).toBe(LOCAL.plazaMul);

    go(sim, 'brasil');
    const [top, bottom] = sim.local.spots.brasil.elevator;
    sim.placeWalker(top);
    sim.walker.stepDist = 0;
    stepFor(sim, LOCAL.stopTime.station + 0.1);
    expect(sim.walker.pos).toEqual(bottom);

    go(sim, 'colombia');
    const med = sim.local.spots.colombia.ciclovias[1]!;
    sim.placeWalker({ x: med.x + 40, y: med.y - 3 * TILE });
    const g = ruleGoal(sim, 'colombia');
    expect(g.kind === 'ciclovia' && g.rect).toEqual(med);
  });

  it('Mars opens with the rocket; the trip to Mars needs the Cúpula, which needs Mars\' goal', () => {
    const sim = new SimWorld(WORLD, 2);
    sim.business.money = 1e40;
    sim.openStage(STAGE.espacio);
    expect(sim.areaOpen('marte')).toBe(false);
    expect(sim.canBuy('marte')).toBe('locked');
    expect(sim.buy('cohete')).toBe('locked');
    sim.openEveryPlace();
    go(sim, 'guianas');
    expect(sim.buy('cohete')).toBe('ok');
    expect(sim.areaOpen('marte')).toBe(true);
    // COLONIA: the trip needs Mars inaugurated (M2), and the Cúpula needs the Moon's and Mars' goals.
    expect(sim.canBuy('marte')).toBe('locked');
    expect(sim.missing('up:marte')).toEqual(['infra:luna', 'infra:marte', 'up:domo']);
    expect(sim.canBuyInfra('marte')).toBe('locked');
    giveInfra(sim, 'luna');
    giveInfra(sim, 'marte');
    for (let i = 0; i < 15; i++) {
      expect(sim.canBuy('marte')).toBe('locked');
      expect(sim.buy('domo')).toBe('ok');
    }
    expect(sim.canBuy('marte')).toBe('ok');
  });
});

describe('local rules: saves', () => {
  it('round-trips the local state', () => {
    const sim = everywhere();
    giveInfra(sim, 'peru');
    sim.local.state('chile').adopted = 3;
    sim.local.state('palermo').walks = 7;
    const data = parseSave(JSON.parse(JSON.stringify(serialize(sim))))!;
    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, data);
    expect(fresh.business.local.peru?.infra).toBe(true);
    expect(fresh.business.local.chile?.adopted).toBe(3);
    expect(fresh.business.local.palermo?.walks).toBe(7);
    expect(fresh.local.infra('peru')).toBe(true);
    expect(fresh.local.infra('brasil')).toBe(false);
  });

  it('migrates v3 saves: cities with their old walks are inaugurated, early places come built when long past', () => {
    const sim = everywhere();
    const v3 = { ...serialize(sim), version: 3 } as Record<string, unknown>;
    delete v3.local;
    v3.cities = { montevideo: { walks: 25 }, santiago: { walks: 29 }, rio: { walks: 100 } };
    v3.stage = STAGE.drones;
    const data = parseSave(v3)!;
    expect(data.local.uruguay?.infra).toBe(true);
    expect(data.local.chile?.infra ?? false).toBe(false);
    expect(data.local.brasil?.infra).toBe(true);
    expect(data.local.palermo?.infra).toBe(true);
    expect(data.local.nordelta?.infra).toBe(true);
    const early = parseSave({ ...v3, stage: STAGE.nordelta, cities: {} })!;
    expect(early.local.palermo?.infra).toBe(true);
    expect(early.local.nordelta?.infra ?? false).toBe(false);
  });
});
