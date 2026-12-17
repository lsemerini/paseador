import { CAPS, type CapId } from '../../config/capabilities';
import { CAP_RULES } from '../../config/capRules';
import { LOCAL, type RuleArea } from '../../config/local';
import { AREA_IDS, type AreaId } from '../../config/stages';
import { TILE, type TileRect } from '../../world/types';
import { areaAtOrNull, infraBought, type Client } from '../clients';
import type { Vec } from '../vec';
import type { Employee, SimWorld } from '../world';
import { CANILES } from './caniles';
import { CONTRATOS } from './contratos';
import { FESTEJOS } from './festejos';
import { HORA_PICO } from './horaPico';
import { INVERSORES } from './inversores';
import { LANCHAS } from './lanchas';
import { POSTAL } from './postal';
import { PREMIUM } from './premium';
import type { CapRule } from './types';

export type { CapRule } from './types';

/**
 * The capability rules of batch a (M5a, docs/core/07-proposal.md §10.4 M5):
 * the eight of Buenos Aires. LA LÍNEA's rule is the standard circuit itself
 * (M1) and keeps its x1.2. Batch b (Sudamérica and the Moon) stays flat.
 */
export const CAP_RULE_LIST: readonly CapRule[] = [CANILES, POSTAL, PREMIUM, FESTEJOS, HORA_PICO, CONTRATOS, LANCHAS, INVERSORES];
export const CAP_RULE: Partial<Record<CapId, CapRule>> = Object.fromEntries(CAP_RULE_LIST.map((r) => [r.id, r]));

/** The place a capability comes from. */
const sourceArea = Object.fromEntries(Object.values(CAPS).map(c => [c.id, c.area])) as Record<CapId, RuleArea>;
export const capArea = (id: CapId): RuleArea => sourceArea[id];

/** A block of the map in a place: what the rules read (orders, towers). */
export interface CapBlock {
  index: number;
  area: AreaId;
  /** World px. */
  rect: TileRect;
  /** It has a shop or an edificio and a client door: it orders a paseo exprés at mediodía (HORA PICO). */
  orders: boolean;
  /** Its buildings of CAP_RULES.contratos.floors or more. */
  towers: number;
}

/** A tower that can sign a contract (CONTRATOS). */
export interface Tower {
  block: number;
  floors: number;
  /** World px, its door. */
  at: Vec;
}

/** Robot walks booked on a single simulation tick, excluding rule payouts. */
interface WalkBatch {
  t: number;
  amount: number;
  n: number;
}

/** Early v13 saves used six ten-second buckets. */
interface LegacyWalkRing {
  t: number[];
  amount: number[];
  n: number[];
}

/** Cumulative $ a rule added, and the walk income it is measured against, for the pace report. */
export interface CapStat {
  extra: number;
  base: number;
}

type PerArea<T> = Partial<Record<AreaId, T>>;
export interface CapsSave {
  clock: number;
  phase: Caps['lastPhase'];
  walks: PerArea<WalkBatch[] | LegacyWalkRing>;
  visitors: PerArea<number[]>;
  tokens: PerArea<number>;
  served: PerArea<number[]>;
  orders: PerArea<[number, boolean][]>;
  captured: PerArea<{ taken: number; of: number }>;
  recent: Partial<Record<CapId, { t: number; extra: number; base: number }[]>>;
  fiestas?: CapStat;
}

const WALK_SECONDS = 60;

export class Caps {
  /** Blocks by place (static). */
  readonly blocks = new Map<AreaId, CapBlock[]>();
  /** Landmarks by place (world px; static). */
  readonly landmarks = new Map<AreaId, Vec[]>();
  /** Towers by place, tallest first (static). */
  readonly towers = new Map<AreaId, Tower[]>();
  /** Plazas by place, biggest first (world px; static). */
  readonly plazas = new Map<AreaId, TileRect[]>();
  /** Client id -> its block index. */
  readonly clientBlock = new Map<number, number>();

  /** Cumulative stats per rule (pace: estimate vs measured). */
  readonly stats: Partial<Record<CapId, CapStat>> = {};
  /** The last 5 minutes of the same, in 30 s buckets, for estimate(). */
  private readonly recent = new Map<CapId, { t: number; extra: number; base: number }[]>();

