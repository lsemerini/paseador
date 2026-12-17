import { BREED_IDS, type BreedId } from '../art/sprites/dogs';
import { AREA_IDS, BARRIO_IDS, PLACE_CHAIN, type AreaId } from '../config/stages';
import { hasRule, infraCost } from '../config/local';
import type { StringKey } from '../i18n/strings';
import { infraBought, type Business } from './clients';
import { Rng } from './rng';
import { STAGE } from '../config/stages';
import { isCubierto } from './stars';
import type { BuyResult, SimWorld } from './world';

/**
 * GuauSap (docs/core/07-proposal.md §4.6, M4): the neighbours' group chat.
 * One inbox for the state of the business, pedidos, oportunidades and (from
 * M5a) the fiesta. Senders are homes and breeds ("PH del Caniche"). Rewards
 * are paid in seconds of company income (what robots and air units earned a
 * minute over the last 60 s), booked as src 'engine'.
 *
 * Limits (05 §6.8): at most three slips on screen, one new slip per 90 s
 * (so at most 40 an hour), a "No molestar" switch that silences everything
 * but a new place, and ignoring a message costs nothing.
 */
export const INBOX = {
  /** Minutes between two estado messages about the same place. */
  feedGap: 10,
  /** Seconds between two slips shown. */
  slipGap: 90,
  maxSlips: 3,
  /** Seconds a slip stays on screen (its message stays in the inbox). */
  slipLife: 45,
  pedidosOffered: 3,
  pedidosActive: 2,
  /** Seconds between two pedido offers. */
  pedidoEvery: [240, 360],
  /** Reward, in seconds of company income (M5a: 15–25 → 10–16, the fiesta takes the engine's room). */
  pedidoSeconds: [10, 16],
  /** Minutes a pedido gives once accepted. */
  pedidoMinutes: [4, 6],
  /** Seconds between two oportunidades. */
  oportunidadEvery: [480, 720],
  oportunidadSeconds: 18,
  /** x2 the first time each type is answered in person. */
  oportunidadFirstHere: 2,
  /** Seconds an oportunidad waits for an answer. */
  oportunidadLife: 240,
  /** No oportunidad in the first 5 minutes of a new place (pioneering is the content then). */
  quietAfterOpening: 300,
  fiestaEvery: 720,
  fiestaLength: 180,
  fiestaNotice: 120,
  fiestaSeconds: 105,
  fiestaFirstHere: 45,
  todoCompleto: 1.25,
  /** Estado messages kept in the inbox. */
  keepEstado: 24,
} as const;

export type Reward = { seconds: number } | { item: 'figurita' | 'megawatt' | 'carga'; n: number };
export type VerbKind = 'hire' | 'inaugurate' | 'go' | 'branch' | 'equip';
export interface Verb {
  do: VerbKind;
  area: AreaId;
}
/** Who writes: a home (0 casa, 1 PH, 2 edificio) and its dog's breed. */
export interface Sender {
  home: 0 | 1 | 2;
  breed: BreedId;
}
export type OportunidadType = 'vip' | 'seBusca' | 'sinColectivos' | 'carpinchos';
export const OPORTUNIDAD_TYPES: readonly OportunidadType[] = ['vip', 'seBusca', 'sinColectivos', 'carpinchos'];

interface ItemBase {
  id: number;
  /** Sim time it arrived. */
  t: number;
  area: AreaId;
  from: Sender;
}
export interface EstadoItem extends ItemBase {
  kind: 'estado';
  text: StringKey;
  vars: Record<string, string | number>;
  verb?: Verb;
  /** A new place: shown even with "No molestar". */
  loud?: boolean;
}
export interface PedidoItem extends ItemBase {
  kind: 'pedido';
  /** A breed asked for (undefined: any dog of the place). */
  breed?: BreedId;
  tier?: number;
  count: number;
  done: number;
  /** Seconds it gives once accepted. */
  window: number;
  /** Sim time it must be done by (set when accepted). */
  deadline: number;
  reward: { seconds: number };
  state: 'offered' | 'active' | 'done' | 'expired';
  /** $ paid when done. */
  paid?: number;
}
export interface OportunidadItem extends ItemBase {
  kind: 'oportunidad';
  type: OportunidadType;
  deadline: number;
  reward: { seconds: number };
  answered?: 'afar' | 'here';
  paid?: number;
  /** The first answer in person to its type: paid double, and a figurita. */
  first?: boolean;
}
export interface FiestaItem extends ItemBase {
  kind: 'fiesta';
  starts: number;
  ends: number;
  name: StringKey;
  /** $ it paid at its end (M5a). */
  paid?: number;
  /** You were there: the first fiesta you attended in this place paid +45 s and its figurita. */
  attended?: boolean;
  first?: boolean;
}
export type InboxItem = EstadoItem | PedidoItem | OportunidadItem | FiestaItem;

