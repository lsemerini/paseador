import { BREED_IDS, type BreedId } from '../art/sprites/dogs';
import { OLD_BREED_IDS } from '../config/breeds';
import { storyState, type Story } from './story';
import { AREA_IDS, BOUGHT_BARRIOS, LEGACY_CITY_AREA, OLD_BARRIO_STAGE, STAGE, type AreaId, type DistrictId, type LegacyCityId } from '../config/stages';
import { EFFECT, UPGRADE_IDS, upgradeMax, type UpgradeId } from '../config/upgrades';
import { TILE } from '../world/types';
import { PRESTIGE, UNIT_IDS, type UnitId } from '../config/empire';
import { lifetimeStars, starsEver } from './stars';
import { deviceLevel } from '../config/devices';
import { INCOME_SOURCES, createLocalState, type LedgerEntry, type Business, type BusinessStats } from './clients';
import { RULE_AREAS, INFRA } from '../config/local';
import { CAPS, goalOf, type CapId } from '../config/capabilities';
import { PART_IDS } from '../config/progression';
import { CITIES } from '../config/cities';
import { CRATER_IDS } from '../config/craters';
import { districtAnchor, WORLD } from '../world/map';
import { AREA_ORIGIN } from '../world/layout';
import { bonesFor, createEmpire, createLegacy, type EmpireState, type Legacy } from './empire';
import type { Vec } from './vec';
import type { Policy, SimWorld } from './world';
import { standardCircuits } from './circuits';
import type { CapsSave } from './caps';
import type { DemandSave } from './demand';
import { ECONOMY } from '../config/economy';
import type { InboxSave } from './inbox';

/**
 * Versioned save data. Only progress is saved: dogs on a leash at save time
 * simply go home (their clients are available again after loading), so a
 * save can never pay twice or lose a client.
 *
 * v1 (before stages) is migrated: automation bought means stage "Empleados".
 * v2 (before the empire) loads with no units and no golden bones.
 * v3 (before local rules): a city with the walks it used to need is
 * inaugurated (its infrastructure bought); Palermo and Nordelta come with
 * theirs when the save is two stages past them, so old automation keeps working.
 * v4 (before the breed roster rework): old breed ids (personal names like
 * 'firulais', city mutts, the carpincho) are mapped to today's breeds.
 * v5 (before countries and the contiguous city): the six city areas are now
 * parts of their country (montevideo -> uruguay, saopaulo + rio -> brasil...):
 * employees' areas, the current area, franchises and local rules move to the
 * country (Brasil merges both: bought if either was, infrastructure if either
 * had it, walks added up), and routes recorded in a place that moved on the
 * map (Nordelta, the cities, the Moon, Mars) are shifted with it. Client ids
 * don't change (their districts keep their order, new ones are appended).
 * v6 (before places opened one at a time): barrios opened with their stage;
 * now most are bought (config/stages.ts BOUGHT_BARRIOS, open once their
 * openedAt is set). A barrio the save's stage had already opened stays open.
 * Still v7, no migration needed: the Moon's crater bases (openedAt and local
 * under the crater's id), Clonar razas, Firulaisear and the rocket's parts
 * (new upgrade ids) are additions an older save simply doesn't have yet.
 * v8 (La Línea and El celu): Business.device (the device ladder) and each
 * employee's standard circuit id. A v7 save loads with no device and every
 * route as a hand-recorded one (circuit null); once LA LÍNEA is earned,
 * employees without a route take a standard circuit by themselves.
 * v9 (the tree): each place's pioneer goal (LocalState.goal, dog-points) and
 * capability (LocalState.cap), and Business.parts (the parts of the Clones and
 * Espacio gates). A v8 save keeps every inaugurated place's capability (its
 * goal full) and counts the pioneer walks it already made towards the goal of
 * a place it has not inaugurated (a walk was one dog by hand there).
 * v10 (the economy flip, M3): each place's frozen ceiling (LocalState.ceiling,
 * $/min, set at its inauguration) and Business.capCircuits (capability
 * circuits bought per place). A v9 save has neither: its inaugurated places
 * start with no frozen ceiling (by hand they pay their own ground income's
 * share, or the normal walk) and no capability circuits. Standard circuits
 * are cut differently from M3 (`<area>:c<k>` chains): an employee whose saved
 * circuit is gone takes a new one by itself.
 * v11 (La compu and GuauSap, M4): Business.completo (places stamped Completo),
 * the Coordinador's policy per place and el ahorro (SimWorld.policy,
 * reserve), each employee's ruta de autor (author: stars and gain), "No
 * molestar", and in the legacy the stars ever earned (Legacy.stars) and the
 * first times that already paid (Legacy.firsts). A v10 save has none: no
 * policy (manual everywhere), no reserve, no ruta de autor, and its places
 * are stamped Completo when every circuit is staffed on the first second.
 * GuauSap's messages are not saved (ignoring them costs nothing).
 * v12 (capability rules, M5a): GuauSap is saved (its messages, the clocks of
 * pedidos and oportunidades, the fiesta in progress and when each place last
 * hosted one, what it paid) and each place's especialidad (Volumen or
 * Boutique, with the seconds left of its reforma). A v11 save has neither: an
 * empty inbox that refills in a minute, every place in Volumen, and the first
 * fiesta goes to the place that never hosted, oldest first.
 * v13: relative income history, demand, unbooked production and live capability clocks.
 * v14: calls, the lab, staffed dome doors and the optional last walk.
 */
