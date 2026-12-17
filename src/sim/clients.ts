import { COLLAR_COLORS, type BreedId } from '../art/sprites/dogs';
import { storyState, type Story } from './story';
import { ECONOMY } from '../config/economy';
import type { CityId } from '../config/cities';
import { RULE_AREAS, type RuleArea } from '../config/local';
import { CAPS, type CapId } from '../config/capabilities';
import { DISTRICTS, isBoughtBarrio, type AreaId, type DistrictId } from '../config/stages';
import { AUTOMATION, CLONE_LINES, CLONE_LINE_MUL, EFFECT, FIRULAIS, ROBOTS, SERVICE_PAY, UPGRADES, UPGRADE_IDS, firuId, type CloneLineId, type UpgradeId } from '../config/upgrades';
import { CRATERS, CRATER_IDS, isCrater, type CraterId } from '../config/craters';
import { isCity } from '../config/cities';
import { inRect } from '../world/map';
import { blockGrows, blockKeyOf, grownBuilding, TORRE } from '../world/eras';
import { RESIDENTIAL, TILE, type BuildingDef, type BuildingKind, type LocationDef } from '../world/types';
import { createEmpire, createLegacy, legacyMul, type EmpireState, type Legacy } from './empire';
import type { Vec } from './vec';

export type ClientStatus = 'locked' | 'available' | 'walking' | 'cooldown';

/** A household with a dog. Clients live behind residential doors. */
export interface Client {
  id: number;
  /** Unlock order inside the district (0 = first client there). */
  order: number;
  district: DistrictId;
  area: AreaId;
  /** Sidewalk spot in front of the door. */
  door: Vec;
  /** The client's dog. Dogs have no personal names: they go by their breed. */
  breed: BreedId;
  collar: number;
  status: ClientStatus;
  cooldown: number;
  dogId: number | null;
  walks: number;
  /** Premium tier: 0 casa, 1 PH, 2 edificio. Higher tiers pay more and need Reputación. */
  tier: number;
  /** The client's building, to follow how the city grows in later eras (see world/eras). */
  home?: { building: BuildingDef; key: string; maxFloors: number; /** False when its block keeps its look (any styled building): no growth bonus. */ grows?: boolean };
  /** Sim time of the last "you're full" complaint (to avoid spamming). */
  lastWaiting: number;
}

export interface BusinessStats {
  /** Money earned by employees. */
  autoEarned: number;
  autoWalks: number;
  /** Most client dogs walked at the same time. */
  maxPack: number;
  /** Distance the walker covered inside a plaza or park. */
  plazaDistance: number;
  /** Total distance walked by the player. */
  distance: number;
  playTime: number;
  bestPerMin: number;
  /** Best pay for a single walk (tip included). */
  bestWalk: number;
}

/**
 * Where a ledger entry's money came from (docs/core/07-proposal.md M0): walks by
 * hand, robots and walkers on the ground, the air units (globos, drones...), and
 * everything paid in seconds of company income (objectives today; fiestas,
 * pedidos and the rest later).
 */
export type IncomeSource = 'hand' | 'ground' | 'sky' | 'engine';
export const INCOME_SOURCES: readonly IncomeSource[] = ['hand', 'ground', 'sky', 'engine'];

/** One booking of income: when, how much, whether automatic, its source and the place it was earned in. */
export interface LedgerEntry {
  t: number;
  amount: number;
  auto: boolean;
  src: IncomeSource;
  area?: AreaId;
}

