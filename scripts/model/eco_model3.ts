// @ts-nocheck
// Report 04's economy model (docs/core/04-economy.md), copied verbatim from the design scratchpad
// (core\\tmp) by milestone M0 of docs/core/07-proposal.md. Never imported by the game; run with bun.
// Throwaway model bot for the PROPOSED economy (never imported by the game). v3.
// Plays the plan of eco_plan3.ts with a greedy buyer (the scoring rule of src/sim/bot.ts, late game).
import { BASE_W, BRANCH_MUL, CIRCUITS, CURVE_NEW, RUN_END, T, buildPlan, eraAt, eraEnd, eraIdx, eraStart, gateWait, integ, nice, plannedW, type Circuit, type Plan, type PlanPlace } from './eco_plan3';

export interface Opts {
  bones?: number;
  /** Run 2+: known places open and inaugurate from the computer (no pioneer goal, no travel). */
  handbook?: boolean;
  /** Seconds of the place's base ceiling a full pioneer pack pays (x2 doing the local thing). */
  pioneerSeconds?: number;
  start?: number;
  /** Gates and the trip to Mars are megaprojects in `parts` payments. */
  parts?: number;
  rankLift?: number;
  /** Per-era multiplier on rank prices (the calibration the pace loop would do). */
  mul?: Record<string, number>;
  /** Per-era multiplier on the gate that closes the era. */
  gmul?: Record<string, number>;
  /** The player never pioneers by hand after the goal (leaves at once). */
  lazy?: boolean;
  maxBuysPerStep?: number;
}

const W_REF = 40; // hand walks a minute (measured 25-60 with the real bot, eco_probe_report.ts)
const PACK = 12;
export const PAYBACK_BASE = [2, 2.5, 3, 4, 5, 7, 11, 20]; // minutes, the 8 standard circuits
export const PAYBACK_CAP = 4; // minutes, a capability or sky circuit
export const BRANCH_PAYBACK = 4;
const GOAL_MIN = 3; // minutes of pioneer walks that earn the capability
const TRAVEL = 0.5;
const ENV = (globalThis as any).process.env;
const GATE_GAIN = Number(ENV.GATEGAIN ?? 0.3); // what the buyer believes a gate is worth, as a share of income
const SLACK = Number(ENV.SLACK ?? 1); // share of the planned earnings the plan spends
const POINTWISE = ENV.POINTWISE !== '0';
const RANK_FLOOR = Number(ENV.RFLOOR ?? 0.15), RANK_CAP = Number(ENV.RCAP ?? 4); // minutes of income for a x1.25 rank

export interface Rank { id: string; minute: number; lift: number; price: number; wait: number; era: string; needPlace: number; needStage: number; bought: boolean }

const kAt = (m: number) => CURVE_NEW[eraIdx(Math.max(0, m - 1e-6))]!.oom;
/** NATURAL PRICE: a purchase that adds x OOM costs 60x/k minutes of planned income (k = OOM per hour of the curve there). */
export const natural = (m: number, lift: number) => (T(m, true) * 60 * Math.log10(lift)) / kAt(m);
const circuitsFor = (p: PlanPlace) => CIRCUITS.filter((c) => !(c.air && p.world === 'space'));
const SPLIT = { city: Number((globalThis as any).process.env.SCITY ?? 0.25), infra: Number((globalThis as any).process.env.SINFRA ?? 0.4), staff: Number((globalThis as any).process.env.SSTAFF ?? 0.35) };

