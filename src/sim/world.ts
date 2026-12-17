import { BREED_IDS, COLLAR_COLORS, type BreedId } from '../art/sprites/dogs';
import { BREEDS } from '../config/breeds';
import { ECONOMY } from '../config/economy';
import { OBJECTIVES, objectiveStale, type ObjectiveContext } from '../config/objectives';
import { DISTRICTS, PLACE_CHAIN, STAGE, STAGES, isBoughtBarrio, placeCost, type AreaId, type DistrictId } from '../config/stages';
import { TUNING } from '../config/tuning';
import { findPath } from './nav';
import { PRESTIGE, UNITS, unitDef, type UnitId } from '../config/empire';
import { CITIES, isCity, type CityId } from '../config/cities';
import { craterAfter, craterCost, isCrater, type CraterId } from '../config/craters';
import { affordable, bonesFor, legacyMul, nextMilestone, stepEmpire, unitCost } from './empire';
import { AUTOMATION, EFFECT, ROBOTS, hireCost, upgradeCost, upgradeDef, upgradeMax, isCloneLine, type UpgradeId } from '../config/upgrades';
import { DOMES, packDistance, WALK_INTERVAL } from './story';
import { CRATER_IDS } from '../config/craters';
import { CAPS, type CapId } from '../config/capabilities';
import { CAP_RULES } from '../config/capRules';
import { hasRule, infraCost } from '../config/local';
import { TILE, type LocationDef, type TileRect } from '../world/types';
import {
  areaAt,
  areaAtOrNull,
  buildClients,
  growthMul,
  cooldownMul,
  createBusiness,
  districtOpen,
  doorSpot,
  employeeCapacity,
  cityInaugurated,
  infraBought,
  robotPayMul,
  employeeSlots,
  employeeSpeedMul,
  incomePerMinute,
  maxTier,
  reach,
  requiredDistance,
  tipChance,
  unlockNeed,
  walkerSpeedMul,
  walkPay,
  type Business,
  type Client,
  type IncomeSource,
} from './clients';
import { DEVICES_BUILT, deviceLevel, type DeviceId } from '../config/devices';
import { NODES, nice, node as progressionNode, price as nodePrice } from '../config/progression';
import { nStar, nextCircuit, standardCircuits, type Circuit } from './circuits';
import { Demand } from './demand';
import { assignFormation, callPack, createDog, leashTug, stepDogs, type DogState, type Flock, type Poi } from './dogs';
import type { GameEvent } from './events';
import { CollisionGrid } from './grid';
import { Rng } from './rng';
import { checkRoute, distanceToRoute, nearestIndex, pathLength, type RouteProblem } from './route';
import { Trail } from './trail';
import type { Vec } from './vec';
import { createWalker, stepWalker, type MoveInput, type WalkerState } from './walker';
import { LocalRules } from './local';
import { Inbox } from './inbox';
import { Caps } from './caps';
import { boutiqueSkips, type Especialidad } from './caps/premium';
import { cubiertoAt, cubiertos, recordStars, starsEver } from './stars';

/** A robot in a place costs this share of the place's infrastructure, over its N* circuits (M3). */
const ROBOT_PRICE_SHARE = 0.38;

/** Inaugurated places that must be Cubiertos before the Serie A card can be signed (M4). */
export const SERIE_A_CUBIERTOS = 5;

/** A ruta de autor's trial: seconds on the new route, and the stars by its gain (docs/core/07-proposal.md §4.5). */
export const TRIAL = { seconds: 60, stars: [0, 0.15, 0.35] as const, cap: 0.25 };

/**
 * Planned coverage of a place with k of N* circuits staffed (k/N* × 6 on the
 * curve of §4.1: 31, 56, 75, 89, 97, 100%). The planilla's "rinde" of the next robot.
 */
const COVERAGE = [0, 0.31, 0.56, 0.75, 0.89, 0.97, 1];
export function plannedCoverage(staffed: number, circuits: number): number {
  if (circuits <= 0) return 0;
  const x = Math.max(0, Math.min(6, (staffed / circuits) * 6));
  const i = Math.floor(x);
  if (i >= 6) return 1;
  return COVERAGE[i]! + (COVERAGE[i + 1]! - COVERAGE[i]!) * (x - i);
}

/** A hiring policy per place (the Coordinador, M4). */
export type Policy = 'manual' | 'cubierto' | 'completo';
export const POLICIES: readonly Policy[] = ['manual', 'cubierto', 'completo'];

/** A leader (the player or an employee) with the dogs on their leashes. */
export interface Pack {
  walker: WalkerState;
  trail: Trail;
  dogs: DogState[];
  /** Leash tension felt by the leader, applied on the next step. */
  tug: Vec;
  wasStill: boolean;
  emoteBudget: { value: number };
}

/** A hired walker who loops a recorded circuit. */
export interface Employee extends Pack {
  id: number;
  name: string;
  /** Where they work: hired there, and their circuit must be there too. */
  area: AreaId;
  /** Closed circuit, or null until one is recorded. */
  route: Vec[] | null;
  /** Clients whose door is on the route: the only ones this employee serves. */
  eligible: Set<number>;
  /** Index of the route point being walked to. */
  wp: number;
  /**
   * Waypoints around buildings when the next route point isn't in a straight,
   * clear line (getting onto the route from somewhere else).
   */
  detour: Vec[];
  /** Seconds until a detour may be planned again. */
  replanIn: number;
  /** Seconds spent not moving while there is somewhere to go. */
  stuckFor: number;
  /** A robot (Robots era on): same circuit, faster, more dogs, pays more. */
  robot: boolean;
  /** The standard circuit it works (sim/circuits.ts id), or null: a hand-recorded route, or none yet. */
  circuit: string | null;
  /** Its route is a ruta de autor that won its 60 s trial (M4): its stars and gain on the place's income. */
  author?: { stars: 1 | 2 | 3; gain: number };
}

export interface Recording {
  employee: number;
  points: Vec[];
  length: number;
  /** A ruta de autor (M4): on finishing it runs its 60 s trial instead of replacing the circuit for good. */
  author?: boolean;
}

/** Matched circuit and candidate earnings in a ruta de autor trial. */
export interface Trial {
  employee: number;
  area: AreaId;
  start: number;
  before: number;
  after: number;
  control: (seconds: number) => number;
  candidate: (seconds: number) => number;
  /** What the employee walked before (a standard circuit, or a recorded route). */
  circuit: string | null;
  route: Vec[] | null;
}

export type BuyResult = 'ok' | 'money' | 'max' | 'locked';

const EMPLOYEE_NAMES = ['Nacho', 'Flor', 'Tincho', 'Vero', 'Juli', 'Santi', 'Caro', 'Pato', 'Lu', 'Facu', 'Mica', 'Gonza'];

/** Everything that moves or earns money, independent of rendering. Advanced in fixed steps. */
/** A place opened by buying it (a barrio or a country; not Villa, Palermo or space). */
export const isBoughtPlace = (a: AreaId): boolean => isCity(a) || isBoughtBarrio(a);

export class SimWorld {
  readonly grid: CollisionGrid;
  readonly walker: WalkerState;
  readonly trail: Trail;
  /** The player's dogs (client dogs and sandbox test dogs). */
  readonly dogs: DogState[] = [];
  readonly employees: Employee[] = [];
  readonly pois: Poi[];
  /** Pigeons in the plaza; dogs chase them, everyone scares them off. */
  readonly flocks: Flock[];
  readonly rng: Rng;
  readonly clients: Client[];
  readonly business: Business = createBusiness();
  /** The route being recorded, if any. */
  recording: Recording | null = null;
  /** Seconds until "¡Vamos!" can be used again. */
  callCooldown = 0;
  /** Events produced since the renderer last drained them. */
  events: GameEvent[] = [];
  time = 0;
  private nextId = 1;
  /** The player's own pack (walker, trail and dogs). */
  readonly player: Pack;
  /** The standard circuits each place had when last looked at (routeIdle: a new cut re-gives them). */
  private readonly circuitLists = new Map<AreaId, Circuit[]>();
  /** Each place's demand meter (sim/demand.ts), read-only for now. */
  readonly demand: Demand;
  /** Bumped whenever the fences change (standard circuits are cached against it). */
  fenceVersion = 0;
  /** Each place's local rule (sim/local.ts). */
  readonly local: LocalRules;
  /** GuauSap: estado, pedidos, oportunidades (sim/inbox.ts, M4). */
  readonly inbox: Inbox;
  /** The capability rules of batch a (sim/caps/, M5a): canils, postales, mediodía, abonos... */
  readonly caps: Caps;
  /** The Coordinador's hiring policy per place (M4): 'cubierto' or 'completo' buys robots by itself. */
  policy: Partial<Record<AreaId, Policy>> = {};
  /** El ahorro (M4): money nothing automatic spends ($), or 'gate': the price of the next stage's gate. */
  reserve: number | 'gate' = 0;
  /** A ruta de autor on its 60 s trial (M4). */
  trial: Trial | null = null;
  /** Flags by ground tile. Positions are tested on every dog step. */
  private readonly plazaTiles: Uint8Array;
  /** Flocks are stationary. Only those in horizontal reach need a radius check. */
  private readonly flocksByColumn: number[][] = [];
  private readonly frightened: Uint8Array;
  /** Employees in hire order by door. Rebuilt only when a crew or route changes. */
  private readonly byDoor: Employee[][] = [];
  private readonly indexedRoutes: Set<number>[] = [];
  private statT = 0;
  /** Empire income not yet booked (booked once a second, one ledger entry). */
  private empireAcc = 0;
  private empireWalks = 0;
  /** Keep the fraction of a second and production waiting for the next booking. */
  economyTick(): { fraction: number; earned: number; walks: number } {
    return { fraction: this.statT, earned: this.empireAcc, walks: this.empireWalks };
  }

  restoreTick(tick: ReturnType<SimWorld['economyTick']>): void {
    if (Number.isFinite(tick.fraction) && tick.fraction >= 0 && tick.fraction < 1) this.statT = tick.fraction;
    if (Number.isFinite(tick.earned) && tick.earned >= 0) this.empireAcc = tick.earned;
    if (Number.isFinite(tick.walks) && tick.walks >= 0) this.empireWalks = tick.walks;
  }

