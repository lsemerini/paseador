/**
 * Local rules: what makes each place play differently (numbers in config/local.ts).
 *
 * Every place past Villa del Parque has a problem that keeps automation there
 * at LOCAL.preInfraAutoMul (10%), a thing you do there by hand, and an
 * infrastructure that fixes it and inaugurates the place:
 *
 *   palermo     caniles: your dogs that run through one pay x2 | Canil propio: employees charge there too
 *   nordelta    garita: a loop around the lake pays x2       | Permiso de la garita: robots get in
 *   uruguay     share a mate at the door first; those pay x2  | Termo robot: robots serve mate (tips)
 *   chile       quiltros follow you; take them to a door: adopted (paid, a new client) | Refugio
 *   brasil      San Pablo: one tower fills your pack (whole block at once);
 *               Río: beach walks pay x3, robots sink in the sand | Orugas y pasarelas
 *   peru        glide from Lima's Malecón to the beach (x2.5) | Impermeabilizado: robots take the shortcut
 *   colombia    Bogotá's ciclovía speeds you up, walks count double there | Cargadores: robots too
 *   luna        hop over craters                              | Botas magnéticas
 *   marte       storms: get to a dome door or lose your dogs  | Cúpula anti-tormenta
 *   caballito   board the tram at a parada while it stops: ride to the next one, x2 | Abono: employees x2
 *   recoleta    portico -> Evita -> portico in one walk: x2; cats make dogs pull; La Biela tip | Convenio
 *   belgrano    the dragon (sim-owned, up and down Arribeños) blesses dogs near it: x2 | Farolitos: under the arch
 *   microcentro red lights block the 9 de Julio; cross it without standing still: x2 | Onda verde
 *   laboca      dogs stop to watch the tango; through Caminito without a stall: x2 | Pase de Caminito
 *   puertomadero the Puente de la Mujer turns open every ~20 s (bell first); cross it with dogs before it does: x2 | Llave del puente
 *   tigre       island walks pay x2 (round by the footbridge)  | Lancha propia: piers become a shortcut
 *   nordelta    (also) pet a carpincho: it counts as a lakeside flag
 *   argentina   take a dog to another city: x2                | Ruta 40: robots x1.25
 *   paraguay    stop for a tereré: the walk pays x2            | Tereré robot: robots passing x1.25
 *   bolivia     ride the teleférico: x2, and the ride counts as walked | Pase: robots x1.25, full speed
 *   ecuador     the escalinata counts double; the mirador pays x2 | Funicular: robots too
 *   venezuela   up the Ávila by cable car: walk done, x2; Cota Mil counts double | Teleférico propio
 *   guianas     each border on a ferry: x2, both x3            | Ferry trinacional: robots too
 *   peru / brasil / colombia extras: Plazas de Armas, every beach + Lacerda elevator, nearest ciclovía + Comuna 13
 *
 * Rules are per area (config/local.ts RULES); where the old city's geometry
 * matters (Lima's Malecón, Bogotá's ciclovía, San Pablo's towers, Nordelta's
 * lake) it is measured from that part's anchor (world/map.ts districtAnchor).
 *
 * Hands (M3, docs/core/07-proposal.md §4.1): a full pack walked by hand in a
 * place pays LOCAL.pioneerSeconds (6 s) of what the place still lacks,
 * `placeCeiling × (1 − atendida)`, never less than the normal walk, double for
 * a dog that did the local thing (handWorth). While you open a place its
 * ceiling is live: its planned share of what the ground earns elsewhere (ledger
 * entries with src 'ground': air and engine income never count, so a balloon
 * fleet doesn't make a hand walk worth more). At the inauguration the ceiling
 * is frozen in dollars (LocalState.ceiling): buying the infrastructure never
 * lowers what a walk pays that day, and an old place is never worth more by
 * hand than it was on its day, staffed or not. Villa pays the normal walk.
 *
 * Moving things the rules depend on are owned here and drawn from here: the
 * tram's timetable, the dragon, the 9 de Julio's lights, the Puente de la
 * Mujer, Nordelta's carpinchos.
 *
 * API for the bot (sim/bot.ts) and the UI:
 *   areasNeedingInfra(sim)        open places whose infrastructure isn't bought, in map order
 *   isPioneering(sim, area?)      you are opening the place (its goal and pioneer walks count)
 *   pioneerPay(sim, area?)        what a dog walked by hand there pays at least now ($, handWorth)
 *   infraPrice(area)              its price (config/local.ts infraCost)
 *   canBuyInfra / buyInfra(sim, area)   'ok' | 'money' | 'max' | 'locked'
 *   ruleGoal(sim, area?)          what the rule wants the walker to do, with world-px targets (every place)
 *   sim.local                     the LocalRules instance (state the renderer draws)
 */
import { BREEDS } from '../config/breeds';
import { INFRA, LOCAL, RULE_AREAS, hasRule, hasRuleKind, infraCost, type RuleArea } from '../config/local';
import { deviceLevel } from '../config/devices';
import { CRATERS, CRATER_IDS, craterInfraCost, isCrater, type CraterId } from '../config/craters';
import { CAPS, GOAL_POINTS, goalOf } from '../config/capabilities';
import { EFFECT } from '../config/upgrades';
import { ECONOMY } from '../config/economy';
import type { AreaId, DistrictId } from '../config/stages';
import { TUNING } from '../config/tuning';
import { nueveGreen } from '../world/barrios/microcentro';
import { districtAnchor } from '../world/map';
import { TILE, type LocationDef, type TileRect } from '../world/types';
import { createLocalState, maxTier, reach, walkPay, type Client, type LocalState } from './clients';
import type { DogState } from './dogs';
import type { LocalLabel } from './events';
import { buildSpots, centre, inRectPx, type Spots } from './localSpots';
import type { Vec } from './vec';
import { NO_INPUT, type MoveInput, type WalkerState } from './walker';
import type { BuyResult, Employee, Pack, SimWorld } from './world';

export interface Quiltro {
  home: Vec;
  pos: Vec;
  state: 'nap' | 'follow' | 'away';
  /** Sim time an adopted quiltro is replaced by a new one napping at home. */
  backAt: number;
}

export type StormPhase = 'calm' | 'warn' | 'storm';

/** What a place's rule wants the walker to do (for the bot and hints). Points in world px. */
export type RuleGoal =
  | { kind: 'none' }
  | { kind: 'canil'; rects: TileRect[] }
  | { kind: 'loop'; checkpoints: Vec[]; visited: number[] }
  | { kind: 'mate'; seconds: number }
  | { kind: 'adopt'; quiltros: Vec[]; following: number }
  | { kind: 'tower' }
  | { kind: 'beach'; rect: TileRect }
  | { kind: 'glide'; from: TileRect; to: TileRect }
  | { kind: 'ciclovia'; rows: [number, number]; rect: TileRect }
  | { kind: 'hop' }
  | { kind: 'shelter'; phase: StormPhase; doors: Vec[] }
  /** Caballito: the paradas, where the tram is and the stop it is standing at. */
  | { kind: 'tram'; stops: Vec[]; tram: Vec | null; stopped: number | null }
  /** Go to these points in order (Recoleta: portico, Evita, portico); `next` is the one due. */
  | { kind: 'route'; points: Vec[]; next: number }
  /** Get near something that moves (Belgrano's dragon). */
  | { kind: 'meet'; target: Vec }
  /** Microcentro: cross between these rows (px); which halves are green now. */
  | { kind: 'cross'; rows: [number, number]; north: boolean; south: boolean }
  /** Walk through / into any of these (Caminito, the island, a mirador, the ferries, another city...). */
  | { kind: 'zone'; rects: TileRect[] }
  /** Stand at one of these points for `seconds` (tereré, stations, the Ávila's door...). */
  | { kind: 'spots'; points: Vec[]; seconds: number };

/** What a pack has done so far on the rules that take more than one step. */
interface Run {
  /** Recoleta: 1 came in through the portico, 2 reached Evita. */
  cem: 0 | 1 | 2;
  /** Microcentro: crossing the 9 de Julio from one side; stood still too long. */
  wave: { from: 'n' | 's'; still: number; broke: boolean } | null;
  /** La Boca: px walked inside Caminito and whether a dog stalled meanwhile. */
  caminito: { d: number; stalled: boolean } | null;
  /** Puerto Madero: the side you stepped onto the deck from. */
  deck: 'n' | 's' | null;
}

const ruleMul = (area: RuleArea, player: boolean) => (player ? INFRA[area].ruleMul : INFRA[area].autoRuleMul);
const near = (a: Vec, b: Vec, r: number) => Math.hypot(a.x - b.x, a.y - b.y) <= r;

const tileRectPx = (r: TileRect): TileRect => ({ x: r.x * TILE, y: r.y * TILE, w: r.w * TILE, h: r.h * TILE });
const inPx = (r: TileRect, p: Vec) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
/** Part-local tile rect to world px (an old city's part of its country, Nordelta...). */
const localRect = (loc: LocationDef, d: DistrictId, x: number, y: number, w: number, h: number): TileRect => {
  const o = districtAnchor(loc, d);
  return tileRectPx({ x: o.x + x, y: o.y + y, w, h });
};
const localPt = (loc: LocationDef, d: DistrictId, x: number, y: number): Vec => {
  const o = districtAnchor(loc, d);
  return { x: (o.x + x) * TILE, y: (o.y + y) * TILE };
};

/** Nordelta's lakeside checkpoints (area tiles): west boulevard, north path, east boulevard, south path. */
const LAKE_MARKS: readonly [number, number][] = [[11.5, 24], [38.5, 15.8], [66.5, 24], [38.5, 35.5]];
/** Lima: the Malecón rows you glide from, and the beach at the foot of the cliff (area tiles). */
const MALECON = { y0: 29, y1: 31 };
const LIMA_BEACH = { y: 37, h: 2 };