/** The inbox in a save (v12): times are seconds from the moment of saving; null is "never". */
export interface InboxSave {
  items: Record<string, unknown>[];
  hosted: Partial<Record<string, number>>;
  volume?: { t: number; walks: [AreaId, BreedId, number][] }[];
  opened?: Partial<Record<AreaId, number>>;
  nextPedido: number | null;
  nextOportunidad: number | null;
  presenceSeconds: number;
  paid: { pedido: number; oportunidad: number; fiesta: number };
}

/** A slip on screen: the message it shows and when it appeared. */
export interface Slip {
  item: number;
  shownAt: number;
}

/** Places where carpinchos come to visit (water). */
const WATER: readonly AreaId[] = ['tigre', 'nordelta', 'puertomadero', 'laboca', 'uruguay', 'paraguay', 'brasil', 'guianas', 'venezuela'];

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => rng.range(lo, hi);

/**
 * Company income ($/min): what robots and air units earned over the last 60 s
 * (ledger sources 'ground' and 'sky'). No hands, no engine.
 */
export function companyIncome(b: Business, now: number): number {
  const since = now - 60;
  let sum = 0;
  for (let i = b.ledger.length - 1; i >= 0; i--) {
    const e = b.ledger[i]!;
    if (e.t < since) break;
    if (e.src === 'ground' || e.src === 'sky') sum += e.amount;
  }
  return sum;
}

export class Inbox {
  items: InboxItem[] = [];
  /** Slips on screen (at most INBOX.maxSlips), oldest first. */
  slips: Slip[] = [];
  /** "No molestar": only a new place gets a slip. */
  quiet = false;
  /** Seconds of company income paid for being there (the first answer in person to a type). */
  presenceSeconds = 0;
  /** $ paid by each kind of message this run (the pace report's engine share). */
  readonly paid = { pedido: 0, oportunidad: 0, fiesta: 0 };
  /** Subset of paid, used only for attribution of first attendance in a measured interval. */
  readonly firstPaid = { oportunidad: 0, fiesta: 0 };
  /** Sim time each place last hosted a fiesta (M5a: the host is the one that has waited longest). */
  hosted: Partial<Record<AreaId, number>> = {};
  /** Sim times at which a slip appeared (the cap of 40 an hour is tested on it). */
  readonly slipTimes: number[] = [];
  /** Messages that wait for a slip. */
  private queue: number[] = [];
  private nextId = 1;
  private lastSlip = -Infinity;
  private readonly lastEstado = new Map<AreaId, number>();
  private nextPedido: number | null = null;
  private nextOportunidad: number | null = null;
  /** When each place was first seen open (oportunidades wait 5 minutes after it). */
  private readonly openedAt = new Map<AreaId, number>();
  private started = false;
  /** Walks delivered in the last 2 minutes, by place and breed, in 10 s buckets (pedidos are sized on them). */
  private buckets: { t: number; n: Map<AreaId, Map<BreedId, number>> }[] = [];
  private readonly rng = new Rng(9137);

  constructor(private readonly sim: SimWorld) {}

  // --- reading ----------------------------------------------------------------------

  item(id: number): InboxItem | undefined {
    return this.items.find((i) => i.id === id);
  }

  pedidos(state?: PedidoItem['state']): PedidoItem[] {
    return this.items.filter((i): i is PedidoItem => i.kind === 'pedido' && (state === undefined || i.state === state));
  }

  oportunidades(open = false): OportunidadItem[] {
    return this.items.filter((i): i is OportunidadItem => i.kind === 'oportunidad' && (!open || this.isOpen(i)));
  }

  estados(): EstadoItem[] {
    return this.items.filter((i): i is EstadoItem => i.kind === 'estado');
  }