  /** Unit counts at the last milestone check. */
  private unitSeen = new Map<UnitId, number>();

  constructor(readonly location: LocationDef, seed = 7) {
    this.rng = new Rng(seed);
    this.grid = CollisionGrid.fromGround(location.ground, TILE);
    this.walker = createWalker(location.spawn.x * TILE, location.spawn.y * TILE);
    this.trail = new Trail(TUNING.trail.spacing, TUNING.trail.maxPoints);
    this.trail.reset(this.walker.pos);
    this.player = { walker: this.walker, trail: this.trail, dogs: this.dogs, tug: { x: 0, y: 0 }, wasStill: true, emoteBudget: { value: 1 } };
    this.pois = location.props
      .filter((p) => p.kind === 'tree' || p.kind === 'jacaranda' || p.kind === 'lamp' || p.kind === 'bench')
      .map((p) => ({ x: p.x * TILE, y: p.y * TILE + 2 }));
    this.flocks = location.props
      .filter((p) => p.kind === 'pigeons')
      .map((p) => ({ x: p.x * TILE, y: p.y * TILE, awayUntil: 0 }));
    // The carnicería window: irresistible.
    for (const block of location.blocks)
      for (const b of block.buildings)
        if (b.kind === 'carniceria') this.pois.push({ ...doorSpot(block.y, block.h, b.x, b.door), tag: 'butcher' });
    this.plazaTiles = new Uint8Array(this.grid.cols * this.grid.rows);
    for (const p of location.plazas) {
      for (let y = p.y; y < p.y + p.h; y++) {
        const start = y * this.grid.cols + p.x;
        this.plazaTiles.fill(1, start, start + p.w);
      }
    }
    this.frightened = new Uint8Array(this.flocks.length);
    const r = TUNING.dog.flockScare;
    this.flocks.forEach((f, i) => {
      for (let col = Math.floor((f.x - r) / TILE); col <= Math.floor((f.x + r) / TILE); col++) {
        (this.flocksByColumn[col] ??= []).push(i);
      }
    });
    this.clients = buildClients(location);
    this.local = new LocalRules(this);
    this.demand = new Demand(this);
    this.caps = new Caps(this);
    this.inbox = new Inbox(this);
    this.fenceDistricts();
    this.unlockClients();
  }

  /** Districts that haven't opened yet are fenced off. */
  fenceDistricts(): void {
    for (const d of this.location.districts) {
      const closed = !districtOpen(this.business, d.id);
      for (const r of d.rects) this.grid.setClosed(r, closed);
    }
    this.fenceVersion++;
  }

  /** The area the player is in (on the tracks between two barrios: the last one). */
  get area(): AreaId {
    const a = areaAtOrNull(this.location, this.walker.pos);
    if (a) this.lastArea = a;
    return this.lastArea;
  }
  private lastArea: AreaId = 'villa';
  /** The area the player was in at the end of the last step (to notice walking into a new barrio). */
  private stepArea: AreaId | null = null;
  private farewellAt: Vec | null = null;

  /** Tile rectangles still fenced off (for drawing the fences). */
  closedRects(): { district: DistrictId; rect: TileRect }[] {
    const out: { district: DistrictId; rect: TileRect }[] = [];
    for (const d of this.location.districts) if (!districtOpen(this.business, d.id)) for (const rect of d.rects) out.push({ district: d.id, rect });
    return out;
  }

  /** The player's leash tension (for the walker's stagger and dust). */
  get tug(): Vec {
    return this.player.tug;
  }

  /** Every dog on every leash, for rendering. */
  allDogs(): DogState[] {
    if (this.employees.length === 0) return this.dogs;
    return [...this.dogs, ...this.employees.flatMap((e) => e.dogs)];
  }

  /** "¡Vamos!": call the pack to order. Returns false while on cooldown. */
  call(): boolean {
    if (this.callCooldown > 0) return false;
    this.callCooldown = TUNING.call.cooldown;
    const distracted = callPack(this.dogs, this, TUNING.call.focus);
    this.events.push({ type: 'call', x: this.walker.pos.x, y: this.walker.pos.y, distracted });
    return true;
  }

  step(dt: number, input: MoveInput): void {
    const b = this.business;
    this.callCooldown = Math.max(0, this.callCooldown - dt);
    const speed = walkerSpeedMul(b);
    // Local rules: no walking while riding the tram / up the Ávila; red lights on the 9 de Julio.
    input = this.local.input(input);
    const prev = { ...this.walker.pos };
    this.stepPack(this.player, input, speed * this.local.speedMul(this.walker, this.area, null), dt);
    this.local.gate(this.walker, prev, this.area, null);
    const empSpeed = employeeSpeedMul(b);
    for (const e of this.employees) {
      const local = this.local.speedMul(e.walker, e.area, e.robot);
      const from = { ...e.walker.pos };
      this.stepPack(e, this.employeeInput(e, dt), empSpeed * (e.robot ? ROBOTS.speedMul : 1) * local, dt);
      this.local.gate(e.walker, from, e.area, e.robot);
      e.stuckFor = e.route && e.walker.stepDist < 0.05 ? e.stuckFor + dt : 0;
    }
    this.local.step(dt, input);
    // Walked across an avenue into another barrio (no vehicle, nothing lost).
    const here = this.area;
    if (b.stage >= STAGE.clones && here === 'villa') b.story.lab = true;
    if (b.story.walk === 'walking' && here === 'marte') this.stepHomecoming();
    if (this.stepArea !== null && here !== this.stepArea) this.events.push({ type: 'enterArea', area: here, from: this.stepArea });
    this.stepArea = here;
    this.scareFlocks();
    this.record();
    this.stepClients(dt);
    if (b.stage >= STAGE.nordelta) {
      const r = stepEmpire(b.empire, dt, legacyMul(b.legacy), this.airLimit());
      this.empireAcc += r.earned;
      this.empireWalks += r.walks;
    }

    // Stats.
    const w = this.walker;
    b.stats.distance += w.stepDist;
    if (this.inPlaza(w.pos.x, w.pos.y)) b.stats.plazaDistance += w.stepDist;
    b.stats.playTime += dt;
    b.stats.maxPack = Math.max(b.stats.maxPack, this.clientDogs());
    this.tick(dt);
  }

  /**
   * Fast-forward for the balancing tools (bot, economy sim): advance only the
   * economy, with the map frozen (no walking, no dogs, no clients, so no map
   * income). Meant for when the empire's income dwarfs the map's.
   */
  stepEconomy(dt: number): void {
    const b = this.business;
    if (b.stage >= STAGE.nordelta) {
      const r = stepEmpire(b.empire, dt, legacyMul(b.legacy), this.airLimit());
      this.empireAcc += r.earned;
      this.empireWalks += r.walks;
    }
    b.stats.playTime += dt;
    this.tick(dt);
  }

  /** Once-a-second bookkeeping (empire income, best $/min, objectives), and the clock. */
  private tick(dt: number): void {
    const b = this.business;
    this.demand.step(dt);
    if (this.trial) this.stepTrial(dt);
    this.statT += dt;
    if (this.statT >= 1) {
      this.statT = 0;
      this.bookEmpire();
      this.local.finishRecovery();
      this.routeIdle();
      this.stepPolicy();
      for (const s of recordStars(this)) this.events.push({ type: 'star', area: s.area, star: s.star });
      this.caps.step();
      this.inbox.step();
      b.stats.bestPerMin = Math.max(b.stats.bestPerMin, incomePerMinute(b, this.time));
      this.checkObjective();
    }
    this.time += dt;
  }

  private stepPack(pack: Pack, input: MoveInput, speedMul: number, dt: number): void {
    stepWalker(pack.walker, input, this.grid, dt, speedMul, pack.tug);
    pack.trail.record(pack.walker.pos);
    const still = pack.walker.stillTime >= TUNING.dog.idleDelay;
    const justStarted = pack.wasStill && !still;
    pack.wasStill = still;
    if (pack.dogs.length > 0) {
      stepDogs(
        pack.dogs,
        {
          walker: pack.walker,
          trail: pack.trail,
          grid: this.grid,
          pois: this.pois,
          flocks: this.flocks,
          rng: this.rng,
          time: this.time,
          events: this.events,
          justStarted,
          emoteBudget: pack.emoteBudget,
          paceMul: speedMul,
          walkBonus: (x, y) => (this.inPlaza(x, y) ? ECONOMY.plazaBonus : 1) * this.local.walkBonus(x, y),
        },
        dt,
      );
    }
    pack.tug = leashTug(pack.dogs, pack.walker);
  }

  private employeeInput(e: Employee, dt: number): MoveInput {
    const route = e.route;
    if (!route || route.length === 0) return { target: null, dir: null };
    const pos = e.walker.pos;
    let target = route[e.wp % route.length]!;
    if (Math.hypot(target.x - pos.x, target.y - pos.y) < 6) {
      e.wp = (e.wp + 1) % route.length;
      target = route[e.wp]!;
      e.detour = [];
    }
    // Route segments are checked when recorded, but the way onto the route
    // isn't: plan around buildings and obstacles when the line is blocked,
    // or when the paseador has stopped making progress.
    e.replanIn -= dt;
    if (e.replanIn <= 0 && (e.stuckFor > 0.75 || (e.detour.length === 0 && !this.grid.clearLine(pos, target, TUNING.walker.radius)))) {
      e.detour = findPath(this.grid, pos, target, TUNING.walker.radius);
      e.replanIn = 1;
      e.stuckFor = 0;
    }
    while (e.detour.length > 0 && Math.hypot(e.detour[0]!.x - pos.x, e.detour[0]!.y - pos.y) < 5) e.detour.shift();
    return { target: e.detour[0] ?? target, dir: null };
  }

  inPlaza(x: number, y: number): boolean {
    if (x < 0 || x >= this.grid.widthPx || y < 0 || y >= this.grid.heightPx) return false;
    return this.plazaTiles[Math.floor(y / TILE) * this.grid.cols + Math.floor(x / TILE)] === 1;
  }