/** Puerto Madero: the Puente de la Mujer's cycle (LOCAL.bridge). */
export type BridgePhase = 'closed' | 'warn' | 'turn' | 'open' | 'back';

export class LocalRules {
  /** Palermo: the canil in each park (world px). */
  readonly canils: TileRect[];
  /** Nordelta: checkpoints around the lake (world px). */
  readonly loopMarks: Vec[];
  /** Santiago's quiltros. */
  readonly quiltros: Quiltro[];
  /** Mars: dome doors you can shelter at (world px). */
  readonly shelters: Vec[];
  /** Lima: Malecón band and the beach below (world px). */
  readonly malecon: TileRect;
  readonly limaBeach: TileRect;
  /** Montevideo: the mate being shared at a door. */
  mate: { client: number; t: number } | null = null;
  /** Mars storm clock (s): set it to force a phase in tests. */
  stormT = 0;
  /** Seconds the current storm has caught you out in the open. */
  exposed = 0;
  /** Seconds pushing against a cliff / crater edge (Lima, Luna). */
  private push = 0;
  /** The new places' rule spots (world px). */
  readonly spots: Spots;
  /** Nordelta's carpinchos (sim-owned so petting one is a rule; PortenoLife draws them here). */
  readonly carpinchos: { pos: Vec; petT: number; cool: number; happyUntil: number }[];
  /** Caballito: riding the tram to stop `to`; the stop you just got off at (not boarding again there). */
  tramRide: { to: number } | null = null;
  private tramOff: number | null = null;
  /** Venezuela: up the Ávila until this sim time (you're away, the pack with you). */
  avilaUntil = 0;
  /** Puerto Madero: the Puente de la Mujer's phase and the seconds into it (stepBridge). */
  readonly bridge: { phase: BridgePhase; t: number } = { phase: 'closed', t: 0 };
  /** Its deck is off the grid (turning, open, turning back). */
  bridgeOpen = false;
  /** Who's sliding back off the deck as it starts to turn; robots already on it when the bell rang. */
  private bridgeSlides: { pos: Vec; from: Vec; to: Vec }[] = [];
  private readonly deckCrossing = new Set<WalkerState>();
  /** Recoleta: the dogs pull towards a cat until then; each cat's cooldown. */
  catPullUntil = 0;
  private readonly catCool: number[];
  /** The spot you're standing at for a stop-at rule, for the progress bar. */
  waiting: { at: Vec; t: number; need: number } | null = null;
  /** Stop-at timers by spot key; a spot re-arms once you step off it. */
  private readonly waits = new Map<string, { t: number; armed: boolean }>();
  /** Dog id -> (kind of bonus -> multiplier) earned by doing the local thing; they multiply. */
  private readonly tags = new Map<number, Map<string, number>>();
  /**
   * Dogs of your pack that did the local thing where the rule sets no tag
   * (Colombia's ciclovía, a hop on the Moon, a storm sat out at a dome door on
   * Mars): they count triple for the pioneer goal. Cleared with the tags.
   */
  private readonly did = new Set<number>();
  /** Per pack (by leader) progress on the multi-step rules. */
  private readonly runs = new Map<WalkerState, Run>();
  /** Argentina: the city each dog lives in. Guianas: the border rivers each dog crossed. La Boca: tango cooldowns. */
  private readonly homeCity = new Map<number, string>();
  private readonly borders = new Map<number, Set<number>>();
  private readonly tangoCool = new Map<number, number>();
  /** Dog id -> px walked on sand, and its odometer last step. */
  private readonly sand = new Map<number, { d: number; odo: number }>();
  /** Checkpoints each pack passed since its last loop (by leader). */
  private readonly loops = new Map<WalkerState, Set<number>>();
  /** Clients whose mate is done: their dog gets the mate bonus when it comes out. */
  private readonly mateReady = new Set<number>();
  private lastPhase: StormPhase = 'calm';

  constructor(private readonly sim: SimWorld) {
    const loc = sim.location;
    const pal = loc.areas.find((a) => a.id === 'palermo')?.rect;
    const inArea = (r: TileRect | undefined, x: number, y: number) => !!r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
    // The canil sits in the middle of each Palermo park.
    this.canils = loc.plazas
      .filter((p) => inArea(pal, p.x, p.y) && p.w >= LOCAL.canil.w + 2)
      .map((p) => tileRectPx({ x: p.x + Math.floor((p.w - LOCAL.canil.w) / 2), y: p.y + Math.floor((p.h - LOCAL.canil.h) / 2), w: LOCAL.canil.w, h: LOCAL.canil.h }));
    this.loopMarks = LAKE_MARKS.map(([x, y]) => localPt(loc, 'nordelta', x, y));
    const santiago = loc.areas.find((a) => a.id === 'chile')?.rect;
    this.quiltros = loc.props
      .filter((p) => p.kind === 'quiltro' && inArea(santiago, Math.floor(p.x), Math.floor(p.y)))
      .map((p) => ({ home: { x: p.x * TILE, y: p.y * TILE }, pos: { x: p.x * TILE, y: p.y * TILE }, state: 'nap' as const, backAt: 0 }));
    const marte = loc.areas.find((a) => a.id === 'marte')?.rect;
    this.shelters = [];
    for (const bl of loc.blocks)
      if (inArea(marte, bl.x, bl.y)) for (const b of bl.buildings) this.shelters.push({ x: (b.x + b.door + 0.5) * TILE, y: (bl.y + bl.h) * TILE + 4 });
    this.malecon = localRect(loc, 'lima', 0, MALECON.y0, 72, MALECON.y1 - MALECON.y0);
    this.limaBeach = localRect(loc, 'lima', 0, LIMA_BEACH.y, 72, LIMA_BEACH.h);
    this.spots = buildSpots(loc);
    this.carpinchos = this.spots.nordelta.carpinchos.map((pos) => ({ pos, petT: 0, cool: 0, happyUntil: 0 }));
    this.catCool = this.spots.recoleta.cats.map(() => 0);
  }

  /** A world-px point is inside a district (an old city's part of its country...). */
  inDistrict(p: Vec, d: DistrictId): boolean {
    const tx = Math.floor(p.x / TILE);
    const ty = Math.floor(p.y / TILE);
    return this.sim.location.districts.some((x) => x.id === d && x.rects.some((r) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h));
  }

  // --- state -------------------------------------------------------------------

  /** The saved state of a place's rule, or a crater base's (created on first use). */
  state(area: RuleArea | CraterId): LocalState {
    const b = this.sim.business;
    return (b.local[area] ??= createLocalState());
  }

  infra(area: AreaId): boolean {
    return !hasRule(area) || this.sim.business.local[area]?.infra === true;
  }

  /** You are this place's pioneer: it is open, has a rule, and no infrastructure yet. */
  pioneering(area: AreaId = this.sim.area): boolean {
    return hasRule(area) && !this.infra(area) && this.sim.areaOpen(area);
  }

  // --- what a hand walk is worth (M3, docs/core/07-proposal.md §4.1 "Hands") -------------

  /** Ground income ($/min) by place over the last 60 s, recounted once a sim second (or when the ledger was replaced). */
  private groundCache: { t: number; n: number; last: unknown; by: Map<AreaId, number>; total: number } | null = null;
  private ground(): { by: Map<AreaId, number>; total: number } {
    const t = Math.floor(this.sim.time);
    const b = this.sim.business;
    const c = this.groundCache;
    if (c && c.t === t && c.n === b.ledger.length && c.last === b.ledger[b.ledger.length - 1]) return c;
    const k = 60 / ECONOMY.incomeWindow;
    // Same second, entries only added since: add them (a full rescan on every walk paid was most of a late run's time).
    if (c && c.t === t && c.last !== undefined) {
      let i = b.ledger.length - 1;
      while (i >= 0 && b.ledger[i] !== c.last) i--;
      if (i >= 0) {
        for (let j = i + 1; j < b.ledger.length; j++) {
          const e = b.ledger[j]!;
          if (e.src !== 'ground') continue;
          c.total += e.amount * k;
          if (e.area) c.by.set(e.area, (c.by.get(e.area) ?? 0) + e.amount * k);
        }
        c.n = b.ledger.length;
        c.last = b.ledger[b.ledger.length - 1];
        return c;
      }
    }
    const since = this.sim.time - ECONOMY.incomeWindow;
    const by = new Map<AreaId, number>();
    let total = 0;
    for (const e of b.ledger) {
      if (e.t < since || e.src !== 'ground') continue;
      total += e.amount * k;
      if (e.area) by.set(e.area, (by.get(e.area) ?? 0) + e.amount * k);
    }
    this.groundCache = { t, n: b.ledger.length, last: b.ledger[b.ledger.length - 1], by, total };
    return this.groundCache;
  }

  /** What the robots and walkers of a place earned a minute, over the last 60 s (all places: no area). */
  groundIncome(area?: AreaId): number {
    const g = this.ground();
    return area === undefined ? g.total : (g.by.get(area) ?? 0);
  }

  /** Saves through v12 lack the rolling ledger. Only references first purchased
   * in that recovery minute can be topped up, once, as the history fills. */
  recoveringUntil = 0;
  readonly pendingCeilings = new Set<RuleArea>();

  finishRecovery(): void {
    if (this.recoveringUntil <= 0 || this.sim.time < this.recoveringUntil) return;
    for (const area of this.pendingCeilings) {
      const state = this.state(area);
      if (state.infra) state.ceiling = Math.max(state.ceiling ?? 0, this.groundIncome(area), this.plannedCeiling(area));
    }
    this.pendingCeilings.clear();
    this.recoveringUntil = 0;
  }

  /** Ground income of every place but this one. */
  groundIncomeElsewhere(area: AreaId): number {
    const g = this.ground();
    return Math.max(0, g.total - (g.by.get(area) ?? 0));
  }

