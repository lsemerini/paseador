import { ECONOMY } from '../config/economy';
import { MILESTONES, UNITS, unitDef, type UnitId } from '../config/empire';
import { originsFor } from '../config/network';
import { PLACE_CHAIN, STAGE, STAGES, placeCost, type AreaId } from '../config/stages';
import { TUNING } from '../config/tuning';
import { EFFECT, hireCost, UPGRADES, upgradeCost, type UpgradeId } from '../config/upgrades';
import { DISTRICTS } from '../config/stages';
import { BREEDS } from '../config/breeds';
import { TILE, type BlockDef } from '../world/types';
import { circuitMul, districtAt, districtOpen, employeeCapacity, growthMul, robotPayMul, incomePerMinute, lvl, maxTier, walkPay } from './clients';
import { legacyMul, milestoneMul, nextMilestone, unitCost, type EmpireState } from './empire';
import { estimateGainPerMin, recentIncome, sliceGainPerMin } from './estimate';
import { INFRA, LOCAL, hasRule, type RuleArea } from '../config/local';
import { CRATERS, CRATER_IDS, craterCost, craterInfraCost, isCrater, type CraterId } from '../config/craters';
import { areasNeedingInfra, cratersNeedingInfra, infraPrice, ruleGoal } from './local';
import { findPath } from './nav';
import type { Vec } from './vec';
import type { SimWorld } from './world';
import { blockLoop, rankCircuits } from './circuits';
import { CAPS, type CapId } from '../config/capabilities';
import { bestMode, especialidad } from './caps/premium';
import { INCOME_SOURCES, type IncomeSource } from './clients';
import { reach } from './clients';
import { DEVICES_BUILT, type DeviceId } from '../config/devices';
import { PART_IDS } from '../config/progression';
import { cubiertos, isCubierto } from './stars';
import { SERIE_A_CUBIERTOS } from './world';
import { RULE_AREAS } from '../config/local';

/**
 * A reasonable (not optimal) bot player for balancing. It plays the real
 * simulation: walks to clients, walks the dogs (through the plaza when it
 * can), brings them home, and spends money on whatever pays back fastest:
 * upgrades, hires or the next stage. Hires get a circuit around the block
 * with the most clients nobody serves yet.
 *
 * From Nordelta on it plays the late game on the map: hires in every open
 * area (Nordelta, the franchise cities, the Moon), makes the robots pay more
 * (Galpón, Fábrica, Cohete), buys and inaugurates cities (hiring
 * there and travelling there itself), Clonación, the air units (greedy by
 * gain / cost, in bulk up to the next milestone when that pays), and the
 * trip to Mars, which ends the run.
 *
 * Robots only earn while they actually walk their circuits, so the whole run
 * uses the real SimWorld.step(). The old fast-forward (stepEconomy, map
 * frozen) is still available with `fast: true` but undercounts from Robots on.
 */

/** The block loop moved to sim/circuits.ts (standard circuits); re-exported for old imports. */
export { blockLoop };

/**
 * How the bot plays (docs/core/07-proposal.md M1). `default`: today's bot
 * (travel is instant, hires go where the sim allows). `human`: pays for travel
 * (the walk to the stop, unless it has the celu, plus 8 s) and walks every loop
 * it records. `afar`: never goes back to an inaugurated place. `engaged`: goes
 * in person whenever something pays for being there (nothing yet: as default
 * until M4). `squat`, `villa`, `idle`: 01's audit probes (from the Globos gate
 * it squats one place without its infrastructure; never leaves Villa; stops
 * walking from the Robots gate). `farm` (M3): the default bot, except that it
 * never staffs the place before the newest one and hand-walks there whenever
 * no goal is pending; the frozen ceiling must keep it from ever being ahead.
 * `interface` uses the human travel model, a 15-second shop cooldown, the visible
 * gate reserve and the air panel's purchase sizes. `no-inbox` declines all offers.
 */
export type BotProfile = 'default' | 'human' | 'afar' | 'engaged' | 'squat' | 'villa' | 'idle' | 'farm' | 'interface' | 'no-inbox';
export const BOT_PROFILES: readonly BotProfile[] = ['default', 'human', 'afar', 'engaged', 'squat', 'villa', 'idle', 'farm', 'interface', 'no-inbox'];

/** Human profile: seconds a trip takes on top of walking to the stop. */
const HUMAN_TRIP_SECONDS = 8;
/** Human profile: seconds in a place before it moves on by choice. */
const HUMAN_DWELL = 180;

export interface Milestones {
  firstUpgrade: number | null;
  firstCapacity: number | null;
  /** When each stage was opened (index = stage). */
  stageAt: (number | null)[];
  firstHire: number | null;
  firstAutoIncome: number | null;
  objectivesDone: number;
  /** When each objective was completed (index = objective). */
  objectiveAt: number[];
}

export interface BotOptions {
  /** Retire (stop the run) as soon as this returns true; see BotReport.retiredAt. */
  retire?: (sim: SimWorld) => boolean;
  /** Fast-forward once the map's income is negligible (default false: it freezes the robots). */
  fast?: boolean;
  /** Keep playing after buying the trip to Mars (default false: the run ends there). */
  pastMarte?: boolean;
  /** Called on every purchase (the pace report's source). */
  onBuy?: (p: BotPurchase) => void;
  /** How it plays (default: today's bot). */
  profile?: BotProfile;
  /** Called once a full minute with the income of the last 60 s by source and by place ($/min). */
  onMinute?: (s: MinuteSample) => void;
}

/** What the bot reports once a full minute (income of the last 60 s, $/min). */
export interface MinuteSample {
  minute: number;
  bySource: Record<IncomeSource, number>;
  byArea: Partial<Record<AreaId, number>>;
  /** Ground income only (robots and walkers), by place. */
  groundByArea: Partial<Record<AreaId, number>>;
  /** Each open place's meter (M3): atendida, robots on a route, circuits. */
  places: Partial<Record<AreaId, { att: number; staffed: number; circuits: number }>>;
}

/** One purchase the bot made. */
export interface BotPurchase {
  /** Progression node (config/progression.ts): 'up:correas', 'stage:robots', 'hire', 'unit:globo'... */
  node: string;
  /** Log label ('correas 3', 'hire villa'). */
  label: string;
  /** Seconds of play. */
  t: number;
  cost: number;
  /** $/min when bought. */
  income: number;
  /** Cumulative activity before this purchase. Movement can overlap saving. */
  moving: number;
  saving: number;
}

export interface BotReport extends Milestones {
  seconds: number;
  money: number;
  totalEarned: number;
  walks: number;
  autoEarned: number;
  upgrades: Record<UpgradeId, number>;
  employees: number;
  /** Income per minute sampled at each full minute. */
  perMinute: number[];
  /** Of that, what the air units (computed empire) earn. */
  empirePerMinute: number[];
  /** Walks completed during each minute, and average pay per walk. */
  walksPerMinute: number[];
  payPerWalk: number[];
  /** Longest stretch without earning anything (seconds). */
  longestDrought: number;
  /** Longest stretch without buying anything (seconds), after the first purchase. */
  longestNoBuy: number;
  /** Worst estimated payback (minutes) of a repeatable upgrade when bought. */
  worstPayback: number;
  purchases: number;
  /** Purchases made during each hour. */
  purchasesPerHour: number[];
  /** Longest stretch without buying, per hour (seconds, by the hour it ended in). */
  noBuyPerHour: number[];
  /** When fast-forward started (null: never). */
  fastFrom: number | null;
  /** When the bot retired (null: it didn't); the run stops there. */
  retiredAt: number | null;
  /** Golden bones the retirement gave. */
  bonesAtRetire: number;
  /** When the trip to Mars (the last upgrade) was bought (null: not yet). */
  marteAt: number | null;
  /** Trips taken (sim.travel). */
  trips: number;
  /** Each trip: minute, from, to, and why ('walk': where hand walks pay best or a place to pioneer; 'hire'; 'gate'). */
  travels: { minute: number; from: AreaId; to: AreaId; why: string }[];
  /** Minutes the walker spent in each place. */
  onSite: Partial<Record<AreaId, number>>;
  /** Minutes the walker spent on foot opening a place (in a place, or the Moon with a crater base, not yet inaugurated). */
  onFoot: number;
  /** Actual motion during the run, and the portion while opening a place. */
  motionMinutes: number;
  savingMinutes: number;
  openingMotionMinutes: number;
  /** Circuits a person would have recorded by hand (every hire before LA LÍNEA). */
  handRecorded: number;
  hiresByArea: Partial<Record<AreaId, number>>;
  /** Pioneer goals (M2): minute of the first point and of the capability, per place and crater base. */
  goals: Record<string, { first: number | null; done: number | null }>;
  /** What the next gate still asked for when the run stopped (node ids; empty: nothing but money). */
  gateMissing: string[];
  /** Robots the Coordinador's policies bought (M4). */
  policyHires: number;
  /** GuauSap (M4): pedidos met and expired, oportunidades answered from afar and in person, slips shown. */
  desk: { pedidosDone: number; pedidosExpired: number; afar: number; here: number; slips: number; maxSlipsPerHour: number };
  /** Seconds of company income paid for being there (the first answer in person to each type). */
  presenceSeconds: number;
  /** When the Serie A card was signed (minute; null: not). */
  serieAAt: number | null;
}