export const SAVE_VERSION = 14;

interface EconomySave {
  ledger: LedgerEntry[];
  tick: ReturnType<SimWorld['economyTick']>;
  demand: DemandSave;
  caps: CapsSave;
  recovery?: { left: number; pending: (typeof RULE_AREAS)[number][] };
}

/** Where each place's top-left corner was on the v5 map (to shift saved routes). */
const V5_ORIGIN: Record<string, { x: number; y: number }> = {
  villa: { x: 0, y: 0 }, palermo: { x: 77, y: 0 }, nordelta: { x: 151, y: 0 },
  montevideo: { x: 0, y: 44 }, santiago: { x: 77, y: 44 }, saopaulo: { x: 151, y: 44 },
  rio: { x: 0, y: 88 }, lima: { x: 77, y: 88 }, bogota: { x: 151, y: 88 },
  luna: { x: 0, y: 132 }, marte: { x: 77, y: 132 },
};

const isLegacyCity = (a: unknown): a is LegacyCityId => typeof a === 'string' && Object.hasOwn(LEGACY_CITY_AREA, a);

/** A v5 area id as today's (an old city: its country). */
export function migrateArea(a: unknown): AreaId {
  if (isLegacyCity(a)) return LEGACY_CITY_AREA[a];
  return AREA_IDS.includes(a as AreaId) ? (a as AreaId) : 'villa';
}

/** Shift a route recorded on the v5 map in `area` to where that place is now. */
function migrateRoute(area: unknown, route: Vec[]): Vec[] {
  const was = typeof area === 'string' ? V5_ORIGIN[area] : undefined;
  if (!was) return route;
  const now = isLegacyCity(area) ? districtAnchor(WORLD, area) : AREA_ORIGIN[area as AreaId];
  const dx = (now.x - was.x) * TILE;
  const dy = (now.y - was.y) * TILE;
  return route.map((p) => ({ x: p.x + dx, y: p.y + dy }));
}

/** v5 per-place records keyed by old city ids, merged into their country. */
function mergeLegacyKeys<T>(raw: unknown, merge: (a: T, b: T) => T): Record<string, T> {
  const out: Record<string, T> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, T>)) {
    const key = isLegacyCity(k) ? LEGACY_CITY_AREA[k] : k;
    out[key] = out[key] !== undefined ? merge(out[key], v) : v;
  }
  return out;
}

/** Walks that inaugurated each city before local rules (v3 saves). */
const V3_INAUGURATE: Record<string, number> = { montevideo: 25, santiago: 30, saopaulo: 35, rio: 40, lima: 45, bogota: 50 };