  /** A place's (or the Moon's) planned share of ground income when mature (config/capabilities.ts). */
  share(area: RuleArea): number {
    return Math.min(0.9, CAPS[area].share ?? 0.4);
  }

  /** What a place is planned to earn while you open it: its share of everything the ground earns. */
  plannedCeiling(area: RuleArea): number {
    const sh = this.share(area);
    return (sh / (1 - sh)) * this.groundIncomeElsewhere(area);
  }

  /**
   * A place's ceiling ($/min): live while you open it (its planned share of
   * the ground elsewhere), frozen in dollars from its inauguration; never
   * under what it earns now.
   */
  placeCeiling(area: RuleArea): number {
    const own = this.groundIncome(area);
    if (this.infra(area)) return Math.max(own, this.state(area).ceiling ?? 0);
    return Math.max(own, this.plannedCeiling(area));
  }

  /** The demand meter's atendida of a place, read once a sim second. */
  private attCache = new Map<AreaId, { t: number; v: number }>();
  atendida(area: AreaId): number {
    const t = Math.floor(this.sim.time);
    const hit = this.attCache.get(area);
    if (hit && hit.t === t) return hit.v;
    const v = Math.max(0, Math.min(1, this.sim.demand.of(area).atendida));
    this.attCache.set(area, { t, v });
    return v;
  }

  /**
   * What a dog walked by hand in a place is worth at least ($): a full pack
   * (your leashes) pays LOCAL.pioneerSeconds of what the place still lacks,
   * placeCeiling × (1 − atendida). Villa: 0 (it pays the normal walk).
   */
  handWorth(area: AreaId): number {
    if (!hasRule(area)) return 0;
    const b = this.sim.business;
    return ((LOCAL.pioneerSeconds / 60) * this.placeCeiling(area) * (1 - this.atendida(area))) / Math.max(1, b.capacity);
  }

  /** Least a dog walked by hand pays now where you are (or in `area`): handWorth (the old name of the HUD's pioneer line). */
  pioneerFloor(area: AreaId = this.sim.area): number {
    return this.handWorth(area);
  }

  /** A hand delivery's pay: the normal walk with its local bonus, or the place's hand worth (×2 when the dog did the local thing). */
  private byHand(area: AreaId, dogId: number, base: number): number {
    const worth = this.handWorth(area) * (this.didLocal(dogId) ? 2 : 1);
    return Math.max(base * this.tag(dogId), worth);
  }

  /** Points a dog brings to a pioneer goal: 3 if it did the local thing, ×2 with the Propulsores (M3). */
  private goalPoints(dogId: number): number {
    const boost = EFFECT.boosters(this.sim.business.upgrades.propulsores ?? 0);
    return (this.didLocal(dogId) ? GOAL_POINTS.local : GOAL_POINTS.plain) * boost;
  }

  // --- the Moon's crater bases (config/craters.ts) ------------------------------------

  /** A crater base's infrastructure is bought. */
  craterInfra(id: CraterId): boolean {
    return this.sim.business.local[id]?.infra === true;
  }

  /** You are a crater base's pioneer: it is founded and has no infrastructure yet. */
  craterPioneering(id: CraterId): boolean {
    return this.sim.business.openedAt[id] !== undefined && !this.craterInfra(id);
  }

  canBuyCraterInfra(id: CraterId): BuyResult {
    if (this.craterInfra(id)) return 'max';
    if (this.sim.missing(`infra:${id}`).length > 0) return 'locked';
    // Its pioneer goal first (config/capabilities.ts CRATER_GOAL).
    if (!this.goalDone(id)) return 'locked';
    return this.sim.business.money >= craterInfraCost(id) ? 'ok' : 'money';
  }

  buyCraterInfra(id: CraterId): BuyResult {
    const r = this.canBuyCraterInfra(id);
    if (r !== 'ok') return r;
    const cost = craterInfraCost(id);
    this.sim.business.money -= cost;
    const st = this.state(id);
    st.infra = true;
    this.sim.events.push({ type: 'crater', crater: id, step: 'infra', cost, mul: CRATERS[id].moonMul });
    return 'ok';
  }

  /**
   * A crater client's walk: the base's own cycle (pioneer, then robots x
   * autoBonus), the Moon's hop bonus on top. By hand a crater door pays the
   * Moon's hand worth; the base's own state only counts its goal.
   */
  private craterPay(id: CraterId, dogId: number, auto: boolean, base: number): { amount: number; pioneer: boolean } {
    const m = this.tag(dogId);
    if (auto) return { amount: this.craterInfra(id) ? base * CRATERS[id].autoBonus * m : base * LOCAL.preInfraAutoMul, pioneer: false };
    const amount = this.byHand('luna', dogId, base);
    if (!this.craterPioneering(id)) return { amount, pioneer: false };
    const st = this.state(id);
    st.walks++;
    st.earned += amount;
    this.addGoal(id, this.goalPoints(dogId));
    return { amount, pioneer: true };
  }

  // --- pioneer goals and capabilities (config/capabilities.ts) -------------------------

  /** A place's (or crater base's) pioneer goal is done: its capability is earned. */
  goalDone(area: AreaId | CraterId): boolean {
    if (area === 'villa') return true;
    if (!isCrater(area) && this.sim.business.legacy.known?.includes(area)) return true;
    return this.sim.business.local[area as RuleArea | CraterId]?.cap === true;
  }

  /** Dog-points of a place's goal so far, and what it needs. */
  goalProgress(area: RuleArea | CraterId): { points: number; need: number } {
    const need = goalOf(area);
    const st = this.sim.business.local[area];
    return { points: this.goalDone(area) ? need : Math.min(need, st?.goal ?? 0), need };
  }

  /**
   * The dog did the local thing on this walk: its place's rule tagged it (any
   * kind but La Biela's tip, a café stop that is not Recoleta's rule), or it
   * was in your pack for a rule that sets no tag (the set `did`).
   */
  didLocal(dogId: number): boolean {
    if (this.did.has(dogId)) return true;
    for (const [kind, mul] of this.tags.get(dogId) ?? []) if (kind !== 'tip' && mul > 1) return true;
    return false;
  }

  /** Points towards a pioneer goal; at the goal the capability is earned (and stays). */
  addGoal(area: RuleArea | CraterId, points: number): void {
    const st = this.state(area);
    if (st.cap) return;
    if (!isCrater(area) && this.sim.business.legacy.known?.includes(area) && !st.infra) return;
    const need = goalOf(area);
    st.goal = Math.min(need, st.goal + points);
    if (st.goal < need) return;
    st.cap = true;
    this.sim.events.push({ type: 'capability', area, id: isCrater(area) ? null : CAPS[area].id });
    if (!isCrater(area)) this.sim.caps.onCapability(area);
  }

  /** Your pack's client dogs did a rule that sets no tag. */
  private markPack(): void {
    for (const d of this.sim.player.dogs) if (d.clientId !== null) this.did.add(d.id);
  }

  canBuyInfra(area: AreaId): BuyResult {
    if (!hasRule(area)) return 'max';
    if (this.infra(area)) return 'max';
    if (!this.sim.areaOpen(area) || this.sim.missing(`infra:${area}`).length > 0) return 'locked';
    // Its pioneer goal first: you inaugurate a place you have walked (config/capabilities.ts).
    if (!this.goalDone(area)) return 'locked';
    return this.sim.business.money >= infraCost(area) ? 'ok' : 'money';
  }

  buyInfra(area: AreaId): BuyResult {
    const r = this.canBuyInfra(area);
    if (r !== 'ok' || !hasRule(area)) return r;
    const cost = infraCost(area);
    this.sim.business.money -= cost;
    const st = this.state(area);
    // The ceiling freezes in dollars today (M3): an old place never follows the empire again.
    st.ceiling = Math.max(this.groundIncome(area), this.plannedCeiling(area));
    if (this.sim.time < this.recoveringUntil) this.pendingCeilings.add(area);
    st.infra = true;
    // Returning generations still buy the infrastructure. Only then do their
    // familiar places recover the capability and the computer.
    if (!st.cap) this.addGoal(area, goalOf(area));
    const b = this.sim.business;
    if (b.legacy.retirements > 0 && b.device < deviceLevel('compu')) {
      b.device = deviceLevel('compu');
      this.sim.events.push({ type: 'device', device: 'compu', cost: 0 });
    }
    this.sim.events.push({ type: 'infra', area, cost });
    return 'ok';
  }

  // --- pay -----------------------------------------------------------------------

  /** Multiplier a dog earned by doing its place's things (each kind of bonus once; they multiply). */
  tag(dogId: number): number {
    let m = 1;
    for (const v of this.tags.get(dogId)?.values() ?? []) m *= v;
    return m;
  }

  private setTag(dog: DogState, mul: number, kind = 'rule'): boolean {
    if (dog.clientId === null) return false;
    let t = this.tags.get(dog.id);
    if (!t) this.tags.set(dog.id, (t = new Map()));
    if ((t.get(kind) ?? 1) >= mul) return false;
    t.set(kind, mul);
    return true;
  }

  /** Tag every client dog of a pack; how many got it now. */
  private tagPack(pack: Pack, mul: number, kind = 'rule'): number {
    let n = 0;
    for (const d of pack.dogs) if (this.setTag(d, mul, kind)) n++;
    return n;
  }

  /** A bonus for the player to see (LocalView floats it). */
  private bonus(area: RuleArea, label: LocalLabel, p: Vec, mul: number): void {
    this.sim.events.push({ type: 'local', area, kind: 'bonus', label, x: p.x, y: p.y, n: mul });
  }