  // --- business ---------------------------------------------------------------

  /** Client dogs on the player's leashes (sandbox test dogs don't use capacity). */
  clientDogs(): number {
    let n = 0;
    for (const d of this.dogs) if (d.clientId !== null) n++;
    return n;
  }

  employeeCapacity(): number {
    return employeeCapacity(this.business);
  }

  private indexRoutes(): void {
    // installRoute replaces eligible on every change, including during a trial.
    if (this.employees.length === this.indexedRoutes.length && this.employees.every((e, i) => this.indexedRoutes[i] === e.eligible)) return;
    this.byDoor.length = 0;
    this.indexedRoutes.length = 0;
    for (const e of this.employees) {
      this.indexedRoutes.push(e.eligible);
      for (const id of e.eligible) (this.byDoor[id] ??= []).push(e);
    }
  }

  private stepClients(dt: number): void {
    const b = this.business;
    const r = reach(b);
    // Leave the last doorstep before taking a paying client again.
    const p = this.walker.pos;
    if (this.farewellAt && Math.hypot(p.x - this.farewellAt.x, p.y - this.farewellAt.y) > r) this.farewellAt = null;
    const onLastWalk = b.story.walk === 'walking' || !!this.farewellAt;
    this.indexRoutes();
    const humanCapacity = employeeCapacity(b);
    const robotCapacity = employeeCapacity(b, true);
    for (const c of this.clients) {
      if (c.status === 'cooldown') {
        c.cooldown -= dt;
        if (c.cooldown <= 0) {
          c.status = 'available';
          this.events.push({ type: 'clientReady', client: c.id });
        }
      }
      if (c.status !== 'available') continue;

      // The player first…
      const w = this.walker.pos;
      if (!(onLastWalk && c.area === 'marte') && Math.hypot(w.x - c.door.x, w.y - c.door.y) <= r) {
        if (this.clientDogs() < b.capacity) {
          // Local rules: a mate first (Montevideo); a whole tower at once (São Paulo).
          if (!this.local.allowPickup(c, dt)) continue;
          this.pickUp(c, this.player, null);
          for (const o of this.local.towerExtras(c)) if (this.clientDogs() < b.capacity) this.pickUp(o, this.player, null, c.door);
          continue;
        }
        if (this.time - c.lastWaiting > 8) {
          c.lastWaiting = this.time;
          this.events.push({ type: 'clientWaiting', client: c.id });
        }
      }
      // …then any employee passing by whose circuit includes this door.
      if (c.area === 'marte' && c.order >= b.story.domes.length) continue;
      const serving = this.byDoor[c.id];
      if (!serving || boutiqueSkips(this, c)) continue;
      for (const e of serving) {
        if (e.dogs.length >= (e.robot ? robotCapacity : humanCapacity)) continue;
        const p = e.walker.pos;
        if (Math.hypot(p.x - c.door.x, p.y - c.door.y) <= r) {
          this.pickUp(c, e, e.id);
          break;
        }
      }
    }

    // Returns: a finished dog goes home when its walker reaches the door.
    for (const pack of [this.player as Pack, ...this.employees]) {
      const auto = pack !== this.player;
      for (const dog of [...pack.dogs]) {
        if (!dog.done || dog.clientId === null) continue;
        const c = this.clientOf(dog);
        if (!c) continue;
        if (Math.hypot(pack.walker.pos.x - c.door.x, pack.walker.pos.y - c.door.y) > r + 2) continue;
        this.deliver(dog, c, pack, auto ? (pack as Employee).id : null);
      }
    }
  }

  /** `at`: the door the dog comes out of (São Paulo: the tower's, for its neighbours' dogs). */
  private pickUp(c: Client, pack: Pack, employee: number | null, at: Vec = c.door): void {
    const b = this.business;
    const dog = this.addDogTo(pack, c.breed, { x: at.x, y: at.y + 1 }, { collar: c.collar });
    dog.clientId = c.id;
    dog.required = requiredDistance(b, BREEDS[c.breed].walkMul);
    c.status = 'walking';
    c.dogId = dog.id;
    const discovered = !b.discovered.includes(c.breed);
    if (discovered) b.discovered.push(c.breed);
    this.local.onPickup(c, dog, employee);
    this.events.push({
      type: 'pickup',
      dog: dog.id,
      client: c.id,
      breed: c.breed,
      discovered,
      employee,
      x: at.x,
      y: at.y,
    });
    if (employee === null && this.clientDogs() >= b.capacity && b.capacity > 1) this.events.push({ type: 'packFull' });
  }

  private deliver(dog: DogState, c: Client, pack: Pack, employee: number | null): void {
    const b = this.business;
    const stats = BREEDS[dog.breed];
    const emp = employee !== null ? this.employees.find((x) => x.id === employee) : undefined;
    const robot = emp?.robot ? robotPayMul(b) : 1;
    const base = walkPay(b, stats.payMul, c.tier, c.district, c.breed) * robot * growthMul(c, b.stage);
    // Local rules: automation barely pays before the place's infrastructure; pioneers by hand do.
    const paid = this.local.pay(c, dog.id, employee !== null, base);
    const pioneer = paid.pioneer;
    // The capability rules (M5a): a canil, a plate, a pier. A ruta de autor gives at most +25% (§4.5).
    const withRules = paid.amount * this.caps.walkMul(c, employee !== null, emp, paid.amount);
    let amount = withRules * (emp ? this.authorBonus(emp) : 1);
    if (!Number.isFinite(amount)) amount = paid.amount;
    if (employee !== null) this.caps.onWalk(c.area, amount);
    const tip = this.rng.chance(tipChance(b, stats.tipChance)) ? Math.ceil(amount * ECONOMY.tipFraction) : 0;
    this.caps.walkCash.author += amount - withRules;
    this.caps.walkCash.tips += tip;
    this.earn(amount + tip, employee !== null, employee !== null ? 'ground' : 'hand', c.area);
    b.totalTips += tip;
    b.stats.bestWalk = Math.max(b.stats.bestWalk, amount + tip);
    b.totalWalks++;
    if (employee !== null) {
      b.stats.autoEarned += amount + tip;
      b.stats.autoWalks++;
    }
    c.walks++;
    this.countCityWalk(c.area);
    this.inbox.onWalk(c.area, c.breed);
    c.status = 'cooldown';
    c.cooldown = this.rng.range(ECONOMY.cooldownMin, ECONOMY.cooldownMax) * cooldownMul(b);
    c.dogId = null;
    this.events.push({
      type: 'deliver',
      didLocal: employee === null && this.local.didLocal(dog.id),
      dog: dog.id,
      client: c.id,
      amount,
      tip,
      employee,
      x: dog.pos.x,
      y: dog.pos.y,
      door: { x: c.door.x, y: c.door.y - 6 },
      pioneer,
    });
    this.removeFrom(pack, dog.id);
    this.unlockClients();
  }

  /** Optional pace observer. Includes bookings in the last, incomplete minute. */
  onIncome?: (amount: number, source: IncomeSource, area?: AreaId) => void;

  /**
   * Book income. `auto`: earned by employees or units (pioneer pay is measured
   * against these only). `src` and `area`: where it came from (the pace report's
   * income by source and by place); by default hand or ground by `auto`.
   */
  earn(amount: number, auto = false, src: IncomeSource = auto ? 'ground' : 'hand', area?: AreaId): void {
    const b = this.business;
    b.money += amount;
    b.totalEarned += amount;
    this.onIncome?.(amount, src, area);
    if (src === 'ground' || src === 'sky') this.caps.onCompanyIncome(amount);
    b.ledger.push(area === undefined ? { t: this.time, amount, auto, src } : { t: this.time, amount, auto, src, area });
    const cutoff = this.time - ECONOMY.incomeWindow;
    while (b.ledger.length && b.ledger[0]!.t < cutoff) b.ledger.shift();
  }

  // --- empire (the irrational layers) -----------------------------------------------

  /** Capacity for paid air jobs in $/min. Only Earth's recent service creates demand. */
  airLimit(): number {
    const b = this.business;
    if (b.stage < STAGE.globos) return 0;
    const earth = Math.max(0, this.local.groundIncome() - this.local.groundIncome('luna') - this.local.groundIncome('marte'));
    // At most 34.6% of ground + air. Bolivia and Brazil unlock the two expansions.
    const weight = b.stage >= STAGE.drones && infraBought(b, 'brasil') ? 0.53
      : infraBought(b, 'bolivia') ? 0.45 : 0.30;
    return earth * weight;
  }

  /** Book what units earned since the last call, and announce milestones. */
  private bookEmpire(): void {
    if (this.empireAcc > 0) {
      this.earn(this.empireAcc, true, 'sky');
      this.business.stats.autoEarned += this.empireAcc;
    }
    this.empireAcc = 0;
    this.empireWalks = 0;
    for (const u of UNITS) {
      const now = Math.floor(this.business.empire.units[u.id].count);
      const before = this.unitSeen.get(u.id) ?? now;
      this.unitSeen.set(u.id, now);
      const m = nextMilestone(before);
      if (m !== null && now >= m) this.events.push({ type: 'milestone', unit: u.id, count: m });
    }
  }

  /** Units whose stage is open. */
  unitsOpen(): UnitId[] {
    return UNITS.filter((u) => u.stage <= this.business.stage).map((u) => u.id);
  }

  /** Price of the next n units ('max': as many as money allows, at least 1). */
  unitPrice(id: UnitId, n: number | 'max'): { n: number; cost: number } {
    const st = this.business.empire.units[id];
    const k = n === 'max' ? Math.max(1, affordable(id, st.bought, this.business.money)) : n;
    return { n: k, cost: unitCost(id, st.bought, k) };
  }

  canBuyUnit(id: UnitId, n: number | 'max' = 1): BuyResult {
    if (unitDef(id).stage > this.business.stage || this.missing(`unit:${id}`).length) return 'locked';
    if (n !== 'max' && (!Number.isSafeInteger(n) || n < 1)) return 'locked';
    return this.business.money >= this.unitPrice(id, n).cost ? 'ok' : 'money';
  }