export interface SaveData {
  version: typeof SAVE_VERSION;
  savedAt: number;
  economy?: EconomySave;
  money: number;
  totalWalks: number;
  totalEarned: number;
  totalTips: number;
  discovered: BreedId[];
  upgrades: Partial<Record<UpgradeId, number>>;
  stage: number;
  openedAt: Partial<Record<DistrictId, number>>;
  objective: number;
  story?: Story;
  stats: BusinessStats;
  /** Walks per client, by client id. */
  clientWalks: Record<number, number>;
  employees: { route: Vec[] | null; area: AreaId; robot?: boolean; circuit?: string | null; author?: { stars: 1 | 2 | 3; gain: number } }[];
  /** Steps of the device ladder owned (v8; 0 before). */
  device: number;
  /** Parts of the gates bought (v9; none before). */
  parts: string[];
  /** Where the player was. */
  area: AreaId;
  empire: EmpireState;
  legacy: Legacy;
  cities: Business['cities'];
  local: Business['local'];
  /** Capability circuits bought per place (v10; none before). */
  capCircuits: Business['capCircuits'];
  /** Places stamped Completo (v11; none before). */
  completo: AreaId[];
  /** The Coordinador's policy per place and el ahorro (v11; manual and 0 before). */
  policy: Partial<Record<AreaId, Policy>>;
  reserve: number | 'gate';
  /** "No molestar" (v11). */
  quiet: boolean;
  /** GuauSap (v12; empty before). */
  inbox: InboxSave | null;
  /** Especialidad per place, with the seconds left of its reforma (v12; Volumen everywhere before). */
  especialidad: Partial<Record<AreaId, { mode: 'volumen' | 'boutique'; left: number }>>;
}

export function serialize(sim: SimWorld, now = Date.now()): SaveData {
  const b = sim.business;
  return {
    version: SAVE_VERSION,
    savedAt: now,
    economy: {
      ledger: b.ledger.filter(e => e.t >= sim.time - ECONOMY.incomeWindow).map(e => ({ ...e, t: e.t - sim.time })),
      tick: sim.economyTick(),
      demand: sim.demand.toSave(),
      caps: sim.caps.toSave(),
      ...(sim.local.recoveringUntil > 0 ? { recovery: {
        left: Math.max(0, sim.local.recoveringUntil - sim.time),
        pending: [...sim.local.pendingCeilings],
      } } : {}),
    },
    money: b.money,
    totalWalks: b.totalWalks,
    totalEarned: b.totalEarned,
    totalTips: b.totalTips,
    discovered: [...b.discovered],
    upgrades: { ...b.upgrades },
    stage: b.stage,
    openedAt: { ...b.openedAt },
    objective: b.objective,
    story: structuredClone(b.story),
    stats: { ...b.stats },
    clientWalks: Object.fromEntries(sim.clients.map((c) => [c.id, c.walks])),
    employees: sim.employees.map((e) => {
      // A ruta de autor still on trial is saved as what it replaced (the trial does not survive a reload).
      const tr = sim.trial && sim.trial.employee === e.id ? sim.trial : null;
      const route = tr ? tr.route : e.route;
      return {
        route: route ? route.map((p) => ({ x: p.x, y: p.y })) : null,
        area: e.area,
        robot: e.robot,
        circuit: tr ? tr.circuit : e.circuit,
        ...(e.author ? { author: { ...e.author } } : {}),
      };
    }),
    device: b.device,
    parts: [...b.parts],
    area: sim.area,
    empire: structuredClone(b.empire),
    legacy: structuredClone(b.legacy),
    cities: structuredClone(b.cities),
    local: structuredClone(b.local),
    capCircuits: structuredClone(b.capCircuits),
    completo: [...b.completo],
    policy: { ...sim.policy },
    reserve: sim.reserve,
    quiet: sim.inbox.quiet,
    inbox: sim.inbox.toSave(),
    especialidad: Object.fromEntries(
      Object.entries(b.especialidad).map(([a, e]) => [a, { mode: e!.mode, left: Math.max(0, e!.ready - sim.time) }]),
    ) as SaveData['especialidad'],
  };
}

/**
 * Jubilarse: the save of a brand-new run that keeps the golden bones (plus the
 * ones this run earned), the breeds discovered and the play time.
 */
export function retiredSave(sim: SimWorld, now = Date.now()): SaveData {
  const b = sim.business;
  const bones = sim.bonesNow();
  const legacy = structuredClone(b.legacy);
  legacy.stars = lifetimeStars(sim);
  legacy.starAwards = Math.floor(starsEver(sim) / PRESTIGE.starsPerBone);
  legacy.known = AREA_IDS.filter(a => ((legacy.stars[a] ?? 0) & 1) !== 0);
  legacy.routes ??= {};
  for (const e of sim.employees) {
    const route = sim.trial?.employee === e.id ? sim.trial.route : e.route;
    if (e.author && route?.length) legacy.routes[e.area] = { ...e.author, points: structuredClone(route) };
  }
  return {
    version: SAVE_VERSION,
    savedAt: now,
    money: 0,
    totalWalks: 0,
    totalEarned: 0,
    totalTips: 0,
    discovered: [...b.discovered],
    upgrades: {},
    stage: 0,
    openedAt: { villa: 0 },
    objective: 0,
    story: storyState({ read: b.story.read, sign: b.story.sign }),
    stats: { playTime: b.stats.playTime } as BusinessStats,
    clientWalks: {},
    employees: [],
    device: deviceLevel('celu'),
    parts: [],
    area: 'villa',
    empire: createEmpire(),
    legacy: { ...legacy, bones: b.legacy.bones + bones, retirements: b.legacy.retirements + 1, earned: b.legacy.earned + b.totalEarned },
    cities: {},
    local: {},
    capCircuits: {},
    completo: [],
    policy: {},
    reserve: 0,
    quiet: sim.inbox.quiet,
    inbox: null,
    especialidad: {},
  };
}

