import { describe, expect, it } from 'vitest';
import { CITIES } from '../src/config/cities';
import { BOUGHT_BARRIOS, STAGE } from '../src/config/stages';
import { blockLoop } from '../src/sim/bot';
import { CollisionGrid } from '../src/sim/grid';
import { checkRoute } from '../src/sim/route';
import { migrateArea, parseSave, restore, SAVE_VERSION, serialize } from '../src/sim/save';
import { SimWorld } from '../src/sim/world';
import type { PedidoItem } from '../src/sim/inbox';
import { AREA_ORIGIN } from '../src/world/layout';
import { districtAnchor, inRect, WORLD } from '../src/world/map';
import { TILE } from '../src/world/types';

/** Where places were on the v5 map (sim/save.ts keeps the same table). */
const V5 = { rio: { x: 0, y: 88 }, montevideo: { x: 0, y: 44 }, nordelta: { x: 151, y: 0 } };

function everywhere(): SimWorld {
  const sim = new SimWorld(WORLD, 3);
  sim.business.money = 1e40;
  sim.openStage(STAGE.espacio);
  sim.openEveryPlace();
  sim.events.length = 0;
  return sim;
}

const grid = CollisionGrid.fromGround(WORLD.ground, TILE);
/** A walkable block loop inside a district, as today's pixels. */
function loopIn(district: string) {
  const d = WORLD.districts.find((x) => x.id === district)!;
  const b = WORLD.blocks.find((bl) => d.rects.some((r) => inRect(r, bl.x, bl.y)) && checkRoute(blockLoop(bl), grid).ok)!;
  return blockLoop(b);
}

describe('v5 saves (six cities) load as v6 (countries)', () => {
  it('maps old city areas to their country', () => {
    expect(SAVE_VERSION).toBe(14);
    expect(migrateArea('montevideo')).toBe('uruguay');
    expect(migrateArea('santiago')).toBe('chile');
    expect(migrateArea('saopaulo')).toBe('brasil');
    expect(migrateArea('rio')).toBe('brasil');
    expect(migrateArea('lima')).toBe('peru');
    expect(migrateArea('bogota')).toBe('colombia');
    expect(migrateArea('palermo')).toBe('palermo');
    expect(migrateArea('atlantis')).toBe('villa');
  });

  it('moves franchises, local rules, employees (with their routes) and the current area', () => {
    const sim = everywhere();
    const v5 = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    v5.version = 5;
    v5.area = 'rio';
    v5.cities = { montevideo: { walks: 3 }, saopaulo: { walks: 4 }, rio: { walks: 5 } };
    v5.local = {
      palermo: { infra: true, walks: 9, earned: 1, adopted: 0 },
      saopaulo: { infra: false, walks: 2, earned: 10, adopted: 0 },
      rio: { infra: true, walks: 3, earned: 20, adopted: 1 },
      santiago: { infra: false, walks: 0, earned: 0, adopted: 4 },
    };
    // Routes recorded on the v5 map: today's loop shifted back to where the place was.
    const rioNow = loopIn('rio');
    const rioAt = districtAnchor(WORLD, 'rio');
    const ndNow = loopIn('nordelta');
    const ndAt = AREA_ORIGIN.nordelta;
    const back = (r: { x: number; y: number }[], now: { x: number; y: number }, was: { x: number; y: number }) =>
      r.map((p) => ({ x: p.x - (now.x - was.x) * TILE, y: p.y - (now.y - was.y) * TILE }));
    v5.employees = [
      { area: 'rio', route: back(rioNow, rioAt, V5.rio), robot: true },
      { area: 'nordelta', route: back(ndNow, ndAt, V5.nordelta), robot: true },
      { area: 'montevideo', route: null, robot: true },
    ];
    const data = parseSave(v5)!;
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.area).toBe('brasil');
    expect(data.cities).toEqual({ uruguay: { walks: 3 }, brasil: { walks: 9 } });
    // From before the pioneer goals (v9): an inaugurated place keeps its capability.
    expect(data.local.brasil).toEqual({ infra: true, walks: 5, earned: 30, adopted: 1, floor: 0, goal: 80, cap: true, ceiling: 0 });
    expect(data.local.chile?.adopted).toBe(4);
    expect(data.local.palermo?.walks).toBe(9);
    expect(data.employees.map((e) => e.area)).toEqual(['brasil', 'nordelta', 'uruguay']);
    expect(data.employees[0]!.route).toEqual(rioNow);
    expect(data.employees[1]!.route).toEqual(ndNow);

    // And it plays: the routes still validate on today's map, you are in Brasil.
    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, data);
    expect(fresh.area).toBe('brasil');
    expect(fresh.areaOpen('uruguay')).toBe(true);
    expect(fresh.areaOpen('brasil')).toBe(true);
    expect(fresh.employees.map((e) => e.area)).toEqual(['brasil', 'nordelta', 'uruguay']);
    expect(fresh.employees[0]!.route).not.toBeNull();
    expect(fresh.employees[1]!.route).not.toBeNull();
    expect(fresh.local.infra('brasil')).toBe(true);
  });

  it('a save round-trips unchanged', () => {
    const sim = everywhere();
    sim.travel('chile');
    const data = parseSave(JSON.parse(JSON.stringify(serialize(sim))))!;
    expect(data.area).toBe('chile');
    expect(data.cities).toEqual(serialize(sim).cities);
  });
});