export interface Prices {
  ranks: Rank[]; rho: Record<string, number>;
  gate: (closingEra: string) => number; city: (p: PlanPlace) => number; infra: (p: PlanPlace) => number;
  robot: (p: PlanPlace, c: number | Circuit) => number; branch: (p: PlanPlace, k: number) => number;
  budget: { era: string; earned: number; gate: number; places: number; staff: number; sweeps: number; branches: number; ranks: number; n: number; wait: number; rho: number }[];
}
/** Prices: natural prices scaled per era so that planned spend = planned earnings (the gate takes its share first). */
export function buildPrices(plan: Plan, t0: number, rankLift: number, mul: Record<string, number> = {}, gmul: Record<string, number> = {}): Prices {
  const ranks: Rank[] = [];
  for (const s of plan.techSteps) {
    if (s.to <= t0) continue;
    const from = Math.max(s.from, t0);
    const lift = s.from < t0 ? s.lift ** ((s.to - t0) / (s.to - s.from)) : s.lift;
    const n = Math.max(1, Math.round(Math.log(lift) / Math.log(rankLift)));
    const each = lift ** (1 / n);
    const f0 = s.from < t0 ? 1 - (s.to - t0) / (s.to - s.from) : 0;
    for (let k = 0; k < n; k++) {
      const minute = Math.max(from, plan.techMinute(s, f0 + ((k + 0.5) / n) * (1 - f0)));
      ranks.push({ id: `rank@${minute.toFixed(1)}`, minute, lift: each, price: 0, wait: 0, era: eraAt(minute), needPlace: s.placeIdx - 1, needStage: eraIdx(minute), bought: false });
    }
  }
  ranks.sort((x, y) => x.minute - y.minute);
  const planEarn = (a: number, b: number) => { let x = 0; const d = 0.1; for (let m = a; m < b - 1e-9; m += d) x += plan.income(m + d / 2) * d; return x; };
  const shareAt = (p: PlanPlace, m: number) => Math.min(0.6, (plan.ceiling(p, m) * 0.95) / ((1 - 0) * T(m, true)));
  const placeLift = (p: PlanPlace) => (1 / (1 - p.impliedShare)) * (p.cap.kind !== 'circuit' ? p.cap.lift : 1);
  const natPlace = (p: PlanPlace) => natural(p.infra, placeLift(p));
  const nRobots = (p: PlanPlace) => 5 + circuitsFor(p).filter((c) => c.from <= p.infra).length;
  const natSweep = (p: PlanPlace, c: Circuit) => { const m = c.from + 1; const Wb = plannedW(c.from, p.world !== 'space'); return natural(m, 1 + (c.w / Wb) * shareAt(p, m)); };
  const natBranch = (p: PlanPlace, k: number) => { const m = p.branches[k]!; return natural(m, 1 + (BRANCH_MUL - 1) * shareAt(p, m - 0.01)); };
  const gateRaw = (era: string) => (gmul[era] ?? 1) * gateWait(era) * T(eraEnd(era) === RUN_END ? 477 : eraEnd(era), true);
  const rho: Record<string, number> = {};
  const budget: Prices['budget'] = [];
  for (const row of CURVE_NEW) {
    const b = eraEnd(row.era);
    if (b <= t0) continue;
    const a = Math.max(row.start, t0);
    const earned = planEarn(a, b);
    let places = 0, staff = 0, sweeps = 0, branches = 0, rk = 0;
    for (const p of plan.places) {
      if (p.infra >= a && p.infra < b) { places += (p.openWait > 0 && p.open >= t0 ? SPLIT.city : 0) * natPlace(p) + SPLIT.infra * natPlace(p); staff += SPLIT.staff * natPlace(p); }
      for (const c of circuitsFor(p)) if (c.from > p.infra && c.from >= a && c.from < b) sweeps += natSweep(p, c);
      p.branches.forEach((m, k) => { if (m >= a && m < b) branches += natBranch(p, k); });
    }
    const mine = ranks.filter((r) => r.era === row.era);
    for (const r of mine) rk += natural(r.minute, r.lift);
    const L = places + staff + sweeps + branches + rk;
    const g = gateRaw(row.era);
    const r0 = Math.max(0.2, (earned - g) / L) * (mul[row.era] ?? 1);
    rho[row.era] = r0;
    for (const r of mine) { r.price = nice(r0 * natural(r.minute, r.lift)); r.wait = r.price / T(r.minute, true); }
    budget.push({ era: row.era, earned, gate: g, places: r0 * places, staff: r0 * staff, sweeps: r0 * sweeps, branches: r0 * branches, ranks: mine.reduce((x, r) => x + r.price, 0), n: mine.length, wait: mine.length ? mine.reduce((x, r) => x + r.wait, 0) / mine.length : 0, rho: r0 });
  }
  const rhoAt = (m: number) => rho[eraAt(Math.max(t0, m))] ?? 0.65;
  return {
    ranks, rho, budget,
    gate: gateRaw,
    city: (p) => (p.openWait > 0 ? nice(rhoAt(p.infra) * SPLIT.city * natPlace(p)) : 0),
    infra: (p) => nice(rhoAt(p.infra) * SPLIT.infra * natPlace(p)),
    robot: (p, c) => (typeof c !== 'number' && c.from > p.infra ? nice(rhoAt(c.from) * natSweep(p, c)) : nice((rhoAt(p.infra) * SPLIT.staff * natPlace(p)) / nRobots(p))),
    branch: (p, k) => nice(rhoAt(p.branches[k]!) * natBranch(p, k)),
  };
}