  private readonly walks = new Map<AreaId, WalkBatch[]>();

  /** Report direct bonuses separately from stacking, author pay and tips. */
  readonly walkCash = { base: 0, direct: 0, interaction: 0, author: 0, tips: 0 };
  readonly manualExtra: Partial<Record<CapId, number>> = {};
  private clockOffset = 0;

  /** Saved phase of the capability clocks, even if the host resets sim.time. */
  get clock(): number { return this.sim.time + this.clockOffset; }

  /** CANILES: dogs a place's canils can take now. */
  readonly canilTokens = new Map<AreaId, number>();
  /** CANILES: dogs that went through a canil in the last minute, by place (shown on the card). */
  readonly canilServed = new Map<AreaId, number[]>();
  /** LA POSTAL: groups of visitors waiting at each landmark of a place. */
  readonly visitors = new Map<AreaId, number[]>();
  /** HORA PICO: this mediodía's orders by place (block index -> taken), and the last one's capture. */
  orders = new Map<AreaId, Map<number, boolean>>();
  readonly captured = new Map<AreaId, { taken: number; of: number }>();
  /** CONTRATOS: abonos paid at the last mediodía, by place. */
  readonly abonos = new Map<AreaId, { paid: number; of: number; amount: number }>();
  /** Which phase the clock was in last second (to catch the turns). */
  lastPhase: 'calm' | 'warn' | 'on' = 'calm';

  constructor(readonly sim: SimWorld) {
    const loc = sim.location;
    const areaOf = (x: number, y: number): AreaId | null => areaAtOrNull(loc, { x: x * TILE, y: y * TILE });
    const doorBlocks = new Map<unknown, number>();
    loc.blocks.forEach((bl, i) => {
      for (const b of bl.buildings) doorBlocks.set(b, i);
    });
    for (const c of sim.clients) {
      const i = c.home ? doorBlocks.get(c.home.building) : undefined;
      if (i !== undefined) this.clientBlock.set(c.id, i);
    }
    const withDoor = new Set(this.clientBlock.values());
    loc.blocks.forEach((bl, i) => {
      const area = areaOf(bl.x + bl.w / 2, bl.y + bl.h / 2);
      if (!area) return;
      const tall = bl.buildings.filter((b) => b.kind === 'edificio' && b.floors >= CAP_RULES.contratos.floors);
      const shopOrTower = bl.buildings.some((b) => b.kind !== 'casa' && b.kind !== 'ph');
      const block: CapBlock = {
        index: i, area, rect: { x: bl.x * TILE, y: bl.y * TILE, w: bl.w * TILE, h: bl.h * TILE },
        orders: shopOrTower && withDoor.has(i), towers: tall.length,
      };
      push(this.blocks, area, block);
      for (const b of tall) push(this.towers, area, { block: i, floors: b.floors, at: { x: (b.x + b.door + 0.5) * TILE, y: (bl.y + bl.h) * TILE + 4 } });
    });
    for (const list of this.towers.values()) list.sort((a, b) => b.floors - a.floors);
    for (const p of loc.props) {
      if (p.kind !== 'landmark') continue;
      const area = areaOf(p.x, p.y);
      if (area) push(this.landmarks, area, { x: p.x * TILE, y: p.y * TILE });
    }
    for (const p of loc.plazas) {
      const area = areaOf(p.x + p.w / 2, p.y + p.h / 2);
      if (area) push(this.plazas, area, { x: p.x * TILE, y: p.y * TILE, w: p.w * TILE, h: p.h * TILE });
    }
    for (const list of this.plazas.values()) list.sort((a, b) => b.w * b.h - a.w * a.h);
  }

  toSave(): CapsSave {
    return structuredClone({
      clock: this.clock, phase: this.lastPhase, walks: Object.fromEntries(this.walks),
      visitors: Object.fromEntries(this.visitors), tokens: Object.fromEntries(this.canilTokens),
      served: Object.fromEntries([...this.canilServed].map(([a, list]) => [a, list.map(t => t - this.sim.time)])),
      orders: Object.fromEntries([...this.orders].map(([a, m]) => [a, [...m]])),
      captured: Object.fromEntries(this.captured), recent: Object.fromEntries(this.recent), fiestas: this.stats.festejos,
    });
  }