  /** Messages that still ask for something: an estado whose verb still applies, an offer, an unanswered oportunidad. */
  isOpen(i: InboxItem): boolean {
    const now = this.sim.time;
    switch (i.kind) {
      case 'estado':
        if (now - i.t >= INBOX.feedGap * 60) return false;
        if (!i.verb) return true;
        // Done already (the place filled up, the goal inaugurated): nothing left to ask.
        const st = this.verbState(i.verb);
        return st !== 'locked' && st !== 'max';
      case 'pedido':
        return i.state === 'offered' || i.state === 'active';
      case 'oportunidad':
        return !i.answered && now < i.deadline;
      case 'fiesta':
        return now < i.ends;
    }
  }

  /** Unread-ish count for the red ink dot: messages that still ask for something. */
  openCount(): number {
    return this.items.filter((i) => this.isOpen(i)).length;
  }

  /** Slips per hour so far (over the last hour). */
  slipsLastHour(): number {
    const since = this.sim.time - 3600;
    return this.slipTimes.filter((t) => t >= since).length;
  }

  // --- the clock ----------------------------------------------------------------------

  /** Once a sim second (SimWorld.tick). */
  step(): void {
    const sim = this.sim;
    // The fiesta runs by itself (FESTEJOS), celu or not: GuauSap only announces it.
    this.stepFiesta();
    if (!sim.hasDevice('celu')) return;
    const now = sim.time;
    for (const a of sim.openAreas())
      if (!this.openedAt.has(a)) this.openedAt.set(a, this.started ? now : -Infinity);
    this.started = true;
    this.buckets = this.buckets.filter((k) => now - k.t <= 120);

    this.stepEstado();
    if (sim.hasDevice('compu')) this.stepPedidos();
    if (sim.business.story.autoOrders && sim.business.stage >= STAGE.globos && sim.hasDevice('oficina')) {
      for (const p of this.pedidos('offered')) if (isCubierto(sim, p.area)) this.accept(p.id);
    }
    if (sim.hasDevice('oficina')) this.stepOportunidades();
    this.prune();
    this.stepSlips();
  }

  /** A walk was delivered (by hand or by a robot): pedidos count it. */
  onWalk(area: AreaId, breed: BreedId): void {
    if (!this.sim.hasDevice('celu')) return;
    const now = this.sim.time;
    let k = this.buckets[this.buckets.length - 1];
    if (!k || now - k.t >= 10) this.buckets.push((k = { t: now, n: new Map() }));
    const m = k.n.get(area) ?? new Map<BreedId, number>();
    k.n.set(area, m);
    m.set(breed, (m.get(breed) ?? 0) + 1);
    for (const p of this.pedidos('active')) {
      if (p.area !== area || (p.breed !== undefined && p.breed !== breed)) continue;
      p.done++;
      if (p.done >= p.count) {
        p.state = 'done';
        p.paid = this.pay(p.reward.seconds, area);
        this.paid.pedido += p.paid;
        this.sim.events.push({ type: 'pedido', id: p.id, state: 'done', amount: p.paid });
      }
    }
  }

  // --- estado: facts with a one-key verb (from El celu) -------------------------------

  private stepEstado(): void {
    const sim = this.sim;
    const now = sim.time;
    for (const a of sim.openAreas()) {
      if (now - (this.lastEstado.get(a) ?? -Infinity) < INBOX.feedGap * 60) continue;
      const e = this.estadoFor(a);
      if (!e) continue;
      this.lastEstado.set(a, now);
      this.add({ kind: 'estado', id: 0, t: now, area: a, from: this.sender(a), ...e });
      // One a second at most: the rest wait for the next tick.
      return;
    }
  }