/** The player's business: money, upgrades and everything worth saving. */
export interface Business {
  story: Story;
  money: number;
  /** Dogs the player can walk at once (Correas; debug can override). */
  capacity: number;
  totalWalks: number;
  totalEarned: number;
  totalTips: number;
  discovered: BreedId[];
  upgrades: Record<UpgradeId, number>;
  /** Highest stage opened (index into STAGES). */
  stage: number;
  /** totalWalks when each district opened (word of mouth counts from there). */
  openedAt: Partial<Record<DistrictId, number>>;
  /** Index of the current objective in OBJECTIVES. */
  objective: number;
  stats: BusinessStats;
  /** Recent income, for the per-minute readout (auto: earned by employees or units). */
  ledger: LedgerEntry[];
  /** Steps of the device ladder owned (config/devices.ts): 0 none, 1 el celu, 2 la guía... */
  device: number;
  /** Parts of a gate bought (progression nodes `part:<era>:<id>`, M2): 'clones:pabellon'... */
  parts: string[];
  /** Robots, drones, franchises...: the irrational layers (sim/empire.ts). */
  empire: EmpireState;
  /** Golden bones and past runs: survives Jubilarse. */
  legacy: Legacy;
  /** Franchises bought abroad, and walks done there. */
  cities: Partial<Record<CityId, { walks: number }>>;
  /** Local rules per place (sim/local.ts): infrastructure bought, pioneer walks, adopted quiltros. Also the Moon's crater bases. */
  local: Partial<Record<RuleArea | CraterId, LocalState>>;
  /**
   * Capability circuits bought, per place (M3, docs/core/07-proposal.md §4.1):
   * each circuit capability earned (kind 'circuit') adds one more circuit to buy
   * in every inaugurated place, at that place's robot price; bought, it adds the
   * capability's `weight` to the place's pay (circuitMul). Its robot and route come in M5.
   */
  capCircuits: Partial<Record<AreaId, CapId[]>>;
  /** Places stamped Completo (every circuit staffed once; M4, sim/stars.ts): never taken away. */
  completo: AreaId[];
  /** Especialidad per place (M5a, from La oficina): its mode and the sim time its reforma ends. Absent: Volumen. */
  especialidad: Partial<Record<AreaId, { mode: 'volumen' | 'boutique'; ready: number }>>;
}

/** What is saved of a place's local rule. */
export interface LocalState {
  /** Its infrastructure is bought: automation works fully and the place is inaugurated. */
  infra: boolean;
  /** Walks you did there by hand before the infrastructure, and what they paid. */
  walks: number;
  earned: number;
  /** Santiago: quiltros taken home. */
  adopted: number;
  /** Before M3: pioneer pay per walk when the infrastructure was bought. Kept in the save, ignored (M3: `ceiling`). */
  floor: number;
  /**
   * The place's ceiling ($/min) frozen at its inauguration (M3): set once by
   * buyInfra to its planned ceiling that day; by hand an inaugurated place
   * pays a share of what it lacks of this, never of the live empire
   * (sim/local.ts handWorth). 0 (or absent, saves before v10) before.
   */
  ceiling?: number;
  /** Dog-points of its pioneer goal (config/capabilities.ts): a dog delivered by hand is 1, 3 if it did the local thing. */
  goal: number;
  /** The goal is done: its capability is earned and its infrastructure can be bought. */
  cap: boolean;
}

export function createLocalState(): LocalState {
  return { infra: false, walks: 0, earned: 0, adopted: 0, floor: 0, goal: 0, cap: false, ceiling: 0 };
}

export function createBusiness(): Business {
  return {
    story: storyState(),
    money: ECONOMY.startMoney,
    capacity: ECONOMY.startCapacity,
    totalWalks: 0,
    totalEarned: 0,
    totalTips: 0,
    discovered: [],
    upgrades: Object.fromEntries(UPGRADE_IDS.map((id) => [id, 0])) as Record<UpgradeId, number>,
    stage: 0,
    openedAt: { villa: 0 },
    objective: 0,
    stats: { autoEarned: 0, autoWalks: 0, maxPack: 0, plazaDistance: 0, distance: 0, playTime: 0, bestPerMin: 0, bestWalk: 0 },
    ledger: [],
    device: 0,
    parts: [],
    empire: createEmpire(),
    legacy: createLegacy(),
    cities: {},
    local: {},
    capCircuits: {},
    completo: [],
    especialidad: {},
  };
}

// --- derived values (upgrades applied) -----------------------------------------

export const lvl = (b: Business, id: UpgradeId) => b.upgrades[id] ?? 0;
export const owns = (b: Business, id: UpgradeId) => lvl(b, id) > 0;

export function walkerSpeedMul(b: Business): number {
  return EFFECT.speed(lvl(b, 'zapatillas'));
}

