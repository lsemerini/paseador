/**
 * M4 (docs/core/07-proposal.md §4.4–4.7, §10.4): La compu, the Coordinador's
 * policy, GuauSap's caps and rewards, the five stars, the Serie A card and the
 * ruta de autor's 60 s trial.
 */
import { describe, expect, it } from 'vitest';
import { STAGE, type AreaId } from '../src/config/stages';
import { node, price } from '../src/config/progression';
import { DEVICES_BUILT } from '../src/config/devices';
import { companyIncome, INBOX, type EstadoItem, type InboxItem } from '../src/sim/inbox';
import { cubiertos, isCubierto, recordStars, starList, stars } from '../src/sim/stars';
import { SERIE_A_CUBIERTOS, SimWorld, TRIAL, plannedCoverage } from '../src/sim/world';
import { standardCircuits } from '../src/sim/circuits';
import { WORLD } from '../src/world/map';
import { earnGoal } from './helpers';

const PLACES: AreaId[] = ['caballito', 'palermo', 'laboca', 'recoleta', 'belgrano', 'microcentro'];

/** Agencia with every device, the Coordinador, and six places inaugurated (no robots yet). */
function desk(device = 4): SimWorld {
  const sim = new SimWorld(WORLD, 5);
  const b = sim.business;
  b.money = 1e12;
  sim.openStage(STAGE.nordelta);
  b.device = device;
  b.upgrades.coordinador = 1;
  for (const a of PLACES) {
    sim.buyPlace(a);
    earnGoal(sim, a as never);
    expect(sim.buyInfra(a)).toBe('ok');
  }
  sim.events.length = 0;
  return sim;
}

/** Book company income ($/min over the last 60 s): one ground entry now. */
function company(sim: SimWorld, perMin: number): void {
  sim.earn(perMin, true, 'ground', 'villa');
}

describe('the device ladder (M4)', () => {
  it('La Guía, La compu and La oficina are nodes after the celu, each needing the one before it', () => {
    expect(DEVICES_BUILT).toEqual(['celu', 'guia', 'compu', 'oficina']);
    expect(node('dev:guia').requires).toEqual(expect.arrayContaining(['dev:celu', 'infra:palermo']));
    expect(node('dev:compu').requires).toEqual(expect.arrayContaining(['dev:guia', 'stage:agencia']));
    expect(node('dev:oficina').requires).toEqual(expect.arrayContaining(['dev:compu', 'stage:nordelta']));
    expect([node('dev:guia').minute, node('dev:compu').minute, node('dev:oficina').minute]).toEqual([58, 78, 128]);
    // "Split, don't add": their waits came out of these (07 §4.4).
    expect(node('infra:palermo').wait).toBe(3);
    expect(node('stage:agencia').wait).toBe(3);
    expect(node('stage:nordelta').wait).toBe(2.5);
    expect(node('up:guarderia').wait).toBe(2.5);
    expect(price('dev:compu')).toBeGreaterThan(price('dev:guia'));
  });

  it('a device is bought in order, and only once what it needs is there', () => {
    const sim = desk(1);
    expect(sim.canBuyDevice('compu')).toBe('locked');
    expect(sim.buyDevice('guia')).toBe('ok');
    expect(sim.hasDevice('guia')).toBe(true);
    expect(sim.buyDevice('compu')).toBe('ok');
    expect(sim.buyDevice('oficina')).toBe('ok');
    expect(sim.canBuyDevice('oficina')).toBe('max');
  });
});

describe('hiring in a place whose pioneer goal is pending (M4)', () => {
  it('is locked even in person: the goal is walked by you', () => {
    const sim = new SimWorld(WORLD, 5);
    sim.business.money = 1e12;
    sim.openStage(STAGE.palermo);
    expect(sim.travel('palermo')).toBe(true);
    expect(sim.hireLock('palermo')).toBe('goal');
    expect(sim.hire('palermo')).toBe('locked');
    earnGoal(sim, 'palermo');
    expect(sim.hire('palermo')).toBe('ok');
  });
});