  buyUnit(id: UnitId, n: number | 'max' = 1): BuyResult {
    const r = this.canBuyUnit(id, n);
    if (r !== 'ok') return r;
    const p = this.unitPrice(id, n);
    const st = this.business.empire.units[id];
    this.business.money -= p.cost;
    st.bought += p.n;
    st.count += p.n;
    this.events.push({ type: 'unit', unit: id, n: p.n, cost: p.cost });
    return 'ok';
  }

  // --- robots ----------------------------------------------------------------------

  /** Robots working (every employee from the Robots stage on). */
  robotCount(): number {
    return this.employees.filter((e) => e.robot).length;
  }

  // --- franchises abroad ------------------------------------------------------------

  /**
   * Whether a place can be opened by buying it (a country's franchise, a
   * barrio's first local): stage, transport, capabilities and price.
   */
  canBuyPlace(area: AreaId): BuyResult {
    const b = this.business;
    if (!isBoughtPlace(area)) return this.areaOpen(area) ? 'max' : 'locked';
    if (this.areaOpen(area)) return 'max';
    if (!this.location.areas.some((a) => a.id === area)) return 'locked';
    if (b.stage < DISTRICTS[area].stage) return 'locked';
    if (this.hasNode(`city:${area}`) && this.missing(`city:${area}`).length > 0) return 'locked';
    return b.money >= placeCost(area) ? 'ok' : 'money';
  }

  /** Why a place can't be bought yet: its stage, or the place to inaugurate first (null: it can). */
  placeLock(area: AreaId): { stage: number } | { after: AreaId } | null {
    if (!isBoughtPlace(area) || this.areaOpen(area)) return null;
    if (this.business.stage < DISTRICTS[area].stage) return { stage: DISTRICTS[area].stage };
    // Another place it asks for (Uruguay: Tigre's LANCHAS).
    const other = this.hasNode(`city:${area}`) ? this.missing(`city:${area}`).find((m) => m.startsWith('infra:')) : undefined;
    if (other) return { after: other.slice('infra:'.length) as AreaId };
    return null;
  }

  /** Open a place: a country's map on the world map, a barrio's fence comes down. */
  buyPlace(area: AreaId): BuyResult {
    const r = this.canBuyPlace(area);
    if (r !== 'ok') return r;
    const b = this.business;
    const cost = placeCost(area);
    b.money -= cost;
    if (isCity(area)) b.cities[area] = { walks: 0 };
    else {
      b.openedAt[area as DistrictId] = b.totalWalks;
      this.fenceDistricts();
    }
    this.openStage(b.stage);
    this.events.push({ type: 'city', city: area, cost });
    return 'ok';
  }

  canBuyCity(id: CityId): BuyResult {
    return this.canBuyPlace(id);
  }

  /** Buy a country's franchise: its map opens on the world map. */
  buyCity(id: CityId): BuyResult {
    return this.buyPlace(id);
  }

  /**
   * Debug and tests: open every place whose stage is reached (and Mars's way
   * there), ignoring the chain and the prices.
   */
  openEveryPlace(): void {
    const b = this.business;
    for (const a of PLACE_CHAIN) {
      if (!isBoughtPlace(a) || this.areaOpen(a) || b.stage < DISTRICTS[a].stage) continue;
      if (isCity(a)) b.cities[a] = { walks: 0 };
      else b.openedAt[a as DistrictId] = b.totalWalks;
    }
    this.openStage(b.stage);
  }

  // --- the Moon's crater bases (config/craters.ts) ------------------------------------

  /** What must be inaugurated before a crater base can be founded (null: nothing, it can). */
  craterLock(id: CraterId): 'luna' | CraterId | null {
    const after = craterAfter(id);
    const done = after === 'luna' ? infraBought(this.business, 'luna') : this.local.craterInfra(after);
    return done ? null : after;
  }

  /** Found a crater base: Espacio, the Moon (or the previous base) inaugurated, and its price. */
  canBuyCrater(id: CraterId): BuyResult {
    const b = this.business;
    if (b.openedAt[id] !== undefined) return 'max';
    if (b.stage < DISTRICTS[id].stage || !this.areaOpen('luna') || this.craterLock(id)) return 'locked';
    return b.money >= craterCost(id) ? 'ok' : 'money';
  }

  /** Its fence comes down: its domes take walks (pioneer pay until its infrastructure). */
  buyCrater(id: CraterId): BuyResult {
    const r = this.canBuyCrater(id);
    if (r !== 'ok') return r;
    const cost = craterCost(id);
    this.business.money -= cost;
    this.business.openedAt[id] = this.business.totalWalks;
    this.fenceDistricts();
    this.unlockClients();
    this.events.push({ type: 'crater', crater: id, step: 'open', cost });
    return 'ok';
  }

  canBuyCraterInfra(id: CraterId): BuyResult {
    return this.local.canBuyCraterInfra(id);
  }

  buyCraterInfra(id: CraterId): BuyResult {
    return this.local.buyCraterInfra(id);
  }

  /** Walks done in a franchise city (stats; inauguration is its infrastructure, sim/local.ts). */
  private countCityWalk(area: string): void {
    const st = CITIES.some((x) => x.id === area) ? this.business.cities[area as CityId] : undefined;
    if (st) st.walks++;
  }

  // --- local rules -------------------------------------------------------------------

  /** A place's infrastructure: automation works fully there and the place is inaugurated. */
  canBuyInfra(area: AreaId = this.area): BuyResult {
    return this.local.canBuyInfra(area);
  }

  buyInfra(area: AreaId = this.area): BuyResult {
    return this.local.buyInfra(area);
  }

  /** The place's infrastructure is bought (Villa needs none). */
  infraBought(area: AreaId = this.area): boolean {
    return infraBought(this.business, area);
  }

  /** Golden bones a retirement would give now (0 before it is allowed). */
  bonesNow(): number {
    if (this.business.stage < PRESTIGE.minStage) return 0;
    const b = this.business;
    return bonesFor(b.totalEarned, (b.upgrades.marte ?? 0) > 0, starsEver(this), b.legacy.starAwards);
  }

  canRetire(): boolean {
    return this.bonesNow() > 0;
  }

  /** Why a client isn't taking walks yet (null: it is). */
  lockReason(c: Client): 'district' | 'tier' | 'referrals' | null {
    const b = this.business;
    if (c.status !== 'locked') return null;
    if (!districtOpen(b, c.district)) return 'district';
    if (c.tier > maxTier(b)) return 'tier';
    return 'referrals';
  }

  unlockClients(): void {
    const b = this.business;
    const tier = maxTier(b);
    for (const c of this.clients) {
      if (c.status !== 'locked') continue;
      if (!districtOpen(b, c.district) || c.tier > tier) continue;
      if (b.totalWalks - (b.openedAt[c.district] ?? 0) < unlockNeed(b, c.order, c.district)) continue;
      c.status = 'available';
      if (c.order > 0) this.events.push({ type: 'clientUnlocked', client: c.id });
    }
  }

  clientOf(dog: DogState): Client | undefined {
    if (dog.clientId === null) return undefined;
    // Ids are 1-based array positions (sim/clients.ts); the search is a fallback (a fifth of a late run's time before M3).
    const c = this.clients[dog.clientId - 1];
    return c && c.id === dog.clientId ? c : this.clients.find((x) => x.id === dog.clientId);
  }

  /** Debug: every locked client opens up. */
  unlockAllClients(): void {
    for (const c of this.clients) if (c.status === 'locked') c.status = 'available';
  }

  // --- purchases ----------------------------------------------------------------

  /** Upgrade ceiling. */
  maxLevel(id: UpgradeId): number {
    return upgradeMax(id);
  }

  /** The countdown pays for a fraction of the colony, once per finished item. */
  countdown(): string[] {
    return [...CRATER_IDS.map(id => 'infra:' + id), 'up:escotilla', 'up:propulsores'];
  }

  purchasePrice(id: UpgradeId): number {
    const price = upgradeCost(id, this.business.upgrades[id]);
    if (id !== 'marte') return price;
    return price * (1 - 0.05 * this.countdown().filter(n => this.nodeDone(n)).length);
  }

  storyLock(id: UpgradeId): 'lab' | 'launch' | 'domes' | null {
    const b = this.business;
    if ((id === 'clonacion' || isCloneLine(id)) && !b.story.lab) return 'lab';
    if (id === 'cohete' && !b.upgrades.cohete && this.area !== 'guianas') return 'launch';
    if (id === 'marte' && b.story.domes.length < DOMES) return 'domes';
    return null;
  }

  canBuy(id: UpgradeId): BuyResult {
    const b = this.business;
    if (upgradeDef(id).stage > b.stage) return 'locked';
    // What its node asks for: a hire, a place (Clonar <País>: that country; Viaje a Marte: Mars), a rocket...
    if (this.storyLock(id) || this.missing(`up:${id}`).length > 0) return 'locked';
    const level = b.upgrades[id];
    if (level >= this.maxLevel(id)) return 'max';
    return b.money >= this.purchasePrice(id) ? 'ok' : 'money';
  }

  buy(id: UpgradeId, breed?: BreedId): BuyResult {
    const r = this.canBuy(id);
    if (r !== 'ok') return r;
    const b = this.business;
    const cost = this.purchasePrice(id);
    if (id === 'domo') {
      const door = this.clients.find(c => c.area === 'marte' && c.order === b.story.domes.length);
      if (!door || (breed && !b.discovered.includes(breed))) return 'locked';
      door.breed = breed ?? door.breed;
      b.story.domes.push(door.breed);
    }
    b.money -= cost;
    b.upgrades[id]++;
    if (id === 'correas') b.capacity++;
    this.unlockClients();
    this.events.push({ type: 'purchase', item: id, level: b.upgrades[id], cost });
    return 'ok';
  }

  /** A free walk on Mars. Existing orders and the business keep running. */
  startHomecoming(): boolean {
    const b = this.business;
    if (!b.upgrades.marte || this.area !== 'marte' || b.story.walk !== 'ready' ||
        this.dogs.length || this.recording || this.trial || !b.discovered.length) return false;
    b.story.walk = 'walking';
    this.stepHomecoming(0);
    return true;
  }