/** Apply a save to a fresh world. */
export function restore(sim: SimWorld, data: SaveData): void {
  const b = sim.business;
  b.money = data.money;
  b.totalWalks = data.totalWalks;
  b.totalEarned = data.totalEarned;
  b.totalTips = data.totalTips;
  b.discovered = data.discovered.filter((d) => BREED_IDS.includes(d));
  for (const id of UPGRADE_IDS) b.upgrades[id] = Math.max(0, Math.min(upgradeMax(id), Math.floor(data.upgrades[id] ?? 0)));
  b.capacity = EFFECT.capacity(b.upgrades.correas);
  b.openedAt = { villa: 0, ...data.openedAt };
  b.objective = data.objective;
  b.story = storyState(data.story);
  // Honour established service in older saves, especially a staffed Mars.
  const doors = sim.clients.filter(c => c.area === 'marte');
  if (!data.story && data.stage >= STAGE.clones) b.story.lab = true;
  if ((!data.story && data.local.marte?.infra) || b.upgrades.marte)
    b.story.domes = doors.map(c => b.story.domes[c.order] ?? c.breed);
  b.upgrades.domo = b.story.domes.length;
  for (const c of doors) c.breed = b.story.domes[c.order] ?? c.breed;
  if (!b.upgrades.marte) {
    b.story.walk = 'ready';
    b.story.distance = 0;
  }
  b.stats = { ...b.stats, ...data.stats };
  b.legacy = structuredClone(data.legacy);
  b.completo = [...(data.completo ?? [])];
  sim.policy = { ...(data.policy ?? {}) };
  sim.reserve = data.reserve ?? 0;
  sim.inbox.quiet = data.quiet === true;
  if (data.economy) {
    const { ledger, tick, demand, caps } = data.economy;
    if (Array.isArray(ledger)) b.ledger = ledger.filter(e =>
      e && Number.isFinite(e.t) && e.t >= -ECONOMY.incomeWindow && e.t <= 0 &&
      Number.isFinite(e.amount) && e.amount >= 0 && INCOME_SOURCES.includes(e.src) &&
      typeof e.auto === 'boolean' && (e.area === undefined || AREA_IDS.includes(e.area))
    ).map(e => ({ ...e, t: sim.time + e.t })).sort((a, b) => a.t - b.t);
    if (tick) sim.restoreTick(tick);
    sim.demand.fromSave(demand);
    sim.caps.fromSave(caps);
    const recovery = data.economy.recovery;
    if (recovery && Array.isArray(recovery.pending)) {
      sim.local.recoveringUntil = sim.time + Math.min(ECONOMY.incomeWindow, fin(recovery.left, 0) || 1);
      for (const a of recovery.pending) if (RULE_AREAS.includes(a)) sim.local.pendingCeilings.add(a);
    }
  } else if (data.employees.length) {
    sim.local.recoveringUntil = sim.time + ECONOMY.incomeWindow;
  }
  sim.inbox.fromSave(data.inbox);
  b.especialidad = {};
  for (const [a, e] of Object.entries(data.especialidad ?? {})) if (e) b.especialidad[a as AreaId] = { mode: e.mode, ready: sim.time + e.left };
  b.cities = structuredClone(data.cities);
  b.local = structuredClone(data.local);
  b.capCircuits = structuredClone(data.capCircuits ?? {});
  b.device = Math.max(0, Math.floor(data.device ?? 0));
  b.parts = [...(data.parts ?? [])];
  for (const id of UNIT_IDS) b.empire.units[id] = { ...data.empire.units[id] };
  b.empire.earned = data.empire.earned;
  b.empire.walks = data.empire.walks;
  sim.openStage(data.stage);
  for (const c of sim.clients) c.walks = data.clientWalks[c.id] ?? 0;
  for (const e of data.employees) {
    const emp = sim.addEmployee(null, e.area);
    // From the Robots stage every walker is a robot (addEmployee already knows).
    emp.robot = emp.robot || e.robot === true;
    // A route that no longer validates (map changed) is dropped, not trusted.
    if (e.route && sim.assignRoute(emp.id, [...e.route, e.route[0]!]).ok) {
      if (e.author) emp.author = { ...e.author };
      // A standard circuit keeps its id while the map still has it (the route is the same).
      if (e.circuit && standardCircuits(sim, emp.area).some((c) => c.id === e.circuit)) emp.circuit = e.circuit;
      // ...one that is gone (cut differently since: M3's chains) gives way to a new one.
      else if (e.circuit && sim.standardCircuitsOn()) {
        emp.route = null;
        sim.giveCircuit(emp);
      }
    }
  }
  if (data.area !== sim.area && sim.areaOpen(data.area)) {
    const a = sim.location.areas.find((x) => x.id === data.area);
    if (a) sim.placeWalker({ x: a.spawn.x * TILE, y: a.spawn.y * TILE });
  }
  sim.unlockClients();
  sim.events.length = 0;
}