describe('La compu and the Coordinador (M4)', () => {
  it('"Contratar todo lo que alcance" buys robots while money lasts, best payback first; "hasta completo" fills one place', () => {
    const sim = desk();
    const plan = sim.bulkPlan();
    expect(plan.n).toBeGreaterThan(0);
    const before = sim.employees.length;
    expect(sim.hireAll()).toBe(plan.n);
    expect(sim.employees.length - before).toBe(plan.n);
    expect(sim.events.some((e) => e.type === 'bulkHire' && e.n === plan.n)).toBe(true);
    // With little money it buys only what it can.
    const s2 = desk();
    s2.business.money = s2.hireCost('caballito') * 2.5;
    expect(s2.hireAll('caballito')).toBe(2);
    // El ahorro is kept: only what is above it is spent.
    const s4 = desk();
    s4.business.money = s4.hireCost('caballito') * 3.5;
    s4.reserve = s4.hireCost('caballito') * 2;
    expect(s4.bulkPlan('caballito').n).toBe(1);
    // Without La compu there is no bulk hiring.
    const s3 = desk(2);
    expect(s3.bulkPlan().n).toBe(0);
    expect(s3.hireAll()).toBe(0);
  });

  it('a policy buys the next robot of its place once a second, never spending el ahorro', () => {
    const sim = desk();
    expect(sim.setPolicy('palermo', 'cubierto')).toBe(true);
    sim.stepEconomy(1.01);
    const n = sim.circuitsIn('palermo');
    expect(sim.employeesIn('palermo')).toHaveLength(Math.ceil(n / 2));
    expect(isCubierto(sim, 'palermo')).toBe(true); // each hire takes its standard circuit at once
    sim.setPolicy('palermo', 'completo');
    // El ahorro: keep everything but one robot.
    sim.reserve = sim.business.money - sim.hireCost('palermo') * 1.5;
    sim.stepEconomy(1.01);
    expect(sim.employeesIn('palermo')).toHaveLength(Math.ceil(n / 2) + 1);
    sim.reserve = 0;
    sim.stepEconomy(1.01);
    expect(sim.employeesIn('palermo')).toHaveLength(n);
    // 'gate': the next stage's price is kept.
    sim.reserve = 'gate';
    expect(sim.reserveAmount()).toBe(sim.nextStageCost());
    // Without the Coordinador there are no policies.
    const s2 = desk();
    s2.business.upgrades.coordinador = 0;
    expect(s2.setPolicy('villa', 'completo')).toBe(false);
  });

  it('the next robot\'s "rinde" follows the planned coverage curve (31, 56, 75, 89, 97, 100%)', () => {
    expect(plannedCoverage(0, 6)).toBe(0);
    expect(plannedCoverage(1, 6)).toBeCloseTo(0.31);
    expect(plannedCoverage(6, 6)).toBe(1);
    expect(plannedCoverage(6, 12)).toBeCloseTo(0.75);
    expect(plannedCoverage(3, 0)).toBe(0);
  });
});

describe('the Serie A card (M4)', () => {
  it('is a part with no price, locked until five inaugurated places are Cubiertos', () => {
    const sim = desk();
    for (const a of ['nordelta', 'puertomadero'] as const) {
      sim.buyPlace(a);
      earnGoal(sim, a);
    }
    sim.business.local.nordelta!.infra = true;
    sim.business.local.puertomadero!.infra = true;
    expect(sim.partPrice('robots:serieA')).toBe(0);
    expect(sim.canBuyPart('robots:serieA')).toBe('locked');
    expect(sim.serieA()).toEqual({ have: 0, need: SERIE_A_CUBIERTOS });
    for (const a of ['villa', 'caballito', 'palermo', 'laboca'] as AreaId[]) for (let i = 0; i < Math.ceil(sim.circuitsIn(a) / 2); i++) sim.hire(a);
    expect(cubiertos(sim)).toBe(4);
    expect(sim.canBuyPart('robots:serieA')).toBe('locked');
    for (let i = 0; i < Math.ceil(sim.circuitsIn('recoleta') / 2); i++) sim.hire('recoleta');
    expect(cubiertos(sim)).toBe(5);
    const money = sim.business.money;
    expect(sim.buyPart('robots:serieA')).toBe('ok');
    expect(sim.business.money).toBe(money);
    expect(sim.gateMissing()).not.toContain('part:robots:serieA');
  });
});