export function run(o: Opts = {}) {
  const B = o.bones ?? 1;
  const t0 = o.start ?? 45;
  const dt = 0.05;
  const pioneerSeconds = o.pioneerSeconds ?? 6;
  const parts = o.parts ?? 3;
  const plan = buildPlan();
  const prices = buildPrices(plan, t0, o.rankLift ?? 1.25, o.mul, o.gmul);
  const { ranks, budget } = prices;
  let G = plan.Gnc(t0); // tarifa x frecuencia: everything planned before the start is owned
  interface PS { p: PlanPlace; opened: boolean; goal: number; capEarned: boolean; infra: boolean; base: boolean[]; caps: Set<string>; branches: number; activeSince: number | null; arrivedAt: number | null; leftAt: number | null; infraAt: number | null; openedAt: number | null; sat75At: number | null; sat90At: number | null; capAt: number | null; hires: number }
  const ps: PS[] = plan.places.map((p) => ({ p, opened: false, goal: 0, capEarned: false, infra: false, base: [], caps: new Set<string>(), branches: 0, activeSince: null, arrivedAt: null, leftAt: null, infraAt: null, openedAt: null, sat75At: null, sat90At: null, capAt: null, hires: 0 }));
  const owned: Circuit[] = []; // capability and sky circuits unlocked
  const keys = new Set<string>();
  const circuitsOf = (s: PS) => owned.filter((c) => !(c.air && s.p.world === 'space'));
  const totalW = (s: PS) => 1 + circuitsOf(s).reduce((a, c) => a + c.w, 0);
  const groundW = (s: PS) => BASE_W.reduce((a, w, i) => a + (s.base[i] ? w : 0), 0) + circuitsOf(s).reduce((a, c) => a + (!c.air && s.caps.has(c.id) ? c.w : 0), 0);
  const airW = (s: PS) => circuitsOf(s).reduce((a, c) => a + (c.air && s.caps.has(c.id) ? c.w : 0), 0);
  const sat = (s: PS) => (s.infra ? (groundW(s) + airW(s)) / totalW(s) : 0);
  const wom = (s: PS, t: number) => (s.activeSince === null ? 0.3 : Math.min(1, 0.3 + (0.7 * (t - s.activeSince)) / 5));
  const brMul = (s: PS) => BRANCH_MUL ** s.branches;
  const unit = (s: PS, t: number) => B * G * s.p.value * brMul(s) * wom(s, t);
  let now = t0;
  const earnCap = (s: PS, silent = false) => {
    if (s.capEarned) return;
    s.capEarned = true;
    s.capAt = now;
    const c = s.p.cap;
    if (c.kind === 'circuit') owned.push(CIRCUITS.find((x) => x.id === c.id)!);
    else if (!silent) G *= c.lift;
    if (c.opens) keys.add(c.opens);
  };
  let stage = CURVE_NEW.filter((r) => r.start <= t0).length - 1;
  for (const s of ps) {
    if (s.p.infra <= t0) { s.opened = true; s.infra = true; s.goal = GOAL_MIN; earnCap(s, true); s.activeSince = -99; for (let i = 0; i < 6; i++) s.base[i] = true; s.hires = 6; s.infraAt = s.p.infra; s.openedAt = s.p.open; }
    else if (s.p.open <= t0) { s.opened = true; s.openedAt = t0; }
  }
  for (const s of ps) if (s.infra) for (const c of owned) s.caps.add(c.id);

  let money = 0, t = t0, earned = 0;
  let where = 'compu';
  let travelLeft = 0;
  const handNow = (): { amount: number; s: PS | null } => {
    if (travelLeft > 0 || where === 'compu') return { amount: 0, s: null };
    const s = ps.find((x) => x.p.id === where)!;
    const ceil = B * G * s.p.value * brMul(s) * totalW(s); // the place's ceiling: every circuit staffed, every client reached
    return { amount: (W_REF / PACK) * (pioneerSeconds / 60) * 1.7 * ceil * (1 - sat(s)), s };
  };
  type Opt = { kind: string; id: string; cost: number; gain: number; buy: () => void };
  const purchases: { t: number; id: string; kind: string; cost: number; income: number; frontier: boolean }[] = [];
  const stageAt: Record<string, number> = {};
  let marteAt: number | null = null;
  let gateParts = 0, marteParts = 0;
  const frontierIdx = () => { let k = 0; ps.forEach((s, i) => { if (s.infra) k = i; }); return k; };
  const options = (inc: number, ground: number, hand: number): Opt[] => {
    const out: Opt[] = [];
    const next = CURVE_NEW[stage + 1];
    if (next) {
      const id = `stage:${next.era}`;
      const need = plan.places.find((p) => p.cap.opens === id);
      if (!need || (keys.has(id) && ps[need.idx]!.infra)) {
        const full = prices.gate(CURVE_NEW[stage]!.era);
        out.push({ kind: 'gate', id: `${id}#${gateParts + 1}`, cost: nice(full / parts), gain: (GATE_GAIN * inc) / parts, buy: () => {
          if (++gateParts < parts) return;
          gateParts = 0; stage++; G *= T(next.start) / T(next.start, true); stageAt[next.era] = t;
          const sky = CIRCUITS.find((c) => c.source === id); if (sky) owned.push(sky);
        } });
      }
    }
    for (let i = 0; i < ps.length; i++) {
      const s = ps[i]!;
      const p = s.p;
      if (!s.opened) {
        const prev = ps[i - 1];
        const eraOk = eraStart(p.era) <= CURVE_NEW[stage]!.start;
        const keyNeed = plan.places.find((q) => q.cap.opens === `city:${p.id}`);
        if (eraOk && (!prev || prev.infra) && (!keyNeed || keys.has(`city:${p.id}`))) {
          const cost = prices.city(p);
          out.push({ kind: 'city', id: `city:${p.id}`, cost, gain: 0.5 * inc, buy: () => { s.opened = true; s.openedAt = t; } });
        }
        break;
      }
      if (!s.infra) {
        if (o.handbook || s.goal >= GOAL_MIN) out.push({ kind: 'infra', id: `infra:${p.id}`, cost: prices.infra(p), gain: unit(s, t) * BASE_W[0]! + 0.3 * inc, buy: () => { s.infra = true; s.infraAt = t; s.base[0] = true; s.hires++; if (s.activeSince === null) s.activeSince = t; if (o.handbook) earnCap(s); } });
        continue;
      }
      // the best free circuit of the place (gain per $)
      let best: Opt | null = null;
      for (let j = 0; j < 8; j++) if (!s.base[j]) {
        const cost = prices.robot(p, j), gain = unit(s, t) * BASE_W[j]!;
        if (!best || gain / cost > best.gain / best.cost) best = { kind: 'staff', id: `staff:${p.id}`, cost, gain, buy: () => { s.base[j] = true; s.hires++; } };
      }
      for (const c of circuitsOf(s)) if (!s.caps.has(c.id)) {
        const cost = prices.robot(p, c), gain = unit(s, t) * c.w;
        if (!best || gain / cost > best.gain / best.cost) best = { kind: c.air ? 'air' : 'staff', id: `${c.air ? 'air' : 'staff'}:${p.id}:${c.id}`, cost, gain, buy: () => { s.caps.add(c.id); s.hires++; } };
      }
      if (best) out.push(best);
      const bm = p.branches[s.branches];
      if (bm !== undefined && sat(s) >= 0.75 && stage >= eraIdx(bm)) {
        const k = s.branches;
        out.push({ kind: 'branch', id: `branch:${p.id}`, cost: prices.branch(p, k), gain: (BRANCH_MUL - 1) * unit(s, t) * (groundW(s) + airW(s)), buy: () => { s.branches++; } });
      }
    }
    let shown = 0;
    for (const r of ranks) {
      if (r.bought) continue;
      if (r.needStage > stage || (r.needPlace >= 0 && !ps[r.needPlace]!.infra)) break;
      if (shown++ >= 3) break;
      out.push({ kind: 'rank', id: r.id, cost: r.price, gain: (r.lift - 1) * (ground + hand), buy: () => { r.bought = true; G *= r.lift; } });
    }
    if (stage === CURVE_NEW.length - 1 && ps[ps.length - 1]!.infra)
      out.push({ kind: 'marte', id: `up:marte#${marteParts + 1}`, cost: nice(prices.gate('espacio') / parts), gain: (GATE_GAIN * inc) / parts, buy: () => { if (++marteParts >= parts) marteAt = t; } });
    return out;
  };

  const samples: { t: number; inc: number; plan: number; hand: number; air: number; frontier: number; next3: number; rest: number; sat: Record<string, number>; G: number }[] = [];
  let nextSample = Math.ceil(t0 + 1e-9);
  const byEra: Record<string, { hand: number; air: number; total: number; minutes: number; handMinutes: number }> = {};
  const byHour: Record<number, { hand: number; air: number; frontier: number; next3: number; rest: number; total: number; site: number; minutes: number }> = {};
  const maxBuys = o.maxBuysPerStep ?? 3;
  while (t < RUN_END + 400 && marteAt === null) {
    now = t;
    const target = o.handbook ? undefined : ps.find((s) => s.opened && (!s.infra || s.goal < GOAL_MIN));
    if (target && where !== target.p.id && travelLeft <= 0) { where = target.p.id; travelLeft = TRAVEL; target.arrivedAt ??= t + TRAVEL; }
    if (travelLeft > 0) travelLeft -= dt;
    const fi = frontierIdx();
    let groundInc = 0, airInc = 0, fInc = 0, n3Inc = 0;
    ps.forEach((s, i) => {
      if (!s.infra) return;
      const u = unit(s, t), g = u * groundW(s), a = u * airW(s);
      groundInc += g; airInc += a;
      if (i === fi) fInc += g; else if (i >= fi - 3) n3Inc += g;
    });
    const hand = handNow();
    const inc = Math.max(1, groundInc + airInc + hand.amount);
    money += inc * dt;
    earned += inc * dt;
    const era = CURVE_NEW[stage]!.era;
    const acc = (byEra[era] ??= { hand: 0, air: 0, total: 0, minutes: 0, handMinutes: 0 });
    acc.hand += hand.amount * dt; acc.air += airInc * dt; acc.total += inc * dt; acc.minutes += dt;
    if (where !== 'compu') acc.handMinutes += dt;
    const h = (byHour[Math.floor(t / 60)] ??= { hand: 0, air: 0, frontier: 0, next3: 0, rest: 0, total: 0, site: 0, minutes: 0 });
    h.hand += hand.amount * dt; h.air += airInc * dt; h.frontier += fInc * dt; h.next3 += n3Inc * dt; h.rest += (groundInc - fInc - n3Inc) * dt; h.total += inc * dt; h.minutes += dt;
    if (where !== 'compu') h.site += dt;
    if (hand.s && travelLeft <= 0) {
      const s = hand.s;
      if (s.activeSince === null) s.activeSince = t;
      s.goal += dt;
      if (s.goal >= GOAL_MIN && !s.capEarned) earnCap(s);
      if (s.goal >= GOAL_MIN && s.infra && (o.lazy || hand.amount / inc < 0.1)) { s.leftAt = t; where = 'compu'; }
    }
    for (const s of ps) if (s.infra) { const x = sat(s); if (s.sat75At === null && x >= 0.75) s.sat75At = t; if (s.sat90At === null && x >= 0.9) s.sat90At = t; }
    for (let k = 0; k < maxBuys; k++) {
      const opts = options(inc, groundInc + airInc, hand.amount);
      let best: Opt | null = null, bestScore = 0;
      for (const op of opts) {
        if (op.gain <= 0) continue;
        const sc = 1 / (Math.max(0, op.cost - money) / inc + op.cost / op.gain);
        if (sc > bestScore) { bestScore = sc; best = op; }
      }
      if (!best) break;
      if (money < best.cost) {
        let imp: Opt | null = null, impScore = 0;
        for (const op of opts) {
          if (op.cost > money || op.kind === 'gate' || op.kind === 'marte') continue;
          const sc = op.gain / Math.max(1e-9, op.cost);
          if ((op.cost <= best.cost * 0.25 || op.cost / Math.max(1e-9, op.gain) <= 2.5) && sc >= bestScore * 0.2 && sc > impScore) { impScore = sc; imp = op; }
        }
        if (!imp) break;
        best = imp;
      }
      money -= best.cost;
      best.buy();
      const pid = best.id.split(':')[1];
      purchases.push({ t, id: best.id, kind: best.kind, cost: best.cost, income: inc, frontier: (best.kind !== 'staff' && best.kind !== 'air') || ps.findIndex((s) => s.p.id === pid) >= frontierIdx() - 1 });
    }
    t += dt;
    if (t >= nextSample - 1e-9) {
      const sm: Record<string, number> = {};
      for (const s of ps) if (s.infra) sm[s.p.id] = sat(s);
      samples.push({ t: nextSample, inc, plan: T(nextSample), hand: hand.amount, air: airInc, frontier: fInc, next3: n3Inc, rest: groundInc - fInc - n3Inc, sat: sm, G });
      nextSample++;
    }
  }
  return { plan, samples, purchases, stageAt, marteAt, ps, byEra, byHour, earned, ranks, budget, prices, endT: t };
}