  fromSave(s?: CapsSave): void {
    if (!s || !Number.isFinite(s.clock) || s.clock < 0) return;
    this.clockOffset = s.clock - this.sim.time;
    if (s.phase === 'warn' || s.phase === 'on') this.lastPhase = s.phase;
    const cash = (v: number) => Number.isFinite(v) && v >= 0;
    const valid = (x: CapStat) => x && cash(x.base) && cash(x.extra);
    if (s.fiestas && valid(s.fiestas)) this.stats.festejos = { ...s.fiestas };
    for (const { id } of CAP_RULE_LIST) {
      const rows = s.recent?.[id];
      if (Array.isArray(rows)) this.recent.set(id, structuredClone(rows.filter(x => valid(x) && cash(x.t) && x.t <= s.clock).slice(-10)));
    }
    for (const area of AREA_IDS) {
      const saved = s.walks?.[area];
      if (saved) {
        const rows: WalkBatch[] = [];
        const keep = (t: number, amount: number, n: number) => {
          if (cash(t) && t <= s.clock && t > s.clock - WALK_SECONDS && cash(amount) && Number.isSafeInteger(n) && n > 0)
            rows.push({ t, amount, n });
        };
        if (Array.isArray(saved)) {
          for (const batch of saved) if (batch) keep(batch.t, batch.amount, batch.n);
        } else if ([saved.t, saved.amount, saved.n].every(a => Array.isArray(a) && a.length === 6)) {
          // The exact times are unavailable. A legacy bucket expires at its original boundary.
          saved.t.forEach((epoch, i) => {
            if (Number.isSafeInteger(epoch)) keep(epoch * 10, saved.amount[i]!, saved.n[i]!);
          });
        }
        if (rows.length) this.walks.set(area, rows.sort((a, b) => a.t - b.t));
      }
      const groups = s.visitors?.[area];
      if (Array.isArray(groups) && groups.length === this.landmarks.get(area)?.length && groups.every(cash))
        this.visitors.set(area, groups.map(n => Math.min(n, CAP_RULES.postal.maxGroups)));
      const tokens = s.tokens?.[area];
      if (tokens !== undefined && cash(tokens)) this.canilTokens.set(area, Math.min(tokens, CAP_RULES.caniles.burst * CAP_RULES.caniles.max));
      const served = s.served?.[area];
      if (Array.isArray(served)) this.canilServed.set(area, served.filter(t => Number.isFinite(t) && t >= -60 && t <= 0).map(t => this.sim.time + t));
      const entries = s.orders?.[area];
      if (Array.isArray(entries)) {
        const blocks = new Set(this.blocks.get(area)?.filter(b => b.orders).map(b => b.index));
        const orders = entries.filter(p => Array.isArray(p) && blocks.has(p[0]) && typeof p[1] === 'boolean');
        if (orders.length) this.orders.set(area, new Map(orders));
      }
      const c = s.captured?.[area];
      if (c && cash(c.taken) && cash(c.of) && c.taken <= c.of) this.captured.set(area, { ...c });
    }
    // Early v13 could save an active phase before Microcentro earned its first orders.
    if (this.lastPhase === 'on' && !this.orders.size) this.lastPhase = 'calm';
  }

  // --- reading ---------------------------------------------------------------------

  /** The capability is earned (its place's pioneer goal is done). */
  earned(id: CapId): boolean {
    return this.sim.business.local[capArea(id)]?.cap === true;
  }

  /** A circuit capability is bought in a place. */
  bought(id: CapId, area: AreaId): boolean {
    return (this.sim.business.capCircuits[area] ?? []).includes(id);
  }

  /** A place whose robots work at full speed: inaugurated (Villa always). */
  live(area: AreaId): boolean {
    return infraBought(this.sim.business, area);
  }