type Option =
  | { kind: 'up'; id: UpgradeId }
  /** `go`: the hire needs the bot there first (no celu, or not inaugurated). */
  | { kind: 'hire'; area: AreaId; go?: boolean }
  /** A step of the device ladder (node dev:<id>). */
  | { kind: 'device'; id: DeviceId }
  | { kind: 'stage' }
  | { kind: 'unit'; id: UnitId; n: number }
  /** Open a place: a barrio's first local or a country's franchise (node city:<area>). */
  | { kind: 'city'; id: AreaId }
  | { kind: 'infra'; area: RuleArea }
  /** A crater base on the Moon: found it (node city:<crater>) or its infrastructure (infra:<crater>). */
  | { kind: 'crater'; id: CraterId; step: 'open' | 'infra' }
  /** A part of a gate (node part:<id>, M2). */
  | { kind: 'part'; id: string }
  /** A capability circuit in a place (M3): its weight more pay there, at a robot's price. */
  | { kind: 'capCircuit'; area: AreaId; cap: CapId };

/** Pay multiplier of an area's walks (its richest district). */
function areaPayMul(area: AreaId): number {
  return area === 'villa' ? DISTRICTS.cuadra.payMul : (DISTRICTS[area as keyof typeof DISTRICTS]?.payMul ?? 1);
}

/** Mean incremental $/minute over ten minutes. Both paths keep making free units.
 * Integrate separately between milestones so even a two-second head start is
 * only paid for two seconds. Between jumps, sample whole units every 30 seconds. */
export function airPurchaseGain(empire: EmpireState, id: UnitId, n: number, limit: number, mul: number): number {
  if (limit <= 0 || n <= 0) return 0;
  const horizon = 600;
  const count = (key: UnitId, buy: boolean) => empire.units[key].count + (buy && id === key ? n : 0);
  const cuts = [0, horizon];
  const path = (buy: boolean) => UNITS.filter(u => !u.makes).map(u => {
    const initial = count(u.id, buy);
    let rate = 0;
    for (const producer of UNITS) {
      if (producer.makes?.unit !== u.id) continue;
      const owned = Math.floor(count(producer.id, buy));
      rate += owned * milestoneMul(owned) * producer.makes.perSec;
    }
    if (rate > 0) for (const milestone of MILESTONES) {
      const t = (milestone - initial) / rate;
      if (t > 0 && t < horizon) cuts.push(t);
    }
    return { initial, rate, price: u.walksPerSec * u.payPerWalk * mul * 60 };
  });
  const wait = path(false);
  const buy = path(true);
  const output = (lines: typeof wait, t: number) => {
    let revenue = 0;
    for (const line of lines) {
      const units = Math.floor(line.initial + line.rate * t);
      revenue += units * milestoneMul(units) * line.price;
    }
    return Math.min(limit, revenue);
  };
  if (output(wait, 0) >= limit) return 0;
  cuts.sort((a, b) => a - b);
  let gain = 0;
  for (let k = 1; k < cuts.length; k++) {
    const a = cuts[k - 1]!;
    const span = cuts[k]! - a;
    const samples = Math.ceil(span / 30);
    for (let i = 0; i < samples; i++) {
      const t = a + span * (i + 0.5) / samples;
      const baseline = output(wait, t);
      if (baseline >= limit) return gain;
      gain += (output(buy, t) - baseline) * (span / horizon / samples);
    }
  }
  return gain;
}

/** A delivery is one dog. handWorth already divides the unserved pack floor
 * by capacity. A local success doubles this floor, never the entire pack. */
export function forecastHandRate(sim: SimWorld, area: AreaId, dogsPerMinute: number, basePay: number, localShare = 0): number {
  const floor = sim.local.handWorth(area);
  const plain = Math.max(basePay, floor);
  const local = Math.max(basePay, 2 * floor);
  return dogsPerMinute * (plain + (local - plain) * localShare);
}

/** Short money for the purchase log ($1.2M, $3.4e21). */
function fmtMoney(n: number): string {
  if (n < 1e4) return String(Math.round(n));
  if (n < 1e6) return `${(n / 1e3).toFixed(1)}k`;
  if (n < 1e9) return `${(n / 1e6).toFixed(1)}M`;
  return n.toExponential(2);
}

