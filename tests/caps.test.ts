/**
 * M5a (docs/core/07-proposal.md §4.2, §10.4 M5): the rules of the eight Buenos
 * Aires capabilities (src/sim/caps/, src/config/capRules.ts), the fiesta
 * (FESTEJOS, src/sim/inbox.ts), the especialidades and the ruta de autor's cap.
 * Worlds are set directly (no minutes of physics): the walk ring is filled via
 * caps.onWalk, the clocks are driven by setting sim.time and calling
 * caps.step() / inbox.step() once a "second".
 */
import { describe, expect, it, vi } from 'vitest';
import { CAPS, type CapId } from '../src/config/capabilities';
import { CAP_RULES } from '../src/config/capRules';
import type { RuleArea } from '../src/config/local';
import { STAGE, type AreaId } from '../src/config/stages';
import { CAP_RULE_LIST } from '../src/sim/caps';
import { payAbonos, signedTowers } from '../src/sim/caps/contratos';
import { hasPier } from '../src/sim/caps/lanchas';
import { visitorsIn } from '../src/sim/caps/postal';
import { boutiqueSkips, especialidad } from '../src/sim/caps/premium';
import { circuitMul, capabilityMul, type Client } from '../src/sim/clients';
import { standardCircuits } from '../src/sim/circuits';
import { companyIncome, INBOX } from '../src/sim/inbox';
import { SimWorld, TRIAL, type Employee } from '../src/sim/world';
import { WORLD } from '../src/world/map';
import { TILE } from '../src/world/types';
import { earnGoal } from './helpers';

const BA8: RuleArea[] = ['palermo', 'laboca', 'recoleta', 'belgrano', 'microcentro', 'puertomadero', 'tigre', 'nordelta'];
const IDS8: CapId[] = ['caniles', 'postal', 'premium', 'festejos', 'horaPico', 'contratos', 'lanchas', 'inversores'];

/** Every place open (no infrastructure but Villa's, no capability earned). */
function world(seed = 5): SimWorld {
  const sim = new SimWorld(WORLD, seed);
  sim.business.money = 1e40;
  sim.openStage(STAGE.espacio);
  sim.openEveryPlace();
  sim.business.money = 0;
  sim.events.length = 0;
  return sim;
}

/** A place inaugurated (its goal and its infrastructure, set directly). */
function inaugurate(sim: SimWorld, a: RuleArea): void {
  earnGoal(sim, a);
  sim.local.state(a).infra = true;
}

/** Robot walk income in a place: `n` walks of `each` $ booked now. */
function walks(sim: SimWorld, area: AreaId, n: number, each: number): void {
  for (let i = 0; i < n; i++) sim.caps.onWalk(area, each);
}

/** A robot of the place standing at `p`, on a (dummy) route. */
function robotAt(sim: SimWorld, area: AreaId, p: { x: number; y: number }, route = [{ ...p }, { x: p.x + 1, y: p.y }]): Employee {
  const e = sim.addEmployee(null, area);
  e.robot = true;
  e.route = route;
  e.walker.pos.x = p.x;
  e.walker.pos.y = p.y;
  return e;
}

/** Give an employee a dog on its leash (taken off the player's pack). */
function leash(sim: SimWorld, e: Employee): void {
  const d = sim.addDog('mestizo');
  sim.player.dogs.splice(sim.player.dogs.indexOf(d), 1);
  e.dogs.push(d);
}

/** One sim second for the rules: set the clock, step the caps. */
function capsAt(sim: SimWorld, t: number): void {
  sim.time = t;
  sim.caps.step();
}

const clientOf = (sim: SimWorld, area: AreaId, tier: number): Client => sim.clients.find((c) => c.area === area && c.tier === tier)!;
const capPays = (sim: SimWorld, cap: CapId) => sim.events.filter((e) => e.type === 'capPay' && e.cap === cap) as { amount: number; auto: boolean; area: AreaId }[];