  private stepHomecoming(distance = this.walker.stepDist): void {
    const { story, discovered } = this.business;
    const target = packDistance(discovered.length);
    story.distance = Math.min(target, story.distance + distance);
    const count = Math.min(discovered.length, 1 + Math.floor(story.distance / WALK_INTERVAL));
    while (this.dogs.length < count) this.addDog(discovered[this.dogs.length]!);
    if (story.distance < target) return;
    const p = this.walker.pos;
    if (!this.clients.some(c => c.area === 'marte' && Math.hypot(c.door.x - p.x, c.door.y - p.y) <= reach(this.business))) return;
    for (const dog of [...this.dogs]) if (dog.clientId === null) this.removeDog(dog.id);
    this.farewellAt = { ...p };
    story.walk = 'done';
  }

  /** Price of the next stage's gate, or null after the last one. */
  nextStageCost(): number | null {
    return STAGES[this.business.stage + 1]?.gateCost ?? null;
  }

  canAdvance(): BuyResult {
    const cost = this.nextStageCost();
    if (cost === null) return 'max';
    if (this.gateMissing().length > 0) return 'locked';
    return this.business.money >= cost ? 'ok' : 'money';
  }

  /** What the next stage's gate still asks for besides money (places, parts): node ids. */
  gateMissing(): string[] {
    const next = STAGES[this.business.stage + 1];
    return next ? this.missing(`stage:${next.id}`) : [];
  }

  // --- the tree (docs/core/07-proposal.md §6) ----------------------------------------

  /** A progression node exists (config/progression.ts). */
  hasNode(id: string): boolean {
    return NODES.some((n) => n.id === id);
  }

  /**
   * Whether a progression node is done: 'stage:x' opened, 'infra:a'
   * inaugurated (a crater base too), 'city:a' open, 'up:x' level 1 or more,
   * 'dev:x' owned, 'part:x' bought, 'hire' someone hired, 'unit:x' one bought.
   */
  nodeDone(id: string): boolean {
    const b = this.business;
    const [kind, rest = ''] = id.split(/:(.*)/s) as [string, string?];
    switch (kind) {
      case 'stage':
        return b.stage >= STAGES.findIndex((s) => s.id === rest);
      case 'infra':
        return b.local[rest as keyof Business['local']]?.infra === true;
      case 'city':
        return isCrater(rest) ? b.openedAt[rest] !== undefined : this.areaOpen(rest as AreaId);
      case 'up':
        return (b.upgrades[rest as UpgradeId] ?? 0) >= 1;
      case 'dev':
        return this.hasDevice(rest as DeviceId);
      case 'part':
        return b.parts.includes(rest);
      case 'hire':
        return this.employees.length > 0;
      case 'unit':
        return (b.empire.units[rest as UnitId]?.bought ?? 0) > 0;
      default:
        return false;
    }
  }

  /** The unmet `requires` of a progression node (empty: nothing but money stands in its way). */
  missing(id: string): string[] {
    const node = progressionNode(id);
    const missing = node.requires.filter((r) => !this.nodeDone(r));
    if (id === 'up:marte' && this.business.story.domes.length < DOMES && !missing.includes('up:domo'))
      missing.push('up:domo');
    // Use one actionable origin in compact lock messages. The map shows every alternative.
    const lines = node.requiresAny;
    if (lines?.length && !lines.some(r => this.nodeDone(r))) missing.push(lines[0]!);
    return missing;
  }

  // --- the parts of the gates (M2) --------------------------------------------------

  /** Price of a gate's part ('clones:pabellon'). */
  partPrice(id: string): number {
    return nodePrice(`part:${id}`);
  }

  canBuyPart(id: string): BuyResult {
    if (!this.hasNode(`part:${id}`)) return 'locked';
    if (this.business.parts.includes(id)) return 'max';
    if (this.missing(`part:${id}`).length > 0) return 'locked';
    // The Serie A card (M4): free, signed once five inaugurated places are Cubiertos.
    if (id === 'robots:serieA' && cubiertos(this) < SERIE_A_CUBIERTOS) return 'locked';
    return this.business.money >= this.partPrice(id) ? 'ok' : 'money';
  }

  buyPart(id: string): BuyResult {
    const r = this.canBuyPart(id);
    if (r !== 'ok') return r;
    const cost = this.partPrice(id);
    this.business.money -= cost;
    this.business.parts.push(id);
    this.events.push({ type: 'part', part: id, cost });
    return 'ok';
  }

  /** Buy the next stage's gate: new districts, new upgrades, new tools. */
  advance(): BuyResult {
    const r = this.canAdvance();
    if (r !== 'ok') return r;
    const b = this.business;
    const cost = this.nextStageCost()!;
    b.money -= cost;
    this.openStage(b.stage + 1);
    this.events.push({ type: 'stage', stage: b.stage, cost });
    // Robots replace the walkers on the circuits they already had.
    if (b.stage >= STAGE.robots)
      for (const e of this.employees)
        if (!e.robot) {
          e.robot = true;
          this.events.push({ type: 'robotize', employee: e.id, cost: 0 });
        }
    return 'ok';
  }

  /** Open stages up to `stage` (also used when loading a save). */
  openStage(stage: number): void {
    const b = this.business;
    b.stage = Math.max(b.stage, Math.min(stage, STAGES.length - 1));
    for (const id of Object.keys(DISTRICTS) as DistrictId[])
      if (districtOpen(b, id) && b.openedAt[id] === undefined) b.openedAt[id] = b.totalWalks;
    this.fenceDistricts();
    this.unlockClients();
  }

  /** Employees working in an area. */
  employeesIn(area: AreaId): Employee[] {
    return this.employees.filter((e) => e.area === area);
  }

  /**
   * Why a hire in `area` is locked (null: it isn't). 'away': you are not
   * there and have no celu; 'infra': you have the celu but the place is not
   * inaugurated (a remote hire needs both).
   */
  hireLock(area: AreaId = this.area): 'stage' | 'closed' | 'goal' | 'away' | 'infra' | null {
    if (this.business.stage < STAGE.empleados) return 'stage';
    if (!this.areaOpen(area)) return 'closed';
    if (area !== this.area) {
      if (!this.hasDevice('celu')) return 'away';
      if (!infraBought(this.business, area)) return 'infra';
    }
    // M4: the pioneer goal is walked by you, in person; robots there would take its dogs (07 §4.3).
    if (!this.local.goalDone(area)) return 'goal';
    return null;
  }

  /**
   * Price of the next robot in a place (M3, docs/core/07-proposal.md §4.1):
   * flat per place, `nice(0.38 × infraCost(area) / N*)`, about 0.2 minutes of
   * income on the day of its inauguration. Villa's first four keep the old
   * ×1.75 ladder counted over Villa's own robots (the tutorial's prices); its
   * fifth and sixth cost Caballito's. No global ladder.
   */
  hireCost(area: AreaId = this.area): number {
    return this.hireCostAt(area, area === 'villa' ? this.employeesIn(area).length : 0);
  }

  private hireCostAt(area: AreaId, n: number): number {
    if (area === 'villa') {
      return n < AUTOMATION.slotsPerArea ? hireCost(n) : this.hireCost('caballito');
    }
    if (!hasRule(area)) return hireCost(0);
    return nice((ROBOT_PRICE_SHARE * infraCost(area)) / nStar(this, area));
  }

  /** Robots allowed in a place: one per standard circuit, at most 4 before the Coordinador. */
  slotsIn(area: AreaId = this.area): number {
    return employeeSlots(this.business, this.circuitsIn(area));
  }

  canHire(area: AreaId = this.area): BuyResult {
    const b = this.business;
    if (this.hireLock(area) !== null) return 'locked';
    if (this.employeesIn(area).length >= this.slotsIn(area)) return 'max';
    return b.money >= this.hireCost(area) ? 'ok' : 'money';
  }

  // --- capability circuits (M3; their robot and route come with their rule, M5) ------

  /** Circuit capabilities earned that a place could still buy (every inaugurated place, Villa included). */
  capCircuitsOffered(area: AreaId): CapId[] {
    const b = this.business;
    if (!this.areaOpen(area) || !infraBought(b, area)) return [];
    const have = b.capCircuits[area] ?? [];
    return Object.values(CAPS)
      .filter((c) => c.kind === 'circuit' && b.local[c.area]?.cap === true && !have.includes(c.id) && this.caps.offeredIn(c.id, area))
      .map((c) => c.id);
  }

  // --- especialidades (La oficina, M5a: Volumen or Boutique, docs/core/07-proposal.md §4.4) ---

  /** Boutique can be chosen in a place: La oficina, and CLIENTELA PREMIUM bought there. */
  canSetEspecialidad(area: AreaId, mode: Especialidad): boolean {
    if (!this.hasDevice('oficina') || !infraBought(this.business, area)) return false;
    if ((this.business.especialidad[area]?.ready ?? 0) > this.time) return false;
    return mode === 'volumen' || this.caps.bought('premium', area);
  }

  /** Change a place's especialidad: it takes effect after the reforma (60 s). */
  setEspecialidad(area: AreaId, mode: Especialidad): boolean {
    if (!this.canSetEspecialidad(area, mode)) return false;
    const cur = this.business.especialidad[area];
    if ((cur?.mode ?? 'volumen') === mode) return false;
    this.business.especialidad[area] = { mode, ready: this.time + CAP_RULES.premium.reform };
    this.events.push({ type: 'especialidad', area, mode });
    return true;
  }

  /** The author premium follows the winning route. Regular deliveries always keep their full fare. */
  authorBonus(e: Employee): number {
    if (!e.author || e.id === this.trial?.employee) return 1;
    return 1 + Math.max(0, Math.min(TRIAL.cap, e.author.gain));
  }