describe('five stars per place (M4)', () => {
  it('Villa starts with two; Completo is a stamp that stays; the legacy keeps every first star', () => {
    const sim = desk();
    expect(starList(sim, 'villa')).toMatchObject({ pionero: true, inaugurado: true, completo: false, autor: false });
    expect(stars(sim, 'caballito')).toBeGreaterThanOrEqual(2);
    const n = sim.slotsIn('caballito');
    for (let i = 0; i < n; i++) expect(sim.hire('caballito')).toBe('ok');
    const fresh = recordStars(sim);
    expect(fresh).toContainEqual({ area: 'caballito', star: 'completo' });
    expect(sim.business.completo).toContain('caballito');
    expect(sim.business.legacy.stars.caballito! & 0b111).toBe(0b111);
    // Fire them all: the stamp stays, and nothing is new.
    sim.employees.splice(0);
    expect(starList(sim, 'caballito').completo).toBe(true);
    expect(recordStars(sim).filter((s) => s.area === 'caballito')).toEqual([]);
  });

  it('Las razas: every breed of the place walked once', () => {
    const sim = desk();
    expect(starList(sim, 'recoleta').razas).toBe(false);
    for (const c of sim.clients) if (c.area === 'recoleta') c.walks = 1;
    expect(starList(sim, 'recoleta').razas).toBe(true);
  });
});