describe('the eight Buenos Aires capabilities are rules, not flat numbers (M5a)', () => {
  it('CAPS[...].flat is false for the eight, true for LA LÍNEA and batch b; each has a rule', () => {
    for (const a of BA8) expect(CAPS[a].flat, a).toBe(false);
    expect(CAPS.caballito.flat).toBe(true);
    expect(CAPS.argentina.flat).toBe(true);
    expect(CAPS.brasil.flat).toBe(true);
    expect(CAP_RULE_LIST.map((r) => r.id).sort()).toEqual([...IDS8].sort());
  });

  it('capabilityMul with the eight and LA LÍNEA earned is LA LÍNEA\'s 1.2 only', () => {
    const sim = world();
    const b = sim.business;
    for (const a of BA8) earnGoal(sim, a);
    expect(capabilityMul(b)).toBe(1);
    earnGoal(sim, 'caballito');
    expect(capabilityMul(b)).toBeCloseTo(1.2, 10);
    // A batch-b key still lifts flat.
    earnGoal(sim, 'brasil');
    expect(capabilityMul(b)).toBeCloseTo(1.2 * CAPS.brasil.lift!, 10);
  });

  it('circuitMul ignores CANILES, PREMIUM and CONTRATOS; batch-b circuits keep their weight', () => {
    const sim = world();
    const b = sim.business;
    b.capCircuits.villa = ['caniles', 'premium', 'contratos'];
    expect(circuitMul(b, 'villa')).toBe(1);
    b.capCircuits.villa.push('giras');
    expect(circuitMul(b, 'villa')).toBeCloseTo(1 + CAPS.argentina.weight!, 10);
  });

  it('estimate() is 1 for every rule while its capability is not earned', () => {
    const sim = world();
    for (const id of IDS8) expect(sim.caps.estimate(id), id).toBe(1);
  });
});

describe('CANILES (Palermo): a token bucket of CAP_RULES.caniles.dogsPerMin dogs a minute per canil, x2', () => {
  it('a robot walk that takes a token pays x2; hand walks and other places pay x1', () => {
    const sim = world();
    earnGoal(sim, 'palermo');
    sim.business.capCircuits.villa = ['caniles'];
    const canils = sim.caps.canilsIn('villa').length;
    expect(canils).toBe(1); // 6 circuits, one plaza
    const C = CAP_RULES.caniles;
    const burst = canils * C.burst;
    capsAt(sim, 1);
    expect(sim.caps.canilTokens.get('villa')).toBe(burst);
    const c = clientOf(sim, 'villa', 0);
    // By hand: nothing (and no token spent).
    expect(sim.caps.walkMul(c, false, undefined, 10)).toBe(1);
    // A burst of robot walks: the first `burst` take a token, the rest pay x1.
    const muls = Array.from({ length: 2 * burst }, () => sim.caps.walkMul(c, true, undefined, 10));
    expect(muls.filter((m) => m === C.mul).length).toBe(burst);
    expect(muls.filter((m) => m === 1).length).toBe(burst);
    // Not bought there: nothing.
    expect(sim.caps.walkMul(clientOf(sim, 'palermo', 0), true, undefined, 10)).toBe(1);
  });

  it('caps the x2 walks at dogsPerMin a minute per canil however many robots walk', () => {
    const sim = world();
    earnGoal(sim, 'palermo');
    sim.business.capCircuits.villa = ['caniles'];
    const c = clientOf(sim, 'villa', 0);
    capsAt(sim, 0);
    // Drain the burst.
    while (sim.caps.walkMul(c, true, undefined, 1) !== 1);
    let doubled = 0;
    for (let t = 1; t <= 60; t++) {
      capsAt(sim, t);
      for (let k = 0; k < 2 * CAP_RULES.caniles.dogsPerMin; k++) if (sim.caps.walkMul(c, true, undefined, 1) === CAP_RULES.caniles.mul) doubled++;
    }
    expect(doubled).toBeGreaterThanOrEqual(CAP_RULES.caniles.dogsPerMin - 1);
    expect(doubled).toBeLessThanOrEqual(CAP_RULES.caniles.dogsPerMin);
    expect(sim.caps.stats.caniles!.extra).toBeGreaterThan(0);
  });

  it('one canil per 6 circuits, at most 2, and only where a plaza is', () => {
    const sim = world();
    // Puerto Madero: 5 plazas, 6 circuits -> 1; La Boca: 2 plazas, 5 circuits -> 1.
    expect(sim.caps.canilsIn('puertomadero').length).toBe(1);
    expect(sim.caps.canilsIn('laboca').length).toBe(1);
    // Brasil: 10 circuits, 16 plazas -> round(10/6) = 2; Argentina: 12 -> 2 (the max).
    expect(sim.caps.canilsIn('brasil').length).toBe(2);
    expect(sim.caps.canilsIn('argentina').length).toBe(CAP_RULES.caniles.max);
    for (const r of sim.caps.canilsIn('villa')) expect(sim.caps.plazas.get('villa')!.some((p) => r.x >= p.x && r.y >= p.y && r.x + r.w <= p.x + p.w && r.y + r.h <= p.y + p.h)).toBe(true);
  });
});