/** Parse and validate unknown JSON (migrating old versions); null when it isn't a usable save. */
export function parseSave(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Omit<Partial<SaveData>, 'version'> & { automation?: boolean; version?: number };
  const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (!num(d.version) || d.version < 1 || d.version > SAVE_VERSION || !Number.isInteger(d.version)) return null;
  if (!num(d.money) || !num(d.totalWalks) || !num(d.totalEarned) || !d.upgrades || !Array.isArray(d.discovered)) return null;
  const v1 = d.version === 1;
  const v5 = d.version <= 5;
  const stage = v1 ? (d.automation ? STAGE.empleados : STAGE.paseador) : num(d.stage) ? d.stage : 0;
  const sumWalks = (a: { walks?: unknown }, b: { walks?: unknown }) => ({ walks: fin(a?.walks) + fin(b?.walks) });
  const cities = parseCities(v5 ? mergeLegacyKeys(d.cities, sumWalks) : d.cities);
  const employees = Array.isArray(d.employees)
    ? d.employees.map((e) => ({
        route: Array.isArray(e?.route) ? (v5 ? migrateRoute(e.area, e.route) : e.route) : null,
        area: migrateArea(e?.area),
        robot: e?.robot === true,
        circuit: typeof e?.circuit === 'string' ? e.circuit : null,
        ...(parseAuthor(e?.author) ? { author: parseAuthor(e?.author)! } : {}),
      }))
    : [];
  return {
    version: SAVE_VERSION,
    ...(d.version >= 13 && d.economy && typeof d.economy === 'object' ? { economy: d.economy } : {}),
    savedAt: num(d.savedAt) ? d.savedAt : 0,
    money: d.money,
    totalWalks: d.totalWalks,
    totalEarned: d.totalEarned,
    totalTips: num(d.totalTips) ? d.totalTips : 0,
    discovered: migrateBreeds(d.discovered),
    upgrades: d.upgrades,
    stage,
    openedAt: migrateOpenedAt(d.version, stage, v1 ? { villa: 0 } : (d.openedAt ?? { villa: 0 })),
    // The objective list changed with stages: v1 saves restart it (it skips ahead on its own).
    objective: v1 ? 0 : num(d.objective) ? d.objective : 0,
    story: d.story ? storyState(d.story) : undefined,
    stats: (d.stats ?? {}) as BusinessStats,
    clientWalks: v1 ? {} : (d.clientWalks ?? {}),
    employees,
    // v8: the device ladder (older saves: none).
    device: num(d.device) ? Math.max(0, Math.floor(d.device)) : 0,
    // v9: the parts of the gates (older saves: none).
    parts: Array.isArray(d.parts) ? d.parts.filter((x): x is string => typeof x === 'string' && PART_IDS.includes(x)) : [],
    area: migrateArea(d.area),
    empire: parseEmpire(d.empire),
    legacy: parseLegacy(d.legacy),
    cities,
    local: parseLocal(d.version >= 4 ? (v5 ? mergeLegacyKeys(d.local, mergeLocal) : d.local) : migrateLocal(stage, d.cities), d.version < 9),
    // v10: capability circuits (older saves: none).
    capCircuits: parseCapCircuits(d.capCircuits),
    // v11: the Completo stamps, the policies, el ahorro and "No molestar" (older saves: none).
    completo: Array.isArray(d.completo) ? [...new Set(d.completo.filter((a): a is AreaId => (AREA_IDS as readonly unknown[]).includes(a)))] : [],
    policy: parsePolicy(d.policy),
    reserve: d.reserve === 'gate' ? 'gate' : fin(d.reserve),
    quiet: d.quiet === true,
    // v12: GuauSap and the especialidades (older saves: an empty inbox, Volumen everywhere).
    inbox: d.inbox && typeof d.inbox === 'object' ? (d.inbox as InboxSave) : null,
    especialidad: parseEspecialidad(d.especialidad),
  };
}