describe('GuauSap (M4)', () => {
  it('company income is ground and sky over the last 60 s, not hands nor engine', () => {
    const sim = desk();
    sim.earn(100, true, 'ground', 'villa');
    sim.earn(50, true, 'sky');
    sim.earn(1000, false, 'hand', 'villa');
    sim.earn(1000, false, 'engine', 'villa');
    expect(companyIncome(sim.business, sim.time)).toBe(150);
  });

  it('never more than three slips on screen, nor more than 40 an hour, whatever arrives', () => {
    const sim = desk();
    const inbox = sim.inbox as unknown as { add(i: InboxItem): void };
    let maxOnScreen = 0;
    for (let s = 0; s < 2 * 3600; s++) {
      // A flood: five new messages every second.
      for (let k = 0; k < 5; k++)
        inbox.add({ kind: 'estado', id: 0, t: sim.time, area: 'villa', from: { home: 0, breed: 'mestizo' }, text: 'inbox.estado.hire', vars: { n: 1 } } as EstadoItem);
      sim.stepEconomy(1);
      maxOnScreen = Math.max(maxOnScreen, sim.inbox.slips.length);
    }
    expect(maxOnScreen).toBeLessThanOrEqual(INBOX.maxSlips);
    const times = sim.inbox.slipTimes;
    expect(times.length).toBeGreaterThan(0);
    for (let i = 0; i < times.length; i++) expect(times.filter((t) => t >= times[i]! && t < times[i]! + 3600).length).toBeLessThanOrEqual(40);
    expect(sim.inbox.slipsLastHour()).toBeLessThanOrEqual(40);
  });

  it('"No molestar" only lets a new place through', () => {
    const sim = desk();
    sim.inbox.quiet = true;
    const inbox = sim.inbox as unknown as { add(i: InboxItem): void };
    inbox.add({ kind: 'estado', id: 0, t: sim.time, area: 'villa', from: { home: 0, breed: 'mestizo' }, text: 'inbox.estado.hire', vars: { n: 1 } } as EstadoItem);
    for (let s = 0; s < 200; s++) sim.stepEconomy(1);
    expect(sim.inbox.slips.every((sl) => (sim.inbox.item(sl.item) as EstadoItem).loud === true)).toBe(true);
  });

  it('estado: a fact with a verb, one per place per 10 minutes', () => {
    const sim = desk();
    sim.stepEconomy(30);
    const est = sim.inbox.estados();
    expect(est.length).toBeGreaterThan(0);
    const hire = est.find((e) => e.verb?.do === 'hire')!;
    expect(hire).toBeDefined();
    const n = sim.employeesIn(hire.area).length;
    expect(sim.inbox.act(hire.id)).toBe('ok');
    expect(sim.employeesIn(hire.area)).toHaveLength(n + 1);
    const before = sim.inbox.estados().filter((e) => e.area === hire.area).length;
    sim.stepEconomy(300);
    expect(sim.inbox.estados().filter((e) => e.area === hire.area).length).toBe(before);
  });

  it('the control room accepts offers only for covered places and only when enabled', () => {
    const sim = desk();
    sim.openStage(STAGE.globos);
    sim.business.money = 1e30;
    expect(sim.hire('caballito')).toBe('ok');
    for (let i = 0; i < 10; i++) sim.inbox.onWalk('caballito', 'mestizo');
    for (let s = 0; s < 31; s++) sim.stepEconomy(1);
    const p = sim.inbox.pedidos('offered')[0]!;
    expect(p.area).toBe('caballito');
    sim.business.story.autoOrders = true;
    sim.stepEconomy(1);
    expect(p.state).toBe('offered');
    sim.business.story.autoOrders = false;
    for (let i = 1; i < Math.ceil(sim.circuitsIn(p.area) / 2); i++) sim.hire(p.area);
    expect(isCubierto(sim, p.area)).toBe(true);
    sim.stepEconomy(1);
    expect(p.state).toBe('offered');
    sim.business.story.autoOrders = true;
    sim.stepEconomy(1);
    expect(p.state).toBe('active');
  });

  it('a pedido: offered, accepted (two at most), met by walks there, paid in seconds of company income', () => {
    const sim = desk();
    for (const a of ['villa', 'caballito', 'palermo'] as AreaId[]) sim.hire(a);
    // Walks in Caballito and Palermo so the offer has a pace to size on.
    for (let i = 0; i < 10; i++) {
      sim.inbox.onWalk('caballito', 'mestizo');
      sim.inbox.onWalk('palermo', 'mestizo');
      sim.inbox.onWalk('villa', 'mestizo');
    }
    for (let s = 0; s < 31; s++) sim.stepEconomy(1);
    const p = sim.inbox.pedidos('offered')[0]!;
    expect(p).toBeDefined();
    expect(p.reward.seconds).toBeGreaterThanOrEqual(INBOX.pedidoSeconds[0]);
    expect(p.reward.seconds).toBeLessThanOrEqual(INBOX.pedidoSeconds[1]);
    expect(sim.inbox.accept(p.id)).toBe(true);
    expect(p.state).toBe('active');
    company(sim, 6000);
    for (let i = 0; i < p.count; i++) sim.inbox.onWalk(p.area, p.breed ?? 'mestizo');
    expect(p.state).toBe('done');
    expect(p.paid).toBeCloseTo((p.reward.seconds / 60) * 6000);
    expect(sim.business.ledger.at(-1)).toMatchObject({ src: 'engine', area: p.area });
    // A third active one is refused.
    const fake = (k: number) => ({ ...p, id: 0, state: 'offered' as const, area: PLACES[k]!, done: 0 });
    const inbox = sim.inbox as unknown as { add(i: InboxItem): void };
    inbox.add(fake(3));
    inbox.add(fake(4));
    inbox.add(fake(5));
    const offered = sim.inbox.pedidos('offered');
    expect(sim.inbox.accept(offered[0]!.id)).toBe(true);
    expect(sim.inbox.accept(offered[1]!.id)).toBe(true);
    expect(sim.inbox.accept(offered[2]!.id)).toBe(false);
  });

  it('an oportunidad pays 18 s from afar or in person; the first time a type is answered in person, double and a figurita', () => {
    const sim = desk();
    const inbox = sim.inbox as unknown as { add(i: InboxItem): void };
    const op = (area: AreaId) => ({ kind: 'oportunidad' as const, id: 0, t: sim.time, area, from: { home: 0 as const, breed: 'mestizo' as const }, type: 'vip' as const, deadline: sim.time + 240, reward: { seconds: 18 } });
    company(sim, 6000);
    inbox.add(op('palermo'));
    const a = sim.inbox.oportunidades(true)[0]!;
    expect(sim.inbox.answer(a.id, 'here')).toBeNull(); // you are in Villa
    expect(sim.inbox.answer(a.id, 'afar')).toBeCloseTo(1800);
    expect(sim.inbox.presenceSeconds).toBe(0);
    inbox.add(op('villa'));
    const b = sim.inbox.oportunidades(true)[0]!;
    expect(sim.inbox.firstHere('vip')).toBe(true);
    expect(sim.inbox.answer(b.id, 'here')).toBeCloseTo(3600);
    expect(sim.business.legacy.firsts.oportunidades).toEqual(['vip']);
    expect(sim.inbox.presenceSeconds).toBe(18);
    inbox.add(op('villa'));
    const c = sim.inbox.oportunidades(true)[0]!;
    expect(sim.inbox.answer(c.id, 'here')).toBeCloseTo(1800);
    expect(sim.inbox.firstPaid.oportunidad).toBeCloseTo(1800);
    expect(sim.inbox.paid.oportunidad).toBeCloseTo(7200);
    expect(sim.inbox.presenceSeconds).toBe(18);
  });

  it('oportunidades come from La oficina, one at a time, never in the first 5 minutes of a new place', () => {
    const sim = desk(3);
    for (const a of PLACES) sim.hire(a);
    for (let s = 0; s < 1800; s++) sim.stepEconomy(1);
    expect(sim.inbox.oportunidades()).toHaveLength(0);
    sim.business.device = 4;
    let max = 0;
    for (let s = 0; s < 3 * 3600; s++) {
      sim.stepEconomy(1);
      max = Math.max(max, sim.inbox.oportunidades(true).length);
    }
    const ops = sim.inbox.oportunidades();
    expect(ops.length).toBeGreaterThan(0);
    expect(max).toBe(1);
    // A new place: nothing for five minutes.
    const t0 = sim.time;
    sim.business.money = 1e15;
    sim.openStage(STAGE.robots);
    expect(sim.buyPlace('puertomadero')).toBe('ok');
    for (let s = 0; s < INBOX.quietAfterOpening - 5; s++) sim.stepEconomy(1);
    expect(sim.inbox.oportunidades().filter((o) => o.t > t0 + 1)).toHaveLength(0);
  });
});