describe('CLIENTELA PREMIUM (Recoleta): plates x1.5, Boutique', () => {
  it('PH and edificio walks pay x1.5 where bought (by hand too); casas and other places x1', () => {
    const sim = world();
    earnGoal(sim, 'recoleta');
    sim.business.capCircuits.villa = ['premium'];
    expect(sim.caps.walkMul(clientOf(sim, 'villa', 0), true, undefined, 10)).toBe(1);
    expect(sim.caps.walkMul(clientOf(sim, 'villa', 1), true, undefined, 10)).toBe(CAP_RULES.premium.mul);
    expect(sim.caps.walkMul(clientOf(sim, 'villa', 2), false, undefined, 10)).toBe(CAP_RULES.premium.mul);
    expect(sim.caps.walkMul(clientOf(sim, 'palermo', 2), true, undefined, 10)).toBe(1);
    // Bought in a place not inaugurated: nothing yet.
    sim.business.capCircuits.palermo = ['premium'];
    expect(sim.caps.walkMul(clientOf(sim, 'palermo', 2), true, undefined, 10)).toBe(1);
  });

  it('Boutique needs La oficina and premium there; after the 60 s reforma robots skip casas and plates pay x2', () => {
    const sim = world();
    earnGoal(sim, 'recoleta');
    expect(sim.canSetEspecialidad('villa', 'boutique')).toBe(false); // no oficina
    sim.business.device = 4;
    expect(sim.hasDevice('oficina')).toBe(true);
    expect(sim.canSetEspecialidad('villa', 'boutique')).toBe(false); // no premium
    expect(sim.setEspecialidad('villa', 'boutique')).toBe(false);
    expect(sim.setEspecialidad('villa', 'volumen')).toBe(false); // already Volumen
    sim.business.capCircuits.villa = ['premium'];
    sim.time = 100;
    expect(sim.setEspecialidad('villa', 'boutique')).toBe(true);
    expect(sim.events.some((e) => e.type === 'especialidad')).toBe(true);
    const casa = clientOf(sim, 'villa', 0);
    const ph = clientOf(sim, 'villa', 1);
    // The reforma: the old especialidad still runs.
    sim.time = 159.9;
    expect(especialidad(sim, 'villa')).toBe('volumen');
    expect(sim.setEspecialidad('villa', 'volumen')).toBe(false);
    expect(especialidad(sim, 'villa')).toBe('volumen');
    expect(boutiqueSkips(sim, casa)).toBe(false);
    expect(sim.caps.walkMul(ph, true, undefined, 10)).toBe(CAP_RULES.premium.mul);
    sim.time = 100 + CAP_RULES.premium.reform;
    expect(especialidad(sim, 'villa')).toBe('boutique');
    expect(boutiqueSkips(sim, casa)).toBe(true);
    expect(boutiqueSkips(sim, ph)).toBe(false);
    expect(sim.caps.walkMul(ph, true, undefined, 10)).toBe(CAP_RULES.premium.boutiqueMul);
    expect(sim.caps.walkMul(casa, true, undefined, 10)).toBe(1);
    // Back to Volumen: another reforma, Boutique runs meanwhile.
    expect(sim.setEspecialidad('villa', 'volumen')).toBe(true);
    expect(especialidad(sim, 'villa')).toBe('boutique');
    sim.time += CAP_RULES.premium.reform;
    expect(especialidad(sim, 'villa')).toBe('volumen');
  });

  it('a robot in Boutique does not pick up a casa on its route (in Volumen it does)', () => {
    const tiersPicked = (mode: 'volumen' | 'boutique') => {
      const sim = world();
      earnGoal(sim, 'recoleta');
      sim.business.device = 4;
      sim.business.capCircuits.villa = ['premium'];
      sim.business.especialidad.villa = { mode, ready: 0 };
      sim.unlockAllClients();
      const circuit = standardCircuits(sim, 'villa')[0]!;
      const e = sim.addEmployee(circuit.points, 'villa');
      expect(e.route).not.toBeNull();
      for (let i = 0; i < 60 * 40; i++) sim.step(1 / 60, { target: null, dir: null });
      const picked = sim.events.filter((x) => x.type === 'pickup' && x.employee === e.id) as { client: number }[];
      return picked.map((p) => sim.clients.find((c) => c.id === p.client)!.tier);
    };
    const vol = tiersPicked('volumen');
    expect(vol).toContain(0);
    const bou = tiersPicked('boutique');
    expect(bou.length).toBeGreaterThan(0);
    expect(bou).not.toContain(0);
  });
});