  /** What the inbox would say about a place now (null: nothing worth a message). */
  private estadoFor(a: AreaId): Pick<EstadoItem, 'text' | 'vars' | 'verb' | 'loud'> | null {
    const sim = this.sim;
    const b = sim.business;
    if (!hasRule(a)) {
      if (a !== 'villa') return null;
    } else if (!sim.local.goalDone(a)) {
      // A place nobody walked yet: go and meet it.
      if (a === sim.area || (b.local[a]?.goal ?? 0) > 0) return null;
      return { text: 'inbox.estado.new', vars: {}, verb: { do: 'go', area: a }, loud: true };
    } else if (!infraBought(b, a)) {
      return { text: 'inbox.estado.inaugurate', vars: {}, verb: { do: 'inaugurate', area: a } };
    }
    // Inaugurated: free circuits (unless a policy hires there), then a capability circuit on offer.
    const pol = sim.policy[a] ?? 'manual';
    const free = sim.slotsIn(a) - sim.employeesIn(a).length;
    if (free > 0 && pol !== 'completo' && sim.canHire(a) !== 'locked' && !(pol === 'cubierto' && sim.employeesIn(a).length >= Math.ceil(sim.circuitsIn(a) / 2)))
      return { text: 'inbox.estado.hire', vars: { n: free }, verb: { do: 'hire', area: a } };
    const cap = free <= 0 && pol !== 'completo' ? sim.capCircuitsOffered(a)[0] : undefined;
    if (cap) return { text: 'inbox.estado.equip', vars: { cap }, verb: { do: 'equip', area: a } };
    return null;
  }

  /** Whether an estado's verb can be done now ('travel': the UI travels). */
  verbState(v: Verb): BuyResult | 'travel' {
    const sim = this.sim;
    switch (v.do) {
      case 'go':
        return sim.area === v.area || !sim.areaOpen(v.area) ? 'locked' : 'travel';
      case 'inaugurate':
        return sim.canBuyInfra(v.area);
      case 'hire':
        return sim.canHire(v.area);
      case 'equip': {
        const cap = sim.capCircuitsOffered(v.area)[0];
        return cap ? sim.canBuyCapCircuit(v.area, cap) : 'locked';
      }
      default:
        return 'locked';
    }
  }

  /** Price of an estado's verb (0: none). */
  verbCost(v: Verb): number {
    const sim = this.sim;
    if (v.do === 'hire' || v.do === 'equip') return sim.hireCost(v.area);
    if (v.do === 'inaugurate' && hasRule(v.area)) return sim.local.canBuyInfra(v.area) === 'max' ? 0 : infraCostOf(sim, v.area);
    return 0;
  }

  /** Do an estado's verb from the desk ('travel': the caller travels, it needs the scene). */
  act(id: number): BuyResult | 'travel' {
    const i = this.item(id);
    if (!i || i.kind !== 'estado' || !i.verb) return 'locked';
    const v = i.verb;
    const sim = this.sim;
    let r: BuyResult | 'travel';
    switch (v.do) {
      case 'go':
        r = this.verbState(v);
        break;
      case 'inaugurate':
        r = sim.buyInfra(v.area);
        break;
      case 'hire':
        r = sim.hire(v.area);
        break;
      case 'equip': {
        const cap = sim.capCircuitsOffered(v.area)[0];
        r = cap ? sim.buyCapCircuit(v.area, cap) : 'locked';
        break;
      }
      default:
        r = 'locked';
    }
    if (r === 'ok' || r === 'travel') this.dismiss(id);
    return r;
  }

  // --- pedidos (from La compu) -------------------------------------------------------

  private stepPedidos(): void {
    const now = this.sim.time;
    for (const p of this.pedidos('active'))
      if (now >= p.deadline) {
        p.state = 'expired';
        this.sim.events.push({ type: 'pedido', id: p.id, state: 'expired', amount: 0 });
      }
    if (this.nextPedido === null) this.nextPedido = now + 30;
    if (now < this.nextPedido) return;
    this.nextPedido = now + between(this.rng, INBOX.pedidoEvery);
    const offer = this.makePedido();
    if (!offer) return;
    // Three offers at most: the oldest one leaves.
    const offered = this.pedidos('offered');
    if (offered.length >= INBOX.pedidosOffered) offered[0]!.state = 'expired';
    this.add(offer);
  }