  /** What the robots of a place earned a minute by walking, over the last 60 s (rule payouts left out). */
  walkIncome(area: AreaId): number {
    return this.walkSum(area, 'amount');
  }

  /** Robot walks a minute in a place over the last 60 s. */
  walksPerMin(area: AreaId): number {
    return this.walkSum(area, 'n');
  }

  /** What one robot walk is worth in a place now ($): its walk income over its walks. */
  walkValue(area: AreaId): number {
    const n = this.walksPerMin(area);
    return n > 0 ? this.walkIncome(area) / n : 0;
  }

  /** Walk income of every place, a minute. */
  totalWalkIncome(): number {
    let s = 0;
    for (const a of this.walks.keys()) s += this.walkIncome(a);
    return s;
  }

  /** A rule's average factor now (1 + what it adds); 1 when not earned or not built. */
  estimate(id: CapId): number {
    const r = CAP_RULE[id];
    return r && this.earned(id) ? r.estimate(this, this.sim) : 1;
  }

  /** What buying a circuit capability in a place would add to its walk income (a share; null: not offered there). */
  placeGain(id: CapId, area: AreaId): number | null {
    const r = CAP_RULE[id];
    if (!r?.placeGain) return CAPS[capArea(id)].weight ?? 0;
    return r.placeGain(this, this.sim, area);
  }

  /** A circuit capability is offered in a place (the place has what it needs: a plaza, towers...). */
  offeredIn(id: CapId, area: AreaId): boolean {
    return this.placeGain(id, area) !== null;
  }

  /** Measured over the last 5 minutes: 1 + extra / base (1 with no base). */
  recentFactor(id: CapId): number {
    let e = 0;
    let b = 0;
    for (const k of this.recent.get(id) ?? []) {
      if (k.t <= this.clock - 300) continue;
      e += k.extra;
      b += k.base;
    }
    return b > 0 ? 1 + e / b : 1;
  }

  /** The mediodía clock (HORA PICO): its phase and the seconds left in it. */
  mediodia(): { phase: 'calm' | 'warn' | 'on'; left: number } {
    const H = CAP_RULES.horaPico;
    const m = ((this.clock % H.cycle) + H.cycle) % H.cycle;
    const onAt = H.cycle - H.length;
    if (m >= onAt) return { phase: 'on', left: H.cycle - m };
    if (m >= onAt - H.warn) return { phase: 'warn', left: onAt - m };
    return { phase: 'calm', left: onAt - m };
  }

  /** The canils a place has (world px): one in each of its biggest plazas (CANILES). */
  canilsIn(area: AreaId): TileRect[] {
    const C = CAP_RULES.caniles;
    const plazas = this.plazas.get(area) ?? [];
    if (plazas.length === 0) return [];
    const k = Math.max(1, Math.min(C.max, Math.round(this.sim.circuitsIn(area) / C.circuitsPerCanil)));
    return plazas.slice(0, k).map((p) => {
      const w = Math.min(p.w, LOCAL.canil.w * TILE);
      const h = Math.min(p.h, LOCAL.canil.h * TILE);
      const x = p.x + Math.floor((p.w - w) / 2 / TILE) * TILE;
      const y = p.y + Math.floor((p.h - h) / 2 / TILE) * TILE;
      return { x, y, w, h };
    });
  }

  // --- hooks from the sim ------------------------------------------------------------

  /** Once a sim second (SimWorld.tick). */
  step(): void {
    const sim = this.sim;
    for (const r of CAP_RULE_LIST) if (r.step && this.earned(r.id)) r.step(this, sim);
    // Only mark an active phase once the rule actually opened the orders.
    this.lastPhase = this.earned('horaPico') ? this.mediodia().phase : 'calm';
  }