export function employeeSpeedMul(b: Business): number {
  return walkerSpeedMul(b) * EFFECT.employeeSpeed(lvl(b, 'capacitacion')) * (owns(b, 'bicicleta') ? AUTOMATION.bikeSpeed : 1);
}

export function employeeCapacity(b: Business, robot = false): number {
  const human = EFFECT.employeeCapacity(lvl(b, 'mochila')) + (owns(b, 'bicicleta') ? AUTOMATION.bikeCapacity : 0);
  return human + (robot ? ROBOTS.extraCapacity + EFFECT.robotCapacity(lvl(b, 'fabrica')) : 0);
}

/** What a robot's walk pays over a person's: the robot itself, its model (Galpón) and rockets. */
export function robotPayMul(b: Business): number {
  return ROBOTS.payMul * EFFECT.robotModel(lvl(b, 'galpon')) * EFFECT.rockets(lvl(b, 'cohete')) * EFFECT.hatch(lvl(b, 'escotilla'));
}

/**
 * Robots allowed in a place (M3, docs/core/07-proposal.md §4.1): one per
 * standard circuit (`circuits`: the place's count, sim/circuits.ts, which
 * already counts the Moon's crater bases), at most AUTOMATION.slotsPerArea (4)
 * before the Coordinador. SimWorld.slotsIn(area) passes the circuits.
 */
export function employeeSlots(b: Business, circuits: number): number {
  return owns(b, 'coordinador') ? circuits : Math.min(AUTOMATION.slotsPerArea, circuits);
}

export function reach(b: Business): number {
  return EFFECT.reach(lvl(b, 'silbato'));
}

export function requiredDistance(b: Business, walkMul: number): number {
  return ECONOMY.baseWalkDistance * walkMul * EFFECT.walkDistance(lvl(b, 'premios'));
}

/** Multiplier from everything that raises prices across the board. */
export function priceMul(b: Business): number {
  let m = EFFECT.pay(lvl(b, 'propinas')) * EFFECT.tarifa(lvl(b, 'tarifa')) * EFFECT.vip(lvl(b, 'vip')) * legacyMul(b.legacy);
  // The irrational eras: clones walk along with every dog; every capability earned lifts the company.
  m *= EFFECT.clones(lvl(b, 'clonacion')) * capabilityMul(b);
  for (const u of UPGRADES) if (u.kind === 'service' && owns(b, u.id)) m *= SERVICE_PAY[u.id] ?? 1;
  return m;
}

/** The cloning line a breed belongs to (Clonar razas). */
export function cloneLineOf(breed: BreedId): CloneLineId | null {
  for (const [id, breeds] of Object.entries(CLONE_LINES) as [CloneLineId, readonly BreedId[]][]) if (breeds.includes(breed)) return id;
  return null;
}

/** Clonar razas: x CLONE_LINE_MUL for a breed whose line is bought. */
export function breedCloneMul(b: Business, breed: BreedId | undefined): number {
  const line = breed ? cloneLineOf(breed) : null;
  return line && owns(b, line) ? CLONE_LINE_MUL : 1;
}

/** A country whose dogs are all Firulais clones (Firulaisear). */
export function firulaised(b: Business, area: AreaId): boolean {
  return isCity(area) && owns(b, firuId(area));
}

/** Walks in space (the Moon, its crater bases, Mars). */
export const inSpace = (area: AreaId): boolean => area === 'luna' || area === 'marte';

/**
 * What a place multiplies its own walks by: its capability circuits bought
 * (circuitMul), Firulaisear (a country), the yerba fuel (space), and on the
 * Moon each inaugurated crater base (its ×1.25 is the Moon's own since M3).
 */
export function areaPayMul(b: Business, area: AreaId): number {
  let m = circuitMul(b, area);
  if (firulaised(b, area)) m *= FIRULAIS.mul;
  if (inSpace(area)) m *= EFFECT.spaceFuel(lvl(b, 'combustible'));
  if (area === 'luna') for (const c of CRATER_IDS) if (b.local[c]?.infra) m *= CRATERS[c].moonMul;
  return m;
}