  /**
   * What a finished walk in `c.area` pays. `base` is the normal pay (robot pay and
   * growth included). Automation: 10% before the infrastructure, then the
   * rule's bonus. By hand: the normal walk with the dog's rule bonus, or the
   * place's hand worth (handWorth), whichever is more; Villa the normal walk.
   */
  pay(c: Client, dogId: number, auto: boolean, base: number): { amount: number; pioneer: boolean } {
    if (isCrater(c.district)) return this.craterPay(c.district, dogId, auto, base);
    const area = c.area;
    if (!hasRule(area)) return { amount: base, pioneer: false };
    const infra = this.infra(area);
    if (auto) {
      if (!infra) return { amount: base * LOCAL.preInfraAutoMul, pioneer: false };
      return { amount: base * INFRA[area].autoBonus * this.tag(dogId) * this.refugioMul(area), pioneer: false };
    }
    const amount = this.byHand(area, dogId, base);
    if (!this.pioneering(area)) return { amount, pioneer: false };
    const st = this.state(area);
    st.walks++;
    st.earned += amount;
    this.addGoal(area, this.goalPoints(dogId));
    return { amount, pioneer: true };
  }

  /** Chile after the Refugio: every quiltro adopted adds 5% to robot walks there (up to x2). */
  private refugioMul(area: RuleArea): number {
    if (!hasRuleKind(area, 'quiltros')) return 1;
    return Math.min(2, 1 + 0.05 * (this.sim.business.local[area]?.adopted ?? 0));
  }

  /** A dog left a pack (delivered, sent home): forget its tags. */
  forget(dogId: number): void {
    this.tags.delete(dogId);
    this.did.delete(dogId);
    this.sand.delete(dogId);
    this.homeCity.delete(dogId);
    this.borders.delete(dogId);
    this.tangoCool.delete(dogId);
  }

  // --- movement ------------------------------------------------------------------

  /** Speed multiplier for a pack's leader. `robot`: null for the player. */
  speedMul(w: WalkerState, area: AreaId, robot: boolean | null): number {
    if (hasRuleKind(area, 'ciclovia') && (robot === null || this.infra(area)) && this.groundAt(w.pos) === 'v') return LOCAL.cicloviaSpeed;
    if (hasRuleKind(area, 'beach') && robot === true && !this.infra(area) && this.groundAt(w.pos) === 's') return LOCAL.robotSandSpeed;
    // Recoleta: a cat, and the dogs pull you towards it.
    if (area === 'recoleta' && robot === null && this.sim.time < this.catPullUntil) return LOCAL.cat.slow;
    // La Paz: robots crawl up the zigzag until the pass.
    if (area === 'bolivia' && robot === true && !this.infra(area) && this.spots.bolivia.zigzag.some((r) => inRectPx(r, w.pos))) return LOCAL.zigzagRobotSpeed;
    return 1;
  }

  /** How much a px walked at (x, y) counts towards a dog's walk (ciclovías, Quito's escalinata, the Cota Mil). */
  walkBonus(x: number, y: number): number {
    if (this.groundAt({ x, y }) === 'v') return LOCAL.cicloviaWalk;
    const p = { x, y };
    if (inRectPx(this.spots.ecuador.stairs, p) || inRectPx(this.spots.venezuela.cotaMil, p)) return LOCAL.stairsWalk;
    return 1;
  }

  /** The player's input this step: none while riding the tram or up the Ávila. */
  input(input: MoveInput): MoveInput {
    return this.tramRide || this.sim.time < this.avilaUntil ? NO_INPUT : input;
  }

  /** Is the player out of sight (in the tram, up the Ávila)? */
  away(): boolean {
    return this.tramRide !== null || this.sim.time < this.avilaUntil;
  }

  /** Microcentro: is that half of the 9 de Julio's crossings green? After the Onda verde both turn green together. */
  avenueGreen(south: boolean): boolean {
    return nueveGreen(this.sim.time, south && !this.infra('microcentro'));
  }

  /**
   * After a pack's leader moved from `prev`: a red light on the 9 de Julio
   * keeps it off that carriageway (it waits on the island or the vereda).
   * Robots with the Onda verde cross freely.
   */
  gate(w: WalkerState, prev: Vec, area: AreaId, robot: boolean | null): void {
    if (area !== 'microcentro' || (robot !== null && this.infra(area))) return;
    const s = this.spots.microcentro;
    for (const [half, south] of [[s.north, false], [s.south, true]] as const) {
      const inNow = w.pos.y >= half[0] && w.pos.y < half[1];
      const inBefore = prev.y >= half[0] && prev.y < half[1];
      if (inNow && !inBefore && !this.avenueGreen(south)) {
        w.pos.y = prev.y;
        w.vel.y = 0;
      }
    }
  }

  private groundAt(p: Vec): string {
    return this.sim.location.ground[Math.floor(p.y / TILE)]?.[Math.floor(p.x / TILE)] ?? '';
  }

  // --- pickups -------------------------------------------------------------------

  /**
   * The player is at an available client's door with room in the pack. In
   * Uruguay the dog only comes out after a mate: stand there LOCAL.mateTime.
   */
  allowPickup(c: Client, dt: number): boolean {
    if (!hasRuleKind(c.area, 'mate') || !hasRule(c.area)) return true;
    const area = c.area;
    // Already sharing a mate at another door in reach: finish that one first
    // (with two doors in reach the mate used to restart at every step).
    if (this.mate && this.mate.client !== c.id) {
      const other = this.sim.clients.find((x) => x.id === this.mate!.client);
      const w = this.sim.walker.pos;
      if (other && other.status === 'available' && Math.hypot(w.x - other.door.x, w.y - other.door.y) <= reach(this.sim.business)) return false;
    }
    if (this.mate?.client !== c.id) {
      this.mate = { client: c.id, t: 0 };
      this.sim.events.push({ type: 'local', area, kind: 'mate', x: c.door.x, y: c.door.y });
    }
    if (this.sim.walker.stepDist < 0.6) this.mate.t += dt;
    if (this.mate.t < LOCAL.mateTime) return false;
    this.mate = null;
    this.mateReady.add(c.id);
    this.sim.events.push({ type: 'local', area, kind: 'mateDone', x: c.door.x, y: c.door.y });
    return true;
  }

  /** A dog came out (player or employee). Uruguay: the mate's bonus. */
  onPickup(c: Client, dog: DogState, employee: number | null): void {
    if (employee === null && hasRule(c.area) && this.mateReady.delete(c.id)) this.setTag(dog, INFRA[c.area].ruleMul);
  }

  /**
   * Brasil, San Pablo's towers: the player picked up at a tower door; every other
   * available client of the same block hands over a dog too (until the pack is full).
   */
  towerExtras(c: Client): Client[] {
    if (!hasRuleKind(c.area, 'tower') || c.district !== 'saopaulo' || !c.home) return [];
    return this.sim.clients.filter((o) => o !== c && o.status === 'available' && o.district === c.district && o.home?.key === c.home!.key);
  }

  // --- per step ------------------------------------------------------------------

  step(dt: number, input: MoveInput): void {
    const sim = this.sim;
    const here = sim.area;
    const packs: { pack: Pack; area: AreaId; player: boolean }[] = [
      { pack: sim.player, area: here, player: true },
      ...sim.employees.map((e) => ({ pack: e as Pack, area: e.area, player: false })),
    ];
    // Colombia's ciclovía sets no tag: a dog of yours on it did the local thing.
    if (hasRuleKind(here, 'ciclovia')) for (const d of sim.player.dogs) if (d.clientId !== null && this.groundAt(d.pos) === 'v') this.did.add(d.id);
    for (const { pack, area, player } of packs) {
      if (pack.dogs.length === 0) continue;
      if (hasRuleKind(area, 'canil')) this.stepCanil(pack, player);
      else if (hasRuleKind(area, 'loop')) this.stepLoop(pack, player);
      if (hasRuleKind(area, 'beach') && hasRule(area)) this.stepBeach(pack, area, player);
      // The new places: by hand always, automation once the infrastructure is there.
      if (hasRule(area) && (player || this.infra(area))) this.stepPlace(pack, area, player, dt);
    }
    this.waiting = null;
    this.stepHand(dt, here);
    this.stepBridge(dt);
    if (this.mate) {
      const c = sim.clients.find((x) => x.id === this.mate!.client);
      if (!c || !hasRuleKind(here, 'mate') || Math.hypot(sim.walker.pos.x - c.door.x, sim.walker.pos.y - c.door.y) > reach(sim.business) + 6) this.mate = null;
    }
    this.stepQuiltros(dt, here);
    if (hasRuleKind(here, 'glide') || hasRuleKind(here, 'hop')) this.stepLeap(dt, input, here as RuleArea);
    else this.push = 0;
    this.stepStorm(dt, here);
  }

  /** Palermo: a dog inside a canil runs loose a moment and pays x2. Employees only once there's a Canil propio. */
  private stepCanil(pack: Pack, player: boolean): void {
    if (!player && !this.infra('palermo')) return;
    for (const d of pack.dogs)
      if (this.canils.some((r) => inPx(r, d.pos)) && this.setTag(d, INFRA.palermo.ruleMul) && player)
        this.sim.events.push({ type: 'local', area: 'palermo', kind: 'canil', x: d.pos.x, y: d.pos.y });
  }

  /** Nordelta: pass by the four lakeside checkpoints and every dog on the leash pays x2. */
  private stepLoop(pack: Pack, player: boolean): void {
    if (!player && !this.infra('nordelta')) return;
    const w = pack.walker;
    const seen = this.loopSeen(w);
    this.loopMarks.forEach((m, i) => {
      if (seen.has(i) || Math.hypot(w.pos.x - m.x, w.pos.y - m.y) > LOCAL.loopRadius) return;
      seen.add(i);
      if (player) this.sim.events.push({ type: 'local', area: 'nordelta', kind: 'loopMark', x: m.x, y: m.y, n: i });
    });
    this.closeLoop(pack, player);
  }

  private loopSeen(w: WalkerState): Set<number> {
    let seen = this.loops.get(w);
    if (!seen) this.loops.set(w, (seen = new Set()));
    return seen;
  }