/** The pace loop, automated: per era, nudge what the era sells until its gate lands on its minute. */
export function fit(o: Opts = {}, rounds = 8) {
  const mul: Record<string, number> = { ...(o.mul ?? {}) };
  const gmul: Record<string, number> = { ...(o.gmul ?? {}) };
  let r = run({ ...o, mul, gmul });
  const t0 = o.start ?? 45;
  for (let k = 0; k < rounds; k++) {
    let worst = 0;
    for (const row of CURVE_NEW) {
      const b = eraEnd(row.era);
      if (b <= t0) continue;
      const next = CURVE_NEW[CURVE_NEW.indexOf(row) + 1];
      const a2 = r.stageAt[row.era] ?? Math.max(row.start, t0);
      const b2 = next ? r.stageAt[next.era] : r.marteAt ? r.marteAt + 2 : undefined;
      if (b2 === undefined) continue;
      worst = Math.max(worst, Math.abs(b2 - b));
      const f = Math.max(0.6, Math.min(1.6, (b - a2) / (b2 - a2)));
      mul[row.era] = Math.max(0.3, Math.min(3, (mul[row.era] ?? 1) * (1 + 0.8 * (f - 1))));
    }
    if (worst < 1) break;
    r = run({ ...o, mul, gmul });
  }
  return { r, mul, gmul };
}