  /** A pedido the robots of a place can meet: a breed (or any dog) of its recent walks, about 60% of its pace. */
  private makePedido(): PedidoItem | null {
    const sim = this.sim;
    const busy = new Set(this.pedidos().filter((p) => p.state === 'offered' || p.state === 'active').map((p) => p.area));
    const places = sim.openAreas().filter((a) => infraBought(sim.business, a) && sim.employeesIn(a).some((e) => e.route) && !busy.has(a));
    /** Walks per breed in a place over the last 2 minutes. */
    const walksIn = (a: AreaId): Map<BreedId, number> => {
      const out = new Map<BreedId, number>();
      for (const k of this.buckets) for (const [br, n] of k.n.get(a) ?? []) out.set(br, (out.get(br) ?? 0) + n);
      return out;
    };
    const total = (m: Map<BreedId, number>) => [...m.values()].reduce((x, y) => x + y, 0);
    const candidates = places.filter((a) => total(walksIn(a)) >= 4);
    if (candidates.length === 0) return null;
    const area = this.rng.pick(candidates);
    const recent = walksIn(area);
    const any = this.rng.chance(0.3);
    // A breed in proportion to its walks there.
    let breed: BreedId | undefined;
    if (!any) {
      let r = this.rng.range(0, total(recent));
      for (const [br, n] of recent) {
        breed = br;
        if ((r -= n) <= 0) break;
      }
    }
    const perMin = (breed ? (recent.get(breed) ?? 0) : total(recent)) / 2;
    const window = Math.round(between(this.rng, INBOX.pedidoMinutes) * 60);
    const count = Math.max(3, Math.round((perMin * window) / 60 * this.rng.range(0.45, 0.7)));
    const seconds = Math.round(between(this.rng, INBOX.pedidoSeconds));
    return {
      kind: 'pedido', id: 0, t: sim.time, area, from: this.sender(area, breed), breed, count, done: 0, window, deadline: Infinity,
      reward: { seconds }, state: 'offered',
    };
  }

  /** Accept an offered pedido (two active at most): its clock starts now. */
  accept(id: number): boolean {
    const p = this.item(id);
    if (!p || p.kind !== 'pedido' || p.state !== 'offered') return false;
    if (this.pedidos('active').length >= INBOX.pedidosActive) return false;
    p.state = 'active';
    p.deadline = this.sim.time + p.window;
    this.dismiss(id);
    return true;
  }

  // --- oportunidades (from La oficina) -------------------------------------------------

  private stepOportunidades(): void {
    const sim = this.sim;
    const now = sim.time;
    if (this.nextOportunidad === null) this.nextOportunidad = now + between(this.rng, INBOX.oportunidadEvery);
    if (now < this.nextOportunidad) return;
    // One at a time, and none in the first five minutes of a new place.
    const opened = Math.max(...[...this.openedAt.values()].filter((t) => Number.isFinite(t)), -Infinity);
    if (this.oportunidades(true).length > 0 || now - opened < INBOX.quietAfterOpening) {
      this.nextOportunidad = Math.max(now + 30, opened + INBOX.quietAfterOpening);
      return;
    }
    const o = this.makeOportunidad();
    this.nextOportunidad = now + between(this.rng, INBOX.oportunidadEvery);
    if (o) this.add(o);
  }

  private makeOportunidad(): OportunidadItem | null {
    const sim = this.sim;
    const b = sim.business;
    const inaug = sim.openAreas().filter((a) => infraBought(b, a));
    if (inaug.length === 0) return null;
    const where: Record<OportunidadType, AreaId[]> = {
      vip: inaug.filter((a) => sim.employeesIn(a).some((e) => e.route)),
      seBusca: inaug,
      sinColectivos: inaug.filter((a) => (BARRIO_IDS as readonly AreaId[]).includes(a)),
      carpinchos: infraBought(b, 'tigre') ? inaug.filter((a) => WATER.includes(a)) : [],
    };
    // A type you have not answered in person yet comes first, half the time.
    const types = OPORTUNIDAD_TYPES.filter((ty) => where[ty].length > 0);
    if (types.length === 0) return null;
    const fresh = types.filter((ty) => !b.legacy.firsts.oportunidades.includes(ty));
    const type = fresh.length > 0 && this.rng.chance(0.5) ? this.rng.pick(fresh) : this.rng.pick(types);
    const area = this.rng.pick(where[type]);
    return {
      kind: 'oportunidad', id: 0, t: sim.time, area, from: this.sender(area), type,
      deadline: sim.time + INBOX.oportunidadLife, reward: { seconds: INBOX.oportunidadSeconds },
    };
  }

  /** Whether an oportunidad can be answered in person now (you stand in its place). */
  canAnswerHere(id: number): boolean {
    const o = this.item(id);
    return !!o && o.kind === 'oportunidad' && this.isOpen(o) && this.sim.area === o.area;
  }

  /** It would pay double and a figurita: its type was never answered in person. */
  firstHere(type: OportunidadType): boolean {
    return !this.sim.business.legacy.firsts.oportunidades.includes(type);
  }