/** Especialidad per place (v12): a known place, a known mode, the seconds left of its reforma. */
function parseEspecialidad(raw: unknown): SaveData['especialidad'] {
  const out: SaveData['especialidad'] = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [a, v] of Object.entries(raw as Record<string, { mode?: unknown; left?: unknown }>)) {
    if (!(AREA_IDS as readonly string[]).includes(a) || !v || (v.mode !== 'volumen' && v.mode !== 'boutique')) continue;
    out[a as AreaId] = { mode: v.mode, left: Math.max(0, fin(v.left)) };
  }
  return out;
}

/** A ruta de autor's mark (v11): stars 1..3 and its gain. */
function parseAuthor(raw: unknown): { stars: 1 | 2 | 3; gain: number } | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as { stars?: unknown; gain?: unknown };
  const stars = Math.floor(fin(r.stars));
  if (stars < 1 || stars > 3) return null;
  return { stars: stars as 1 | 2 | 3, gain: typeof r.gain === 'number' && Number.isFinite(r.gain) ? r.gain : 0 };
}

function parsePolicy(raw: unknown): Partial<Record<AreaId, Policy>> {
  const out: Partial<Record<AreaId, Policy>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [a, p] of Object.entries(raw as Record<string, unknown>))
    if ((AREA_IDS as readonly string[]).includes(a) && (p === 'cubierto' || p === 'completo')) out[a as AreaId] = p;
  return out;
}

/** Saves from before bought barrios (v6 and older): every barrio their stage had opened stays open. */
function migrateOpenedAt(version: number, stage: number, raw: Partial<Record<DistrictId, number>>): Partial<Record<DistrictId, number>> {
  const out = { ...raw };
  if (version <= 6) for (const a of BOUGHT_BARRIOS) if (stage >= OLD_BARRIO_STAGE[a]) out[a] ??= 0;
  return out;
}