  private closeLoop(pack: Pack, player: boolean): void {
    const seen = this.loopSeen(pack.walker);
    if (seen.size < this.loopMarks.length) return;
    seen.clear();
    const n = this.tagPack(pack, INFRA.nordelta.ruleMul);
    const w = pack.walker;
    if (player) this.sim.events.push({ type: 'local', area: 'nordelta', kind: 'loopDone', x: w.pos.x, y: w.pos.y, n });
  }

  /** Brasil (Río) / Perú (Lima): a dog that walked LOCAL.beachDistance on the sand did a beach walk. */
  private stepBeach(pack: Pack, area: RuleArea, player: boolean): void {
    if (!player && !this.infra(area)) return;
    for (const d of pack.dogs) {
      const s = this.sand.get(d.id) ?? { d: 0, odo: d.odometer };
      if (this.groundAt(d.pos) === 's') s.d += d.odometer - s.odo;
      s.odo = d.odometer;
      this.sand.set(d.id, s);
      if (s.d >= LOCAL.beachDistance && this.setTag(d, INFRA[area].ruleMul) && player)
        this.sim.events.push({ type: 'local', area, kind: 'beach', x: d.pos.x, y: d.pos.y });
    }
  }

  /** Chile (Santiago): quiltros follow you; reach a door with them and they are adopted. */
  private stepQuiltros(dt: number, here: AreaId): void {
    const sim = this.sim;
    const w = sim.walker;
    let k = 0;
    const following = this.quiltros.filter((q) => q.state === 'follow');
    for (const q of this.quiltros) {
      if (q.state === 'away') {
        if (sim.time >= q.backAt) q.state = 'nap';
        continue;
      }
      if (q.state === 'nap') {
        if (here === 'chile' && Math.hypot(w.pos.x - q.home.x, w.pos.y - q.home.y) < LOCAL.quiltroJoin) {
          q.state = 'follow';
          following.push(q);
          sim.events.push({ type: 'local', area: 'chile', kind: 'quiltroJoin', x: q.pos.x, y: q.pos.y });
        }
        continue;
      }
      // Following: trot to a spot on your path, behind the pack.
      if (here !== 'chile') {
        q.state = 'nap';
        q.pos = { ...q.home };
        continue;
      }
      const target = sim.trail.sampleBack(w.pos, 34 + 12 * k++).p;
      const dx = target.x - q.pos.x;
      const dy = target.y - q.pos.y;
      const d = Math.hypot(dx, dy);
      const step = Math.min(d, 110 * dt);
      if (d > 0.5) {
        q.pos.x += (dx / d) * step;
        q.pos.y += (dy / d) * step;
      }
    }
    if (here !== 'chile' || following.length === 0) return;
    const r = reach(sim.business) + 4;
    const door = sim.clients.find((c) => c.area === 'chile' && Math.hypot(w.pos.x - c.door.x, w.pos.y - c.door.y) <= r);
    // A new home, not the doorstep it was napping on: it has to be brought from somewhere else.
    const far = door && following.filter((q) => Math.hypot(q.home.x - door.door.x, q.home.y - door.door.y) > LOCAL.quiltroHome);
    if (door && far && far.length > 0) this.adopt(far, door);
  }

  private adopt(qs: Quiltro[], at: Client): void {
    const sim = this.sim;
    const b = sim.business;
    const st = this.state('chile');
    const base = walkPay(b, BREEDS.mestizo.payMul, 0, 'santiago', 'mestizo');
    let total = 0;
    for (const q of qs) {
      // An adoption is the local thing: twice the place's hand worth.
      const amount = Math.max(base, this.handWorth('chile') * 2);
      total += amount;
      st.adopted++;
      q.state = 'away';
      q.backAt = sim.time + LOCAL.quiltroBack;
      q.pos = { ...q.home };
      // A new family: the next client waiting for a referral in Santiago joins.
      const tier = maxTier(b);
      const next = sim.clients.filter((c) => c.district === 'santiago' && c.status === 'locked' && c.tier <= tier).sort((x, y) => x.order - y.order)[0];
      if (next) {
        next.status = 'available';
        sim.events.push({ type: 'clientUnlocked', client: next.id });
      }
    }
    // Santiago's quiltros are mestizos: adopting one discovers the breed.
    if (!b.discovered.includes('mestizo')) b.discovered.push('mestizo');
    if (this.pioneering('chile')) {
      st.earned += total;
      // Each adoption is the local thing done: 3 points towards ADOPCIONES.
      this.addGoal('chile', GOAL_POINTS.adoption * qs.length * EFFECT.boosters(b.upgrades.propulsores ?? 0));
    }
    sim.earn(total, false, 'hand', 'chile');
    sim.events.push({ type: 'local', area: 'chile', kind: 'adopt', x: at.door.x, y: at.door.y, n: qs.length, amount: total });
  }

  /**
   * Perú (Lima): push down off the Malecón and you glide to the beach below.
   * Luna: push into a crater and you hop over it.
   */
  private stepLeap(dt: number, input: MoveInput, here: RuleArea): void {
    const sim = this.sim;
    const w = sim.walker;
    // Keyboard direction, or a click / held pointer at least a little way off.
    let dir: Vec | null = null;
    if (input.dir && (input.dir.x || input.dir.y)) dir = input.dir;
    else if (input.target && Math.hypot(input.target.x - w.pos.x, input.target.y - w.pos.y) >= 12)
      dir = { x: input.target.x - w.pos.x, y: input.target.y - w.pos.y };
    const len = dir ? Math.hypot(dir.x, dir.y) : 0;
    if (!dir || len === 0 || w.stepDist > 0.6) {
      this.push = 0;
      return;
    }
    const d = { x: dir.x / len, y: dir.y / len };
    let to: Vec | null = null;
    const glide = hasRuleKind(here, 'glide');
    if (glide) {
      if (d.y < 0.6 || !inPx(this.malecon, w.pos) || this.groundAt({ x: w.pos.x, y: w.pos.y + 12 }) !== 'C') return void (this.push = 0);
      to = { x: w.pos.x, y: this.limaBeach.y + this.limaBeach.h / 2 };
    } else {
      if (this.groundAt({ x: w.pos.x + d.x * 10, y: w.pos.y + d.y * 10 }) !== 'o') return void (this.push = 0);
      to = this.landing(w.pos, d);
      if (!to) return void (this.push = 0);
    }
    this.push += dt;
    if (this.push < LOCAL.leapPush) return;
    this.push = 0;
    const from = { x: w.pos.x, y: w.pos.y };
    sim.placeWalker(to);
    // A hop sets no tag (the Moon's ruleMul is 1): the dogs in your pack did the local thing.
    if (!glide) this.markPack();
    sim.events.push({ type: 'local', area: here, kind: glide ? 'glide' : 'hop', x: from.x, y: from.y, to: { ...to } });
  }

  /** First free spot past the crater ahead, within LOCAL.hopTiles, in the Moon's area. */
  private landing(p: Vec, d: Vec): Vec | null {
    const sim = this.sim;
    let crossed = false;
    for (let s = 6; s <= LOCAL.hopTiles * TILE; s += 3) {
      const q = { x: p.x + d.x * s, y: p.y + d.y * s };
      const g = this.groundAt(q);
      if (g === 'o') crossed = true;
      else if (crossed && g === 'x' && !sim.grid.boxBlocked(q.x, q.y, 5)) return { x: q.x + d.x * 4, y: q.y + d.y * 4 };
      else if (crossed && g !== 'x') return null;
    }
    return null;
  }

  /** Where Mars' storm cycle is now. */
  stormPhase(): StormPhase {
    const s = LOCAL.storm;
    const t = this.stormT % (s.calm + s.warn + s.storm);
    return t < s.calm ? 'calm' : t < s.calm + s.warn ? 'warn' : 'storm';
  }

  /** Seconds until the storm phase changes. */
  stormLeft(): number {
    const s = LOCAL.storm;
    const t = this.stormT % (s.calm + s.warn + s.storm);
    return t < s.calm ? s.calm - t : t < s.calm + s.warn ? s.calm + s.warn - t : s.calm + s.warn + s.storm - t;
  }

  /** You stand at a dome door (Mars). */
  sheltered(): boolean {
    const p = this.sim.walker.pos;
    return this.shelters.some((s) => Math.hypot(p.x - s.x, p.y - s.y) < LOCAL.storm.shelter);
  }

  /** Mars: in a storm, out in the open for longer than the grace, your dogs go home unpaid. */
  private stepStorm(dt: number, here: AreaId): void {
    const sim = this.sim;
    this.stormT += dt;
    const phase = this.stormPhase();
    const w = sim.walker.pos;
    if (phase !== this.lastPhase) {
      // A storm sat out at a dome door: the dogs with you did Mars' thing.
      if (this.lastPhase === 'storm' && here === 'marte' && this.sheltered()) this.markPack();
      this.lastPhase = phase;
      this.exposed = 0;
      if (here === 'marte')
        sim.events.push({ type: 'local', area: 'marte', kind: phase === 'warn' ? 'stormWarn' : phase === 'storm' ? 'storm' : 'stormEnd', x: w.x, y: w.y });
    }
    if (here !== 'marte' || phase !== 'storm' || this.infra('marte')) return;
    if (this.sheltered()) {
      this.exposed = 0;
      return;
    }
    this.exposed += dt;
    if (this.exposed < LOCAL.storm.grace) return;
    const lost = sim.dogs.filter((d) => d.clientId !== null);
    if (lost.length === 0) return;
    for (const d of lost) sim.removeDog(d.id);
    sim.events.push({ type: 'local', area: 'marte', kind: 'stormLoss', x: w.x, y: w.y, n: lost.length });
  }

  // --- the new places --------------------------------------------------------------

  private run(w: WalkerState): Run {
    let r = this.runs.get(w);
    if (!r) this.runs.set(w, (r = { cem: 0, wave: null, caminito: null, deck: null }));
    return r;
  }