describe('v6 saves (barrios opened with their stage) load as v7 (places bought one at a time)', () => {
  /** A v6 save at `stage`, with only what that stage opened back then. */
  const v6At = (stage: number) => {
    const sim = new SimWorld(WORLD, 3);
    sim.openStage(stage);
    const raw = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    raw.version = 6;
    // A v6 save never had the openedAt of barrios opened by a stage it hadn't reached.
    raw.openedAt = { villa: 0 };
    return raw;
  };

  it('keeps every barrio its stage had already opened open, and nothing more', () => {
    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, parseSave(v6At(STAGE.nordelta))!);
    for (const a of BOUGHT_BARRIOS) expect(fresh.areaOpen(a), a).toBe(true);

    // At Palermo: Caballito was open (Empleados); La Boca now opens at Palermo, but was never open: it is bought.
    const early = new SimWorld(WORLD, 3);
    restore(early, parseSave(v6At(STAGE.palermo))!);
    expect(early.areaOpen('caballito')).toBe(true);
    expect(early.areaOpen('laboca')).toBe(false);
    expect(early.areaOpen('recoleta')).toBe(false);
  });

  it('keeps a country bought at Franquicia open even though it now opens with Clones', () => {
    const sim = new SimWorld(WORLD, 3);
    sim.openStage(STAGE.franquicia);
    sim.business.cities.venezuela = { walks: 2 };
    const raw = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    raw.version = 6;
    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, parseSave(raw)!);
    expect(fresh.areaOpen('venezuela')).toBe(true);
    expect(fresh.closedRects().some((c) => c.district === 'venezuela')).toBe(false);
  });
});

describe('v7 saves (before La Línea and El celu) load as v8', () => {
  it('load with no device and every route as hand-recorded; standard circuits come with La Línea', () => {
    const sim = everywhere();
    const e = sim.addEmployee(loopIn('palermo'), 'palermo');
    expect(e.route).not.toBeNull();
    const raw = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    raw.version = 7;
    delete raw.device;
    raw.employees = (raw.employees as Record<string, unknown>[]).map(({ circuit: _c, ...rest }) => rest);
    raw.employees = [...(raw.employees as unknown[]), { area: 'villa', route: null, robot: false }];
    const data = parseSave(raw)!;
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.device).toBe(0);
    expect(data.employees.map((x) => x.circuit)).toEqual([null, null]);

    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, data);
    expect(fresh.business.device).toBe(0);
    expect(fresh.hasDevice('celu')).toBe(false);
    expect(fresh.employees[0]!.route).not.toBeNull();
    expect(fresh.employees[0]!.circuit).toBeNull();
    expect(fresh.employees[1]!.route).toBeNull();
    // Caballito inaugurated: La Línea gives the walker without a route a standard circuit.
    fresh.business.local.caballito = { infra: true, walks: 0, earned: 0, adopted: 0, floor: 0, goal: 80, cap: true };
    for (let i = 0; i < 70; i++) fresh.step(1 / 60, { target: null, dir: null });
    expect(fresh.employees[1]!.circuit).toMatch(/^villa:/);
    expect(fresh.employees[0]!.circuit).toBeNull();
  });

  it('a v8 save keeps the device and the standard circuits', () => {
    const sim = everywhere();
    sim.business.local.caballito = { infra: true, walks: 0, earned: 0, adopted: 0, floor: 0, goal: 80, cap: true };
    expect(sim.buyDevice('celu')).toBe('ok');
    expect(sim.hire('caballito')).toBe('ok');
    const circuit = sim.employeesIn('caballito')[0]!.circuit;
    expect(circuit).toMatch(/^caballito:/);
    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
    expect(fresh.hasDevice('celu')).toBe(true);
    expect(fresh.employeesIn('caballito')[0]!.circuit).toBe(circuit);
  });
});