/** Breed ids from any version, old ones mapped to today's (dropped if gone), without repeats. */
export function migrateBreeds(raw: readonly unknown[]): BreedId[] {
  const out: BreedId[] = [];
  for (const v of raw) {
    if (typeof v !== 'string') continue;
    const id = (BREED_IDS as readonly string[]).includes(v) ? (v as BreedId) : Object.hasOwn(OLD_BREED_IDS, v) ? OLD_BREED_IDS[v] : null;
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

/** `beforeGoals`: a save from before the pioneer goals (v8 and older): see SAVE_VERSION. */
function parseLocal(raw: unknown, beforeGoals = false): Business['local'] {
  const out: Business['local'] = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const a of [...RULE_AREAS, ...CRATER_IDS]) {
    const v = (raw as Record<string, Record<string, unknown> | undefined>)[a];
    if (!v || typeof v !== 'object') continue;
    const infra = v.infra === true;
    const walks = Math.floor(fin(v.walks));
    const need = goalOf(a);
    const goal = beforeGoals ? (infra ? need : Math.min(need, walks)) : Math.min(need, fin(v.goal));
    const cap = infra || v.cap === true || goal >= need;
    out[a] = { infra, walks, earned: fin(v.earned), adopted: Math.floor(fin(v.adopted)), floor: fin(v.floor), goal, cap, ceiling: fin(v.ceiling) };
  }
  return out;
}

/** Capability circuits per place (v10): known places, circuit capabilities only, no repeats. */
function parseCapCircuits(raw: unknown): Business['capCircuits'] {
  const out: Business['capCircuits'] = {};
  if (!raw || typeof raw !== 'object') return out;
  const circuitCaps = new Set<string>(Object.values(CAPS).filter((c) => c.kind === 'circuit').map((c) => c.id));
  for (const [area, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!(AREA_IDS as readonly string[]).includes(area) || !Array.isArray(list)) continue;
    const caps = [...new Set(list.filter((x): x is CapId => typeof x === 'string' && circuitCaps.has(x)))];
    if (caps.length) out[area as AreaId] = caps;
  }
  return out;
}

/** Saves from before local rules: keep what was already working working. */
function migrateLocal(stage: number, rawCities: unknown): Business['local'] {
  const out: Business['local'] = {};
  const give = (a: (typeof RULE_AREAS)[number]) => (out[a] = { ...createLocalState(), infra: true, cap: true, goal: goalOf(a) });
  for (const a of ['palermo', 'nordelta'] as const) if (stage >= INFRA[a].stage + 2) give(a);
  const old = (rawCities && typeof rawCities === 'object' ? rawCities : {}) as Record<string, { walks?: unknown } | undefined>;
  for (const [city, need] of Object.entries(V3_INAUGURATE)) if (fin(old[city]?.walks) >= need) give(LEGACY_CITY_AREA[city as LegacyCityId]);
  return out;
}

/** Two old cities' local state in one country: the infrastructure if either had it, the rest added up. */
function mergeLocal(a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> {
  return { infra: a?.infra === true || b?.infra === true, walks: fin(a?.walks) + fin(b?.walks), earned: fin(a?.earned) + fin(b?.earned), adopted: fin(a?.adopted) + fin(b?.adopted), floor: Math.max(fin(a?.floor), fin(b?.floor)) };
}

const fin = (v: unknown, min = 0): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, v) : min);

function parseEmpire(raw: unknown): EmpireState {
  const e = createEmpire();
  if (!raw || typeof raw !== 'object') return e;
  const r = raw as Partial<EmpireState>;
  for (const id of UNIT_IDS) {
    const u = (r.units as Partial<Record<UnitId, { count?: unknown; bought?: unknown }>> | undefined)?.[id];
    if (!u) continue;
    const bought = Math.floor(fin(u.bought));
    e.units[id] = { bought, count: Math.max(bought, fin(u.count)) };
  }
  e.earned = fin(r.earned);
  e.walks = fin(r.walks);
  return e;
}

function parseLegacy(raw: unknown): Legacy {
  const l = createLegacy();
  if (!raw || typeof raw !== 'object') return l;
  const r = raw as Partial<Legacy>;
  const stars: Legacy['stars'] = {};
  if (r.stars && typeof r.stars === 'object')
    for (const [a, v] of Object.entries(r.stars)) if ((AREA_IDS as readonly string[]).includes(a)) stars[a] = Math.floor(fin(v)) & 31;
  const strs = (x: unknown): string[] => (Array.isArray(x) ? [...new Set(x.filter((s): s is string => typeof s === 'string'))] : []);
  const f = (r.firsts ?? {}) as Partial<Legacy['firsts']>;
  if (r.starAwards !== undefined) l.starAwards = Math.floor(fin(r.starAwards));
  if (Array.isArray(r.known)) l.known = AREA_IDS.filter(a => r.known!.includes(a) && ((stars[a] ?? 0) & 1) !== 0);
  if (r.routes) {
    l.routes = {};
    for (const a of AREA_IDS) {
      const route = r.routes[a];
      const mark = parseAuthor(route);
      if (mark && Array.isArray(route?.points) && route.points.length > 1 &&
          route.points.every(p => Number.isFinite(p?.x) && Number.isFinite(p?.y)))
        l.routes[a] = { ...mark, points: route.points.map(({x, y}) => ({ x, y })) };
    }
  }
  return { ...l, bones: Math.floor(fin(r.bones)), retirements: Math.floor(fin(r.retirements)), earned: fin(r.earned), stars, firsts: { fiestas: strs(f.fiestas), oportunidades: strs(f.oportunidades) } };
}

/** Bones the current run would give (re-exported for the UI). */
export { bonesFor };

function parseCities(raw: unknown): Business['cities'] {
  const out: Business['cities'] = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const c of CITIES) {
    const v = (raw as Record<string, { walks?: unknown } | undefined>)[c.id];
    if (v && typeof v === 'object') out[c.id] = { walks: Math.floor(fin(v.walks)) };
  }
  return out;
}