  /** A capability circuit: the capability earned and the place inaugurated; it costs a robot there. */
  canBuyCapCircuit(area: AreaId, cap: CapId): BuyResult {
    const b = this.business;
    const def = Object.values(CAPS).find((c) => c.id === cap);
    if (!def || def.kind !== 'circuit') return 'locked';
    if ((b.capCircuits[area] ?? []).includes(cap)) return 'max';
    if (!this.capCircuitsOffered(area).includes(cap)) return 'locked';
    return b.money >= this.hireCost(area) ? 'ok' : 'money';
  }

  /** Buy it: the place pays its weight more (clients.ts circuitMul). */
  buyCapCircuit(area: AreaId, cap: CapId): BuyResult {
    const r = this.canBuyCapCircuit(area, cap);
    if (r !== 'ok') return r;
    const cost = this.hireCost(area);
    const b = this.business;
    b.money -= cost;
    (b.capCircuits[area] ??= []).push(cap);
    this.events.push({ type: 'capCircuit', area, cap, cost });
    return 'ok';
  }

  /** Hire in `area`. Once LA LÍNEA is earned the new walker takes the best free standard circuit by itself. */
  hire(area: AreaId = this.area): BuyResult {
    const r = this.canHire(area);
    if (r !== 'ok') return r;
    const cost = this.hireCost(area);
    this.business.money -= cost;
    const e = this.addEmployee(null, area);
    this.events.push({ type: 'hire', employee: e.id, cost });
    // A returning author can reuse the line, but never bypass current map validation.
    const saved = this.business.legacy.routes?.[area];
    if (saved?.points.length && !this.employeesIn(area).some(o => o.author) &&
        this.assignRoute(e.id, [...saved.points, saved.points[0]!]).ok) {
      e.author = { stars: saved.stars, gain: saved.gain };
    } else if (this.standardCircuitsOn()) this.giveCircuit(e);
    return 'ok';
  }

  // --- the desk: La compu and the Coordinador (M4, docs/core/07-proposal.md §4.4) -----------

  /** Robots working a place on a route, and its standard circuits. */
  crew(area: AreaId): { staffed: number; circuits: number } {
    let staffed = 0;
    for (const e of this.employees) if (e.area === area && e.route) staffed++;
    return { staffed, circuits: this.circuitsIn(area) };
  }

  /** The Serie A card's count: inaugurated places Cubiertos now, of the five it asks for. */
  serieA(): { have: number; need: number } {
    return { have: cubiertos(this), need: SERIE_A_CUBIERTOS };
  }

  /**
   * What the next robot in a place adds ($/min, the planilla's "rinde"): the
   * place's ceiling times the planned coverage it adds (§4.1). 0 when full.
   */
  nextRobotGain(area: AreaId): number {
    const n = this.employeesIn(area).length;
    if (n >= this.slotsIn(area)) return 0;
    const d = this.demand.of(area);
    const ceiling = Math.max(d.income, d.ceiling);
    return ceiling * (plannedCoverage(n + 1, d.circuits) - plannedCoverage(n, d.circuits));
  }

  /** El ahorro in dollars now ('gate': the next stage's gate). */
  reserveAmount(): number {
    if (this.reserve === 'gate') return this.nextStageCost() ?? 0;
    return Math.max(0, this.reserve);
  }

  /** A place's policy needs the Coordinador. */
  canSetPolicy(): boolean {
    return this.nodeDone('up:coordinador');
  }

  setPolicy(area: AreaId, p: Policy): boolean {
    if (!this.canSetPolicy()) return false;
    if (p === 'manual') delete this.policy[area];
    else this.policy[area] = p;
    return true;
  }

  /** Robots a policy keeps in a place: half its circuits (cubierto) or all of them (completo). */
  policyTarget(area: AreaId, p: Policy = this.policy[area] ?? 'manual'): number {
    if (p === 'manual') return 0;
    const n = this.circuitsIn(area);
    return Math.min(this.slotsIn(area), p === 'cubierto' ? cubiertoAt(n) : n);
  }

  /**
   * Once a sim second, from the Coordinador: each place with a policy buys its
   * next robot when money − el ahorro covers it ('completo' also buys the
   * capability circuits on offer there). Places in map order.
   */
  private stepPolicy(): void {
    if (!this.canSetPolicy()) return;
    let n = 0;
    let cost = 0;
    for (const a of Object.keys(this.policy) as AreaId[]) {
      const p = this.policy[a];
      if (!p || p === 'manual') continue;
      while (this.employeesIn(a).length < this.policyTarget(a, p)) {
        const c = this.hireCost(a);
        if (this.canHire(a) !== 'ok' || this.business.money - this.reserveAmount() < c) break;
        this.hire(a);
        n++;
        cost += c;
      }
      if (p === 'completo' && this.employeesIn(a).length >= this.slotsIn(a))
        for (const cap of this.capCircuitsOffered(a)) {
          const c = this.hireCost(a);
          if (this.canBuyCapCircuit(a, cap) !== 'ok' || this.business.money - this.reserveAmount() < c) break;
          this.buyCapCircuit(a, cap);
          n++;
          cost += c;
        }
    }
    if (n > 0) this.events.push({ type: 'bulkHire', n, cost, policy: true });
  }

  /** Bulk hiring works from La compu. */
  canBulkHire(): boolean {
    return this.hasDevice('compu');
  }

  /**
   * What "Contratar todo lo que alcance" would buy now (or, with `area`, "hasta
   * completo" in one place): robots by best payback first, while money lasts.
   * Nothing is bought here.
   */
  bulkPlan(area?: AreaId) {
    const plan = { n: 0, cost: 0, byArea: {} as Partial<Record<AreaId, number>>, hires: [] as { area: AreaId; cost: number }[] };
    if (!this.canBulkHire()) return plan;
    const places = (area ? [area] : this.openAreas()).filter((a) => this.canHire(a) === 'ok').map((a) => {
      const d = this.demand.of(a);
      return { area: a, n: this.employeesIn(a).length, slots: this.slotsIn(a), circuits: d.circuits, ceiling: Math.max(d.income, d.ceiling) };
    });
    // Re-price the next hire as each slot fills. Villa has a ladder, and
    // marginal coverage falls even in places with a flat price.
    const reserve = this.reserveAmount();
    let money = this.business.money;
    for (;;) {
      let best: typeof places[number] | undefined;
      let price = 0;
      let payback = Infinity;
      for (const p of places) {
        if (p.n >= p.slots) continue;
        const cost = this.hireCostAt(p.area, p.n);
        if (money - cost < reserve) continue;
        const gain = p.ceiling * (plannedCoverage(p.n + 1, p.circuits) - plannedCoverage(p.n, p.circuits));
        const wait = cost / Math.max(1e-9, gain);
        if (wait >= payback) continue;
        best = p;
        payback = wait;
        price = cost;
      }
      if (!best) break;
      money -= price;
      best.n++;
      plan.hires.push({ area: best.area, cost: price });
      plan.byArea[best.area] = (plan.byArea[best.area] ?? 0) + 1;
      plan.n++;
      plan.cost += price;
    }
    return plan;
  }

  /** Buy what bulkPlan says (one receipt). Returns the robots hired. */
  hireAll(area?: AreaId): number {
    const plan = this.bulkPlan(area);
    let n = 0;
    let cost = 0;
    for (const h of plan.hires) {
      if (h.cost !== this.hireCost(h.area) || this.business.money - h.cost < this.reserveAmount()) break;
      if (this.hire(h.area) !== 'ok') break;
      n++;
      cost += h.cost;
    }
    if (n > 0) this.events.push({ type: 'bulkHire', n, cost, area });
    return n;
  }

  // --- La Línea and the device ladder (docs/core/07-proposal.md §4.4, §4.5) --------------

  /** LA LÍNEA is earned (Caballito's pioneer goal done): every hire comes with a standard circuit. */
  standardCircuitsOn(): boolean {
    return this.business.local.caballito?.cap === true;
  }

  /** Standard circuits of a place (sim/circuits.ts). */
  circuitsIn(area: AreaId): number {
    return this.areaOpen(area) ? standardCircuits(this, area).length : 0;
  }

  /** Give an employee the best free standard circuit of its place; false when none is free. */
  giveCircuit(e: Employee): boolean {
    const c = nextCircuit(this, e.area);
    if (!c) return false;
    if (!this.assignRoute(e.id, c.points).ok) return false;
    e.circuit = c.id;
    return true;
  }

  /**
   * Once a second with LA LÍNEA: an employee with no route at all takes a free
   * standard circuit, and one whose standard circuit no longer exists (the
   * place's chains were cut again: a district opened, a crater base, ALTURA's
   * lines) takes one of the new ones.
   */
  private routeIdle(): void {
    if (!this.standardCircuitsOn()) return;
    const areas = new Set<AreaId>();
    for (const e of this.employees) if (e.circuit) areas.add(e.area);
    for (const a of areas) {
      const list = standardCircuits(this, a);
      const seen = this.circuitLists.get(a);
      this.circuitLists.set(a, list);
      if (seen === undefined || seen === list) continue;
      // Cut again: everyone on a standard circuit there takes one of the new ones.
      for (const e of this.employees) if (e.area === a && e.circuit) {
        e.circuit = null;
        e.route = null;
        e.eligible = new Set();
      }
    }
    for (const e of this.employees) if (!e.route && !(this.recording && this.recording.employee === e.id)) this.giveCircuit(e);
  }

  hasDevice(id: DeviceId): boolean {
    return this.business.device >= deviceLevel(id);
  }

  devicePrice(id: DeviceId): number {
    return nodePrice(`dev:${id}`);
  }

  /** A device step: the one before it, what its node requires (celu: Caballito inaugurated), and its price. */
  canBuyDevice(id: DeviceId): BuyResult {
    const b = this.business;
    if (this.hasDevice(id)) return 'max';
    if (!DEVICES_BUILT.includes(id) || b.device !== deviceLevel(id) - 1) return 'locked';
    if (this.missing(`dev:${id}`).length > 0) return 'locked';
    return b.money >= this.devicePrice(id) ? 'ok' : 'money';
  }

  buyDevice(id: DeviceId): BuyResult {
    const r = this.canBuyDevice(id);
    if (r !== 'ok') return r;
    const cost = this.devicePrice(id);
    this.business.money -= cost;
    this.business.device = deviceLevel(id);
    this.events.push({ type: 'device', device: id, cost });
    return 'ok';
  }