describe('ruta de autor and its 60 s trial (M4)', () => {
  function trialSim(): { sim: SimWorld; id: number; other: ReturnType<typeof standardCircuits>[number] } {
    const sim = desk();
    sim.local.addGoal('caballito', 1e6);
    expect(sim.hire('villa')).toBe('ok');
    const e = sim.employees[0]!;
    const other = standardCircuits(sim, 'villa').find((c) => c.id !== e.circuit)!;
    return { sim, id: e.id, other };
  }

  it('kept at par or better, with stars by its gain; the place\'s star 5', () => {
    const { sim, id, other } = trialSim();
    expect(sim.startTrial(id, other.points).ok).toBe(true);
    expect(sim.trialLeft()).toBe(TRIAL.seconds);
    sim.trial!.control = () => 1000;
    sim.trial!.candidate = () => 1200; // +20%
    for (let s = 0; s <= TRIAL.seconds; s++) sim.stepEconomy(1);
    expect(sim.trial).toBeNull();
    const e = sim.employees[0]!;
    expect(e.author).toEqual({ stars: 2, gain: expect.closeTo(0.2) });
    expect(e.circuit).toBeNull();
    expect(starList(sim, 'villa').autor).toBe(true);
  });

  it('worse than the standard circuit: back to it', () => {
    const { sim, id, other } = trialSim();
    const was = sim.employees[0]!.circuit;
    const original = sim.employees[0]!.route;
    const doors = [...sim.employees[0]!.eligible];
    sim.startTrial(id, other.points);
    sim.trial!.control = () => 1000;
    sim.trial!.candidate = () => 800;
    for (let s = 0; s <= TRIAL.seconds; s++) sim.stepEconomy(1);
    const e = sim.employees[0]!;
    expect(e.author).toBeUndefined();
    expect(e.circuit).toBe(was);
    expect(e.route).toEqual(original);
    expect([...e.eligible]).toEqual(doors);
    expect(sim.events.some((ev) => ev.type === 'trial' && !ev.kept)).toBe(true);
  });

  it('a new ruta de autor kept: the old author takes the circuit it left', () => {
    const { sim, id, other } = trialSim();
    expect(sim.hire('villa')).toBe('ok');
    const old = sim.employees.find((x) => x.id !== id)!;
    old.author = { stars: 1, gain: 0 };
    const was = sim.employees.find((x) => x.id === id)!.circuit;
    const route = sim.employees.find((x) => x.id === id)!.route;
    expect(sim.startTrial(id, other.points).ok).toBe(true);
    sim.trial!.control = () => 1000;
    sim.trial!.candidate = () => 1100;
    for (let s = 0; s <= TRIAL.seconds; s++) sim.stepEconomy(1);
    expect(sim.employees.find((x) => x.id === id)!.author).toBeDefined();
    expect(old.author).toBeUndefined();
    expect(old.route).not.toBeNull();
    expect(old.circuit).toBe(was);
    expect(old.route).toEqual(route);
  });

  it('needs La Guía and you there, in an inaugurated place with a robot', () => {
    const { sim } = trialSim();
    expect(sim.canRecordAuthor('villa')).toBe(true);
    sim.business.device = 1;
    expect(sim.canRecordAuthor('villa')).toBe(false);
    sim.business.device = 2;
    expect(sim.canRecordAuthor('caballito')).toBe(false); // not there
    expect(sim.startRecording(sim.employees[0]!.id, true)).toBe(true);
    expect(sim.recording?.author).toBe(true);
  });
});