  /**
   * A walk is being paid: the product of the rules' factors on it (CANILES,
   * PREMIUM, LANCHAS), each one's extra booked for the pace report.
   */
  walkMul(c: Client, auto: boolean, e: Employee | undefined, amount: number): number {
    let m = 1;
    let direct = 0;
    for (const r of CAP_RULE_LIST) {
      if (!r.walkMul || !this.earned(r.id)) continue;
      if (CAPS[capArea(r.id)].kind === 'circuit' && !this.bought(r.id, c.area)) continue;
      const f = r.walkMul(this, this.sim, c, auto, e);
      const extra = amount * (f - 1);
      direct += extra;
      m *= f;
      if (auto) this.addBase(r.id, amount);
      if (extra !== 0) this.addExtra(r.id, extra, auto);
    }
    this.walkCash.base += amount;
    this.walkCash.direct += direct;
    this.walkCash.interaction += amount * (m - 1) - direct;
    return m;
  }

  /** A robot walk was paid (after the rules): the place's walk income. */
  onWalk(area: AreaId, amount: number): void {
    // Payouts for landmarks, express orders and towers reference automated walks.
    for (const id of ['postal', 'horaPico', 'contratos'] as const) {
      if (this.earned(id) && (id !== 'contratos' || this.bought(id, area))) this.addBase(id, amount);
    }
    const t = this.clock;
    let rows = this.walks.get(area);
    if (!rows) this.walks.set(area, rows = []);
    const last = rows.at(-1);
    if (last?.t === t) {
      last.amount += amount;
      last.n++;
    } else {
      this.expireWalks(rows);
      rows.push({ t, amount, n: 1 });
    }
  }

  /** A capability was just earned (its pioneer goal done). */
  onCapability(area: RuleArea): void {
    if (CAPS[area].id === 'inversores') this.addExtra('inversores', INVERSORES.semilla(this.sim));
  }

  /** A rule paid a lump (a postal, an express walk, an abono): booked as ground (robots) or hand, in its place. */
  pay(id: CapId, area: AreaId, amount: number, at: Vec, auto = true): void {
    if (!(amount > 0)) return;
    this.sim.earn(amount, auto, auto ? 'ground' : 'hand', area);
    if (auto) this.sim.business.stats.autoEarned += amount;
    this.addExtra(id, amount, auto);
    this.sim.events.push({ type: 'capPay', cap: id, area, amount, x: at.x, y: at.y, auto });
  }

  addExtra(id: CapId, amount: number, auto = true): void {
    if (!auto) {
      this.manualExtra[id] = (this.manualExtra[id] ?? 0) + amount;
      return;
    }
    const s = (this.stats[id] ??= { extra: 0, base: 0 });
    s.extra += amount;
    this.bucket(id).extra += amount;
  }

  // --- internals ---------------------------------------------------------------------

  /** Use the actual bookings as denominators, never a moving average of a moving average. */
  onCompanyIncome(amount: number): void {
    if (this.earned('festejos')) this.addBase('festejos', amount);
  }

  private addBase(id: CapId, amount: number): void {
    (this.stats[id] ??= { extra: 0, base: 0 }).base += amount;
    this.bucket(id).base += amount;
  }

  private bucket(id: CapId): { t: number; extra: number; base: number } {
    let list = this.recent.get(id);
    if (!list) this.recent.set(id, (list = []));
    const t0 = Math.floor(this.clock / 30) * 30;
    let k = list[list.length - 1];
    if (!k || k.t !== t0) {
      list.push((k = { t: t0, extra: 0, base: 0 }));
      while (list.length > 10) list.shift();
    }
    return k;
  }

  /** Keep the exact trailing minute. Replacing a ten-second bucket at a
   * mediodía boundary used to discard up to ten seconds of valid deliveries. */
  private expireWalks(rows: WalkBatch[]): void {
    const cutoff = this.clock - WALK_SECONDS;
    while (rows.length && rows[0]!.t <= cutoff) rows.shift();
  }

  private walkSum(area: AreaId, what: 'amount' | 'n'): number {
    const rows = this.walks.get(area);
    if (!rows) return 0;
    this.expireWalks(rows);
    // Re-sum the short queue so a large expired payment cannot leave a rounding residual.
    let sum = 0;
    for (const row of rows) sum += row[what];
    return sum;
  }
}

function push<K, V>(m: Map<K, V[]>, k: K, v: V): void {
  const list = m.get(k);
  if (list) list.push(v);
  else m.set(k, [v]);
}