  /**
   * The rules a pack plays by walking (the player's, and robots' once the
   * place has its infrastructure). Zones are checked on the leader, or on each
   * dog where the dog itself has to be there.
   */
  private stepPlace(pack: Pack, area: RuleArea, player: boolean, dt: number): void {
    const w = pack.walker;
    const sp = this.spots;
    const mul = ruleMul(area, player);
    const say = (label: LocalLabel, n: number, p: Vec = w.pos, m = mul) => player && n > 0 && this.bonus(area, label, p, m);
    switch (area) {
      case 'recoleta':
        return this.stepCemetery(pack, player);
      case 'belgrano':
        if (player) {
          // The dragon blesses the dogs it dances past.
          const dragon = this.dragon();
          for (const d of pack.dogs) if (near(d.pos, dragon, LOCAL.dragon.radius) && this.setTag(d, mul)) this.bonus(area, 'dragon', d.pos, mul);
        } else if (inRectPx(sp.belgrano.arco, w.pos, 4)) this.tagPack(pack, mul);
        return;
      case 'microcentro':
        return this.stepWave(pack, player, dt);
      case 'laboca':
        return this.stepCaminito(pack, player);
      case 'puertomadero': {
        const deck = sp.puertomadero.deck;
        const r = this.run(w);
        // Turning (or sliding back off it as it starts to): no crossing counts.
        if (this.bridge.phase !== 'closed' && this.bridge.phase !== 'warn') {
          r.deck = null;
          return;
        }
        const side = w.pos.y < deck.y + deck.h / 2 ? 'n' : 's';
        if (inRectPx(deck, w.pos)) r.deck ??= side;
        else if (r.deck) {
          if (side !== r.deck) say('bridge', this.tagPack(pack, mul));
          r.deck = null;
        }
        return;
      }
      case 'tigre':
        for (const d of pack.dogs) if (inRectPx(sp.tigre.island, d.pos) && this.setTag(d, mul)) say('island', 1, d.pos);
        return;
      case 'argentina':
        for (const d of pack.dogs) {
          const home = this.dogCity(d);
          const now = sp.argentina.cities.find((c) => inRectPx(c.rect, d.pos))?.name;
          if (home && now && now !== home && this.setTag(d, mul)) say('tour', 1, d.pos);
        }
        return;
      case 'paraguay':
        if (!player && sp.paraguay.terere.some((p) => near(w.pos, p, LOCAL.spotRadius))) this.tagPack(pack, mul);
        return;
      case 'bolivia':
        if (!player && [...sp.bolivia.zigzag, ...sp.bolivia.stations].some((r) => inRectPx(r, w.pos))) this.tagPack(pack, mul);
        return;
      case 'ecuador':
        if (inRectPx(sp.ecuador.mirador, w.pos)) say('mirador', this.tagPack(pack, mul));
        return;
      case 'venezuela':
        if (!player && near(w.pos, sp.venezuela.station, LOCAL.spotRadius)) {
          for (const d of pack.dogs) this.finishWalk(d);
          this.tagPack(pack, mul);
        }
        return;
      case 'guianas':
        for (const d of pack.dogs) {
          const i = sp.guianas.ferries.findIndex((r) => inRectPx(r, d.pos));
          if (i < 0) continue;
          const crossed = this.borders.get(d.id) ?? new Set<number>();
          this.borders.set(d.id, crossed.add(i));
          const m = 1 + (mul - 1) * crossed.size;
          if (this.setTag(d, m, 'border')) say('border', 1, d.pos, m);
        }
        return;
      case 'peru':
        for (const d of pack.dogs) if (sp.peru.plazas.some((r) => inRectPx(r, d.pos)) && this.setTag(d, LOCAL.plazaMul, 'plaza')) say('plaza', 1, d.pos, LOCAL.plazaMul);
        return;
      case 'colombia':
        if (inRectPx(sp.colombia.comuna, w.pos)) say('comuna', this.tagPack(pack, LOCAL.comunaMul, 'comuna'), w.pos, LOCAL.comunaMul);
        return;
      default:
        return;
    }
  }

  /** The dog's walk counts as done (the Ávila). */
  private finishWalk(d: DogState): void {
    if (d.clientId === null || d.done) return;
    d.walked = Math.max(d.walked, d.required);
    d.done = true;
    this.sim.events.push({ type: 'walkDone', dog: d.id, x: d.pos.x, y: d.pos.y });
  }

  /** Argentina: the city a dog's home is in (its client's door). */
  private dogCity(d: DogState): string | undefined {
    let c = this.homeCity.get(d.id);
    if (c === undefined) {
      const door = this.sim.clients.find((x) => x.id === d.clientId)?.door;
      c = (door && this.spots.argentina.cities.find((x) => inRectPx(x.rect, door))?.name) ?? '';
      this.homeCity.set(d.id, c);
    }
    return c || undefined;
  }

  /** Recoleta: in through the portico, Evita's vault, out through the portico: the pack pays x2. */
  private stepCemetery(pack: Pack, player: boolean): void {
    const s = this.spots.recoleta;
    const w = pack.walker;
    const r = this.run(w);
    const atGate = inRectPx(s.portico, w.pos, 4);
    if (r.cem === 0 && atGate) r.cem = 1;
    else if (r.cem === 1 && inRectPx(s.evita, w.pos, 10)) {
      r.cem = 2;
      if (player) this.sim.events.push({ type: 'local', area: 'recoleta', kind: 'evita', x: w.pos.x, y: w.pos.y });
    } else if (r.cem === 2 && atGate) {
      r.cem = 0;
      const n = this.tagPack(pack, ruleMul('recoleta', player));
      if (player && n > 0) this.bonus('recoleta', 'evita', w.pos, INFRA.recoleta.ruleMul);
    }
  }

  /** Your crossing of the 9 de Julio: null when not on it, false once the green wave broke. */
  playerWave(): boolean | null {
    const r = this.runs.get(this.sim.walker)?.wave;
    return r ? !r.broke : null;
  }

  /** Microcentro: across the 9 de Julio, side to side, never standing still: the pack pays x2. */
  private stepWave(pack: Pack, player: boolean, dt: number): void {
    const s = this.spots.microcentro;
    const w = pack.walker;
    const r = this.run(w);
    const y = w.pos.y;
    const inBand = y >= s.band[0] && y < s.band[1];
    const mid = (s.band[0] + s.band[1]) / 2;
    if (!inBand) {
      const side = y < mid ? 'n' : 's';
      if (r.wave && r.wave.from !== side && !r.wave.broke) {
        const n = this.tagPack(pack, ruleMul('microcentro', player));
        if (player && n > 0) this.bonus('microcentro', 'wave', w.pos, INFRA.microcentro.ruleMul);
      }
      r.wave = null;
      return;
    }
    if (!r.wave) {
      // Stepped onto the avenue: from the north or the south vereda (anywhere else doesn't count).
      const quarter = (s.band[1] - s.band[0]) / 4;
      r.wave = { from: y < mid ? 'n' : 's', still: 0, broke: Math.abs(y - mid) < quarter };
    }
    r.wave.still = w.stepDist < 0.2 ? r.wave.still + dt : 0;
    if (r.wave.still >= LOCAL.waveStill) r.wave.broke = true;
  }

  /** La Boca: dogs stop to watch the tango (not after the pass); through Caminito with no stall pays x2. */
  private stepCaminito(pack: Pack, player: boolean): void {
    const s = this.spots.laboca;
    const sim = this.sim;
    const w = pack.walker;
    const r = this.run(w);
    const inside = inRectPx(s.caminito, w.pos);
    if (player && !this.infra('laboca'))
      for (const d of pack.dogs) {
        if (d.behavior !== 'follow' || d.focusT > 0 || (this.tangoCool.get(d.id) ?? 0) > sim.time) continue;
        const spot = s.tango.find((p) => near(d.pos, p, LOCAL.tango.radius));
        if (!spot) continue;
        d.behavior = 'stop';
        d.behaviorT = LOCAL.tango.time;
        d.goal = null;
        this.tangoCool.set(d.id, sim.time + LOCAL.tango.cool);
        if (r.caminito) r.caminito.stalled = true;
        sim.events.push({ type: 'local', area: 'laboca', kind: 'stall', x: d.pos.x, y: d.pos.y });
      }
    if (inside) {
      r.caminito ??= { d: 0, stalled: false };
      r.caminito.d += w.stepDist;
      return;
    }
    if (r.caminito && r.caminito.d >= LOCAL.tango.walk && !r.caminito.stalled) {
      const n = this.tagPack(pack, ruleMul('laboca', player));
      if (player && n > 0) this.bonus('laboca', 'caminito', w.pos, INFRA.laboca.ruleMul);
    }
    r.caminito = null;
  }

  /**
   * A stop-at spot: standing still there for `need` s returns true once; it
   * re-arms when you step off. Shows as a progress bar (LocalView).
   */
  private stopAt(key: string, at: Vec | null, need: number, dt: number): boolean {
    let s = this.waits.get(key);
    if (!s) this.waits.set(key, (s = { t: 0, armed: true }));
    if (!at) {
      s.t = 0;
      s.armed = true;
      return false;
    }
    if (!s.armed) return false;
    s.t = this.sim.walker.stepDist < 0.6 ? s.t + dt : 0;
    this.waiting = { at, t: s.t, need };
    if (s.t < need) return false;
    s.t = 0;
    s.armed = false;
    return true;
  }

  /** You arrived somewhere by a ride: don't ride straight back. */
  private disarm(key: string): void {
    this.waits.set(key, { t: 0, armed: false });
  }

  /** Two ends; stand at one to ride to the other. Returns the end you rode from, or -1. */
  private shortcut(key: string, ends: [Vec, Vec], at: (i: 0 | 1) => boolean, need: number, dt: number): number {
    for (const i of [0, 1] as const) {
      if (!this.stopAt(`${key}${i}`, at(i) ? ends[i] : null, need, dt)) continue;
      const to = ends[1 - i]!;
      this.sim.placeWalker(to);
      this.disarm(`${key}${1 - i}`);
      return i;
    }
    return -1;
  }