export function runBot(sim: SimWorld, seconds: number, log?: (line: string) => void, opts: BotOptions = {}): BotReport {
  const dt = TUNING.sim.dt;
  const b = sim.business;
  const profile: BotProfile = opts.profile ?? 'default';
  const interfaceOnly = profile === 'interface';
  const human = profile === 'human' || interfaceOnly;
  applyProbe(sim, profile);
  let trips = 0;
  const travels: BotReport['travels'] = [];
  let tripWhy = 'walk';
  let lastTripAt = -Infinity;
  let handRecorded = 0;
  const onSite: Partial<Record<AreaId, number>> = {};
  let onFoot = 0;
  let motionMinutes = 0;
  let savingMinutes = 0;
  let waitingForCash = false;
  let openingMotionMinutes = 0;
  const opening = (): boolean => sim.local.pioneering(sim.area) || (sim.area === 'luna' && cratersNeedingInfra(sim).length > 0);
  const hiresByArea: Partial<Record<AreaId, number>> = {};
  const goals: BotReport['goals'] = {};
  /** Note when each pioneer goal got its first point and when it was done. */
  const trackGoals = () => {
    for (const a of [...RULE_AREAS, ...CRATER_IDS]) {
      const st = b.local[a];
      if (!st || (st.goal <= 0 && !st.cap)) continue;
      const g = (goals[a] ??= { first: null, done: null });
      g.first ??= sim.time / 60;
      if (st.cap) g.done ??= sim.time / 60;
    }
  };
  const m: Milestones = {
    firstUpgrade: null,
    firstCapacity: null,
    stageAt: STAGES.map((_, i) => (i === 0 ? 0 : null)),
    firstHire: null,
    firstAutoIncome: null,
    objectivesDone: 0,
    objectiveAt: [],
  };
  const perMinute: number[] = [];
  const empirePerMinute: number[] = [];
  const walksPerMinute: number[] = [];
  const payPerWalk: number[] = [];
  let path: Vec[] = [];
  let goal: Vec | null = null;
  let replan = 0;
  let shop = 0;
  let patrol = 0;
  let lastEarned = 0;
  let lastEarnT = 0;
  let drought = 0;
  let lastBuy: number | null = null;
  let noBuy = 0;
  let worstPayback = 0;
  let purchases = 0;
  const purchasesPerHour: number[] = [];
  const noBuyPerHour: number[] = [];
  let minuteWalks = 0;
  let minuteEarned = 0;
  let fastFrom: number | null = null;
  let retiredAt: number | null = null;
  let bonesAtRetire = 0;

  let marteAt: number | null = null;

  const plazaPoints = (): Vec[] => {
    const rect = sim.location.areas.find((a) => a.id === sim.area)!.rect;
    const p = sim.location.plazas.find((r) => r.x >= rect.x && r.x < rect.x + rect.w && r.y >= rect.y && r.y < rect.y + rect.h);
    // No plaza here (some places beyond Buenos Aires): pace around the start point.
    if (!p) {
      const a = sim.location.areas.find((x) => x.id === sim.area)!;
      return [
        { x: a.spawn.x * TILE, y: a.spawn.y * TILE },
        { x: (a.spawn.x + 6) * TILE, y: a.spawn.y * TILE },
      ];
    }
    return [
      { x: (p.x + 2) * TILE, y: (p.y + Math.min(3.5, p.h / 2)) * TILE },
      { x: (p.x + Math.min(14, p.w - 2)) * TILE, y: (p.y + Math.min(3.5, p.h / 2)) * TILE },
    ];
  };

  const served = () => new Set(sim.employees.flatMap((e) => [...e.eligible]));


  /** The goal is an available client's door (Uruguay: stand there for the mate). */
  let goalDoor = false;
  const chooseGoal = (): Vec => {
    goalDoor = false;
    const w = sim.walker.pos;
    const near = (pts: Vec[]) => pts.reduce((a, p) => (Math.hypot(p.x - w.x, p.y - w.y) < Math.hypot(a.x - w.x, a.y - w.y) ? p : a));
    // Mars before its Cúpula: get to a dome door when the storm is coming and sit it out there
    // (the dogs with you count triple for its goal; caught in the open they go home unpaid).
    if (sim.area === 'marte' && !sim.local.infra('marte')) {
      const g = ruleGoal(sim);
      if (g.kind === 'shelter' && g.phase !== 'calm' && g.doors.length > 0) return near(g.doors);
    }
    const homes = sim.dogs.filter((d) => d.done).map((d) => sim.clientOf(d)!.door);
    if (homes.length) return near(homes);
    if (sim.clientDogs() < b.capacity) {
      const taken = served();
      const area = sim.area;
      // Best pay for the trip: premium doors are worth a detour.
      let pick: Vec | null = null;
      let score = 0;
      for (const c of sim.clients) {
        if (c.area !== area || c.status !== 'available') continue;
        const crater = isCrater(c.district) && sim.local.craterPioneering(c.district);
        if (!crater && taken.has(c.id)) continue;
        const pioneer = crater ? 20 : 1;
        const sc = ((ECONOMY.tierPay[c.tier] ?? 1) * pioneer) / (Math.hypot(c.door.x - w.x, c.door.y - w.y) + 120);
        if (sc > score) {
          score = sc;
          pick = c.door;
        }
      }
      if (pick) {
        goalDoor = true;
        return pick;
      }
    }
    // Dogs still walking: pace through the plaza (it counts extra).
    const pts = plazaPoints();
    const p = pts[patrol % pts.length]!;
    if (Math.hypot(p.x - w.x, p.y - w.y) < 10) patrol++;
    return pts[patrol % pts.length]!;
  };

  /** Each block's area, district and the doors on the circuit around it (static). */
  let blockInfo: { block: BlockDef; area: AreaId; district: keyof typeof DISTRICTS; doors: number[] }[] | null = null;
  const blocks = () =>
    (blockInfo ??= sim.location.blocks.map((block) => {
      const centre = { x: (block.x + block.w / 2) * TILE, y: (block.y + block.h) * TILE };
      const d = districtAt(sim.location, centre);
      return { block, area: DISTRICTS[d].area, district: d, doors: [...sim.clientsOnRoute(blockLoop(block))] };
    }));

  /** Open blocks in an area, by clients nobody serves yet (best first; only blocks with some). */
  const blockRank = (area: AreaId): { block: BlockDef; score: number; doors: number; throttle: number }[] => {
    const taken = served();
    const out: { block: BlockDef; score: number; doors: number; throttle: number }[] = [];
    for (const info of blocks()) {
      if (info.area !== area || !districtOpen(b, info.district)) continue;
      // Automation before the place's (or crater base's) infrastructure earns a tenth.
      const d = info.district;
      const throttle = (isCrater(d) ? sim.local.craterInfra(d) : sim.local.infra(area)) ? 1 : LOCAL.preInfraAutoMul;
      let s = 0;
      let n = 0;
      for (const id of info.doors) {
        const c = sim.clients[id - 1]!;
        if (taken.has(id) || c.status === 'locked') continue;
        s += 1 + c.tier * 2;
        n++;
      }
      if (s > 0) out.push({ block: info.block, score: s * throttle * (isCrater(d) ? DISTRICTS[d].payMul / DISTRICTS.luna.payMul : 1), doors: n, throttle });
    }
    return out.sort((x, y) => y.score - x.score);
  };
  /** The open block in an area with the most clients nobody serves yet. */
  const bestBlock = (area: AreaId): BlockDef | null => blockRank(area)[0]?.block ?? null;

  // --- what each walker earns (measured from the deliveries) -------------------
  const acc = new Map<number, { earned: number; walks: number }>();
  const rate = new Map<number, { earned: number; walks: number }>();
  const hiredAt = new Map<number, number>();
  let policyHires = 0;
  let serieAAt: number | null = null;
  const deskCount = { pedidosDone: 0, pedidosExpired: 0, afar: 0, here: 0 };
  const RATE_WINDOW = 30;
  let rateT = 0;
  // The player's deliveries are dogs per minute. Track successful local bonuses separately.
  const localDeliveries = new Map<AreaId, { total: number; bonus: number }>();
  let playerWalks = 0;
  let playerWalksPerMin = 0;
  const scanEvents = () => {
    for (const ev of sim.events) {
      if (ev.type === 'capability') trackGoals();
      if (ev.type === 'bulkHire' && ev.policy) policyHires += ev.n;
      if (ev.type === 'pedido') ev.state === 'done' ? deskCount.pedidosDone++ : deskCount.pedidosExpired++;
      if (ev.type === 'oportunidad') ev.how === 'here' ? deskCount.here++ : deskCount.afar++;
      if (ev.type === 'part' && ev.part === 'robots:serieA') serieAAt = sim.time / 60;
      if (ev.type !== 'deliver') continue;
      if (ev.employee === null) {
        playerWalks++;
        const area = sim.clients[ev.client - 1]?.area;
        if (area) {
          const history = localDeliveries.get(area) ?? { total: 0, bonus: 0 };
          history.total++;
          if (ev.didLocal) history.bonus++;
          localDeliveries.set(area, history);
        }
        continue;
      }
      const a = acc.get(ev.employee) ?? { earned: 0, walks: 0 };
      a.earned += ev.amount + ev.tip;
      a.walks++;
      acc.set(ev.employee, a);
    }
    sim.events.length = 0;
    if (sim.time - rateT < RATE_WINDOW) return;
    const span = (sim.time - rateT) / 60;
    rateT = sim.time;
    playerWalksPerMin = playerWalksPerMin ? (playerWalksPerMin + playerWalks / span) / 2 : playerWalks / span;
    playerWalks = 0;
    for (const e of sim.employees) {
      const a = acc.get(e.id) ?? { earned: 0, walks: 0 };
      // Only once they're past the first lap.
      if (sim.time - (hiredAt.get(e.id) ?? 0) < 45) continue;
      const now = { earned: a.earned / span, walks: a.walks / span };
      const old = rate.get(e.id);
      rate.set(e.id, old ? { earned: (old.earned + now.earned) / 2, walks: (old.walks + now.walks) / 2 } : now);
    }
    acc.clear();
    areaPayCache.clear();
  };
  /** Average walks per minute of a routed walker (robots or people). */
  const walksPerMin = (robot: boolean): number => {
    let sum = 0;
    let n = 0;
    for (const e of sim.employees) {
      const r = rate.get(e.id);
      if (!r || !e.route || e.robot !== robot) continue;
      sum += r.walks;
      n++;
    }
    if (n > 0) return sum / n;
    return robot ? walksPerMin(false) * 1.8 || 50 : 30;
  };
  /** Income a minute of the robots (what Galpón / Fábrica / Cohete scale). */
  const robotIncome = (): number => {
    let s = 0;
    for (const e of sim.employees) if (e.robot) s += rate.get(e.id)?.earned ?? 0;
    return s;
  };
  /** Average pay of a walk (robot bonus aside) in an area, over the clients that take walks. */
  const areaPayCache = new Map<AreaId, number>();
  const areaPay = (area: AreaId): number => {
    const hit = areaPayCache.get(area);
    if (hit !== undefined) return hit;
    let sum = 0;
    let n = 0;
    const tier = maxTier(b);
    for (const c of sim.clients) {
      if (c.area !== area || !districtOpen(b, c.district) || c.tier > tier) continue;
      sum += walkPay(b, BREEDS[c.breed].payMul, c.tier, c.district, c.breed) * growthMul(c, b.stage);
      n++;
    }
    const v = n ? (sum / n) * 1.1 : 0;
    areaPayCache.set(area, v);
    return v;
  };

  const income = () => Math.max(30, incomePerMinute(b, sim.time));
  /** Use booked dollars throughout, including when a free milestone just crossed. */
  const empireIncome = () => recentIncome(sim).sky;
  const mapIncome = () => {
    const { ground, hand } = recentIncome(sim);
    return Math.max(30, ground + hand);
  };
  const unitGain = (id: UnitId, n: number) => airPurchaseGain(b.empire, id, n, sim.airLimit(), legacyMul(b.legacy));

  /** A new walker in an area from Nordelta on: measured pace × that area's pay (× the robot bonus). */
  const lateHireGain = (area: AreaId): number => {
    const robot = b.stage >= STAGE.robots;
    // With LA LÍNEA the hire takes the best free standard circuit (sim/circuits.ts); before it, a block loop.
    let doors = 0;
    let throttle = 1;
    if (sim.standardCircuitsOn()) {
      const c = rankCircuits(sim, area)[0];
      if (!c || c.score <= 0) return 0;
      doors = c.doors;
      throttle = sim.local.infra(area) ? 1 : LOCAL.preInfraAutoMul;
    } else {
      const rank = blockRank(area)[0];
      if (!rank) return 0;
      doors = rank.doors;
      throttle = rank.throttle;
    }
    const supply = Math.min(1, doors / 4);
    // M3: the capability circuits a place can still add (bought right after its robots, for a robot's price)
    // raise what each of them earns; without them a new country looked 2.7x worse than its neighbour and stayed empty.
    const now = circuitMul(b, area);
    let more = now;
    // M5a: a circuit with a rule is worth what its rule would add there (sim/caps/ placeGain).
    for (const cap of sim.capCircuitsOffered(area)) more += sim.caps.placeGain(cap, area) ?? 0;
    return walksPerMin(robot) * areaPay(area) * (more / now) * (robot ? robotPayMul(b) : 1) * supply * throttle;
  };

  /** Late-game upgrades: what they scale, measured. */
  const lateUpGain = (id: UpgradeId): number | null => {
    const l = lvl(b, id);
    switch (id) {
      case 'galpon':
        // Modelo nuevo: x2 robot pay per level.
        return robotIncome();
      case 'cohete':
        return robotIncome() * (EFFECT.rockets(l + 1) / EFFECT.rockets(l) - 1);
      case 'fabrica':
        // One more dog per robot: worth a share of what the robots carry (less when clients run short).
        return (robotIncome() / employeeCapacity(b, true)) * 0.6;
      case 'clonacion':
        return mapIncome() * (EFFECT.clones(l + 1) / EFFECT.clones(l) - 1);
      case 'propulsores':
        // Goal points x2 (M3): worth the pioneer goals still ahead (crater bases, Mars), each a trip shortened.
        return noPioneer() ? income() * 0.02 : income() * 0.1;
      default:
        // Clonar razas, Firulaisear, Combustible, Escotilla: the slice of the map they multiply.
        return sliceGainPerMin(sim, id);
    }
  };

  const pioneerRate = (a: AreaId): number => {
    const history = localDeliveries.get(a);
    return forecastHandRate(sim, a, playerWalksPerMin, areaPay(a), history ? history.bonus / history.total : 0);
  };
  const pioneerGain = (a: AreaId): number => Math.max(0, pioneerRate(a) - recentIncome(sim).hand);
  /** Nobody is pioneering yet (a new place would be the only one). */
  const noPioneer = (): boolean => areasNeedingInfra(sim).every((a) => a === 'marte') && cratersNeedingInfra(sim).length === 0;
  /** Prefer the best new connection. A line already served by another origin adds nothing. */
  const nextPioneerRate = (area: AreaId): number => {
    let best = 0;
    for (const next of PLACE_CHAIN) {
      const origins = originsFor(next);
      if (next === 'palermo' || sim.areaOpen(next) || b.stage < DISTRICTS[next].stage || !origins.includes(area)) continue;
      if (!origins.some(origin => sim.infraBought(origin))) best = Math.max(best, pioneerRate(next));
    }
    return best;
  };

  /** Estimated gain per minute of an option. */
  const gainOf = (o: Option): number => {
    if (o.kind === 'up') {
      if (o.id === 'domo') return Math.max(1, mapIncome() * 0.2);
      if (b.stage >= STAGE.robots) {
        const g = lateUpGain(o.id);
        if (g !== null) return g;
      }
      return estimateGainPerMin(sim, o.id) || mapIncome() * 0.01;
    }
    if (o.kind === 'stage') return income();
    // A part of a gate: a third of the gate's gain (the gate is three payments).
    if (o.kind === 'part') return income() / 3;
    // A device earns nothing by itself: the bot is told to buy it (docs/core/07-proposal.md §4.4).
    // (After the era's gate when both are on offer: the gate opens the next place, the device only saves trips.)
    if (o.kind === 'device') return sim.canAdvance() === 'ok' || sim.canAdvance() === 'money' ? income() * 0.3 : income();
    if (o.kind === 'unit') return unitGain(o.id, o.n);
    if (o.kind === 'capCircuit') {
      // What its rule would add to what the place earns now (M5a; a flat one: its weight).
      const w = sim.caps.placeGain(o.cap, o.area) ?? 0;
      return sim.local.groundIncome(o.area) * w;
    }
    if (o.kind === 'city') {
      // M3: a place is worth its ceiling: what it will earn staffed (its planned share of the
      // ground), and while you open it, what your hands earn there.
      const ceil = hasRule(o.id) ? sim.local.plannedCeiling(o.id) : mapIncome() * 0.5;
      return Math.max(ceil * 0.5, mapIncome() * 0.1) + (hasRule(o.id) && noPioneer() ? pioneerGain(o.id) : 0);
    }
    if (o.kind === 'infra') {
      // Its robots stop being throttled: the place's ceiling (M3), and it lets the next place open.
      let here = 0;
      for (const e of sim.employees) if (e.area === o.area) here += rate.get(e.id)?.earned ?? 0;
      const d = INFRA[o.area];
      const next = nextPioneerRate(o.area) * 0.3;
      const ceil = Math.max(sim.local.placeCeiling(o.area), mapIncome() * 0.1);
      return here * (d.autoBonus / LOCAL.preInfraAutoMul - 1) + ceil * 0.9 + next + inherited(`infra:${o.area}`);
    }
    if (o.kind === 'crater') {
      const d = CRATERS[o.id];
      if (o.step === 'open') return Math.max(sim.local.groundIncome('luna') * 0.25, mapIncome() * 0.1) + (noPioneer() ? pioneerGain('luna') : 0);
      // Its robots stop being throttled, the Moon pays x moonMul (M3: its own walks), two more circuits there, and the next base.
      const nextBase = CRATER_IDS[CRATER_IDS.indexOf(o.id) + 1] ? pioneerRate('luna') * 0.3 : 0;
      return sim.local.groundIncome('luna') * (d.moonMul - 1) + d.slots * lateHireGain('luna') + nextBase + mapIncome() * 0.05;
    }
    if (b.stage >= STAGE.nordelta) return Math.max(lateHireGain(o.area), serieABoost(o.area));
    const routed = sim.employees.filter((e) => e.route).length;
    const auto = recentIncome(sim).ground;
    if (!bestBlock(o.area)) return 0;
    // A place without its infrastructure: employees there earn LOCAL.preInfraAutoMul.
    const throttle = sim.local.infra(o.area) ? 1 : LOCAL.preInfraAutoMul;
    return (routed > 0 ? Math.max(auto / routed, mapIncome() * 0.25) : mapIncome() * 0.6) * throttle;
  };

  /**
   * The Serie A card (M4) waits for five Cubiertos: while it is all the Robots
   * gate lacks, a robot that makes an inaugurated place Cubierto inherits a
   * share of the gate's gain.
   */
  const serieABoost = (area: AreaId): number => {
    if (!sim.gateMissing().includes('part:robots:serieA') || sim.missing('part:robots:serieA').length > 0) return 0;
    if (cubiertos(sim) >= SERIE_A_CUBIERTOS || !sim.infraBought(area) || isCubierto(sim, area)) return 0;
    return income() / 6;
  };

  /**
   * A locked gate is not an option: the nodes it is missing inherit its gain
   * (an infrastructure it asks for, or one a missing part asks for: a third).
   */
  const inherited = (id: string): number => {
    const miss = sim.gateMissing();
    if (miss.includes(id)) return income();
    for (const p of miss) if (p.startsWith('part:') && sim.missing(p).includes(id)) return income() / 3;
    return 0;
  };

  const costOf = (o: Option): number =>
    o.kind === 'part'
      ? sim.partPrice(o.id)
      : o.kind === 'up'
      ? sim.purchasePrice(o.id)
      : o.kind === 'hire'
        ? sim.hireCost(o.area)
        : o.kind === 'device'
        ? sim.devicePrice(o.id)
        : o.kind === 'unit'
          ? unitCost(o.id, b.empire.units[o.id].bought, o.n)
          : o.kind === 'city'
            ? placeCost(o.id)
            : o.kind === 'infra'
              ? infraPrice(o.area)
              : o.kind === 'capCircuit'
              ? sim.hireCost(o.area)
              : o.kind === 'crater'
                ? o.step === 'open'
                  ? craterCost(o.id)
                  : craterInfraCost(o.id)
                : sim.nextStageCost()!;

  const options = (): Option[] => {
    const out: Option[] = [];
    for (const id of sim.unitsOpen()) {
      if (sim.canBuyUnit(id) === 'locked') continue;
      out.push({ kind: 'unit', id, n: 1 });
      if (interfaceOnly) {
        out.push({ kind: 'unit', id, n: 10 });
        const max = sim.unitPrice(id, 'max').n;
        if (max > 1 && max !== 10) out.push({ kind: 'unit', id, n: max });
        continue;
      }
      // Up to the next milestone in one go, when it's near.
      const c = Math.floor(b.empire.units[id].count);
      const m = nextMilestone(c);
      if (m !== null && m - c > 1 && m - c <= Math.max(5, c * 0.5)) out.push({ kind: 'unit', id, n: m - c });
    }
    // Stable tie-break order. The simulation checks stage gates and available lines.
    for (const a of PLACE_CHAIN) {
      const r = sim.canBuyPlace(a);
      if (r === 'ok' || r === 'money') out.push({ kind: 'city', id: a });
    }
    for (const area of areasNeedingInfra(sim)) {
      const r = sim.canBuyInfra(area);
      if (r === 'ok' || r === 'money') out.push({ kind: 'infra', area });
    }
    for (const id of CRATER_IDS) {
      const r = sim.canBuyCrater(id);
      if (r === 'ok' || r === 'money') out.push({ kind: 'crater', id, step: 'open' });
      const i = sim.canBuyCraterInfra(id);
      if (i === 'ok' || i === 'money') out.push({ kind: 'crater', id, step: 'infra' });
    }
    // Fast-forwarding: the map is frozen, its upgrades and hires earn nothing
    // (places and infrastructure still multiply every walk: bought above).
    // The parts of a gate (M2), once their place is inaugurated.
    for (const id of PART_IDS) {
      const r = sim.canBuyPart(id);
      if (r === 'ok' || r === 'money') out.push({ kind: 'part', id });
    }
    // A gate that is missing a place or a part is not an option (nor saved for).
    const gateOpen = sim.nextStageCost() !== null && sim.canAdvance() !== 'locked';
    if (fastFrom !== null) {
      if (gateOpen) out.push({ kind: 'stage' });
      return out;
    }
    for (const u of UPGRADES) {
      if (u.id === 'marte') continue;
      const r = sim.canBuy(u.id);
      if (r === 'ok' || r === 'money') out.push({ kind: 'up', id: u.id });
    }
    for (const area of sim.openAreas()) {
      // farm: the place before the newest one stays unstaffed (its hands are the test).
      if (profile === 'farm' && area === farmPlace()) continue;
      // Pioneer by hand first (M3): with flat robot prices a robot is cheap, and robots in a place whose
      // goal is pending take the dogs the goal needs (seen: Microcentro stuck at 58/80 for 80 minutes).
      if (!sim.local.goalDone(area)) continue;
      for (const cap of sim.capCircuitsOffered(area)) {
        const r = sim.canBuyCapCircuit(area, cap);
        if (r === 'ok' || r === 'money') out.push({ kind: 'capCircuit', area, cap });
      }
      const r = sim.canHire(area);
      if (r === 'ok' || r === 'money') out.push({ kind: 'hire', area });
      // A hire that needs the bot there first (no celu yet, or the place isn't inaugurated).
      else if (r === 'locked' && canGoHire(area)) out.push({ kind: 'hire', area, go: true });
    }
    for (const id of DEVICES_BUILT) {
      const r = sim.canBuyDevice(id);
      if (r === 'ok' || r === 'money') out.push({ kind: 'device', id });
    }
    if (gateOpen) out.push({ kind: 'stage' });
    return out;
  };

  /** A hire locked only because the bot isn't there, which this profile may go and make. */
  const canGoHire = (area: AreaId): boolean => {
    const lock = sim.hireLock(area);
    if (lock !== 'away' && lock !== 'infra') return false;
    if (sim.employeesIn(area).length >= sim.slotsIn(area)) return false;
    if (profile === 'squat' || profile === 'villa') return false;
    // afar never goes back; a person waits for the celu instead of commuting to hire in a place already running.
    if ((profile === 'afar' || human) && sim.infraBought(area)) return false;
    return pending === null;
  };

  const bought = (cost: number, payback: number | null, what = '', node = '') => {
    purchases++;
    opts.onBuy?.({ node, label: what, t: sim.time, cost, income: incomePerMinute(b, sim.time), moving: motionMinutes, saving: savingMinutes });
    log?.(`${(sim.time / 60).toFixed(1).padStart(6)}m  ${what.padEnd(16)} $${fmtMoney(cost)}  inc ${fmtMoney(incomePerMinute(b, sim.time))}/min  payback ${payback === null ? '-' : payback.toFixed(1)}`);
    const hour = Math.floor(sim.time / 3600);
    while (purchasesPerHour.length <= hour) purchasesPerHour.push(0);
    while (noBuyPerHour.length <= hour) noBuyPerHour.push(0);
    purchasesPerHour[hour]!++;
    if (lastBuy !== null) {
      noBuy = Math.max(noBuy, sim.time - lastBuy);
      noBuyPerHour[hour] = Math.max(noBuyPerHour[hour]!, sim.time - lastBuy);
    }
    lastBuy = sim.time;
    m.firstUpgrade ??= sim.time;
    if (payback !== null && cost > 200) worstPayback = Math.max(worstPayback, payback);
  };

  /**
   * Hire in an area. After LA LÍNEA the sim gives the hire its standard circuit
   * (sim.hire and nothing else). Before it the walker gets the best block loop,
   * which a person records by hand: the human profile walks it.
   */
  const hireIn = (area: AreaId, cost: number): boolean => {
    const ranked = blockRank(area);
    if (ranked.length === 0 || sim.hire(area) !== 'ok') return false;
    bought(cost, null, `hire ${area}`, 'hire');
    const e = sim.employees[sim.employees.length - 1]!;
    hiredAt.set(e.id, sim.time);
    hiresByArea[area] = (hiresByArea[area] ?? 0) + 1;
    m.firstHire ??= sim.time;
    // After LA LÍNEA a hire with no free circuit waits for one (the sim gives it when one frees up).
    if (e.route || sim.standardCircuitsOn()) return true;
    handRecorded++;
    if (human) {
      // Walk the loop and record it (the first one that validates; assigned outright if the walk fails).
      const loop = ranked.slice(0, 6).map((r) => blockLoop(r.block)).find((l) => sim.clientsOnRoute(l).size > 0);
      if (loop) records.push({ employee: e.id, area, points: loop, i: -1, started: false, until: sim.time + 90 });
      return true;
    }
    for (const r of ranked.slice(0, 6)) if (sim.assignRoute(e.id, blockLoop(r.block)).ok) break;
    return true;
  };

  // --- travel and recording (the human profile pays for both) --------------------
  /** A trip under way (human: walking to the stop, then the ride), and what to do on arrival. */
  let pending: { to: AreaId; rideFrom: number | null; then?: () => void; why: string } | null = null;
  /** Loops to walk and record (human profile, before LA LÍNEA). */
  const records: { employee: number; area: AreaId; points: Vec[]; i: number; started: boolean; until: number }[] = [];
  const travel = (to: AreaId, replanNow = true): boolean => {
    const from = sim.area;
    if (!sim.travel(to)) return false;
    trips++;
    lastTripAt = sim.time;
    travels.push({ minute: Math.round(sim.time / 6) / 10, from, to, why: tripWhy });
    if (replanNow) {
      path = [];
      replan = 0;
    }
    return true;
  };
  /** Go to a place: at once (default), or by the stop and a ride (human). */
  const go = (to: AreaId, then?: () => void): boolean => {
    if (to === sim.area) {
      then?.();
      return true;
    }
    if (!sim.destinations().includes(to)) return false;
    if (!human) {
      if (!travel(to)) return false;
      then?.();
      return true;
    }
    if (pending) return false;
    pending = { to, rideFrom: null, then, why: tripWhy };
    return true;
  };
  /** A hire where the bot has to be: go there, then hire (if still affordable). */
  const goHire = (area: AreaId): boolean => {
    tripWhy = 'hire';
    const ok = go(area, () => {
      if (sim.canHire(area) === 'ok') hireIn(area, sim.hireCost(area));
    });
    tripWhy = 'walk';
    return ok;
  };
  /** The human profile's walking target while travelling or recording (null: nothing to do; 'still': stand). */
  const errand = (): Vec | 'still' | null => {
    if (pending) {
      const p = pending;
      if (p.rideFrom === null && (sim.atStop() || sim.hasDevice('celu'))) p.rideFrom = sim.time;
      if (p.rideFrom === null) {
        const a = sim.location.areas.find((x) => x.id === sim.area)!;
        return { x: a.stop.x * TILE, y: a.stop.y * TILE };
      }
      if (sim.time - p.rideFrom < HUMAN_TRIP_SECONDS) return 'still';
      pending = null;
      tripWhy = p.why;
      const ok = travel(p.to);
      tripWhy = 'walk';
      if (ok) p.then?.();
      return null;
    }
    const r = records[0];
    if (!r) return null;
    const e = sim.employees.find((x) => x.id === r.employee);
    if (!e || e.route || sim.area !== r.area || sim.time > r.until) {
      // Gone, already routed, away, or taking too long: give it the loop outright.
      if (e && !e.route) sim.assignRoute(e.id, r.points);
      records.shift();
      if (sim.recording) sim.cancelRecording();
      return null;
    }
    const w = sim.walker.pos;
    if (!r.started) {
      const p0 = r.points[0]!;
      if (Math.hypot(p0.x - w.x, p0.y - w.y) > 5) return p0;
      if (!sim.startRecording(e.id)) {
        sim.assignRoute(e.id, r.points);
        records.shift();
        return null;
      }
      r.started = true;
      r.i = 1;
    }
    if (!sim.recording) {
      // Closed by itself (or failed): fall back to the loop if it didn't take.
      if (!e.route) sim.assignRoute(e.id, r.points);
      records.shift();
      return null;
    }
    const t = r.points[Math.min(r.i, r.points.length - 1)]!;
    if (Math.hypot(t.x - w.x, t.y - w.y) < 5) {
      if (r.i >= r.points.length - 1) {
        sim.finishRecording();
        if (!e.route) sim.assignRoute(e.id, r.points);
        records.shift();
        return null;
      }
      r.i++;
    }
    return r.points[Math.min(r.i, r.points.length - 1)]!;
  };

  /** Pick and make one purchase; returns whether something was bought. */
  const shopping = (): boolean => {
    waitingForCash = false;
    if (marteAt !== null && !opts.pastMarte) return false;
    // The trip to Mars is the finish line: bought the moment it's affordable.
    if (sim.canBuy('marte') === 'ok') {
      const cost = sim.purchasePrice('marte');
      sim.buy('marte');
      bought(cost, null, 'MARTE', 'up:marte');
      marteAt = sim.time;
      return true;
    }
    let best: Option | null = null;
    let bestScore = 0;
    const late = b.stage >= STAGE.nordelta;
    const inc = income();
    for (const o of options()) {
      const g = gainOf(o);
      const c = costOf(o);
      if (g <= 0) continue;
      // Late game: by gain per cost, but a slightly better deal that takes much
      // longer to save for loses to one that's ready sooner (wait + payback).
      const score = late ? 1 / (Math.max(0, c - b.money) / inc + c / g) : g / c;
      if (score > bestScore) {
        bestScore = score;
        best = o;
      }
    }
    if (!best) return false;
    let cost = costOf(best);
    // El ahorro (M4): what the bot saves for is kept from the Coordinador's policies.
    const saving = b.money < cost && best.kind !== 'hire' && best.kind !== 'capCircuit';
    sim.reserve = !saving ? 0 : interfaceOnly ? (best.kind === 'stage' ? 'gate' : 0) : cost;
    if (b.money < cost) {
      // Saving up for it, but small things that pay back fast are bought on the way.
      let impulse: Option | null = null;
      let impulseScore = 0;
      for (const o of options()) {
        const c = costOf(o);
        // Cities and infrastructure count too: their payoff is the whole map's pay, often missed while saving for a gate.
        if (o.kind === 'hire' || o.kind === 'stage' || c > b.money || c > cost * 0.15) continue;
        const sc = gainOf(o) / c;
        // Late game: small change, but only for something that pays back (not a 1000-minute balloon).
        if (b.stage >= STAGE.nordelta && sc < bestScore * 0.2) continue;
        // Cheap next to what we're saving for: a person would just buy it.
        if ((c <= cost * 0.25 || c / Math.max(1, gainOf(o)) <= 2.5) && sc > impulseScore) {
          impulseScore = sc;
          impulse = o;
        }
      }
      if (!impulse) {
        waitingForCash = true;
        return false;
      }
      best = impulse;
      cost = costOf(best);
    }
    if (best.kind === 'up') {
      const payback = cost / Math.max(1, gainOf(best));
      if (sim.buy(best.id) === 'ok') {
        bought(cost, payback, `${best.id} ${b.upgrades[best.id]}`, `up:${best.id}`);
        if (best.id === 'correas') m.firstCapacity ??= sim.time;
        return true;
      }
    } else if (best.kind === 'unit') {
      const payback = cost / Math.max(1e-9, gainOf(best));
      if (sim.buyUnit(best.id, best.n) === 'ok') {
        bought(cost, unitDef(best.id).makes ? null : payback, `${best.id} +${best.n} =${Math.floor(b.empire.units[best.id].count)}`, `unit:${best.id}`);
        return true;
      }
    } else if (best.kind === 'part') {
      if (sim.buyPart(best.id) === 'ok') {
        bought(cost, null, `part ${best.id}`, `part:${best.id}`);
        return true;
      }
    } else if (best.kind === 'device') {
      if (sim.buyDevice(best.id) === 'ok') {
        bought(cost, null, `device ${best.id}`, `dev:${best.id}`);
        return true;
      }
    } else if (best.kind === 'stage') {
      if (sim.advance() === 'ok') {
        bought(cost, null, `STAGE ${b.stage + 1}`, `stage:${STAGES[b.stage]!.id}`);
        m.stageAt[b.stage] = sim.time;
        // A new neighbourhood pays ten times more: move there.
        // (as before M1: the current path is kept until the next replan.)
        if (b.stage === STAGE.palermo) {
          tripWhy = 'gate';
          if (human) go('palermo');
          else travel('palermo', false);
          tripWhy = 'walk';
        }
        areaPayCache.clear();
        return true;
      }
    } else if (best.kind === 'city') {
      if (sim.buyPlace(best.id) === 'ok') {
        bought(cost, null, `city ${best.id}`, `city:${best.id}`);
        nextTravel = 0;
        return true;
      }
    } else if (best.kind === 'crater') {
      const ok = best.step === 'open' ? sim.buyCrater(best.id) : sim.buyCraterInfra(best.id);
      if (ok === 'ok') {
        bought(cost, null, `${best.step === 'open' ? 'crater' : 'infra'} ${best.id}`, `${best.step === 'open' ? 'city' : 'infra'}:${best.id}`);
        nextTravel = 0;
        areaPayCache.clear();
        return true;
      }
    } else if (best.kind === 'infra') {
      if (sim.buyInfra(best.area) === 'ok') {
        bought(cost, null, `infra ${best.area}`, `infra:${best.area}`);
        nextTravel = 0;
        areaPayCache.clear();
        return true;
      }
    } else if (best.kind === 'capCircuit') {
      if (sim.buyCapCircuit(best.area, best.cap) === 'ok') {
        bought(cost, null, `circuit ${best.cap} ${best.area}`, 'capCircuit');
        return true;
      }
    } else if (best.kind === 'hire') {
      if (best.go) return goHire(best.area);
      return hireIn(best.area, cost);
    }
    return false;
  };

  /**
   * Where the player walks (from Empleados on, once there is more than one
   * place): a place still without its infrastructure when pioneer pay (each
   * walk there pays LOCAL.pioneerSeconds of automatic income) beats walking
   * where it pays best; else the place whose walks by hand pay best (normal
   * pay, or the pioneer floor a place kept when its infrastructure was bought).
   * The local rule's special move (canil, lake loop, mate...) is not played:
   * plain pioneer walks only.
   */
  let nextTravel = 0;
  let lastGoalScan = -Infinity;
  /** What a dog walked by hand pays in a place now (M3: the normal walk, or the place's hand worth). */
  const handPay = (a: AreaId): number => Math.max(areaPay(a), sim.local.handWorth(a));
  /** farm: the place before the newest open one (never staffed; hand-walked when no goal is pending). */
  const farmPlace = (): AreaId | null => {
    const open = goalOrder.filter((a) => sim.areaOpen(a));
    return open.length >= 2 ? open[open.length - 2]! : null;
  };
  /**
   * Places whose pioneer goal is pending (M2): open, not inaugurated, the goal
   * not done, in the order they open (barrios and countries, the Moon and its
   * crater bases, Mars). The goal is in person, so the bot goes and stays.
   */
  const goalOrder: AreaId[] = [...PLACE_CHAIN, 'luna', 'marte'];
  const pendingGoals = (): AreaId[] => {
    const withClients = (a: AreaId) => sim.clients.some((c) => c.area === a && c.status !== 'locked');
    const craterDue = CRATER_IDS.some((c) => sim.local.craterPioneering(c) && !sim.local.goalDone(c));
    return goalOrder.filter((a) => {
      if (!hasRule(a) || !sim.areaOpen(a) || !withClients(a)) return false;
      // The Moon: its own goal, then a crater base's (founded, its goal pending).
      if (a === 'luna' && craterDue) return true;
      return !sim.local.infra(a) && !sim.local.goalDone(a);
    });
  };
  const pickArea = (): AreaId => {
    if (b.stage >= STAGE.clones && !b.story.lab) return 'villa';
    if (b.stage >= STAGE.espacio && !b.upgrades.cohete && sim.areaOpen('guianas')) return 'guianas';
    const withClients = (a: AreaId) => sim.clients.some((c) => c.area === a && c.status !== 'locked');
    // A pioneer goal pending: stay where one is pending, else go to the first.
    if (profile !== 'idle' || b.stage < STAGE.robots) {
      const goalsDue = pendingGoals();
      if (goalsDue.includes(sim.area)) return sim.area;
      if (goalsDue.length > 0 && !(profile === 'afar' && sim.infraBought(goalsDue[0]!))) return goalsDue[0]!;
      const farm = profile === 'farm' ? farmPlace() : null;
      if (farm && goalsDue.length === 0 && withClients(farm)) return farm;
    }
    let best: AreaId = sim.area;
    let bestPay = 0;
    for (const a of sim.openAreas()) {
      if (!withClients(a) || !sim.local.infra(a)) continue;
      if (profile === 'afar' && a !== sim.area) continue;
      const p = handPay(a);
      if (p > bestPay) {
        bestPay = p;
        best = a;
      }
    }
    const pioneer = areasNeedingInfra(sim).filter((a) => withClients(a));
    // A crater base without its infrastructure: the Moon is the place to pioneer.
    if (cratersNeedingInfra(sim).some((c) => sim.clients.some((x) => x.district === c && x.status !== 'locked'))) pioneer.push('luna');
    const p = pioneer[pioneer.length - 1];
    const to = p && handPay(p) > bestPay * 1.2 ? p : best;
    if (!human || to === sim.area) return to;
    // A person doesn't commute for small change: a new place to pioneer always
    // (once settled a few minutes), otherwise only for half again the pay.
    if (sim.time - lastTripAt < HUMAN_DWELL) return sim.area;
    if (to === p && !pioneer.includes(sim.area as RuleArea)) return to;
    const worth = (a: AreaId) => handPay(a);
    return worth(to) > worth(sim.area) * 1.5 ? to : sim.area;
  };

  /**
   * The desk (M4, rule 8): every inaugurated place on "hasta completo" once the
   * Coordinador exists (el ahorro keeps what the bot saves for), every pedido
   * on offer accepted (they are sized at 45-70% of a place's pace), every
   * oportunidad answered from the desk. `engaged` goes in person only for a
   * first time (a type never answered there) when no pioneer goal is pending;
   * `afar` never goes.
   */
  const desk = () => {
    if (profile === 'squat' || profile === 'villa') return;
    if (sim.canSetPolicy())
      for (const a of sim.openAreas()) {
        if (sim.policy[a] === 'completo' || !sim.infraBought(a) || !sim.local.goalDone(a)) continue;
        if (profile === 'farm' && a === farmPlace()) continue;
        sim.setPolicy(a, 'completo');
      }
    if (profile !== 'no-inbox') for (const p of sim.inbox.pedidos('offered')) sim.inbox.accept(p.id);
    for (const o of profile === 'no-inbox' ? [] : sim.inbox.oportunidades(true)) {
      if (profile === 'engaged' && sim.inbox.firstHere(o.type) && pendingGoals().length === 0 && !pending) {
        if (sim.area === o.area) sim.inbox.answer(o.id, 'here');
        else {
          tripWhy = 'oportunidad';
          go(o.area);
          tripWhy = 'walk';
        }
        continue;
      }
      sim.inbox.answer(o.id, 'afar');
    }
    // M5a: each place's especialidad, the one that pays more by its door mix (Boutique where plates dominate).
    if (sim.hasDevice('oficina'))
      for (const a of sim.openAreas()) if (sim.caps.bought('premium', a)) {
        const best = bestMode(sim, a);
        if (especialidad(sim, a) !== best && (b.especialidad[a]?.mode ?? 'volumen') !== best) sim.setEspecialidad(a, best);
      }
    // M5a: a fiesta pays by itself; `engaged` goes only to a place's first one (+45 s), with no goal pending.
    const f = sim.inbox.fiesta();
    if (profile === 'engaged' && f && sim.time >= f.starts && !f.attended && sim.area !== f.area && !b.legacy.firsts.fiestas.includes(f.area) && pendingGoals().length === 0 && !pending) {
      tripWhy = 'fiesta';
      go(f.area);
      tripWhy = 'walk';
    }
  };

  const fastOk = !interfaceOnly && (opts.fast ?? false);
  // Resuming mid-run (a pace snapshot): the minutes before it read as zero.
  const startMinute = Math.floor(sim.time / 60 + 1e-6);
  for (const arr of [perMinute, empirePerMinute, walksPerMinute, payPerWalk]) for (let i = 0; i < startMinute; i++) arr.push(0);
  let minute = startMinute + 1;
  lastEarnT = sim.time;
  let walksSeen = b.totalWalks + b.empire.walks;
  let earnedSeen = b.totalEarned;
  while (sim.time < seconds - 1e-6) {
    if (fastFrom === null && fastOk && b.stage >= STAGE.nordelta && empireIncome() > 50 * mapIncome()) {
      fastFrom = sim.time;
      log?.(`${(sim.time / 60).toFixed(1).padStart(6)}m  fast-forward from here (map frozen)`);
    }
    if (fastFrom !== null) {
      if (waitingForCash) savingMinutes += 1 / 60;
      sim.stepEconomy(1);
      onSite[sim.area] = (onSite[sim.area] ?? 0) + 1 / 60;
      sim.events.length = 0;
      // A few purchases a second at most: like a player clicking "Máx".
      for (let k = 0; k < 10 && shopping(); k++);
    } else {
      replan -= dt;
      if (waitingForCash) savingMinutes += dt / 60;
      shop -= dt;
      nextTravel -= dt;
      if (b.stage >= STAGE.empleados && nextTravel <= 0 && !pending && records.length === 0) {
        nextTravel = 20;
        const to = pickArea();
        if (to !== sim.area && go(to)) log?.(`${(sim.time / 60).toFixed(1).padStart(6)}m  travel ${to}`);
      }
      const job = human ? errand() : null;
      if (job === 'still') {
        sim.step(dt, { target: null, dir: null });
      } else {
        if (job) {
          if (!goal || Math.hypot(goal.x - job.x, goal.y - job.y) > 1 || replan <= 0 || path.length === 0) {
            goal = job;
            goalDoor = false;
            path = findPath(sim.grid, sim.walker.pos, goal);
            replan = 0.5;
          }
        } else if (replan <= 0 || path.length === 0) {
          goal = chooseGoal();
          path = findPath(sim.grid, sim.walker.pos, goal);
          replan = 0.5;
        }
        const next = path[0];
        if (next && Math.hypot(next.x - sim.walker.pos.x, next.y - sim.walker.pos.y) < 5) path.shift();
        // Uruguay: the dog only comes out after a mate, so stand at the door (LOCAL.mateTime).
        const mate = goalDoor && goal !== null && ruleGoal(sim).kind === 'mate' && Math.hypot(goal.x - sim.walker.pos.x, goal.y - sim.walker.pos.y) <= reach(b) - 3;
        const idle = profile === 'idle' && b.stage >= STAGE.robots;
        sim.step(dt, mate || idle ? { target: null, dir: null } : { target: path[0] ?? goal, dir: null });
      }
      onSite[sim.area] = (onSite[sim.area] ?? 0) + dt / 60;
      const moving = sim.walker.stepDist > 0.05;
      if (moving) motionMinutes += dt / 60;
      if (opening()) {
        onFoot += dt / 60;
        if (moving) openingMotionMinutes += dt / 60;
      }
      if (sim.time - lastGoalScan >= 1) {
        lastGoalScan = sim.time;
        trackGoals();
        desk();
      }
      scanEvents();
      if (shop <= 0 && !(interfaceOnly && pending)) {
        // The map stages: one purchase per look at the shop; the late game: several.
        for (let k = 0; k < (!interfaceOnly && b.stage >= STAGE.nordelta ? 10 : 1) && shopping(); k++);
        shop = interfaceOnly ? 15 : 0.5;
      }
    }
    if (marteAt !== null && !opts.pastMarte) break;
    if (opts.retire && opts.retire(sim)) {
      retiredAt = sim.time;
      bonesAtRetire = sim.bonesNow();
      log?.(`${(sim.time / 60).toFixed(1).padStart(6)}m  RETIRE for ${bonesAtRetire} bones`);
      break;
    }
    const walksNow = b.totalWalks + b.empire.walks;
    if (walksNow > walksSeen) {
      minuteWalks += walksNow - walksSeen;
      minuteEarned += b.totalEarned - earnedSeen;
    }
    walksSeen = walksNow;
    earnedSeen = b.totalEarned;
    if (b.totalEarned > lastEarned) {
      lastEarned = b.totalEarned;
      drought = Math.max(drought, sim.time - lastEarnT);
      lastEarnT = sim.time;
    }
    if (b.stats.autoEarned > 0) m.firstAutoIncome ??= sim.time;
    while (m.objectiveAt.length < b.objective) m.objectiveAt.push(sim.time);
    if (sim.time >= minute * 60 - 1e-6) {
      minute++;
      perMinute.push(incomePerMinute(b, sim.time));
      if (opts.onMinute) {
        const bySource = Object.fromEntries(INCOME_SOURCES.map((k) => [k, 0])) as Record<IncomeSource, number>;
        const byArea: Partial<Record<AreaId, number>> = {};
        const groundByArea: Partial<Record<AreaId, number>> = {};
        const since = sim.time - ECONOMY.incomeWindow;
        const k = 60 / ECONOMY.incomeWindow;
        for (const e of b.ledger) {
          if (e.t < since) continue;
          bySource[e.src] += e.amount * k;
          if (e.area) byArea[e.area] = (byArea[e.area] ?? 0) + e.amount * k;
          if (e.area && e.src === 'ground') groundByArea[e.area] = (groundByArea[e.area] ?? 0) + e.amount * k;
        }
        const places: MinuteSample['places'] = {};
        for (const a of sim.openAreas()) {
          const d = sim.demand.of(a);
          places[a] = { att: Math.round(d.atendida * 1000) / 1000, staffed: d.staffed, circuits: d.circuits };
        }
        opts.onMinute({ minute: minute - 1, bySource, byArea, groundByArea, places });
      }
      empirePerMinute.push(empireIncome());
      walksPerMinute.push(minuteWalks);
      payPerWalk.push(minuteWalks ? minuteEarned / minuteWalks : 0);
      minuteWalks = 0;
      minuteEarned = 0;
    }
  }
  if (lastBuy !== null) noBuy = Math.max(noBuy, sim.time - lastBuy);
  m.objectivesDone = b.objective;
  return {
    ...m,
    seconds,
    money: b.money,
    totalEarned: b.totalEarned,
    walks: b.totalWalks,
    autoEarned: b.stats.autoEarned,
    upgrades: { ...b.upgrades },
    employees: sim.employees.length,
    perMinute,
    empirePerMinute,
    walksPerMinute,
    payPerWalk,
    longestDrought: Math.max(drought, sim.time - lastEarnT),
    longestNoBuy: noBuy,
    worstPayback,
    purchases,
    purchasesPerHour,
    noBuyPerHour,
    fastFrom,
    retiredAt,
    bonesAtRetire,
    marteAt,
    trips,
    travels,
    onSite,
    onFoot,
    motionMinutes,
    savingMinutes,
    openingMotionMinutes,
    handRecorded,
    hiresByArea,
    goals,
    gateMissing: sim.gateMissing(),
    policyHires,
    desk: { ...deskCount, slips: sim.inbox.slipTimes.length, maxSlipsPerHour: maxPerHour(sim.inbox.slipTimes) },
    presenceSeconds: sim.inbox.presenceSeconds,
    serieAAt,
  };
}