/** Minutes ahead (+) or behind (-): the plan minute at which the curve reaches this income, minus the clock. */
export function lead(inc: number, t: number): number {
  let lo = 0, hi = RUN_END + 120;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (T(mid) < inc) lo = mid; else hi = mid; }
  return lo - t;
}

export function report(r: ReturnType<typeof run>, t0 = 45) {
  const e = (n: number) => (n === 0 ? '0' : n.toExponential(2));
  console.log('=== STAGES: plan vs model bot ===');
  for (const row of CURVE_NEW) if (row.start > t0) console.log(`${row.era.padEnd(11)} plan ${String(row.start).padStart(3)}  model ${r.stageAt[row.era]?.toFixed(1) ?? '—'}  (${r.stageAt[row.era] ? (r.stageAt[row.era]! - row.start >= 0 ? '+' : '') + (r.stageAt[row.era]! - row.start).toFixed(1) : ''})`);
  console.log(`trip to Mars: plan 477-480, model ${r.marteAt?.toFixed(1)}`);
  console.log('\n=== BUDGET IDENTITY per era (minutes of the era\'s closing income) ===');
  console.log('era         earned   gate  places  robots sweeps branches  ranks   spent%   rho    ranks: n x avg wait');
  for (const b of r.budget) { const u = T(eraEnd(b.era), true); const f = (x: number) => (x / u).toFixed(1).padStart(5); const spent = b.gate + b.places + b.staff + b.sweeps + b.branches + b.ranks; console.log(`${b.era.padEnd(11)} ${f(b.earned)}  ${f(b.gate)}  ${f(b.places)}  ${f(b.staff)}  ${f(b.sweeps)}  ${f(b.branches)}   ${f(b.ranks)}   ${(100 * spent / b.earned).toFixed(0).padStart(3)}%   ${b.rho.toFixed(2)}   ${b.n} x ${b.wait.toFixed(2)} min`); }
  console.log('gate prices (minutes of planned income at the gate): ' + CURVE_NEW.filter((x) => eraEnd(x.era) > t0).map((x) => `${x.era}->${(r.prices.gate(x.era) / T(eraEnd(x.era) === RUN_END ? 477 : eraEnd(x.era), true)).toFixed(1)}`).join('  '));
  console.log('place prices (minutes of planned income at the infrastructure minute): ' + r.plan.places.filter((p) => p.infra > t0).map((p) => `${p.id} city ${(r.prices.city(p) / T(p.infra, true)).toFixed(1)} infra ${(r.prices.infra(p) / T(p.infra, true)).toFixed(1)} robot ${(r.prices.robot(p, 1) / T(p.infra, true)).toFixed(2)}`).join(' | '));
  console.log('rank waits (min of income at their minute):', r.ranks.map((x) => `${x.minute.toFixed(0)}:${x.wait.toFixed(2)}`).join(' '));
  console.log('\n=== INCOME vs PLAN and the stack (share of income) ===');
  console.log('min   income     plan      ratio  lead(min)  hand  air  frontier  prev3  older   frontier place (sat)');
  for (const s of r.samples) if (s.t % 15 === 0) {
    const fr = [...r.ps].reverse().find((x) => x.infraAt !== null && x.infraAt <= s.t);
    console.log(`${String(s.t).padStart(3)}  ${e(s.inc).padStart(9)} ${e(s.plan).padStart(9)}  ${(s.inc / s.plan).toFixed(2).padStart(5)}  ${lead(s.inc, s.t).toFixed(1).padStart(6)}     ${(100 * s.hand / s.inc).toFixed(0).padStart(3)}% ${(100 * s.air / s.inc).toFixed(0).padStart(3)}%   ${(100 * s.frontier / s.inc).toFixed(0).padStart(3)}%    ${(100 * s.next3 / s.inc).toFixed(0).padStart(3)}%   ${(100 * s.rest / s.inc).toFixed(0).padStart(3)}%   ${fr ? fr.p.id + ' ' + (100 * (s.sat[fr.p.id] ?? 0)).toFixed(0) + '%' : ''}`);
  }
  console.log('\n=== STACK PER HOUR (share of the hour\'s earnings) ===');
  console.log('hour   hands  air   frontier  prev3  older   on site');
  for (const [h, v] of Object.entries(r.byHour)) console.log(`${h}-${Number(h) + 1}h   ${(100 * v.hand / v.total).toFixed(0).padStart(3)}%  ${(100 * v.air / v.total).toFixed(0).padStart(3)}%   ${(100 * v.frontier / v.total).toFixed(0).padStart(3)}%    ${(100 * v.next3 / v.total).toFixed(0).padStart(3)}%   ${(100 * v.rest / v.total).toFixed(0).padStart(3)}%    ${v.site.toFixed(0)} of ${v.minutes.toFixed(0)} min`);
  console.log('\n=== PLACES (model minutes) ===');
  for (const s of r.ps) if (s.p.open >= t0) console.log(`${s.p.id.padEnd(13)} plan ${String(s.p.open).padStart(3)}/${String(s.p.infra).padStart(3)}  opened ${s.openedAt?.toFixed(1).padStart(6) ?? '   —'}  cap ${s.capAt?.toFixed(1).padStart(6) ?? '   —'}  infra ${s.infraAt?.toFixed(1).padStart(6) ?? '   —'}  sat75 ${s.sat75At !== null && s.infraAt !== null ? '+' + (s.sat75At - s.infraAt).toFixed(1) : '—'}  sat90 ${s.sat90At !== null && s.infraAt !== null ? '+' + (s.sat90At - s.infraAt).toFixed(1) : '—'}  left ${s.leftAt?.toFixed(1).padStart(6) ?? '   —'}  on site ${s.leftAt && s.arrivedAt ? (s.leftAt - s.arrivedAt).toFixed(1) : '—'} min  hires ${s.hires}  branches ${s.branches}/${s.p.branches.length}`);
  console.log('\n=== SATURATION LINES (% of demand served), every 15 min ===');
  const pick = ['palermo', 'recoleta', 'nordelta', 'argentina', 'bolivia', 'brasil', 'colombia', 'guianas', 'luna'];
  console.log('min  ' + pick.map((x) => x.slice(0, 8).padStart(9)).join(''));
  for (const s of r.samples) if (s.t % 15 === 0) console.log(String(s.t).padStart(3) + '  ' + pick.map((x) => (s.sat[x] === undefined ? '·' : (100 * s.sat[x]!).toFixed(0) + '%').padStart(9)).join(''));
  console.log('\n=== SHARES OF EARNINGS PER ERA (model): hands / air; minutes on site ===');
  for (const [era, v] of Object.entries(r.byEra)) console.log(`${era.padEnd(11)} hands ${(100 * v.hand / v.total).toFixed(0).padStart(3)}%   air ${(100 * v.air / v.total).toFixed(0).padStart(3)}%   on site ${v.handMinutes.toFixed(0)} of ${v.minutes.toFixed(0)} min (${(100 * v.handMinutes / v.minutes).toFixed(0)}%)`);
  console.log('\n=== PURCHASES ===');
  const byKind: Record<string, number> = {};
  for (const p of r.purchases) byKind[p.kind] = (byKind[p.kind] ?? 0) + 1;
  console.log('total', r.purchases.length, JSON.stringify(byKind));
  const stats = (list: typeof r.purchases, label: string) => {
    let prev = t0; const gaps: { t: number; gap: number; id: string }[] = [];
    for (const p of list) { gaps.push({ t: p.t, gap: p.t - prev, id: p.id }); prev = p.t; }
    const sorted = gaps.map((g) => g.gap).sort((a, b) => a - b);
    console.log(`${label}: ${list.length} purchases, median gap ${sorted[Math.floor(sorted.length / 2)]!.toFixed(2)}, p90 ${sorted[Math.floor(sorted.length * 0.9)]!.toFixed(2)}, max ${sorted[sorted.length - 1]!.toFixed(2)}`);
    console.log('  gaps > 3 min:', gaps.filter((g) => g.gap > 3).map((g) => `${(g.t - g.gap).toFixed(0)}->${g.t.toFixed(0)} (${g.gap.toFixed(1)}m, then ${g.id})`).join(' · ') || 'none');
    for (const row of CURVE_NEW) {
      if (eraEnd(row.era) <= t0) continue;
      const a = r.stageAt[row.era] ?? t0; const nextEra = CURVE_NEW[CURVE_NEW.indexOf(row) + 1]; const b = nextEra ? r.stageAt[nextEra.era] ?? r.endT : r.endT;
      const g = gaps.filter((x) => x.t > a && x.t <= b);
      console.log(`  ${row.era.padEnd(11)} ${String(g.length).padStart(3)} in ${(b - a).toFixed(0)} min = one every ${((b - a) / Math.max(1, g.length)).toFixed(2)} min; longest gap ${Math.max(0, ...g.map((x) => x.gap)).toFixed(1)} min`);
    }
  };
  stats(r.purchases, 'all');
  stats(r.purchases.filter((p) => p.frontier), 'without back-catalogue robots (older than the last two places)');
  console.log('earned', e(r.earned));
}