  private ride(area: RuleArea, label: LocalLabel, from: Vec, to: Vec): void {
    this.sim.events.push({ type: 'local', area, kind: 'ride', label, x: from.x, y: from.y, to: { ...to } });
  }

  /** What only you do, by hand: the tram, cats, waits at spots, rides, carpinchos. */
  private stepHand(dt: number, here: AreaId): void {
    const sim = this.sim;
    const sp = this.spots;
    const w = sim.walker;
    const dogs = sim.clientDogs() > 0;
    const pack = sim.player;
    switch (here) {
      case 'caballito':
        return this.stepTram();
      case 'recoleta': {
        if (!this.infra('recoleta'))
          sp.recoleta.cats.forEach((c, i) => {
            if (this.catCool[i]! > sim.time || !sim.dogs.some((d) => near(d.pos, c, LOCAL.cat.radius))) return;
            this.catCool[i] = sim.time + LOCAL.cat.cool;
            this.catPullUntil = sim.time + LOCAL.cat.time;
            sim.events.push({ type: 'local', area: 'recoleta', kind: 'cat', x: c.x, y: c.y });
          });
        const b = sp.recoleta.biela;
        if (this.stopAt('biela', dogs && inRectPx(b, w.pos, 6) ? centre(b) : null, LOCAL.stopTime.biela, dt) && this.tagPack(pack, LOCAL.bielaTip, 'tip') > 0)
          this.bonus('recoleta', 'biela', w.pos, LOCAL.bielaTip);
        return;
      }
      case 'nordelta':
        return this.stepCarpinchos(dt);
      case 'tigre': {
        if (!this.infra('tigre')) return;
        sp.tigre.piers.forEach(([a, b], k) => {
          const ends: [Vec, Vec] = [centre(a), centre(b)];
          const i = this.shortcut(`pier${k}`, ends, (j) => inRectPx(j ? b : a, w.pos, 4), LOCAL.stopTime.pier, dt);
          if (i >= 0) this.ride('tigre', 'lancha', ends[i]!, ends[1 - i]!);
        });
        return;
      }
      case 'paraguay':
        sp.paraguay.terere.forEach((p, k) => {
          if (this.stopAt(`terere${k}`, dogs && near(w.pos, p, LOCAL.spotRadius) ? p : null, LOCAL.stopTime.terere, dt) && this.tagPack(pack, INFRA.paraguay.ruleMul) > 0)
            this.bonus('paraguay', 'terere', p, INFRA.paraguay.ruleMul);
        });
        return;
      case 'bolivia': {
        const [top, bottom] = sp.bolivia.stations;
        const ends: [Vec, Vec] = [centre(top), centre(bottom)];
        const i = this.shortcut('cable', ends, (j) => inRectPx(j ? bottom : top, w.pos, 6), LOCAL.stopTime.station, dt);
        if (i < 0) return;
        // Every dog that rode: x2, and the ride counts as walked.
        const d = Math.hypot(ends[0].x - ends[1].x, ends[0].y - ends[1].y);
        for (const dog of pack.dogs) dog.walked += d;
        this.tagPack(pack, INFRA.bolivia.ruleMul);
        this.ride('bolivia', 'cable', ends[i]!, ends[1 - i]!);
        return;
      }
      case 'venezuela': {
        const door = sp.venezuela.station;
        if (!this.stopAt('avila', dogs && near(w.pos, door, LOCAL.spotRadius) ? door : null, 0.3, dt)) return;
        // Up the Ávila and back: every dog on the leash has had its walk.
        this.avilaUntil = sim.time + LOCAL.rideTime.avila;
        for (const d of pack.dogs) this.finishWalk(d);
        this.tagPack(pack, INFRA.venezuela.ruleMul);
        this.ride('venezuela', 'avila', door, door);
        return;
      }
      case 'brasil': {
        const ends = sp.brasil.elevator;
        const i = this.shortcut('lacerda', ends, (j) => near(w.pos, ends[j], LOCAL.spotRadius), LOCAL.stopTime.station, dt);
        if (i >= 0) this.ride('brasil', 'elevator', ends[i]!, ends[1 - i]!);
        return;
      }
      default:
        return;
    }
  }

  // Caballito's tram ----------------------------------------------------------------

  /** Where the tram is (world px), and the stop it stands at; null while it's in the depot. Sim-owned timetable. */
  tram(): { x: number; y: number; stop: number | null } | null {
    const T = LOCAL.tram;
    const s = this.spots.caballito;
    const v = T.speed * TUNING.walker.speed;
    let t = this.sim.time % T.period;
    let x = s.x0;
    for (let i = 0; i < s.stops.length; i++) {
      const sx = centre(s.stops[i]!).x;
      const d = (sx - x) / v;
      if (t < d) return { x: x + t * v, y: s.lineY, stop: null };
      t -= d;
      x = sx;
      if (t < T.stop) return { x, y: s.lineY, stop: i };
      t -= T.stop;
    }
    return null; // into the depot (the last stop) until the next departure
  }

  /** Stand at a parada while the tram stops there: you and the pack ride to the next stop; the dogs pay x2. */
  private stepTram(): void {
    const sim = this.sim;
    const w = sim.walker;
    const stops = this.spots.caballito.stops;
    const tram = this.tram();
    if (this.tramRide) {
      const to = stops[this.tramRide.to]!;
      if (!tram || tram.stop === this.tramRide.to) {
        this.tramOff = this.tramRide.to;
        this.tramRide = null;
        sim.placeWalker(centre(to));
        if (this.tagPack(sim.player, INFRA.caballito.ruleMul) > 0) this.bonus('caballito', 'tram', centre(to), INFRA.caballito.ruleMul);
        return;
      }
      // Aboard: you (and the dogs) are where the tram is, behind its windows.
      w.pos.x = tram.x;
      w.pos.y = tram.y - 2;
      w.vel.x = w.vel.y = 0;
      for (const d of sim.dogs) {
        d.pos.x = tram.x + (d.lateral ?? 0);
        d.pos.y = tram.y - 3;
        d.vel.x = d.vel.y = 0;
      }
      return;
    }
    if (tram?.stop !== this.tramOff) this.tramOff = null;
    if (!tram || tram.stop === null || tram.stop === this.tramOff || tram.stop >= stops.length - 1) return;
    if (!inRectPx(stops[tram.stop]!, w.pos, 6)) return;
    this.tramRide = { to: tram.stop + 1 };
    this.ride('caballito', 'tram', { x: w.pos.x, y: w.pos.y }, centre(stops[tram.stop + 1]!));
  }

  // Belgrano's dragon ---------------------------------------------------------------

  /** The dragon dance, up and down Arribeños (sim-owned: LocalView draws it here). */
  dragon(): Vec {
    const d = this.spots.belgrano.dragon;
    const u = (this.sim.time % LOCAL.dragon.period) / LOCAL.dragon.period;
    const k = u < 0.5 ? u * 2 : 2 - u * 2;
    return { x: d.x, y: d.y0 + (d.y1 - d.y0) * k };
  }

  /** Going up (true) or down Arribeños. */
  dragonUp(): boolean {
    return (this.sim.time % LOCAL.dragon.period) / LOCAL.dragon.period >= 0.5;
  }

  // Puerto Madero's bridge ------------------------------------------------------------

  /**
   * A fixed cycle (LOCAL.bridge), robots or not: closed, the bell (warn), it
   * turns open, a boat goes through, it turns back. Robots don't step onto
   * the deck once the bell rings (they wait at the quay). When the bell ends
   * anyone still on the deck slides back to the side they came from (never
   * across, never trapped). With the key it waits for them instead.
   */
  private stepBridge(dt: number): void {
    const sim = this.sim;
    if (!sim.areaOpen('puertomadero')) return;
    const B = LOCAL.bridge;
    const s = this.spots.puertomadero;
    const br = this.bridge;
    const say = (kind: 'bridgeWarn' | 'bridgeOpen' | 'bridgeClose') =>
      sim.area === 'puertomadero' && sim.events.push({ type: 'local', area: 'puertomadero', kind, x: s.pivot.x, y: s.pivot.y });
    br.t += dt;
    switch (br.phase) {
      case 'closed':
        if (br.t < B.closed) break;
        br.phase = 'warn';
        br.t = 0;
        this.deckCrossing.clear();
        for (const e of sim.employees) if (inRectPx(s.deck, e.walker.pos, TUNING.walker.radius)) this.deckCrossing.add(e.walker);
        say('bridgeWarn');
        break;
      case 'warn':
        this.holdRobots();
        if (br.t < B.warn || (this.infra('puertomadero') && this.deckBusy())) break;
        this.slideOff();
        br.phase = 'turn';
        br.t = 0;
        say('bridgeOpen');
        break;
      case 'turn':
        if (br.t >= B.turn) (br.phase = 'open'), (br.t = 0);
        break;
      case 'open':
        if (br.t >= B.open) (br.phase = 'back'), (br.t = 0), say('bridgeClose');
        break;
      case 'back':
        if (br.t >= B.turn) (br.phase = 'closed'), (br.t = 0);
        break;
    }
    if (this.bridgeSlides.length > 0) {
      const k = br.phase === 'turn' ? Math.min(1, br.t / B.slide) : 1;
      for (const m of this.bridgeSlides) {
        m.pos.x = m.from.x + (m.to.x - m.from.x) * k;
        m.pos.y = m.from.y + (m.to.y - m.from.y) * k;
      }
      if (k >= 1) this.bridgeSlides = [];
    }
    this.bridgeOpen = (br.phase === 'turn' && this.bridgeSlides.length === 0) || br.phase === 'open' || br.phase === 'back';
    const t = s.deckTiles;
    if (sim.grid.isSolidTile(t.x, t.y) !== this.bridgeOpen) sim.grid.setClosed(t, this.bridgeOpen);
  }