describe('HORA PICO (Microcentro): the mediodía clock and paseos exprés', () => {
  it('mediodía: calm, 8 s of warning, 36 s on, every 180 s of sim time', () => {
    const sim = world();
    const H = CAP_RULES.horaPico;
    const at = (t: number) => {
      sim.time = t;
      return sim.caps.mediodia();
    };
    expect(at(0)).toEqual({ phase: 'calm', left: H.cycle - H.length });
    expect(at(135.5).phase).toBe('calm');
    expect(at(136)).toEqual({ phase: 'warn', left: 8 });
    expect(at(143.5).phase).toBe('warn');
    expect(at(144)).toEqual({ phase: 'on', left: 36 });
    expect(at(179.5).phase).toBe('on');
    expect(at(180)).toEqual({ phase: 'calm', left: 144 });
    expect(at(180 + 144).phase).toBe('on');
  });

  it('every orderable block of an inaugurated place orders; a robot within reach takes it: mediodiaSeconds of walk income split among the orders', () => {
    const sim = world();
    earnGoal(sim, 'microcentro');
    capsAt(sim, 143);
    walks(sim, 'villa', 10, 30); // a walk of Villa is worth $30 (the ring keeps the last 60 s)
    expect(sim.caps.orders.size).toBe(0);
    capsAt(sim, 144);
    // Villa (inaugurated): its 8 blocks order; Palermo (open, not inaugurated): nothing.
    expect(sim.caps.orders.get('villa')!.size).toBe(sim.caps.blocks.get('villa')!.filter((b) => b.orders).length);
    expect(sim.caps.orders.has('palermo')).toBe(false);
    // A robot far from every block takes nothing.
    const e = robotAt(sim, 'villa', { x: -1000, y: -1000 });
    const money0 = sim.business.money;
    capsAt(sim, 145);
    expect(capPays(sim, 'horaPico')).toEqual([]);
    // Next to a block: it takes that block's order (and any other within reach).
    const blk = sim.caps.blocks.get('villa')!.find((b) => b.orders)!;
    e.walker.pos.x = blk.rect.x + blk.rect.w / 2;
    e.walker.pos.y = blk.rect.y - 10;
    capsAt(sim, 146);
    expect(sim.caps.orders.get('villa')!.get(blk.index)).toBe(true);
    const pays = capPays(sim, 'horaPico');
    const taken = [...sim.caps.orders.get('villa')!.values()].filter(Boolean).length;
    expect(pays.length).toBe(taken);
    const orders = sim.caps.orders.get('villa')!.size;
    const each = ((CAP_RULES.horaPico.mediodiaSeconds / 60) * 10 * 30) / orders;
    for (const p of pays) {
      expect(p.amount).toBeCloseTo(each, 6);
      expect(p.auto).toBe(true);
    }
    expect(sim.business.money - money0).toBeCloseTo(taken * each, 6);
    const last = sim.business.ledger[sim.business.ledger.length - 1]!;
    expect(last).toMatchObject({ src: 'ground', area: 'villa', auto: true });
    // Taken once: passing again pays nothing.
    capsAt(sim, 147);
    expect(capPays(sim, 'horaPico').length).toBe(taken);
    // End of the mediodía: the capture is stored.
    capsAt(sim, 180);
    expect(sim.caps.captured.get('villa')).toEqual({ taken, of: sim.caps.blocks.get('villa')!.filter((b) => b.orders).length });
    expect(sim.caps.orders.size).toBe(0);
  });

  it('a robot without a route, or one of another place, takes nothing', () => {
    const sim = world();
    earnGoal(sim, 'microcentro');
    capsAt(sim, 143);
    walks(sim, 'villa', 10, 30);
    capsAt(sim, 144);
    const blk = sim.caps.blocks.get('villa')!.find((b) => b.orders)!;
    const p = { x: blk.rect.x + blk.rect.w / 2, y: blk.rect.y - 10 };
    const e = robotAt(sim, 'villa', p);
    e.route = null;
    robotAt(sim, 'palermo', p);
    capsAt(sim, 145);
    expect(capPays(sim, 'horaPico')).toEqual([]);
  });

  it('nothing happens while HORA PICO is not earned', () => {
    const sim = world();
    walks(sim, 'villa', 10, 30);
    capsAt(sim, 143);
    capsAt(sim, 144);
    expect(sim.caps.orders.size).toBe(0);
  });
});