/** The most slips shown in any 60-minute window. */
function maxPerHour(times: readonly number[]): number {
  let best = 0;
  let j = 0;
  for (let i = 0; i < times.length; i++) {
    while (times[i]! - times[j]! >= 3600) j++;
    best = Math.max(best, i - j + 1);
  }
  return best;
}

/**
 * 01's audit probes as profiles: they patch this sim's own methods (the bot
 * and the sim call them through `this`). squat: from the Globos gate on, open
 * one more place and never buy its infrastructure, nor any other place or
 * infrastructure, never leave it, hire only there. villa: never leave Villa,
 * no places, hires only in Villa.
 */
function applyProbe(sim: SimWorld, profile: BotProfile): void {
  if (profile !== 'squat' && profile !== 'villa') return;
  const s = sim as unknown as Record<string, unknown>;
  const b = sim.business;
  const origTravel = sim.travel.bind(sim);
  const origCanHire = sim.canHire.bind(sim);
  const origCanBuyPlace = sim.canBuyPlace.bind(sim);
  const origAdvance = sim.advance.bind(sim);
  if (profile === 'villa') {
    s.travel = () => false;
    s.canBuyPlace = (a: AreaId) => (sim.areaOpen(a) ? 'max' : 'locked');
    s.canHire = (a: AreaId = sim.area) => (a !== sim.area ? 'locked' : origCanHire(a));
    return;
  }
  let on = false;
  let venue: AreaId | null = null;
  const origBuyPlace = sim.buyPlace.bind(sim);
  const origCanBuyInfra = sim.canBuyInfra.bind(sim);
  s.canBuyPlace = (a: AreaId) => {
    if (!on) return origCanBuyPlace(a);
    if (sim.areaOpen(a)) return 'max';
    if (venue === null && areasNeedingInfra(sim).length === 0) return origCanBuyPlace(a);
    return 'locked';
  };
  s.buyPlace = (a: AreaId) => {
    const r = origBuyPlace(a);
    if (r === 'ok' && on && venue === null) venue = a;
    return r;
  };
  s.canBuyInfra = (a: AreaId = sim.area) => (on ? (sim.infraBought(a) ? 'max' : 'locked') : origCanBuyInfra(a));
  s.canHire = (a: AreaId = sim.area) => (on && a !== sim.area ? 'locked' : origCanHire(a));
  s.travel = (to?: AreaId) => (on && venue !== null && sim.area === venue ? false : origTravel(to));
  s.advance = () => {
    const r = origAdvance();
    if (!on && b.stage >= STAGE.globos) {
      on = true;
      const pend = areasNeedingInfra(sim);
      if (pend.length > 0) venue = pend[0]!;
    }
    return r;
  };
}