  /**
   * Answer an oportunidad: the same 18 s from afar or in person; the first
   * time a type is answered in person, double and a figurita (Legacy.firsts).
   */
  answer(id: number, how: 'afar' | 'here'): number | null {
    const o = this.item(id);
    if (!o || o.kind !== 'oportunidad' || !this.isOpen(o)) return null;
    if (how === 'here' && this.sim.area !== o.area) return null;
    const firsts = this.sim.business.legacy.firsts.oportunidades;
    const first = how === 'here' && !firsts.includes(o.type);
    let seconds = o.reward.seconds;
    if (first) {
      firsts.push(o.type);
      seconds *= INBOX.oportunidadFirstHere;
      this.presenceSeconds += seconds - o.reward.seconds;
    }
    o.answered = how;
    o.first = first;
    o.paid = this.pay(seconds, o.area);
    this.paid.oportunidad += o.paid;
    if (first && seconds > 0) this.firstPaid.oportunidad += o.paid * (seconds - o.reward.seconds) / seconds;
    this.sim.events.push({ type: 'oportunidad', id, how, amount: o.paid, first, kind: o.type, area: o.area });
    this.dismiss(id);
    return o.paid;
  }

  // --- save (v12, M5a) -------------------------------------------------------------------

  /** What the save keeps: the messages, the clocks (as seconds from now) and the fiesta hosts. JSON-safe. */
  toSave(): InboxSave {
    const now = this.sim.time;
    const rel = (t: number) => (Number.isFinite(t) ? t - now : null);
    return {
      items: this.items.map((i) => {
        const o: Record<string, unknown> = { ...i, t: i.t - now };
        if (i.kind === 'pedido') o.deadline = rel(i.deadline);
        if (i.kind === 'oportunidad') o.deadline = i.deadline - now;
        if (i.kind === 'fiesta') Object.assign(o, { starts: i.starts - now, ends: i.ends - now });
        return o;
      }),
      hosted: Object.fromEntries(Object.entries(this.hosted).map(([a, t]) => [a, t! - now])),
      volume: this.buckets.map(k => ({
        t: k.t - now, walks: [...k.n].flatMap(([area, breeds]) => [...breeds].map(([breed, n]): [AreaId, BreedId, number] => [area, breed, n])),
      })),
      opened: Object.fromEntries([...this.openedAt].filter(([, t]) => Number.isFinite(t)).map(([a, t]) => [a, t - now])),
      nextPedido: this.nextPedido === null ? null : this.nextPedido - now,
      nextOportunidad: this.nextOportunidad === null ? null : this.nextOportunidad - now,
      presenceSeconds: this.presenceSeconds,
      paid: { ...this.paid },
    };
  }

  /** Load what toSave kept (times are seconds from the save's now). Unknown shapes are dropped. */
  fromSave(raw: unknown): void {
    if (!raw || typeof raw !== 'object') return;
    const r = raw as Partial<InboxSave>;
    const now = this.sim.time;
    const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
    const kinds = ['estado', 'pedido', 'oportunidad', 'fiesta'];
    this.items = [];
    for (const x of Array.isArray(r.items) ? r.items : []) {
      if (!x || typeof x !== 'object') continue;
      const i = x as Record<string, unknown>;
      if (!kinds.includes(i.kind as string) || !fin(i.id) || !fin(i.t) || typeof i.area !== 'string') continue;
      const item = { ...i, t: now + (i.t as number) } as unknown as InboxItem;
      if (item.kind === 'pedido') item.deadline = fin(i.deadline) ? now + i.deadline : Infinity;
      else if (item.kind === 'oportunidad') item.deadline = now + (fin(i.deadline) ? i.deadline : 0);
      else if (item.kind === 'fiesta') {
        if (!fin(i.starts) || !fin(i.ends)) continue;
        item.starts = now + i.starts;
        item.ends = now + i.ends;
      }
      this.items.push(item);
      this.nextId = Math.max(this.nextId, item.id + 1);
    }
    this.hosted = {};
    if (r.hosted && typeof r.hosted === 'object') for (const [a, t] of Object.entries(r.hosted)) if (fin(t)) this.hosted[a as AreaId] = now + t;
    if (Array.isArray(r.volume)) for (const k of r.volume) {
      if (!k || !fin(k.t) || k.t < -120 || k.t > 0 || !Array.isArray(k.walks)) continue;
      const n = new Map<AreaId, Map<BreedId, number>>();
      for (const row of k.walks) {
        if (!Array.isArray(row)) continue;
        const [area, breed, count] = row;
        if (!AREA_IDS.includes(area) || !BREED_IDS.includes(breed) || !Number.isSafeInteger(count) || count <= 0) continue;
        const breeds = n.get(area) ?? new Map<BreedId, number>();
        breeds.set(breed, count);
        n.set(area, breeds);
      }
      this.buckets.push({ t: now + k.t, n });
    }
    for (const a of AREA_IDS) {
      const t = r.opened?.[a];
      if (fin(t) && t <= 0) this.openedAt.set(a, now + t);
    }
    this.nextPedido = fin(r.nextPedido) ? now + r.nextPedido : null;
    this.nextOportunidad = fin(r.nextOportunidad) ? now + r.nextOportunidad : null;
    this.presenceSeconds = fin(r.presenceSeconds) ? r.presenceSeconds : 0;
    if (r.paid && typeof r.paid === 'object') for (const k of ['pedido', 'oportunidad', 'fiesta'] as const) if (fin(r.paid[k])) this.paid[k] = r.paid[k];
    // Messages are in the inbox again; slips come back one by one as usual.
    this.queue = this.items.filter((i) => this.isOpen(i)).map((i) => i.id);
    this.slips = [];
  }