  // --- travel ----------------------------------------------------------------------

  /**
   * Whether you can go to an area: Villa always; Palermo with its stage; the
   * other barrios, Tigre and Nordelta once bought (buyPlace); a country once
   * its franchise is bought; the Moon with Espacio, Mars once you have a rocket (cohete level 1)
   * or the Moon's infrastructure. The "marte" upgrade (Colonia en Marte) is then
   * the last purchase of the run, made once Mars is open.
   */
  areaOpen(area: AreaId): boolean {
    const b = this.business;
    if (!this.location.areas.some((a) => a.id === area)) return false;
    if (area === 'villa') return true;
    if (isCity(area)) return b.cities[area] !== undefined;
    if (area === 'marte' && !this.marsReachable()) return false;
    return districtOpen(b, area);
  }

  /** A rocket (cohete) or the Moon's boots: Mars is in reach (its stage aside). */
  private marsReachable(): boolean {
    const up = this.business.upgrades as Partial<Record<string, number>>;
    return (up['cohete'] ?? 0) > 0 || (up['marte'] ?? 0) > 0 || this.business.local.luna?.infra === true;
  }

  /** Every area you can be in now, in map order. */
  openAreas(): AreaId[] {
    return this.location.areas.filter((a) => this.areaOpen(a.id)).map((a) => a.id);
  }

  /** Where you can go from here. */
  destinations(): AreaId[] {
    const here = this.area;
    return this.openAreas().filter((a) => a !== here);
  }

  canTravel(): boolean {
    return this.openAreas().length > 1;
  }

  /** Whether the player may travel from where they stand: at the stop, or anywhere with the celu. */
  canTravelNow(): boolean {
    return this.canTravel() && (this.atStop() || this.hasDevice('celu'));
  }

  /** You are near your area's colectivo stop. */
  atStop(): boolean {
    const a = this.location.areas.find((x) => x.id === this.area);
    if (!a) return false;
    return Math.hypot(this.walker.pos.x - a.stop.x * TILE, this.walker.pos.y - a.stop.y * TILE) < 28;
  }

  /**
   * Go to another area (colectivo, remís, plane or rocket). Without `to` it
   * only works while there is a single other place to go. Dogs on your leash
   * go home unpaid, even finished walks: deliver them before you get on.
   */
  travel(to?: AreaId): boolean {
    if (!this.canTravel()) return false;
    const options = this.destinations();
    const dest = to ?? (options.length === 1 ? options[0] : undefined);
    if (!dest || !options.includes(dest)) return false;
    this.cancelRecording();
    this.local.onTravel();
    let lostPay = 0;
    const lostDogs = this.dogs.filter((d) => d.clientId !== null).length;
    for (const dog of [...this.dogs]) {
      const c = this.clientOf(dog);
      if (c) lostPay += walkPay(this.business, BREEDS[dog.breed].payMul, c.tier, c.district, c.breed) * growthMul(c, this.business.stage);
      this.removeFrom(this.player, dog.id);
    }
    const a = this.location.areas.find((x) => x.id === dest)!;
    this.placeWalker({ x: a.spawn.x * TILE, y: a.spawn.y * TILE });
    this.stepArea = dest;
    if (dest === 'villa' && this.business.stage >= STAGE.clones) this.business.story.lab = true;
    if (dest === 'marte') this.business.story.landed = true;
    this.events.push({ type: 'travel', area: dest, lostDogs, lostPay });
    return true;
  }

  /** Teleport an employee (tests / debug); their trail restarts there. */
  placeEmployee(id: number, p: Vec): void {
    const e = this.employees.find((x) => x.id === id);
    if (!e) return;
    e.walker.pos.x = p.x;
    e.walker.pos.y = p.y;
    e.trail.reset(p);
  }

  /** Create an employee (no cost: hire() or loading a save). They wait at the area's start point. */
  addEmployee(route: Vec[] | null = null, area: AreaId = 'villa'): Employee {
    const n = this.employees.length;
    const spawn = this.location.areas.find((a) => a.id === area)!.spawn;
    const k = this.employeesIn(area).length;
    const walker = createWalker(spawn.x * TILE + 10 + k * 8, spawn.y * TILE);
    const trail = new Trail(TUNING.trail.spacing, TUNING.trail.maxPoints);
    trail.reset(walker.pos);
    const e: Employee = {
      id: n + 1,
      name: EMPLOYEE_NAMES[n % EMPLOYEE_NAMES.length]!,
      area,
      walker,
      trail,
      dogs: [],
      tug: { x: 0, y: 0 },
      wasStill: true,
      emoteBudget: { value: 1 },
      route: null,
      eligible: new Set(),
      wp: 0,
      detour: [],
      replanIn: 0,
      stuckFor: 0,
      // From the Robots era on, new hires come out of the factory.
      robot: this.business.stage >= STAGE.robots,
      circuit: null,
    };
    this.employees.push(e);
    if (route) this.assignRoute(e.id, route);
    return e;
  }

  // --- routes --------------------------------------------------------------------

  startRecording(employee: number, author = false): boolean {
    const e = this.employees.find((x) => x.id === employee);
    if (!e || e.area !== this.area || this.trial?.employee === employee) return false;
    if (author && !this.canRecordAuthor(e.area)) return false;
    this.recording = { employee, points: [{ ...this.walker.pos }], length: 0, ...(author ? { author: true } : {}) };
    this.events.push({ type: 'recordStart', employee });
    return true;
  }

  cancelRecording(): void {
    if (!this.recording) return;
    this.recording = null;
    this.events.push({ type: 'recordCancel' });
  }

  private record(): void {
    const rec = this.recording;
    if (!rec) return;
    const last = rec.points[rec.points.length - 1]!;
    const p = this.walker.pos;
    const d = Math.hypot(p.x - last.x, p.y - last.y);
    if (d < AUTOMATION.recordSpacing) return;
    rec.points.push({ x: p.x, y: p.y });
    rec.length += d;
    // Back where we started after a real loop: close the circuit automatically.
    const start = rec.points[0]!;
    if (rec.length >= AUTOMATION.minRouteLength && Math.hypot(p.x - start.x, p.y - start.y) < AUTOMATION.closeDistance) {
      this.finishRecording();
    }
  }

  /** Validate the recording and give it to its employee (a ruta de autor: on trial for 60 s). */
  finishRecording(): { ok: boolean; problem?: RouteProblem } {
    const rec = this.recording;
    if (!rec) return { ok: false, problem: 'tooShort' };
    this.recording = null;
    if (rec.author) {
      const result = this.startTrial(rec.employee, rec.points);
      this.events.push({ type: 'routeResult', employee: rec.employee, ok: result.ok, problem: result.problem });
      return result;
    }
    const result = this.assignRoute(rec.employee, rec.points);
    this.events.push({ type: 'routeResult', employee: rec.employee, ok: result.ok, problem: result.problem });
    return result;
  }

  /** Clients whose door is on a circuit (in the circuit's area). */
  clientsOnRoute(points: readonly Vec[]): Set<number> {
    const out = new Set<number>();
    const area = points[0] ? areaAt(this.location, points[0]) : 'villa';
    for (const c of this.clients) {
      if (c.area !== area || (isCrater(c.district) && !this.local.goalDone(c.district))) continue;
      if (distanceToRoute(c.door, points) <= AUTOMATION.routeReach) out.add(c.id);
    }
    return out;
  }

  /**
   * Give an employee a new circuit. Their current walks are resolved first:
   * finished dogs are paid and go home, unfinished ones go home unpaid (the
   * client is free again). Nothing is lost or paid twice.
   */
  assignRoute(employee: number, raw: readonly Vec[]): { ok: boolean; problem?: RouteProblem } {
    const e = this.employees.find((x) => x.id === employee);
    if (!e || this.trial?.employee === employee) return { ok: false, problem: 'tooShort' };
    const result = this.tryRoute(e, raw);
    // A normal recording can replace a remembered line before La Guía is
    // available. Only the validated winning line owns its bonus.
    if (result.ok && e.author) {
      delete e.author;
      delete this.business.legacy.routes?.[e.area];
    }
    return result;
  }

  private tryRoute(e: Employee, raw: readonly Vec[]): { ok: boolean; problem?: RouteProblem } {
    const check = checkRoute(raw, this.grid);
    if (!check.ok) return { ok: false, problem: check.problem };
    if (check.points.some((p) => areaAt(this.location, p) !== e.area)) return { ok: false, problem: 'wrongArea' };
    const eligible = this.clientsOnRoute(check.points);
    if (eligible.size === 0) return { ok: false, problem: 'noClients' };
    this.installRoute(e, check.points, eligible);
    return { ok: true };
  }

  /** Already-validated loops omit the closing point. Do not simplify them a second time. */
  private installRoute(e: Employee, points: Vec[] | null, eligible: Set<number>, circuit: string | null = null): void {
    for (const dog of [...e.dogs]) {
      const c = this.clientOf(dog);
      if (c && dog.done) this.deliver(dog, c, e, e.id);
      else this.removeFrom(e, dog.id);
    }
    e.route = points;
    e.circuit = circuit;
    e.eligible = eligible;
    e.wp = points ? nearestIndex(e.walker.pos, points) : 0;
    e.detour = [];
    e.replanIn = 0;
    e.stuckFor = 0;
  }

  // --- rutas de autor (M4, docs/core/07-proposal.md §4.5) --------------------------------

  /** A ruta de autor can be recorded here: La Guía, an inaugurated place you stand in with a robot, no trial running. */
  canRecordAuthor(area: AreaId = this.area): boolean {
    return this.hasDevice('guia') && area === this.area && this.infraBought(area) && this.local.goalDone(area) && this.trial === null && this.employeesIn(area).length > 0;
  }

  /** Who records the place's ruta de autor: the one who already has it, else the first on a standard circuit. */
  authorCandidate(area: AreaId = this.area): Employee | undefined {
    const here = this.employeesIn(area);
    return here.find((e) => e.author) ?? here.find((e) => e.circuit) ?? here[0];
  }

