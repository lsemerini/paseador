import { describe, expect, it } from 'vitest';
import { BREEDS } from '../src/config/breeds';
import { CRATERS, CRATER_IDS, craterCost, craterInfraCost, type CraterId } from '../src/config/craters';
import { infraCost } from '../src/config/local';
import { node, price } from '../src/config/progression';
import { DISTRICTS, STAGE, type AreaId } from '../src/config/stages';
import { CLONE_LINES, CLONE_LINE_MUL, FIRULAIS, FIRU_COUNTRIES, firuId, upgradeCost } from '../src/config/upgrades';
import { BREED_IDS } from '../src/art/sprites/dogs';
import { robotPayMul, walkPay } from '../src/sim/clients';
import { circuitTarget, shapeCount } from '../src/sim/circuits';
import { cratersNeedingInfra } from '../src/sim/local';
import { parseSave, restore, serialize } from '../src/sim/save';
import { SimWorld } from '../src/sim/world';
import { CRATER_BASES, generate as luna, spaceBase } from '../src/world/places/luna';
import { WORLD } from '../src/world/map';
import { earnGoal } from './helpers';
import { TILE } from '../src/world/types';

/** Espacio open, the Moon reachable; nothing bought. */
function moon(seed = 5): SimWorld {
  const sim = new SimWorld(WORLD, seed);
  sim.openStage(STAGE.espacio);
  sim.events.length = 0;
  return sim;
}
const money = (sim: SimWorld, n: number) => (sim.business.money += n);
const inaugurateMoon = (sim: SimWorld) => {
  earnGoal(sim, 'luna');
  money(sim, infraCost('luna'));
  expect(sim.buyInfra('luna')).toBe('ok');
};
const found = (sim: SimWorld, c: CraterId) => {
  money(sim, craterCost(c));
  expect(sim.buyCrater(c)).toBe('ok');
};
const inaugurate = (sim: SimWorld, c: CraterId) => {
  earnGoal(sim, c);
  money(sim, craterInfraCost(c));
  expect(sim.buyCraterInfra(c)).toBe('ok');
};
const craterClient = (sim: SimWorld, c: CraterId) => sim.clients.find((x) => x.district === c)!;

describe('crater bases: the map', () => {
  it('each base is a district of the Moon with its own domes inside it', () => {
    for (const c of CRATER_IDS) {
      expect(DISTRICTS[c].area).toBe('luna');
      expect(DISTRICTS[c].payMul).toBe(CRATERS[c].payMul);
      const doors = WORLD.districts.find((d) => d.id === c)!;
      expect(doors).toBeDefined();
      const clients = new SimWorld(WORLD, 1).clients.filter((x) => x.district === c);
      expect(clients.length, c).toBeGreaterThanOrEqual(2);
    }
  });

  it('adds its domes after the old ones: the Moon keeps its doors and every older client keeps its id', () => {
    const withBases = luna(9800, { w: 72, h: 42 });
    const plain = spaceBase(9800, { style: 'domo', craters: 60, maxRadius: 3 });
    // The old domes come first, unchanged and in their old order; the bases' are appended.
    expect(withBases.blocks.slice(0, plain.blocks.length)).toEqual(plain.blocks);
    expect(withBases.blocks.length).toBe(plain.blocks.length + CRATER_IDS.length);
    // No old door sits inside a base.
    for (const b of plain.blocks)
      for (const cb of Object.values(CRATER_BASES)) {
        const r = cb.rect;
        const door = { x: b.x + b.buildings[0]!.door, y: b.y + b.h };
        expect(door.x >= r.x && door.x < r.x + r.w && door.y >= r.y && door.y < r.y + r.h).toBe(false);
      }
    // Crater clients are numbered after everyone else (their districts are appended).
    const sim = new SimWorld(WORLD, 1);
    const firstCrater = sim.clients.findIndex((x) => CRATER_IDS.includes(x.district as CraterId));
    expect(sim.clients.slice(firstCrater).every((x) => CRATER_IDS.includes(x.district as CraterId))).toBe(true);
  });

  it('the big crater of each base is solid (hop over it) and its doors are on open regolith', () => {
    const a = luna(9800, { w: 72, h: 42 });
    for (const cb of Object.values(CRATER_BASES)) {
      const c = cb.crater;
      expect(a.ground[c.y + Math.floor(c.h / 2)]![c.x + Math.floor(c.w / 2)]).toBe('o');
      for (let i = 0; i < cb.domes.n; i++) expect(a.ground[cb.domes.y + cb.domes.h]![cb.domes.x + i * 4 + 2]).toBe('x');
    }
    expect(a.props.filter((p) => p.landmark?.startsWith('crater-')).length).toBe(CRATER_IDS.length);
  });
});