describe('CONTRATOS (Puerto Madero): abonos of towers whose block took its order', () => {
  it('offered only in places with towers: none in Recoleta, La Boca, Tigre, Nordelta; 13 in Puerto Madero', () => {
    const sim = world();
    for (const a of ['recoleta', 'laboca', 'tigre', 'nordelta'] as const) {
      expect(sim.caps.towers.get(a) ?? [], a).toEqual([]);
      expect(sim.caps.offeredIn('contratos', a), a).toBe(false);
    }
    expect(sim.caps.towers.get('puertomadero')!.length).toBe(13);
    expect(sim.caps.offeredIn('contratos', 'puertomadero')).toBe(true);
    expect(signedTowers(sim.caps, 'puertomadero').length).toBe(CAP_RULES.contratos.max);
    // Tallest first.
    const fl = sim.caps.towers.get('puertomadero')!.map((t) => t.floors);
    expect(fl).toEqual([...fl].sort((a, b) => b - a));
    // The shop: earned, both inaugurated: Puerto Madero offers it, Recoleta doesn't.
    earnGoal(sim, 'puertomadero');
    inaugurate(sim, 'recoleta');
    inaugurate(sim, 'puertomadero');
    expect(sim.capCircuitsOffered('puertomadero')).toContain('contratos');
    expect(sim.capCircuitsOffered('recoleta')).not.toContain('contratos');
    sim.business.money = 1e12;
    expect(sim.canBuyCapCircuit('recoleta', 'contratos')).toBe('locked');
  });

  it('at the end of a mediodía each signed tower pays 20 s of walk income only if its block took the order', () => {
    const sim = world();
    earnGoal(sim, 'microcentro');
    earnGoal(sim, 'puertomadero');
    sim.business.capCircuits.villa = ['contratos'];
    const towers = signedTowers(sim.caps, 'villa');
    expect(towers.length).toBe(3);
    capsAt(sim, 143);
    walks(sim, 'villa', 6, 100); // walk income $600/min
    capsAt(sim, 144);
    // Nobody passes: the mediodía ends with nothing paid.
    capsAt(sim, 180);
    expect(sim.caps.abonos.get('villa')).toEqual({ paid: 0, of: 3, amount: 0 });
    expect(capPays(sim, 'contratos')).toEqual([]);
    // Next mediodía: the first tower's block takes its order.
    capsAt(sim, 180 + 143);
    walks(sim, 'villa', 6, 100);
    capsAt(sim, 180 + 144);
    sim.caps.orders.get('villa')!.set(towers[0]!.block, true);
    const income = sim.caps.walkIncome('villa');
    expect(income).toBeGreaterThan(0);
    capsAt(sim, 360);
    const paid = towers.filter((t) => t.block === towers[0]!.block).length;
    const each = (CAP_RULES.contratos.abonoSeconds / 60) * income;
    expect(sim.caps.abonos.get('villa')!.paid).toBe(paid);
    expect(sim.caps.abonos.get('villa')!.amount).toBeCloseTo(paid * each, 6);
    expect(capPays(sim, 'contratos').length).toBe(paid);
  });

  it('payAbonos pays nothing where contratos is not bought, or while not earned', () => {
    const sim = world();
    sim.business.capCircuits.villa = ['contratos'];
    walks(sim, 'villa', 6, 100);
    sim.caps.orders = new Map([['villa', new Map(signedTowers(sim.caps, 'villa').map((t) => [t.block, true]))]]);
    payAbonos(sim.caps);
    expect(capPays(sim, 'contratos')).toEqual([]);
    earnGoal(sim, 'puertomadero');
    sim.business.capCircuits.villa = [];
    payAbonos(sim.caps);
    expect(capPays(sim, 'contratos')).toEqual([]);
    sim.business.capCircuits.villa = ['contratos'];
    payAbonos(sim.caps);
    expect(capPays(sim, 'contratos').length).toBe(3);
  });
});