describe('v8 saves (before the tree) load as v9', () => {
  it('inaugurated places keep their capability, pioneer walks count towards the goal, no parts', () => {
    const sim = everywhere();
    const raw = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    raw.version = 8;
    delete raw.parts;
    raw.local = {
      caballito: { infra: true, walks: 30, earned: 5, adopted: 0, floor: 2 },
      palermo: { infra: false, walks: 23, earned: 9, adopted: 0, floor: 0 },
      laboca: { infra: false, walks: 500, earned: 9, adopted: 0, floor: 0 },
      copernico: { infra: false, walks: 4, earned: 1, adopted: 0, floor: 0 },
    };
    const data = parseSave(raw)!;
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.parts).toEqual([]);
    expect(data.local.caballito).toMatchObject({ infra: true, cap: true, goal: 80 });
    expect(data.local.palermo).toMatchObject({ infra: false, cap: false, goal: 23 });
    expect(data.local.laboca).toMatchObject({ infra: false, cap: true, goal: 80 });
    expect(data.local.copernico).toMatchObject({ cap: false, goal: 4 });

    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, data);
    expect(fresh.standardCircuitsOn()).toBe(true);
    expect(fresh.local.goalProgress('palermo')).toEqual({ points: 23, need: 80 });
    expect(fresh.canBuyInfra('palermo')).toBe('locked');
    fresh.business.money = 1e40;
    expect(fresh.canBuyInfra('laboca')).toBe('ok');
  });

  it('a v9 save keeps goals, capabilities and parts', () => {
    const sim = everywhere();
    sim.local.addGoal('recoleta', 7);
    sim.local.addGoal('tigre', 999);
    sim.business.parts.push('clones:pabellon');
    const back = new SimWorld(WORLD, 3);
    restore(back, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
    expect(back.local.goalProgress('recoleta')).toEqual({ points: 7, need: 80 });
    expect(back.local.goalDone('tigre')).toBe(true);
    expect(back.business.parts).toEqual(['clones:pabellon']);
  });
});

describe('v9 saves (before the economy flip) load as v10', () => {
  it('no frozen ceilings and no capability circuits; an employee on an old block-loop circuit takes one of the new chains', () => {
    const sim = everywhere();
    sim.business.local.caballito = { infra: true, walks: 0, earned: 0, adopted: 0, floor: 2, goal: 80, cap: true };
    expect(sim.hire('villa')).toBe('ok');
    const raw = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    raw.version = 9;
    delete raw.capCircuits;
    raw.local = { caballito: { infra: true, walks: 0, earned: 0, adopted: 0, floor: 2, goal: 80, cap: true } };
    // M1's ids were one block each ('villa:b12'); M3's are chains ('villa:c0').
    raw.employees = (raw.employees as Record<string, unknown>[]).map((e) => ({ ...e, circuit: 'villa:b12' }));
    const data = parseSave(raw)!;
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.capCircuits).toEqual({});
    expect(data.local.caballito).toMatchObject({ infra: true, cap: true, floor: 2, ceiling: 0 });
    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, data);
    expect(fresh.business.capCircuits).toEqual({});
    expect(fresh.employees[0]!.circuit).toMatch(/^villa:c\d+$/);
    expect(fresh.employees[0]!.route).not.toBeNull();
  });

  it('a v10 save keeps the frozen ceilings and the capability circuits', () => {
    const sim = everywhere();
    sim.business.local.palermo = { infra: true, walks: 0, earned: 0, adopted: 0, floor: 0, goal: 80, cap: true, ceiling: 1234 };
    sim.business.capCircuits = { villa: ['caniles'] };
    const back = new SimWorld(WORLD, 3);
    restore(back, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
    expect(back.business.local.palermo!.ceiling).toBe(1234);
    expect(back.business.capCircuits).toEqual({ villa: ['caniles'] });
    // Unknown places and capabilities that are not circuits are dropped.
    const raw = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    raw.capCircuits = { villa: ['caniles', 'caniles', 'linea'], narnia: ['premium'] };
    expect(parseSave(raw)!.capCircuits).toEqual({ villa: ['caniles'] });
  });
});