/** 1 + the weights of the capability circuits bought in a place (M3). */
export function circuitMul(b: Business, area: AreaId): number {
  let m = 1;
  for (const c of b.capCircuits[area] ?? []) m += capWeight(c);
  return m;
}

/** A circuit capability's flat weight; 0 once its rule ships (M5: the rule pays instead, sim/caps/). */
const capWeight = (id: CapId): number => {
  const c = Object.values(CAPS).find((x) => x.id === id);
  return c && c.flat ? (c.weight ?? 0) : 0;
};

/**
 * Pay for one walk: base × breed × tier × neighbourhood × prices, and (with
 * `breed`) its cloning line and the place's own multipliers.
 */
export function walkPay(b: Business, breedPayMul: number, tier: number, district: DistrictId, breed?: BreedId): number {
  const tierMul = ECONOMY.tierPay[tier] ?? 1;
  const local = areaPayMul(b, DISTRICTS[district].area) * breedCloneMul(b, breed);
  return Math.max(1, Math.round(ECONOMY.baseReward * breedPayMul * tierMul * DISTRICTS[district].payMul * priceMul(b) * local));
}

export function tipChance(b: Business, base: number): number {
  return Math.min(0.9, base + EFFECT.tipBonus(lvl(b, 'propinas')));
}

/** Walks needed (since the district opened) before its k-th client joins. Volantes lowers it. */
export function unlockNeed(b: Business, order: number, district: DistrictId = 'villa'): number {
  return Math.ceil(ECONOMY.unlockWalks(order) * DISTRICTS[district].referrals * EFFECT.referrals(lvl(b, 'volantes')));
}

export function cooldownMul(b: Business): number {
  return EFFECT.cooldown(lvl(b, 'volantes'));
}

export function maxTier(b: Business): number {
  return EFFECT.tier(lvl(b, 'reputacion'));
}

/**
 * A district is open: its stage is reached, and a barrio you buy (config/stages.ts
 * BOUGHT_BARRIOS) or a crater base (config/craters.ts) is bought (its openedAt is set then). A country's own district
 * is also open once its franchise is bought, whatever its stage (saves from
 * before Venezuela and the Guianas moved to Clones).
 */
export function districtOpen(b: Business, d: DistrictId): boolean {
  if (isBoughtBarrio(d) || isCrater(d)) return b.openedAt[d] !== undefined;
  return b.stage >= DISTRICTS[d].stage || (b.cities as Partial<Record<string, unknown>>)[d] !== undefined;
}

/** Door position for a building, on the vereda just below the facade. */
export function doorSpot(blockY: number, blockH: number, buildingX: number, door: number): Vec {
  return { x: (buildingX + door + 0.5) * TILE, y: (blockY + blockH) * TILE + 4 };
}

const TIER_BY_KIND: Partial<Record<BuildingKind, number>> = { casa: 0, ph: 1, edificio: 2 };

export function districtAt(loc: LocationDef, p: Vec): DistrictId {
  const tx = Math.floor(p.x / TILE);
  const ty = Math.floor(p.y / TILE);
  for (const d of loc.districts) if (d.rects.some((r) => inRect(r, tx, ty))) return d.id;
  return 'villa';
}

export function areaAt(loc: LocationDef, p: Vec): AreaId {
  return areaAtOrNull(loc, p) ?? 'villa';
}

/** The area under a point, or null between areas (the railway between barrios...). */
export function areaAtOrNull(loc: LocationDef, p: Vec): AreaId | null {
  const tx = Math.floor(p.x / TILE);
  const ty = Math.floor(p.y / TILE);
  return loc.areas.find((a) => inRect(a.rect, tx, ty))?.id ?? null;
}

/**
 * One client per residential door. Inside each district they are ordered by
 * distance from where you arrive, so the business grows outward.
 */