describe('LA POSTAL (La Boca): visitors at landmarks, cashed by a passing pack', () => {
  it('a group every groupEvery s (max 5); a robot with dogs within reach cashes floor(groups) x walksPerGroup walks', () => {
    const sim = world();
    earnGoal(sim, 'laboca');
    const marks = sim.caps.landmarks.get('villa')!;
    expect(marks.length).toBe(3);
    for (let t = 1; t <= 61; t++) capsAt(sim, t);
    const groups = Math.floor(61 / CAP_RULES.postal.groupEvery);
    expect(groups).toBeGreaterThanOrEqual(1);
    expect(visitorsIn(sim.caps, 'villa')).toBe(3 * groups);
    // No walk income yet: nobody is paid even if passing.
    const e = robotAt(sim, 'villa', { x: marks[0]!.x + 100, y: marks[0]!.y });
    leash(sim, e);
    capsAt(sim, 62);
    expect(capPays(sim, 'postal')).toEqual([]);
    walks(sim, 'villa', 4, 25); // a walk is worth $25
    capsAt(sim, 63);
    const pays = capPays(sim, 'postal');
    expect(pays.length).toBeGreaterThanOrEqual(1);
    expect(pays[0]!.amount).toBeCloseTo(groups * CAP_RULES.postal.walksPerGroup * 25, 6);
    expect(pays[0]!.auto).toBe(true);
    expect(sim.caps.visitors.get('villa')![0]!).toBeLessThan(1);
    // The groups cap at five.
    for (let t = 64; t <= 300; t++) capsAt(sim, t);
    expect(Math.max(...sim.caps.visitors.get('villa')!)).toBe(CAP_RULES.postal.maxGroups);
  });

  it('a robot with no dogs, or out of reach, cashes nothing; your pack needs 6 client dogs', () => {
    const sim = world();
    earnGoal(sim, 'laboca');
    const m = sim.caps.landmarks.get('villa')![0]!;
    for (let t = 1; t <= 45; t++) capsAt(sim, t);
    walks(sim, 'villa', 4, 25);
    robotAt(sim, 'villa', { ...m }); // no dogs
    const far = robotAt(sim, 'villa', { x: m.x + CAP_RULES.postal.reach + 20, y: m.y });
    leash(sim, far);
    capsAt(sim, 46);
    expect(capPays(sim, 'postal')).toEqual([]);
    // You, at the landmark with 5 client dogs: nothing; with 6: paid by hand.
    sim.placeWalker({ ...m });
    const avail = sim.clients.filter((c) => c.area === 'villa');
    for (let i = 0; i < 5; i++) sim.addDog('mestizo').clientId = avail[i]!.id;
    capsAt(sim, 47);
    expect(capPays(sim, 'postal').filter((p) => !p.auto)).toEqual([]);
    sim.addDog('mestizo').clientId = avail[5]!.id;
    capsAt(sim, 48);
    const hand = capPays(sim, 'postal').filter((p) => !p.auto);
    expect(hand.length).toBe(1);
    expect(sim.business.ledger.some((l) => l.src === 'hand' && l.area === 'villa')).toBe(true);
  });
});

describe('LANCHAS (Tigre): a route by water has a pier, its walks pay x2', () => {
  it('hasPier: true for a route by water, false inland', () => {
    const sim = world();
    // Standard circuits: Tigre's go by the delta, Villa's and Microcentro's are inland.
    expect(standardCircuits(sim, 'tigre').some((c) => hasPier(sim, c.points))).toBe(true);
    for (const a of ['villa', 'microcentro'] as const) for (const c of standardCircuits(sim, a)) expect(hasPier(sim, c.points)).toBe(false);
    // A hand-made route right next to a 'W' tile.
    const g = sim.location.ground;
    const ty = g.findIndex((row) => row.includes('W'));
    const tx = g[ty]!.indexOf('W');
    const by = [{ x: tx * TILE + 8, y: ty * TILE + 8 + 30 }, { x: tx * TILE + 8 + 16, y: ty * TILE + 8 + 30 }];
    expect(hasPier(sim, by)).toBe(true);
    expect(hasPier(sim, null)).toBe(false);
    expect(hasPier(sim, [by[0]!])).toBe(false);
  });

  it('a robot on a line with a pier pays x2 once LANCHAS is earned; inland and by hand x1', () => {
    const sim = world();
    const wet = standardCircuits(sim, 'tigre').find((c) => hasPier(sim, c.points))!;
    const dry = standardCircuits(sim, 'microcentro')[0]!;
    inaugurate(sim, 'tigre');
    inaugurate(sim, 'microcentro');
    const eW = robotAt(sim, 'tigre', wet.points[0]!, wet.points);
    const eD = robotAt(sim, 'microcentro', dry.points[0]!, dry.points);
    const cT = clientOf(sim, 'tigre', 0);
    const cM = clientOf(sim, 'microcentro', 0);
    sim.local.state('tigre').cap = false;
    expect(sim.caps.walkMul(cT, true, eW, 10)).toBe(1); // not earned
    sim.local.state('tigre').cap = true;
    expect(sim.caps.walkMul(cT, true, eW, 10)).toBe(CAP_RULES.lanchas.mul);
    expect(sim.caps.walkMul(cT, false, undefined, 10)).toBe(1);
    expect(sim.caps.walkMul(cM, true, eD, 10)).toBe(1);
  });
});