describe('crater bases: one at a time, pioneer -> infrastructure -> automated', () => {
  it('opens only after the Moon (then the previous base) is inaugurated', () => {
    const sim = moon();
    money(sim, 1e40);
    expect(sim.canBuyCrater('copernico')).toBe('locked');
    expect(sim.business.money).toBe(1e40);
    inaugurateMoon(sim);
    expect(sim.canBuyCrater('copernico')).toBe('ok');
    expect(sim.canBuyCrater('kepler')).toBe('locked');
    sim.business.money = 0;
    found(sim, 'copernico');
    expect(sim.business.money).toBe(0);
    expect(sim.canBuyCrater('copernico')).toBe('max');
    expect(cratersNeedingInfra(sim)).toEqual(['copernico']);
    expect(sim.canBuyCrater('kepler')).toBe('locked');
    inaugurate(sim, 'copernico');
    expect(sim.canBuyCraterInfra('copernico')).toBe('max');
    expect(sim.canBuyCrater('kepler')).toBe('money');
    expect(sim.events.filter((e) => e.type === 'crater').map((e) => e.type === 'crater' && e.step)).toEqual(['open', 'infra']);
  });

  it('its fence comes down when founded and its domes take walks', () => {
    const sim = moon();
    inaugurateMoon(sim);
    const rect = CRATER_BASES.copernico.rect;
    expect(sim.closedRects().some((r) => r.district === 'copernico')).toBe(true);
    expect(craterClient(sim, 'copernico').status).toBe('locked');
    found(sim, 'copernico');
    expect(sim.closedRects().some((r) => r.district === 'copernico')).toBe(false);
    expect(rect.w).toBeGreaterThan(0);
    sim.business.totalWalks += 1000;
    sim.unlockClients();
    expect(craterClient(sim, 'copernico').status).toBe('available');
  });

  it("pays the Moon's hand worth by hand and a tenth to robots until its infrastructure; never a downgrade after; then the Moon pays x1.25 (M3: its own, not the empire's)", () => {
    const sim = moon();
    inaugurateMoon(sim);
    found(sim, 'copernico');
    sim.business.capacity = 6;
    sim.business.ledger.push({ t: sim.time, amount: 6e9, auto: true, src: 'ground' });
    const c = craterClient(sim, 'copernico');
    const hand = sim.local.pay(c, 1, false, 500);
    expect(hand.pioneer).toBe(true);
    expect(hand.amount).toBeCloseTo(Math.max(500, sim.local.handWorth('luna')));
    const auto = sim.local.pay(c, 1, true, 500).amount;
    expect(auto).toBeCloseTo(50);
    expect(sim.business.local.copernico!.walks).toBe(1);
    const moonPay = walkPay(sim.business, 1, 0, 'luna');
    const villaPay = walkPay(sim.business, 1, 0, 'villa');
    inaugurate(sim, 'copernico');
    expect(sim.local.pay(c, 1, false, 500)).toEqual({ amount: hand.amount, pioneer: false });
    expect(sim.local.pay(c, 1, true, 500).amount).toBeGreaterThanOrEqual(auto);
    expect(sim.local.pay(c, 1, true, 500).amount).toBeCloseTo(500 * CRATERS.copernico.autoBonus);
    expect(walkPay(sim.business, 1, 0, 'luna')).toBe(Math.round((moonPay * CRATERS.copernico.moonMul)));
    expect(walkPay(sim.business, 1, 0, 'villa')).toBe(villaPay);
  });

  it('each inaugurated base gives the Moon two more circuits (robots), as far as it has shapes (M3)', () => {
    const sim = moon();
    sim.business.upgrades.coordinador = 1;
    sim.business.local.bolivia = { infra: true, walks: 0, earned: 0, adopted: 0, floor: 0, goal: 80, cap: true };
    const target = circuitTarget(sim, 'luna');
    const mars = circuitTarget(sim, 'marte');
    inaugurateMoon(sim);
    found(sim, 'copernico');
    const before = sim.slotsIn('luna');
    inaugurate(sim, 'copernico');
    expect(circuitTarget(sim, 'luna')).toBe(target + CRATERS.copernico.slots);
    expect(sim.slotsIn('luna')).toBe(Math.min(target + CRATERS.copernico.slots, shapeCount(sim, 'luna')));
    found(sim, 'kepler');
    inaugurate(sim, 'kepler');
    found(sim, 'tycho');
    expect(circuitTarget(sim, 'luna')).toBe(target + 2 * CRATERS.copernico.slots);
    expect(sim.slotsIn('luna')).toBe(Math.min(target + 4, shapeCount(sim, 'luna')));
    expect(sim.slotsIn('luna')).toBeGreaterThan(before);
    // Mars: its own circuits, none from the Moon's bases.
    expect(circuitTarget(sim, 'marte')).toBe(mars);
    expect(sim.slotsIn('marte')).toBe(Math.min(mars, shapeCount(sim, 'marte')));
  });

  it('survives a save', () => {
    const sim = moon();
    inaugurateMoon(sim);
    found(sim, 'copernico');
    inaugurate(sim, 'copernico');
    found(sim, 'kepler');
    const again = new SimWorld(WORLD, 5);
    restore(again, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
    expect(again.local.craterInfra('copernico')).toBe(true);
    expect(again.business.openedAt.kepler).toBeDefined();
    expect(again.local.craterPioneering('kepler')).toBe(true);
    expect(again.closedRects().some((r) => r.district === 'kepler')).toBe(false);
    expect(again.closedRects().some((r) => r.district === 'tycho')).toBe(true);
  });

  it('is planned in the progression tree, chained to the Moon and to each other', () => {
    let prev = 'infra:luna';
    for (const c of CRATER_IDS) {
      expect(craterCost(c)).toBe(price(`city:${c}`));
      expect(craterInfraCost(c)).toBe(price(`infra:${c}`));
      expect(node(`city:${c}`).requires).toContain(prev);
      expect(node(`infra:${c}`).minute).toBeGreaterThan(node(`city:${c}`).minute);
      prev = `infra:${c}`;
    }
  });
});

describe('Clonar razas and Firulaisear', () => {
  it('every breed is in exactly one cloning line', () => {
    for (const b of BREED_IDS) expect(Object.values(CLONE_LINES).filter((l) => l.includes(b)).length, b).toBe(1);
  });

  it('a cloning line multiplies only its breeds', () => {
    const sim = moon();
    const pay = (breed: 'mestizo' | 'golden') => walkPay(sim.business, BREEDS[breed].payMul, 0, 'villa', breed);
    const m0 = pay('mestizo');
    const g0 = pay('golden');
    sim.business.upgrades.clonMestizo = 1;
    expect(pay('mestizo')).toBe(Math.round(m0 * CLONE_LINE_MUL));
    expect(pay('golden')).toBe(g0);
  });

  it('Firulaisear needs the country inaugurated and multiplies only its walks', () => {
    const sim = moon();
    sim.business.cities.chile = { walks: 0 };
    money(sim, 1e40);
    expect(sim.canBuy(firuId('chile'))).toBe('locked');
    earnGoal(sim, 'chile');
    expect(sim.buyInfra('chile')).toBe('ok');
    const chile = walkPay(sim.business, 1, 0, 'chile');
    const uru = walkPay(sim.business, 1, 0, 'uruguay');
    expect(sim.buy(firuId('chile'))).toBe('ok');
    expect(walkPay(sim.business, 1, 0, 'chile')).toBe(Math.round(chile * FIRULAIS.mul));
    // ...its old city part too (Santiago is Chile now).
    expect(walkPay(sim.business, 1, 0, 'santiago')).toBeGreaterThan(walkPay(sim.business, 1, 0, 'uruguay'));
    expect(walkPay(sim.business, 1, 0, 'uruguay')).toBe(uru);
    expect(sim.canBuy(firuId('chile'))).toBe('max');
    for (const c of FIRU_COUNTRIES) expect(upgradeCost(firuId(c), 0), c).toBe(price(`up:${firuId(c)}`));
  });

  it('the rocket parts: the hatch doubles robots, fuel x1.5 space walks a level', () => {
    const sim = moon();
    const r = robotPayMul(sim.business);
    sim.business.upgrades.escotilla = 1;
    expect(robotPayMul(sim.business)).toBe(r * 2);
    const space = (d: 'luna' | 'marte' | 'guianas' | AreaId) => walkPay(sim.business, 1, 0, d as 'luna');
    const [l, g] = [space('luna'), space('guianas')];
    sim.business.upgrades.combustible = 2;
    expect(space('luna')).toBe(Math.round(l * 1.5 ** 2));
    expect(space('guianas')).toBe(g);
    // Boosters (M3): a pioneer goal counts every dog double (they used to double pioneer pay).
    const c = sim.clients.find((x) => x.district === 'luna')!;
    const pts = () => sim.local.goalProgress('luna').points;
    const p0 = pts();
    sim.local.pay(c, 424242, false, 500);
    expect(pts()).toBe(p0 + 1);
    sim.business.upgrades.propulsores = 1;
    sim.local.pay(c, 424243, false, 500);
    expect(pts()).toBe(p0 + 3);
  });
});

it('crater landmarks are placed on the map (top-left of each crater, world tiles)', () => {
  const props = WORLD.props.filter((p) => p.landmark?.startsWith('crater-'));
  expect(props.length).toBe(CRATER_IDS.length);
  for (const p of props) expect(p.x * TILE).toBeGreaterThan(0);
});