  /** How far the bridge has turned: 0 closed (across the dique), 1 open (along it), eased. */
  bridgeTurn(): number {
    const { phase, t } = this.bridge;
    const u = Math.min(1, t / LOCAL.bridge.turn);
    const ease = u * u * (3 - 2 * u);
    return phase === 'turn' ? ease : phase === 'open' ? 1 : phase === 'back' ? 1 - ease : 0;
  }

  /** Someone of yours (or a dog) on the deck. */
  private deckBusy(): boolean {
    const deck = this.spots.puertomadero.deck;
    const sim = this.sim;
    return [sim.player as Pack, ...sim.employees].some(
      (p) => inRectPx(deck, p.walker.pos, TUNING.walker.radius) || p.dogs.some((d) => inRectPx(deck, d.pos, TUNING.dog.radius)),
    );
  }

  /** After the bell robots wait at the quay: one stepping onto the deck is put back at its edge. */
  private holdRobots(): void {
    const deck = this.spots.puertomadero.deck;
    const r = TUNING.walker.radius;
    for (const e of this.sim.employees) {
      const w = e.walker;
      if (this.deckCrossing.has(w) || !inRectPx(deck, w.pos, r)) continue;
      w.pos.y = w.pos.y < deck.y + deck.h / 2 ? deck.y - r - 1 : deck.y + deck.h + r + 1;
    }
  }

  /** Everyone still on the deck slides back to the quay they stepped on from (no bonus). */
  private slideOff(): void {
    const sim = this.sim;
    const s = this.spots.puertomadero;
    const deck = s.deck;
    const mid = deck.y + deck.h / 2;
    const to = (p: Vec, side: 'n' | 's', pad: number): Vec => ({
      x: Math.max(deck.x + pad, Math.min(deck.x + deck.w - pad, p.x)),
      y: side === 'n' ? deck.y - pad - 2 : deck.y + deck.h + pad + 2,
    });
    for (const pack of [sim.player as Pack, ...sim.employees]) {
      const w = pack.walker;
      const run = this.runs.get(w);
      const side = run?.deck ?? (w.pos.y < mid ? 'n' : 's');
      const R = TUNING.walker.radius;
      if (inRectPx(deck, w.pos, R)) {
        this.bridgeSlides.push({ pos: w.pos, from: { ...w.pos }, to: to(w.pos, side, R) });
        if (run) run.deck = null;
        if (pack === sim.player && sim.area === 'puertomadero') sim.events.push({ type: 'local', area: 'puertomadero', kind: 'bridgePush', x: w.pos.x, y: w.pos.y });
      }
      pack.dogs.forEach((d, i) => {
        if (!inRectPx(deck, d.pos, TUNING.dog.radius)) return;
        const at = to(d.pos, side, TUNING.dog.radius + 3 + (i % 3) * 5);
        this.bridgeSlides.push({ pos: d.pos, from: { ...d.pos }, to: at });
      });
    }
  }

  // Nordelta's carpinchos -------------------------------------------------------------

  /** Stand still beside one: it's petted (a heart), and it counts as the nearest lakeside flag you're missing. */
  private stepCarpinchos(dt: number): void {
    const sim = this.sim;
    const w = sim.walker;
    for (const c of this.carpinchos) {
      if (!near(w.pos, c.pos, 18) || w.stepDist > 0.3) {
        c.petT = 0;
        continue;
      }
      c.petT += dt;
      if (c.petT < 0.6 || c.cool > sim.time) continue;
      c.cool = sim.time + 3.2;
      c.happyUntil = sim.time + 2.4;
      sim.events.push({ type: 'local', area: 'nordelta', kind: 'pet', x: c.pos.x, y: c.pos.y });
      if (sim.dogs.length === 0) continue;
      const seen = this.loopSeen(w);
      const missing = this.loopMarks.map((m, i) => ({ m, i })).filter((x) => !seen.has(x.i));
      missing.sort((a, b) => Math.hypot(a.m.x - c.pos.x, a.m.y - c.pos.y) - Math.hypot(b.m.x - c.pos.x, b.m.y - c.pos.y));
      const flag = missing[0];
      if (!flag) continue;
      seen.add(flag.i);
      sim.events.push({ type: 'local', area: 'nordelta', kind: 'loopMark', x: flag.m.x, y: flag.m.y, n: flag.i });
      this.closeLoop(sim.player, true);
    }
  }

  /** Leaving a place: quiltros go back to their nap, the mate goes cold. */
  onTravel(): void {
    this.mate = null;
    this.push = 0;
    this.tramRide = null;
    this.avilaUntil = 0;
    this.catPullUntil = 0;
    this.runs.clear();
    for (const q of this.quiltros)
      if (q.state === 'follow') {
        q.state = 'nap';
        q.pos = { ...q.home };
      }
  }

  /** The rect nearest the walker (world px). */
  private nearest(rects: TileRect[]): TileRect {
    const p = this.sim.walker.pos;
    const d = (r: TileRect) => Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h));
    return rects.reduce((a, b) => (d(b) < d(a) ? b : a));
  }

  /** The rule as a goal for the bot / hints. */
  goal(area: AreaId = this.sim.area): RuleGoal {
    switch (area) {
      case 'palermo':
        return { kind: 'canil', rects: this.canils };
      case 'nordelta': {
        const seen = this.loops.get(this.sim.walker);
        return { kind: 'loop', checkpoints: this.loopMarks, visited: seen ? [...seen] : [] };
      }
      case 'uruguay':
        return { kind: 'mate', seconds: LOCAL.mateTime };
      case 'chile':
        return {
          kind: 'adopt',
          quiltros: this.quiltros.filter((q) => q.state === 'nap').map((q) => q.home),
          following: this.quiltros.filter((q) => q.state === 'follow').length,
        };
      case 'brasil': {
        // The tower rule needs no walking; the beach does (Río's, or any other beach: the nearest).
        const rio = localRect(this.sim.location, 'rio', 0, 36, 72, 3);
        return { kind: 'beach', rect: this.nearest([rio, ...this.spots.brasil.sand]) };
      }
      case 'peru':
        return { kind: 'glide', from: this.malecon, to: this.limaBeach };
      case 'colombia': {
        const rect = this.nearest(this.spots.colombia.ciclovias);
        return { kind: 'ciclovia', rows: [rect.y, rect.y + rect.h], rect };
      }
      case 'luna':
        return { kind: 'hop' };
      case 'marte':
        return { kind: 'shelter', phase: this.stormPhase(), doors: this.shelters };
      case 'caballito': {
        const tram = this.tram();
        return { kind: 'tram', stops: this.spots.caballito.stops.map(centre), tram: tram && { x: tram.x, y: tram.y }, stopped: tram?.stop ?? null };
      }
      case 'recoleta': {
        const s = this.spots.recoleta;
        const gate = centre(s.portico);
        return { kind: 'route', points: [gate, centre(s.evita), gate], next: this.run(this.sim.walker).cem };
      }
      case 'belgrano':
        return { kind: 'meet', target: this.dragon() };
      case 'microcentro': {
        const s = this.spots.microcentro;
        return { kind: 'cross', rows: s.band, north: this.avenueGreen(false), south: this.avenueGreen(true) };
      }
      case 'laboca':
        return { kind: 'zone', rects: [this.spots.laboca.caminito] };
      case 'puertomadero':
        return { kind: 'zone', rects: [this.spots.puertomadero.deck] };
      case 'tigre':
        return { kind: 'zone', rects: [this.spots.tigre.island] };
      case 'argentina': {
        // Any city but the one you're in.
        const here = this.spots.argentina.cities.find((c) => inRectPx(c.rect, this.sim.walker.pos))?.name;
        return { kind: 'zone', rects: this.spots.argentina.cities.filter((c) => c.name !== here).map((c) => c.rect) };
      }
      case 'paraguay':
        return { kind: 'spots', points: this.spots.paraguay.terere, seconds: LOCAL.stopTime.terere };
      case 'bolivia':
        return { kind: 'spots', points: this.spots.bolivia.stations.map(centre), seconds: LOCAL.stopTime.station };
      case 'ecuador':
        return { kind: 'zone', rects: [this.spots.ecuador.mirador] };
      case 'venezuela':
        return { kind: 'spots', points: [this.spots.venezuela.station], seconds: 0.3 };
      case 'guianas':
        return { kind: 'zone', rects: this.spots.guianas.ferries };
      default:
        return { kind: 'none' };
    }
  }
}

// --- the bot's API ---------------------------------------------------------------

/** Open places whose infrastructure isn't bought yet, in map order. */
export function areasNeedingInfra(sim: SimWorld): RuleArea[] {
  return RULE_AREAS.filter((a) => sim.areaOpen(a) && !sim.local.infra(a));
}

export function isPioneering(sim: SimWorld, area: AreaId = sim.area): boolean {
  return sim.local.pioneering(area);
}

/** Founded crater bases whose infrastructure isn't bought yet, in order. */
export function cratersNeedingInfra(sim: SimWorld): CraterId[] {
  return CRATER_IDS.filter((c) => sim.local.craterPioneering(c));
}

/** What a dog walked by hand pays at least now ($), where you are or in `area` (handWorth). */
export function pioneerPay(sim: SimWorld, area: AreaId = sim.area): number {
  return sim.local.handWorth(area);
}

export function infraPrice(area: RuleArea): number {
  return infraCost(area);
}

export function canBuyInfra(sim: SimWorld, area: AreaId): BuyResult {
  return sim.local.canBuyInfra(area);
}

export function buyInfra(sim: SimWorld, area: AreaId): BuyResult {
  return sim.local.buyInfra(area);
}

export function ruleGoal(sim: SimWorld, area: AreaId = sim.area): RuleGoal {
  return sim.local.goal(area);
}