describe('INVERSORES (Nordelta): the Semilla', () => {
  it('pays 3 minutes of company income once, as engine, when Nordelta\'s goal completes', () => {
    const sim = world();
    sim.earn(600, true, 'ground', 'villa');
    sim.earn(1000, false, 'hand', 'villa'); // hands don't count
    expect(companyIncome(sim.business, sim.time)).toBe(600);
    const money = sim.business.money;
    sim.local.addGoal('nordelta', 79);
    expect(sim.events.some((e) => e.type === 'semilla')).toBe(false);
    sim.local.addGoal('nordelta', 1);
    const s = sim.events.filter((e) => e.type === 'semilla') as { amount: number }[];
    expect(s).toEqual([{ type: 'semilla', amount: 3 * 600 }]);
    expect(sim.business.money - money).toBe(1800);
    expect(sim.business.ledger[sim.business.ledger.length - 1]).toMatchObject({ amount: 1800, src: 'engine', area: 'nordelta', auto: false });
    sim.local.addGoal('nordelta', 80);
    expect(sim.events.filter((e) => e.type === 'semilla').length).toBe(1);
  });

  it('pays nothing with no company income; no other capability pays a semilla', () => {
    const sim = world();
    sim.earn(600, true, 'ground', 'villa');
    for (const a of BA8.filter((a) => a !== 'nordelta')) sim.local.addGoal(a, 80);
    expect(sim.events.some((e) => e.type === 'semilla')).toBe(false);
    const quiet = world();
    quiet.local.addGoal('nordelta', 80);
    expect(quiet.events.some((e) => e.type === 'semilla')).toBe(false);
  });
});