describe('v10 saves (before La compu and GuauSap) load as v11', () => {
  it('no policies, no reserve, no stamps, no rutas de autor, an empty legacy of stars and first times', () => {
    const sim = everywhere();
    expect(sim.hire('villa')).toBe('ok');
    const raw = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    raw.version = 10;
    for (const k of ['completo', 'policy', 'reserve', 'quiet']) delete raw[k];
    raw.legacy = { bones: 2, retirements: 1, earned: 5 };
    const data = parseSave(raw)!;
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.completo).toEqual([]);
    expect(data.policy).toEqual({});
    expect(data.reserve).toBe(0);
    expect(data.quiet).toBe(false);
    expect(data.legacy).toEqual({ bones: 2, retirements: 1, earned: 5, stars: {}, firsts: { fiestas: [], oportunidades: [] } });
    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, data);
    expect(fresh.policy).toEqual({});
    expect(fresh.employees[0]!.author).toBeUndefined();
  });

  it('a v11 save keeps policies, el ahorro, Completo stamps, rutas de autor, "No molestar" and the legacy', () => {
    const sim = everywhere();
    sim.business.upgrades.coordinador = 1;
    sim.local.addGoal('caballito', 1e6); // LA LÍNEA: the hire comes with its standard circuit
    expect(sim.hire('villa')).toBe('ok');
    sim.employees[0]!.author = { stars: 2, gain: 0.2 };
    expect(sim.setPolicy('palermo', 'completo')).toBe(true);
    sim.reserve = 'gate';
    sim.business.completo.push('villa');
    sim.inbox.quiet = true;
    sim.business.legacy.stars = { villa: 0b10111 };
    sim.business.legacy.firsts.oportunidades.push('vip');
    const back = new SimWorld(WORLD, 3);
    restore(back, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
    expect(back.policy).toEqual({ palermo: 'completo' });
    expect(back.reserve).toBe('gate');
    expect(back.business.completo).toEqual(['villa']);
    expect(back.inbox.quiet).toBe(true);
    expect(back.employees[0]!.author).toEqual({ stars: 2, gain: 0.2 });
    expect(back.business.legacy.stars).toEqual({ villa: 0b10111 });
    expect(back.business.legacy.firsts.oportunidades).toEqual(['vip']);
    // Garbage is dropped: unknown places, policies and star bits beyond five.
    const raw = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    raw.policy = { palermo: 'todo', villa: 'cubierto', narnia: 'completo' };
    raw.completo = ['villa', 'villa', 'narnia'];
    raw.legacy = { bones: 0, stars: { villa: 255, narnia: 3 }, firsts: { oportunidades: ['vip', 'vip', 3] } };
    const d = parseSave(raw)!;
    expect(d.policy).toEqual({ villa: 'cubierto' });
    expect(d.completo).toEqual(['villa']);
    expect(d.legacy.stars).toEqual({ villa: 31 });
    expect(d.legacy.firsts.oportunidades).toEqual(['vip']);
  });

  it('a ruta de autor still on trial is saved as what it replaced', () => {
    const sim = everywhere();
    sim.local.addGoal('caballito', 1e6);
    expect(sim.hire('villa')).toBe('ok');
    const e = sim.employees[0]!;
    const before = e.route!.map((p) => ({ ...p }));
    const circuit = e.circuit;
    const other = sim.employeesIn('villa').length;
    expect(other).toBe(1);
    // Another walkable loop in Villa as the recorded route.
    const loop = loopIn('villa');
    expect(sim.startTrial(e.id, loop).ok).toBe(true);
    const saved = parseSave(JSON.parse(JSON.stringify(serialize(sim))))!;
    expect(saved.employees[0]!.circuit).toBe(circuit);
    expect(saved.employees[0]!.route!.length).toBe(before.length);
    expect(saved.employees[0]!.author).toBeUndefined();
  });
});