  // --- the fiesta (FESTEJOS, M5a) -----------------------------------------------------

  /** The fiesta announced or in progress (null: none). */
  fiesta(): FiestaItem | null {
    const now = this.sim.time;
    for (let k = this.items.length - 1; k >= 0; k--) {
      const i = this.items[k]!;
      if (i.kind === 'fiesta' && now < i.ends) return i;
    }
    return null;
  }

  /** Places that can host: inaugurated and open (Villa too). */
  private hostCandidates(): AreaId[] {
    const sim = this.sim;
    return sim.openAreas().filter((a) => infraBought(sim.business, a));
  }

  /**
   * The next hosts in order (La oficina shows three): the inaugurated place
   * that has waited longest; one that never hosted goes first, oldest first.
   */
  nextHosts(n: number, skip: AreaId[] = []): AreaId[] {
    const order = (a: AreaId) => PLACE_CHAIN.indexOf(a as never);
    const when = { ...this.hosted };
    const cur = this.fiesta();
    if (cur) when[cur.area] = cur.starts;
    const out: AreaId[] = [];
    const cand = this.hostCandidates().filter((a) => !skip.includes(a));
    let t = this.sim.time;
    for (let k = 0; k < n && cand.length > 0; k++) {
      const pick = [...cand].sort((a, b) => (when[a] ?? -Infinity) - (when[b] ?? -Infinity) || order(a) - order(b))[0]!;
      out.push(pick);
      t += INBOX.fiestaEvery;
      when[pick] = t;
    }
    return out;
  }

  /** Seconds until the next fiesta starts (null: FESTEJOS not earned). */
  fiestaIn(): number | null {
    if (!this.sim.caps.earned('festejos')) return null;
    const cur = this.fiesta();
    const now = this.sim.time;
    if (cur) return Math.max(0, cur.starts - now);
    return INBOX.fiestaEvery - (((this.sim.caps.clock % INBOX.fiestaEvery) + INBOX.fiestaEvery) % INBOX.fiestaEvery);
  }