describe('FESTEJOS (Belgrano): the fiesta calendar', () => {
  /** FESTEJOS earned, Caballito and Palermo inaugurated besides Villa; no celu. */
  function party(): SimWorld {
    const sim = world();
    earnGoal(sim, 'belgrano');
    inaugurate(sim, 'caballito');
    inaugurate(sim, 'palermo');
    vi.spyOn(sim.local, 'atendida').mockReturnValue(0.8);
    return sim;
  }
  const inboxAt = (sim: SimWorld, t: number, income = 600) => {
    sim.time = t;
    if (income > 0) sim.earn(income, true, 'ground', 'villa');
    sim.inbox.step();
  };

  it('hosts: never-hosted first by chain order (Villa, then the chain), then the one that waited longest', () => {
    const sim = party();
    expect(sim.inbox.nextHosts(3)).toEqual(['villa', 'caballito', 'palermo']);
    // A place not inaugurated never hosts.
    expect(sim.inbox.nextHosts(5)).not.toContain('laboca');
    sim.inbox.hosted = { villa: 100, caballito: 50 };
    expect(sim.inbox.nextHosts(3)).toEqual(['palermo', 'caballito', 'villa']);
    sim.inbox.hosted = { villa: 100, caballito: 50, palermo: 70 };
    expect(sim.inbox.nextHosts(4)).toEqual(['caballito', 'palermo', 'villa', 'caballito']);
  });

  it('nothing while FESTEJOS is not earned', () => {
    const sim = world();
    expect(sim.inbox.fiestaIn()).toBeNull();
    inboxAt(sim, 600);
    expect(sim.inbox.fiesta()).toBeNull();
  });

  it('announced 120 s before each multiple of 720 s, lasts 180 s, pays 105 s x atendida at its end (no celu needed)', () => {
    const sim = party();
    expect(sim.hasDevice('celu')).toBe(false);
    sim.travel('palermo'); // not at the host: no attendance
    inboxAt(sim, 599);
    expect(sim.inbox.fiesta()).toBeNull();
    expect(sim.inbox.fiestaIn()).toBe(121);
    inboxAt(sim, 600);
    const f = sim.inbox.fiesta()!;
    expect(f).toMatchObject({ kind: 'fiesta', area: 'villa', starts: 720, ends: 900 });
    expect(sim.inbox.hosted.villa).toBe(720);
    expect(sim.inbox.fiestaIn()).toBe(120);
    // Only one is announced.
    inboxAt(sim, 601);
    expect(sim.inbox.items.filter((i) => i.kind === 'fiesta').length).toBe(1);
    inboxAt(sim, 720);
    expect(f.attended).toBeUndefined();
    inboxAt(sim, 899);
    expect(f.paid).toBeUndefined();
    sim.time = 900;
    sim.earn(600, true, 'ground', 'villa');
    const money = sim.business.money;
    const income = companyIncome(sim.business, 900);
    sim.inbox.step();
    const want = (INBOX.fiestaSeconds / 60) * 0.8 * income;
    expect(f.paid).toBeCloseTo(want, 6);
    expect(sim.business.money - money).toBeCloseTo(want, 6);
    expect(sim.business.ledger[sim.business.ledger.length - 1]).toMatchObject({ src: 'engine', area: 'villa' });
    expect(sim.inbox.paid.fiesta).toBeCloseTo(want, 6);
    expect(sim.events.some((e) => e.type === 'fiesta' && e.state === 'end')).toBe(true);
    expect(sim.inbox.fiesta()).toBeNull();
    // Next one: announced at 1440 - 120 in the next never-hosted place.
    inboxAt(sim, 1319);
    expect(sim.inbox.fiesta()).toBeNull();
    inboxAt(sim, 1320);
    expect(sim.inbox.fiesta()).toMatchObject({ area: 'caballito', starts: 1440, ends: 1620 });
  });

  it('x1.25 when every inaugurated place is Completo', () => {
    const sim = party();
    sim.business.completo.push('villa', 'caballito', 'palermo');
    sim.travel('palermo');
    inboxAt(sim, 600);
    const f = sim.inbox.fiesta()!;
    sim.time = 900;
    sim.earn(600, true, 'ground', 'villa');
    const income = companyIncome(sim.business, 900);
    sim.inbox.step();
    expect(f.paid).toBeCloseTo((INBOX.fiestaSeconds / 60) * 0.8 * INBOX.todoCompleto * income, 6);
  });

  it('attending: the first fiesta in a place pays +45 s once, a figurita and presence seconds', () => {
    // Only Villa can host: it hosts every fiesta.
    const sim = world();
    earnGoal(sim, 'belgrano');
    vi.spyOn(sim.local, 'atendida').mockReturnValue(0.8);
    expect(sim.area).toBe('villa');
    inboxAt(sim, 600);
    const money = sim.business.money;
    sim.time = 719;
    sim.inbox.step();
    expect(sim.inbox.fiesta()!.attended).toBeUndefined(); // not started yet
    sim.time = 720;
    const income = companyIncome(sim.business, 720);
    sim.inbox.step();
    const f = sim.inbox.fiesta()!;
    expect(f).toMatchObject({ attended: true, first: true });
    expect(sim.business.money - money).toBeCloseTo((INBOX.fiestaFirstHere / 60) * income, 6);
    expect(sim.inbox.firstPaid.fiesta).toBeCloseTo((INBOX.fiestaFirstHere / 60) * income, 6);
    expect(sim.inbox.presenceSeconds).toBe(INBOX.fiestaFirstHere);
    expect(sim.business.legacy.firsts.fiestas).toEqual(['villa']);
    expect(sim.events.some((e) => e.type === 'fiesta' && e.state === 'attended')).toBe(true);
    // The second fiesta in Villa: attended, nothing more.
    inboxAt(sim, 900);
    inboxAt(sim, 1320);
    const g = sim.inbox.fiesta()!;
    expect(g.area).toBe('villa');
    expect(g).not.toBe(f);
    inboxAt(sim, 1440);
    expect(g.attended).toBe(true);
    expect(g.first).toBeUndefined();
    expect(sim.inbox.presenceSeconds).toBe(INBOX.fiestaFirstHere);
    expect(sim.business.legacy.firsts.fiestas).toEqual(['villa']);
  });

  it('festejos estimate: 1 + 105 s x atendida / 720 s before the first payout', () => {
    const sim = party();
    expect(sim.caps.estimate('festejos')).toBeCloseTo(1 + (INBOX.fiestaSeconds * 0.8) / INBOX.fiestaEvery, 10);
  });
});

describe('GuauSap pedidos and the ruta de autor (M5a)', () => {
  it('a pedido rewards 10–16 s of company income', () => {
    expect(INBOX.pedidoSeconds).toEqual([10, 16]);
  });

  it('caps the premium at +25% only on the winning route, including for legacy gains', () => {
    const sim = world();
    const e = sim.addEmployee(null, 'villa');
    expect(sim.authorBonus(e)).toBe(1);
    e.author = { stars: 2, gain: 0.2 };
    expect(sim.authorBonus(e)).toBe(1.2);
    e.author = { stars: 3, gain: TRIAL.cap };
    expect(sim.authorBonus(e)).toBe(1.25);
    e.author = { stars: 3, gain: 0.5 };
    expect(sim.authorBonus(e)).toBe(1.25);
    expect(sim.authorBonus(sim.addEmployee(null, 'villa'))).toBe(1);
    expect(sim.authorBonus(sim.addEmployee(null, 'palermo'))).toBe(1);
  });
});