if (import.meta.main) {
  const argv = (globalThis as any).process.argv.slice(2) as string[];
  const num = (k: string, d: number) => { const a = argv.find((x) => x.startsWith(k + '=')); return a ? Number(a.split('=')[1]) : d; };
  const base: Opts = { pioneerSeconds: num('ps', 6), parts: num('parts', 3), rankLift: num('rl', 1.25) };
  if (argv.includes('nofit')) report(run(base));
  else {
    const { r, mul, gmul } = fit(base, num('rounds', 8));
    const rd = (x: Record<string, number>) => JSON.stringify(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Number(v.toFixed(2))])));
    console.log('fitted multipliers per era: what the era sells', rd(mul), ' its gate', rd(gmul));
    console.log('income / planned income, geometric mean per era:', CURVE_NEW.filter((x) => eraEnd(x.era) > 45).map((x) => { const pts = r.samples.filter((y) => y.t > Math.max(45, x.start) && y.t <= eraEnd(x.era)); return `${x.era} ${Math.exp(pts.reduce((u, y) => u + Math.log(y.inc / r.plan.income(y.t)), 0) / Math.max(1, pts.length)).toFixed(2)}`; }).join('  '));
    report(r);
    if (argv.includes('prestige')) {
      console.log('\n=== PRESTIGE: the same prices, bones multiply all income; places known (handbook) ===');
      for (const B of [1.5, 2, 2.5, 3, 4, 5, 6.5, 8, 12]) {
        const x = run({ ...base, mul, gmul, bones: B, handbook: true });
        const y = run({ ...base, mul, gmul, bones: B, handbook: false });
        console.log(`bones x${String(B).padEnd(4)}  45->Mars with handbook: ${((x.marteAt ?? NaN) - 45).toFixed(0).padStart(4)} min   pioneering again by hand: ${((y.marteAt ?? NaN) - 45).toFixed(0).padStart(4)} min   (480/B = ${(435 / B).toFixed(0)} for this stretch)`);
      }
    }
  }
}