describe('v11 saves (before the capability rules) load as v12', () => {
  it('an empty inbox and Volumen everywhere', () => {
    const sim = everywhere();
    const raw = JSON.parse(JSON.stringify(serialize(sim))) as Record<string, unknown>;
    raw.version = 11;
    delete raw.inbox;
    delete raw.especialidad;
    const data = parseSave(raw)!;
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.inbox).toBeNull();
    expect(data.especialidad).toEqual({});
    const fresh = new SimWorld(WORLD, 3);
    fresh.time = 500;
    restore(fresh, data);
    expect(fresh.inbox.items).toEqual([]);
    expect(fresh.inbox.hosted).toEqual({});
    expect(fresh.inbox.presenceSeconds).toBe(0);
    expect(fresh.inbox.fiesta()).toBeNull();
    expect(fresh.business.especialidad).toEqual({});
  });

  it('a v12 save keeps the messages, the fiesta and its hosts, presence, and an especialidad mid-reforma', () => {
    const sim = everywhere();
    const b = sim.business;
    sim.local.addGoal('belgrano', 1e6); // FESTEJOS
    sim.local.addGoal('recoleta', 1e6); // PREMIUM
    b.device = 4;
    b.capCircuits.villa = ['premium'];
    // The fiesta announced at 600 s (for 720 s), with Caballito having hosted before.
    sim.time = 600;
    sim.earn(600, true, 'ground', 'villa');
    sim.inbox.hosted.caballito = 100;
    sim.inbox.step();
    const f = sim.inbox.fiesta()!;
    expect(f).toMatchObject({ starts: 720, ends: 900 });
    // A pedido offered, not accepted yet: its deadline is "never" (Infinity).
    sim.inbox.items.push({
      kind: 'pedido', id: 999, t: 590, area: 'villa', from: { home: 0, breed: 'mestizo' },
      count: 3, done: 1, window: 90, deadline: Infinity, reward: { seconds: 12 }, state: 'offered',
    } as PedidoItem);
    sim.inbox.presenceSeconds = 45;
    sim.business.legacy.firsts.fiestas.push('villa');
    expect(sim.setEspecialidad('villa', 'boutique')).toBe(true); // ready at 660
    sim.time = 630; // 30 s of reforma left
    const saved = serialize(sim);
    expect(saved.especialidad).toEqual({ villa: { mode: 'boutique', left: 30 } });
    const json = JSON.parse(JSON.stringify(saved));
    const data = parseSave(json)!;

    const fresh = new SimWorld(WORLD, 3);
    fresh.time = 5000;
    restore(fresh, data);
    // Clocks are relative to the moment of saving.
    const g = fresh.inbox.fiesta()!;
    expect(g).toMatchObject({ kind: 'fiesta', area: f.area, starts: 5000 + 90, ends: 5000 + 270, id: f.id });
    expect(fresh.inbox.hosted).toEqual({ caballito: 5000 - 530, [f.area]: 5000 + 90 });
    const p = fresh.inbox.item(999) as PedidoItem;
    expect(p).toMatchObject({ kind: 'pedido', t: 5000 - 40, count: 3, done: 1, state: 'offered', reward: { seconds: 12 } });
    expect(p.deadline).toBe(Infinity);
    expect(fresh.inbox.items.length).toBe(sim.inbox.items.length);
    expect(fresh.inbox.presenceSeconds).toBe(45);
    expect(fresh.inbox.paid).toEqual(sim.inbox.paid);
    expect(fresh.business.legacy.firsts.fiestas).toEqual(['villa']);
    expect(fresh.business.especialidad.villa).toEqual({ mode: 'boutique', ready: 5030 });

    // Garbage is dropped: unknown places, modes and item kinds.
    const raw = JSON.parse(JSON.stringify(saved)) as Record<string, unknown>;
    raw.especialidad = { villa: { mode: 'lujo', left: 3 }, narnia: { mode: 'boutique', left: 3 }, palermo: { mode: 'volumen', left: -5 } };
    (raw.inbox as { items: unknown[] }).items.push({ kind: 'spam', id: 5, t: 0, area: 'villa' }, { kind: 'fiesta', id: 6, t: 0, area: 'villa' });
    const d = parseSave(raw)!;
    expect(d.especialidad).toEqual({ palermo: { mode: 'volumen', left: 0 } });
    const fresh2 = new SimWorld(WORLD, 3);
    restore(fresh2, d);
    expect(fresh2.inbox.items.length).toBe(sim.inbox.items.length);
  });
});