  /**
   * Two isolated runs of the same neighborhood start together with the same
   * prices, doors, seed, clock and staff. The real route runs too, but only
   * these runs decide the score. A purchase or party during the trial cannot
   * buy stars. Sum the whole crew so stealing another robot's dog adds nothing.
   * Compare base performance on both sides, before the author premium.
   */
  private trialRunner(area: AreaId, employee: number, original: Vec[] | null, control: boolean): (seconds: number) => number {
    const run = new SimWorld(this.location, 1);
    Object.assign(run.business, structuredClone({ ...this.business, ledger: [], capacity: 0, device: 0 }));
    run.time = this.time;
    run.fenceDistricts();
    for (const c of run.clients) c.status = this.clients[c.id - 1]!.status === 'locked' ? 'locked' : 'available';
    for (const e of this.employeesIn(area)) {
      // If another employee wins, the old author inherits its old circuit.
      const replace = control ? e.id === employee : e.id !== employee && !!e.author;
      const route = replace ? original : e.route;
      if (!route) continue;
      const copy = run.addEmployee(null, area);
      copy.robot = e.robot;
      run.placeEmployee(copy.id, e.walker.pos);
      run.installRoute(copy, route, run.clientsOnRoute(route));
    }
    const dt = TUNING.sim.dt;
    let frames = 0;
    let revenue = 0;
    return (seconds) => {
      const until = Math.round(seconds / dt);
      while (frames < until) {
        run.step(dt, { dir: null, target: null });
        frames++;
        for (const ev of run.events) {
          if (ev.type === 'deliver' && ev.employee !== null) revenue += ev.amount;
          if (ev.type === 'capPay' && ev.auto && ev.area === area) revenue += ev.amount;
        }
        run.events.length = 0;
      }
      return revenue;
    };
  }

  startTrial(employee: number, points: readonly Vec[]): { ok: boolean; problem?: RouteProblem } {
    const e = this.employees.find((x) => x.id === employee);
    if (!e || this.trial) return { ok: false, problem: 'tooShort' };
    const before = { circuit: e.circuit, route: e.route ? [...e.route] : null };
    // Keep the previous mark available for rollback and mid-trial saves.
    const r = this.tryRoute(e, points);
    if (!r.ok) return r;
    const control = this.trialRunner(e.area, employee, before.route, true);
    const candidate = this.trialRunner(e.area, employee, before.route, false);
    this.trial = { employee, area: e.area, start: this.time, before: 0, after: 0, control, candidate, ...before };
    this.events.push({ type: 'trialStart', employee, area: e.area });
    return r;
  }

  /** Seconds left of the trial (0: none). */
  trialLeft(): number {
    return this.trial ? Math.max(0, TRIAL.seconds - (this.time - this.trial.start)) : 0;
  }

  private stepTrial(dt: number): void {
    const tr = this.trial!;
    const elapsed = Math.min(TRIAL.seconds, this.time + dt - tr.start);
    tr.before = tr.control(elapsed);
    tr.after = tr.candidate(elapsed);
    if (elapsed + 1e-8 < TRIAL.seconds) return;
    const e = this.employees.find((x) => x.id === tr.employee);
    if (!e) {
      this.trial = null;
      return;
    }
    // No comparison is possible without a baseline. A productive new route
    // can still be kept at one star, without a monetary premium.
    const gain = tr.before > 0 ? (tr.after - tr.before) / tr.before : 0;
    const kept = tr.after > 0 && gain >= TRIAL.stars[0];
    const stars = (gain >= TRIAL.stars[2] ? 3 : gain >= TRIAL.stars[1] ? 2 : 1) as 1 | 2 | 3;
    if (kept) {
      // A tie or a small improvement keeps the best earned rating and rate.
      // Percentage gains never compound across repeated submissions.
      const incumbent = this.employeesIn(tr.area).find(o => o.author)?.author;
      // The old author goes back to work at once: on the circuit the new one
      // left (if it walked a standard one), else on any free one.
      for (const o of this.employeesIn(tr.area)) if (o !== e && o.author) {
        delete o.author;
        this.installRoute(o, tr.route, tr.route ? this.clientsOnRoute(tr.route) : new Set(), tr.circuit);
        if (!o.route) this.giveCircuit(o);
      }
      e.author = {
        stars: Math.max(stars, incumbent?.stars ?? 1) as 1 | 2 | 3,
        gain: Math.min(TRIAL.cap, Math.max(gain, incumbent?.gain ?? 0)),
      };
    } else {
      this.installRoute(e, tr.route, tr.route ? this.clientsOnRoute(tr.route) : new Set(), tr.circuit);
    }
    this.trial = null;
    // The success toast reports the awarded premium. On rejection it shows the measured shortfall.
    this.events.push({ type: 'trial', employee: e.id, area: tr.area, kept, stars: kept ? e.author!.stars : 0, gain: kept ? e.author!.gain : gain });
  }

  routeLength(e: Employee): number {
    return e.route ? pathLength(e.route, true) : 0;
  }

  // --- objectives ----------------------------------------------------------------

  objectiveContext(): ObjectiveContext {
    return {
      packNow: this.clientDogs(),
      employees: this.employees.length,
      routed: this.employees.filter((e) => e.route).length,
      routedPalermo: this.employees.filter((e) => e.route && e.area === 'palermo').length,
      area: this.area,
      perMin: incomePerMinute(this.business, this.time),
      robots: this.employees.filter((e) => e.robot && e.route).length,
      cities: Object.keys(this.business.cities).length,
      citiesOpen: CITIES.filter((c) => cityInaugurated(this.business, c.id)).length,
    };
  }

  private checkObjective(): void {
    const b = this.business;
    // Leftovers of eras already behind (Robots era on) are dropped, unrewarded.
    while (OBJECTIVES[b.objective] && objectiveStale(b.objective, b.stage)) b.objective++;
    const def = OBJECTIVES[b.objective];
    if (!def) return;
    const [cur, target] = def.progress(b, this.objectiveContext());
    if (cur < target) return;
    b.objective++;
    if (def.reward > 0) this.earn(def.reward, false, 'engine');
    this.events.push({ type: 'objective', id: def.id, reward: def.reward });
  }

  // --- dogs ------------------------------------------------------------------------

  private markFlocks(p: Vec): void {
    const nearby = this.flocksByColumn[Math.floor(p.x / TILE)];
    if (!nearby) return;
    const r2 = TUNING.dog.flockScare ** 2;
    for (const i of nearby) {
      const f = this.flocks[i]!;
      if ((p.x - f.x) ** 2 + (p.y - f.y) ** 2 < r2) this.frightened[i] = 1;
    }
  }

  private scareFlocks(): void {
    if (!this.flocks.length) return;
    this.frightened.fill(0);
    this.markFlocks(this.walker.pos);
    for (const dog of this.dogs) this.markFlocks(dog.pos);
    for (const e of this.employees) {
      this.markFlocks(e.walker.pos);
      for (const dog of e.dogs) this.markFlocks(dog.pos);
    }
    // Emit in map order even when two packs scare the same birds.
    this.flocks.forEach((f, i) => {
      if (this.time < f.awayUntil) return;
      if (this.frightened[i]) {
        f.awayUntil = this.time + TUNING.dog.flockAway;
        this.events.push({ type: 'flockFlee', flock: i, x: f.x, y: f.y });
      }
    });
  }

  /** Add a dog to the player's pack (sandbox / debug, and client pickups). */
  addDog(breed?: BreedId, at?: Vec, opts: { collar?: number } = {}): DogState {
    return this.addDogTo(this.player, breed, at, opts);
  }

  private addDogTo(pack: Pack, breed?: BreedId, at?: Vec, opts: { collar?: number } = {}): DogState {
    const b = breed ?? this.rng.pick(BREED_IDS);
    const spot = at ?? this.freeSpotNear(pack.walker.pos);
    const collar = opts.collar ?? pack.dogs.length % COLLAR_COLORS.length;
    const dog = createDog(this.nextId++, b, collar, spot, this.rng);
    pack.dogs.push(dog);
    assignFormation(pack.dogs);
    return dog;
  }

  /** Remove a dog from whichever pack has it (debug; deliveries use removeFrom). */
  removeDog(id: number): void {
    for (const pack of [this.player as Pack, ...this.employees]) if (pack.dogs.some((d) => d.id === id)) this.removeFrom(pack, id);
  }

  private removeFrom(pack: Pack, id: number): void {
    const i = pack.dogs.findIndex((d) => d.id === id);
    if (i < 0) return;
    const [dog] = pack.dogs.splice(i, 1);
    if (dog) this.local.forget(dog.id);
    // A client dog removed without a delivery goes back home, ready again.
    const c = dog && this.clientOf(dog);
    if (c && c.status === 'walking') {
      c.status = 'available';
      c.dogId = null;
    }
    assignFormation(pack.dogs);
  }

  /** Teleport the walker (debug) and restart the trail so dogs regroup. */
  placeWalker(p: Vec): void {
    this.walker.pos.x = p.x;
    this.walker.pos.y = p.y;
    this.trail.reset(p);
    for (const d of this.dogs) {
      const s = this.freeSpotNear(p);
      d.pos.x = s.x;
      d.pos.y = s.y;
    }
  }

  private freeSpotNear(p: Vec): Vec {
    for (let i = 0; i < 12; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const r = this.rng.range(6, 18);
      const c = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
      if (!this.grid.boxBlocked(c.x, c.y, TUNING.dog.radius) && this.grid.clearLine(p, c)) return c;
    }
    return { x: p.x, y: p.y };
  }
}

/** Converts variable frame time into a whole number of fixed simulation steps. */
export class FixedStepper {
  private acc = 0;
  constructor(readonly dt = TUNING.sim.dt) {}

  steps(frameSeconds: number, speed = 1): number {
    this.acc += Math.min(frameSeconds, 0.25) * speed;
    let n = Math.floor(this.acc / this.dt);
    const max = TUNING.sim.maxStepsPerFrame;
    if (n > max) {
      n = max;
      this.acc = 0;
    } else {
      this.acc -= n * this.dt;
    }
    return n;
  }
}