  /** Once a second: announce (2 min ahead), attend, and pay at the end. */
  private stepFiesta(): void {
    const sim = this.sim;
    const now = sim.time;
    // Pay the one that just ended.
    for (const i of this.items) {
      if (i.kind !== 'fiesta' || i.paid !== undefined || now < i.ends) continue;
      const b = sim.business;
      const inaug = this.hostCandidates();
      const todo = inaug.length > 0 && inaug.every((a) => b.completo.includes(a));
      const seconds = INBOX.fiestaSeconds * sim.local.atendida(i.area) * (todo ? INBOX.todoCompleto : 1);
      i.paid = this.pay(seconds, i.area);
      this.paid.fiesta += i.paid;
      sim.caps.addExtra('festejos', i.paid);
      sim.events.push({ type: 'fiesta', id: i.id, area: i.area, state: 'end', amount: i.paid, first: false });
    }
    if (!sim.caps.earned('festejos')) return;
    const cur = this.fiesta();
    // Attending: being in the host place while it celebrates.
    if (cur && now >= cur.starts && sim.area === cur.area && !cur.attended) {
      cur.attended = true;
      const firsts = sim.business.legacy.firsts.fiestas;
      if (!firsts.includes(cur.area)) {
        firsts.push(cur.area);
        cur.first = true;
        const amount = this.pay(INBOX.fiestaFirstHere, cur.area);
        this.presenceSeconds += INBOX.fiestaFirstHere;
        this.paid.fiesta += amount;
        this.firstPaid.fiesta += amount;
        sim.caps.addExtra('festejos', amount);
        sim.events.push({ type: 'fiesta', id: cur.id, area: cur.area, state: 'attended', amount, first: true });
      }
    }
    if (cur) return;
    const left = this.fiestaIn()!;
    if (left > INBOX.fiestaNotice) return;
    const host = this.nextHosts(1)[0];
    if (!host) return;
    const starts = now + left;
    this.hosted[host] = starts;
    this.add({ kind: 'fiesta', id: 0, t: now, area: host, from: this.sender(host), starts, ends: starts + INBOX.fiestaLength, name: `fiesta.${host}` as StringKey });
  }

  // --- slips ----------------------------------------------------------------------------

  /** Take a slip off the screen (its message stays in the inbox). */
  dismiss(id: number): void {
    this.slips = this.slips.filter((s) => s.item !== id);
    this.queue = this.queue.filter((q) => q !== id);
  }

  private stepSlips(): void {
    const now = this.sim.time;
    this.slips = this.slips.filter((s) => {
      const i = this.item(s.item);
      return !!i && this.isOpen(i) && now - s.shownAt < INBOX.slipLife;
    });
    this.queue = this.queue.filter((q) => {
      const i = this.item(q);
      return !!i && this.isOpen(i) && (!this.quiet || this.loud(i));
    });
    if (this.queue.length === 0 || this.slips.length >= INBOX.maxSlips || now - this.lastSlip < INBOX.slipGap) return;
    // A new place first, then the oldest.
    const k = Math.max(0, this.queue.findIndex((q) => this.loud(this.item(q)!)));
    const [id] = this.queue.splice(k, 1);
    this.slips.push({ item: id!, shownAt: now });
    this.slipTimes.push(now);
    this.lastSlip = now;
  }

  private loud(i: InboxItem): boolean {
    return i.kind === 'estado' && i.loud === true;
  }

  // --- helpers -----------------------------------------------------------------------------

  private add(item: InboxItem): void {
    item.id = this.nextId++;
    this.items.push(item);
    this.queue.push(item.id);
    this.sim.events.push({ type: 'inbox', id: item.id, kind: item.kind });
  }

  /** Old messages leave: estados over the last INBOX.keepEstado, finished pedidos and oportunidades after 10 minutes. */
  private prune(): void {
    const now = this.sim.time;
    const est = this.estados();
    const dropEst = new Set(est.slice(0, Math.max(0, est.length - INBOX.keepEstado)).map((e) => e.id));
    this.items = this.items.filter((i) => {
      if (dropEst.has(i.id)) return false;
      if (i.kind === 'pedido' && (i.state === 'done' || i.state === 'expired')) return now - i.t < 900;
      if (i.kind === 'oportunidad' && !this.isOpen(i)) return now - i.t < 900;
      return true;
    });
  }

  /** A home of the place writes, with its breed (or the breed asked for). */
  private sender(area: AreaId, breed?: BreedId): Sender {
    const homes = this.sim.clients.filter((c) => c.area === area && (breed === undefined || c.breed === breed));
    const c = homes.length > 0 ? this.rng.pick(homes) : this.rng.pick(this.sim.clients);
    return { home: Math.max(0, Math.min(2, c.tier)) as 0 | 1 | 2, breed: c.breed };
  }

  /** Pay seconds of company income, booked as 'engine' in the place it came from. */
  private pay(seconds: number, area: AreaId): number {
    const amount = (seconds / 60) * companyIncome(this.sim.business, this.sim.time);
    if (amount > 0) this.sim.earn(amount, false, 'engine', area);
    return amount;
  }
}

function infraCostOf(_sim: SimWorld, area: AreaId): number {
  return hasRule(area) ? infraCost(area) : 0;
}