export function buildClients(loc: LocationDef): Client[] {
  const doors: { door: Vec; tier: number; district: DistrictId; home: NonNullable<Client['home']> }[] = [];
  for (const block of loc.blocks)
    for (const b of block.buildings) {
      if (!RESIDENTIAL.includes(b.kind)) continue;
      const door = doorSpot(block.y, block.h, b.x, b.door);
      doors.push({ door, tier: TIER_BY_KIND[b.kind] ?? 0, district: districtAt(loc, door), home: { building: b, key: blockKeyOf(block), maxFloors: block.h - 1, grows: blockGrows(block) } });
    }
  // Outward from where you arrive: the district's own origin (an old city inside its country), else its area's spawn.
  const origin = (d: DistrictId) => {
    const o = loc.districts.find((x) => x.id === d)?.origin ?? loc.areas.find((a) => a.id === DISTRICTS[d].area)!.spawn;
    return { x: o.x * TILE, y: o.y * TILE };
  };
  const dist = (d: (typeof doors)[number]) => {
    const o = origin(d.district);
    return Math.hypot(d.door.x - o.x, d.door.y - o.y);
  };
  const districtOrder = Object.keys(DISTRICTS) as DistrictId[];
  // Casas first, then PHs, then edificios (they need Reputación anyway).
  doors.sort((a, b) => districtOrder.indexOf(a.district) - districtOrder.indexOf(b.district) || a.tier - b.tier || dist(a) - dist(b));

  const counters: Partial<Record<DistrictId, number>> = {};
  return doors.map((d, i) => {
    const order = counters[d.district] ?? 0;
    counters[d.district] = order + 1;
    const area = DISTRICTS[d.district].area;
    const breeds = ECONOMY.cityBreeds[d.district] ?? (area === 'palermo' ? ECONOMY.palermoBreeds : ECONOMY.villaBreeds);
    // The first villa clients keep the hand-picked breed order of the opening.
    const k = d.district === 'cuadra' ? order * 4 + 3 : order;
    const breed = breeds[k % breeds.length]!;
    return {
      id: i + 1,
      order,
      district: d.district,
      area,
      door: d.door,
      breed,
      collar: i % COLLAR_COLORS.length,
      status: 'locked' as ClientStatus,
      cooldown: 0,
      dogId: null,
      walks: 0,
      tier: d.tier,
      home: d.home,
      lastWaiting: -Infinity,
    };
  });
}

/**
 * Pay bonus from the client's building having grown with the city (franquicia on):
 * the ratio of the grown tier's pay to the original's, ×2 more for a glass tower.
 */
export function growthMul(c: Client, stage: number): number {
  // Only plain porteño blocks grow (world/eras.ts blockGrows), as drawn.
  if (!c.home || c.home.grows === false) return 1;
  const g = grownBuilding(c.home.building, c.home.key, stage, c.home.maxFloors);
  if (g === c.home.building) return 1;
  const base = ECONOMY.tierPay[TIER_BY_KIND[c.home.building.kind] ?? 0] ?? 1;
  const now = ECONOMY.tierPay[TIER_BY_KIND[g.kind] ?? 0] ?? 1;
  return (now / base) * (g.style === TORRE ? 2 : 1);
}

export function incomePerMinute(b: Business, now: number, only?: 'auto' | 'player'): number {
  const since = now - ECONOMY.incomeWindow;
  let sum = 0;
  for (const e of b.ledger) {
    if (e.t < since) continue;
    if (only === 'auto' && !e.auto) continue;
    if (only === 'player' && e.auto) continue;
    sum += e.amount;
  }
  return Math.round((sum * 60) / ECONOMY.incomeWindow);
}

/** A place's infrastructure is bought (it is "inaugurated"). Villa needs none. */
export function infraBought(b: Business, area: AreaId): boolean {
  return area === 'villa' || b.local[area]?.infra === true;
}

/** A franchise is inaugurated: its infrastructure is bought (sim/local.ts). */
export function cityInaugurated(b: Business, id: CityId): boolean {
  return infraBought(b, id);
}

/**
 * The company's lift (M3, docs/core/07-proposal.md §4.2): the product of
 * CAPS[a].lift over the places whose capability is earned (their pioneer goal
 * done). Replaced the old global ×inaugMul of every inauguration.
 */
export function capabilityMul(b: Business): number {
  let m = 1;
  // A capability whose rule shipped (M5a) pays through its rule (sim/caps/), not its flat lift.
  for (const a of RULE_AREAS) if (b.local[a]?.cap && CAPS[a].flat) m *= CAPS[a].lift ?? 1;
  return m;
}
