// @ts-nocheck
// Report 04's economy model (docs/core/04-economy.md), copied verbatim from the design scratchpad
// (core\\tmp) by milestone M0 of docs/core/07-proposal.md. Never imported by the game; run with bun.
// Throwaway model of the PROPOSED economy (never imported by the game). v3.
// The plan: proposed curve, places, capabilities (circuits are additive demand), planned global
// lifts, derived place values (the residual of the curve) and the OOM budget per era.
export interface Row { era: string; start: number; income: number; oom: number }

export const CURVE_NOW: Row[] = [
  { era: 'paseador', start: 0, income: 60, oom: 4.8 },
  { era: 'cuadra', start: 10, income: 400, oom: 4.4 },
  { era: 'empleados', start: 25, income: 5200, oom: 3.05 },
  { era: 'palermo', start: 45, income: 5.5e4, oom: 3.4 },
  { era: 'agencia', start: 75, income: 2.76e6, oom: 1.5 },
  { era: 'nordelta', start: 120, income: 3.7e7, oom: 1.2 },
  { era: 'robots', start: 160, income: 7e9, oom: 3.5 },
  { era: 'globos', start: 220, income: 2.5e13, oom: 2.6 },
  { era: 'drones', start: 255, income: 1.5e15, oom: 3 },
  { era: 'franquicia', start: 300, income: 3e17, oom: 1.6 },
  { era: 'clones', start: 355, income: 8.8e18, oom: 0.6 },
  { era: 'espacio', start: 410, income: 8e19, oom: 3.5 },
];
/** Proposed: same starts, same first four rows, same Robots/Globos/Drones/Franquicia openings, same end. */
export const CURVE_NEW: Row[] = [
  { era: 'paseador', start: 0, income: 60, oom: 4.8 },
  { era: 'cuadra', start: 10, income: 400, oom: 4.4 },
  { era: 'empleados', start: 25, income: 5200, oom: 3.05 },
  { era: 'palermo', start: 45, income: 5.5e4, oom: 3.4 },
  { era: 'agencia', start: 75, income: 2.76e6, oom: 1.8 },
  { era: 'nordelta', start: 120, income: 6.2e7, oom: 1.6 },
  { era: 'robots', start: 160, income: 7e9, oom: 3.5 },
  { era: 'globos', start: 220, income: 2.5e13, oom: 2.6 },
  { era: 'drones', start: 255, income: 1.5e15, oom: 3 },
  { era: 'franquicia', start: 300, income: 3e17, oom: 2.0 },
  { era: 'clones', start: 355, income: 2.5e19, oom: 1.8 },
  { era: 'espacio', start: 410, income: 1.5e21, oom: 2.4 },
];
export const RUN_END = 480;
export function mkTarget(curve: Row[]) {
  return (minute: number, before = false): number => {
    let row = curve[0]!;
    for (const r of curve) if (before ? r.start < minute : r.start <= minute) row = r;
    return row.income * 10 ** ((row.oom * (minute - row.start)) / 60);
  };
}
export const T = mkTarget(CURVE_NEW);
export const T0 = mkTarget(CURVE_NOW);
const NICE = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
export function nice(x: number): number {
  if (!(x > 0)) return 0;
  const k = Math.floor(Math.log10(x));
  const m = x / 10 ** k;
  let best = 1;
  for (const s of NICE) if (Math.abs(Math.log(m / s)) < Math.abs(Math.log(m / best))) best = s;
  return Number((best * 10 ** k).toPrecision(2));
}
export const eraIdx = (m: number) => { let i = 0; CURVE_NEW.forEach((x, k) => { if (x.start <= m) i = k; }); return i; };
export const eraAt = (m: number) => CURVE_NEW[eraIdx(m)]!.era;
export const eraStart = (era: string) => CURVE_NEW.find((r) => r.era === era)!.start;
export const eraEnd = (era: string) => CURVE_NEW[CURVE_NEW.findIndex((r) => r.era === era) + 1]?.start ?? RUN_END;
export const integ = (a: number, b: number) => { let s = 0; const d = 0.05; for (let x = a; x < b - 1e-9; x += d) s += T(x + d / 2) * d; return s; };

// --- demand: 8 standard circuits per place, best first; capability circuits add demand everywhere -----
export const BASE_W = [15, 13, 11, 9, 7, 5, 3, 1].map((x) => x / 64);
export interface Circuit { id: string; w: number; from: number; to: number; air: boolean; source: string }

// --- places ---------------------------------------------------------------------
export interface Cap { id: string; kind: 'key' | 'circuit' | 'ticket' | 'rate' | 'none'; lift: number; w?: number; opens?: string }
export interface Place {
  id: string; era: string; open: number; infra: number; openWait: number; infraWait: number;
  clients: number; cap: Cap; branches: number[]; share: number; world: 'ba' | 'sa' | 'space';
}
/** Lump waits (minutes of planned income at the node's minute). */
const ENVP = (globalThis as any).process.env;
/** Lump waits are shares of what the era can earn: minutes = K / (OOM per hour of the era). */
export const WAITS = { cityK: Number(ENVP.CITYK ?? 4), infraK: Number(ENVP.INFRAK ?? 7.5), gateK: Number(ENVP.GATEK ?? 9) };
const kAt = (m: number) => { let r = CURVE_NEW[0]!; for (const x of CURVE_NEW) if (x.start <= m) r = x; return r.oom; };
const P = (id: string, era: string, open: number, infra: number, clients: number, cap: Cap, share = 0.4, branches: number[] = []): Place => {
  const world = open >= 412 ? 'space' : open >= 165 ? 'sa' : 'ba';
  return { id, era, open, infra, openWait: id === 'palermo' || id === 'villa' ? 0 : WAITS.cityK / kAt(open), infraWait: id === 'villa' ? 0 : WAITS.infraK / kAt(infra), clients, cap, branches, share, world };
};
const none: Cap = { id: '-', kind: 'none', lift: 1 };
const key = (id: string, lift: number, opens: string): Cap => ({ id, kind: 'key', lift, opens });
const circ = (id: string, w: number): Cap => ({ id, kind: 'circuit', lift: 1, w });
const tick = (id: string, lift: number): Cap => ({ id, kind: 'ticket', lift });
const rate = (id: string, lift: number): Cap => ({ id, kind: 'rate', lift });
export const BRANCH_MUL = 1.6;
export const PLACES: Place[] = [
  P('villa', 'paseador', 0, 27, 46, none, 1),
  P('caballito', 'empleados', 35, 40, 38, key('abono', 1.2, 'stage:palermo'), 0.4),
  P('palermo', 'palermo', 45, 55, 37, circ('parques', 0.3), 0.45),
  P('laboca', 'palermo', 62, 70, 38, key('turistas', 1.25, 'stage:agencia'), 0.4),
  P('recoleta', 'agencia', 80, 88, 26, circ('premium', 0.4), 0.4),
  P('belgrano', 'agencia', 95, 103, 39, rate('festivales', 1.25), 0.4),
  P('microcentro', 'agencia', 110, 116, 17, key('horapico', 1.3, 'stage:nordelta'), 0.4),
  P('puertomadero', 'nordelta', 125, 132, 27, circ('contratos', 0.4), 0.4),
  P('tigre', 'nordelta', 140, 146, 33, key('rio', 1.2, 'city:uruguay'), 0.4),
  P('nordelta', 'nordelta', 150, 155, 14, key('inversores', 1, 'stage:robots'), 0.4),
  P('argentina', 'robots', 165, 175, 292, circ('ruta40', 0.3), 0.5, [200, 245]),
  P('uruguay', 'robots', 185, 195, 79, tick('termo', 1.5), 0.4, [235]),
  P('chile', 'robots', 205, 212, 89, key('adopciones', 1.3, 'stage:globos'), 0.4, [250]),
  P('paraguay', 'globos', 225, 232, 69, rate('energia', 1.5), 0.4, [275]),
  P('bolivia', 'globos', 240, 247, 132, key('baterias', 1.2, 'stage:drones'), 0.4, [290]),
  P('brasil', 'drones', 260, 270, 248, key('logistica', 1.4, 'stage:franquicia'), 0.5, [280, 292]),
  P('peru', 'franquicia', 305, 312, 103, tick('altura', 1.5), 0.4, [335]),
  P('ecuador', 'franquicia', 320, 330, 92, key('laboratorio', 1.2, 'stage:clones'), 0.4, [350]),
  P('colombia', 'franquicia', 340, 347, 165, rate('ciclovias', 1.5), 0.4, [372]),
  P('venezuela', 'clones', 360, 368, 50, circ('telefericos', 0.4), 0.4, [398]),
  P('guianas', 'clones', 380, 390, 95, key('kourou', 1.2, 'stage:espacio'), 0.4, [405]),
  P('luna', 'espacio', 412, 420, 15, rate('gravedad', 2), 0.45),
  P('marte', 'espacio', 440, 448, 15, none, 0.45),
];
/** Capability lifts land when the place is pioneered (a minute before its infrastructure). */
export const capMinute = (p: Place) => p.infra - 1;
/** Air units (another thread's): modelled as two sky circuits per place, deployed over ~25 minutes. */
export const AIR: Circuit[] = [
  { id: 'globos', w: 0.8, from: 221, to: 246, air: true, source: 'stage:globos' },
  { id: 'drones', w: 0.4, from: 256, to: 281, air: true, source: 'stage:drones' },
];
export const CIRCUITS: Circuit[] = [
  ...PLACES.filter((p) => p.cap.kind === 'circuit').map((p) => ({ id: p.cap.id, w: p.cap.w!, from: capMinute(p), to: capMinute(p) + 2, air: false, source: p.id })),
  ...AIR,
].sort((a, b) => a.from - b.from);
/** Planned demand weight of a place (1 = its eight standard circuits). Space has no air circuits. */
export function plannedW(m: number, air = true): number {
  let w = 1;
  for (const c of CIRCUITS) if (air || !c.air) w += c.w * Math.max(0, Math.min(1, (m - c.from) / (c.to - c.from)));
  return w;
}
/** Minutes after its infrastructure at which a place is planned to be staffed (mature). */
export const MATURE = 6;
/** Planned coverage: the frontier at maturity, the back catalogue. */
export const COV_FRONT = 0.9;
export const COV_BACK = 0.98;

/** Hands (pioneer walks): planned average share of target income. */
let HAND_PTS: [number, number][] = [[0, 1], [27, 1], [34, 0.6], [45, 0.3], [75, 0.2], [120, 0.15], [160, 0.12], [300, 0.08], [480, 0.05]];
export function setHandPts(p: [number, number][]) { HAND_PTS = p; }
export function handShare(m: number): number {
  const pts = HAND_PTS;
  for (let i = 1; i < pts.length; i++) if (m <= pts[i]![0]) { const [a, va] = pts[i - 1]!; const [b, vb] = pts[i]!; return va + ((vb - va) * (m - a)) / (b - a); }
  return pts[pts.length - 1]![1];
}
/** What the staff (ground + sky circuits) must earn. */
export const autoTarget = (m: number, before = false) => (1 - handShare(m)) * T(m, before);

// --- global lifts: gates (the curve's steps) and non-circuit capabilities; the rest is the tech budget ---
export interface Lift { id: string; minute: number; lift: number; kind: 'gate' | 'cap' }
export function fixedLifts(): Lift[] {
  const out: Lift[] = [];
  for (const r of CURVE_NEW.slice(1)) {
    const step = T(r.start) / T(r.start, true);
    if (step > 1.02) out.push({ id: `stage:${r.era}`, minute: r.start, lift: step, kind: 'gate' });
  }
  for (const p of PLACES) if (p.cap.kind !== 'circuit' && p.cap.lift > 1) out.push({ id: `cap:${p.cap.id}`, minute: capMinute(p), lift: p.cap.lift, kind: 'cap' });
  return out.sort((a, b) => a.minute - b.minute);
}
export const gateWait = (closingEra: string) => WAITS.gateK / CURVE_NEW.find((r) => r.era === closingEra)!.oom;

export interface PlanPlace extends Place { idx: number; mature: number; value: number; impliedShare: number; techBefore: number; ladder: number }
export interface TechStep { from: number; to: number; lift: number; placeIdx: number }
export interface Plan {
  places: PlanPlace[]; lifts: Lift[]; techSteps: TechStep[];
  /** Planned global without circuits (tarifa x frecuencia): gates x capabilities x tech. */
  Gnc: (m: number) => number;
  /** Planned staffed income of a place at minute m (its value x branches x global x demand weight). */
  ceiling: (p: PlanPlace, m: number) => number;
  branchMul: (p: Place, m: number) => number;
  /** Where inside a stretch its tech lift is planned: the minute at which a fraction f of it is owned. */
  techMinute: (s: TechStep, f: number) => number;
  /** Planned income (staff + hands) minute by minute: a sawtooth under the curve that touches it when a place matures. */
  income: (m: number) => number;
  auto: (m: number) => number;
}

/**
 * Build the plan. Between two places' maturities the curve asks for a growth; gates, capabilities and
 * circuits explain part of it; the frontier place supplies its `share`; what is left is the tech budget
 * of that stretch (ranks), spread evenly over it. Place values are in $/min at global = 1, weight = 1.
 */
export function buildPlan(): Plan {
  const fixed = fixedLifts();
  const techSteps: TechStep[] = [];
  const places: PlanPlace[] = [];
  const Gfixed = (m: number) => fixed.filter((l) => l.minute <= m).reduce((a, l) => a * l.lift, 1);
  const Gtech = (m: number) => techSteps.reduce((a, s) => a * (m >= s.to ? s.lift : m <= s.from ? 1 : s.lift ** ((m - s.from) / (s.to - s.from))), 1);
  const Gnc = (m: number) => Gfixed(m) * Gtech(m);
  const branchMul = (p: Place, m: number) => BRANCH_MUL ** p.branches.filter((b) => b <= m).length;
  const W = (p: Place, m: number) => plannedW(m, p.world !== 'space');
  const backSum = (m: number) => COV_BACK * places.reduce((s, q) => s + q.value * branchMul(q, m) * W(q, m), 0) * Gnc(m);
  let prevM = 27;
  PLACES.forEach((p, idx) => {
    const mature = p.id === 'villa' ? 34 : p.infra + MATURE;
    const g = autoTarget(mature);
    let tech = 1;
    if (places.length > 0) {
      tech = Math.max(1, ((1 - p.share) * g) / backSum(mature));
      if (tech > 1.0001) techSteps.push({ from: prevM, to: mature, lift: tech, placeIdx: idx });
    }
    const value = Math.max(0, g - backSum(mature)) / (COV_FRONT * Gnc(mature) * W(p, mature));
    const prev = places[places.length - 1];
    places.push({ ...p, idx, mature, value, impliedShare: (value * COV_FRONT * Gnc(mature) * W(p, mature)) / g, techBefore: tech, ladder: prev ? value / prev.value : 1 });
    prevM = mature;
  });
  {
    const g = autoTarget(RUN_END);
    const back = backSum(RUN_END);
    if (g / back > 1.0001) techSteps.push({ from: prevM, to: RUN_END, lift: g / back, placeIdx: PLACES.length });
  }
  // Refine: inside a stretch the tech lift follows the curve's own shape (what the scheduled lifts do not explain),
  // so ranks are dense where the curve is steep. The frontier place stays a lump at the end of the stretch.
  const stepPath = new Map<TechStep, { m: number[]; f: number[] }>();
  for (const s of techSteps) {
    const back = places.filter((q) => q.mature <= s.from + 1e-9 || q.idx < s.placeIdx);
    const h = (m: number) => Math.log10(autoTarget(m)) - Math.log10(Gfixed(m)) - Math.log10(back.reduce((x, q) => x + q.value * branchMul(q, m) * W(q, m), 0));
    const ms: number[] = [], hs: number[] = [];
    let run = h(s.from);
    for (let m = s.from; m <= s.to + 1e-9; m += 0.25) { run = Math.max(run, h(m)); ms.push(m); hs.push(run); }
    const span = hs[hs.length - 1]! - hs[0]!;
    stepPath.set(s, { m: ms, f: hs.map((x, i) => (span > 1e-9 ? (x - hs[0]!) / span : i / (hs.length - 1))) });
  }
  const frac = (s: TechStep, m: number) => { const pth = stepPath.get(s)!; if (m <= s.from) return 0; if (m >= s.to) return 1; const i = Math.min(pth.m.length - 2, Math.floor((m - s.from) / 0.25)); const t = (m - pth.m[i]!) / 0.25; return pth.f[i]! + (pth.f[i + 1]! - pth.f[i]!) * t; };
  const techMinute = (s: TechStep, f: number) => { const pth = stepPath.get(s)!; for (let i = 1; i < pth.f.length; i++) if (pth.f[i]! >= f) { const d = pth.f[i]! - pth.f[i - 1]!; return pth.m[i - 1]! + (d > 1e-12 ? ((f - pth.f[i - 1]!) / d) * 0.25 : 0); } return s.to; };
  const Gtech2 = (m: number) => techSteps.reduce((a, s) => a * s.lift ** frac(s, m), 1);
  const Gnc2 = (m: number) => Gfixed(m) * Gtech2(m);
  const ceiling = (p: PlanPlace, m: number) => p.value * branchMul(p, m) * Gnc2(m) * W(p, m);
  const auto = (m: number) => places.reduce((x, q) => {
    if (q.id === 'villa') return x + COV_BACK * ceiling(q, m);
    const ramp = Math.max(0, Math.min(1, (m - q.infra) / MATURE));
    return x + (m >= q.mature ? COV_BACK : COV_FRONT * ramp) * ceiling(q, m);
  }, 0);
  const income = (m: number) => auto(m) + handShare(m) * T(m);
  return { places, lifts: fixed, techSteps, Gnc: Gnc2, ceiling, branchMul, techMinute, income, auto };
}

if (import.meta.main) {
  const e = (n: number) => n.toExponential(2);
  const L = Math.log10;
  const plan = buildPlan();
  console.log('=== PROPOSED CURVE vs CURRENT ===');
  CURVE_NEW.forEach((r, i) => {
    const end = CURVE_NEW[i + 1]?.start ?? RUN_END;
    const c = CURVE_NOW[i]!;
    console.log(`${r.era.padEnd(11)} ${String(r.start).padStart(3)}  now ${e(c.income)} @${String(c.oom).padEnd(4)} -> new ${e(r.income)} @${String(r.oom).padEnd(4)}  close ${e(T(end, true))} (now ${e(T0(end, true))})  step in x${(T(r.start) / (r.start ? T(r.start, true) : T(0))).toFixed(2)} (now x${(T0(r.start) / (r.start ? T0(r.start, true) : T0(0))).toFixed(2)})  per 20 min x${(10 ** (r.oom / 3)).toFixed(2)}  era earns ${(integ(r.start, end) / T(end, true)).toFixed(1)} closing-min  gate ${i < CURVE_NEW.length ? gateWait(r.era).toFixed(1) : ''} min`);
  });
  console.log('end', e(T(480, true)), 'now', e(T0(480, true)));
  console.log('\n=== PLACES: derived value (the residual of the curve) ===');
  console.log('place         open infra mature  cap                       value($/min)  ladder  share@mature  techBefore        W@mature  ceiling@mature  ceiling/T');
  for (const p of plan.places) {
    const capTxt = p.cap.kind === 'circuit' ? `${p.cap.id} circuit +${p.cap.w}` : `${p.cap.id} ${p.cap.kind} x${p.cap.lift}`;
    console.log(`${p.id.padEnd(13)} ${String(p.open).padStart(3)}  ${String(p.infra).padStart(3)}   ${String(p.mature).padStart(3)}   ${capTxt.padEnd(24)} ${e(p.value).padStart(9)}     x${p.ladder.toFixed(2).padStart(5)}   ${(100 * p.impliedShare).toFixed(0).padStart(3)}%       x${p.techBefore.toFixed(2).padStart(7)} (${L(p.techBefore).toFixed(2)})   ${plannedW(p.mature, p.world !== 'space').toFixed(2)}     ${e(plan.ceiling(p, p.mature))}    ${(plan.ceiling(p, p.mature) / T(p.mature)).toFixed(2)}`);
  }
  console.log('planned income / curve every 5 min:', Array.from({ length: 88 }, (_, i) => 45 + i * 5).map((m) => `${m}:${(plan.income(m) / T(m)).toFixed(2)}`).join(' '));
  console.log('tech steps:', plan.techSteps.map((s) => `${s.from}-${s.to}: x${s.lift.toFixed(2)}`).join(' | '));
  console.log('\n=== OOM BUDGET PER ERA (proposed) ===');
  console.log('era          T growth   gates   caps(key/ticket/rate)   circuits(ground)  circuits(air)   tech    places(ladder+branches)   hand share shift');
  let tot = { tg: 0, gate: 0, cap: 0, cg: 0, ca: 0, tech: 0, pl: 0 };
  CURVE_NEW.forEach((r, i) => {
    if (r.start < 45) return;
    const a = r.start;
    const b = CURVE_NEW[i + 1]?.start ?? RUN_END;
    const tg = L(T(b, true) / T(a, true));
    const gate = plan.lifts.filter((l) => l.kind === 'gate' && l.minute >= a && l.minute < b).reduce((s, l) => s + L(l.lift), 0);
    const cap = plan.lifts.filter((l) => l.kind === 'cap' && l.minute >= a && l.minute < b).reduce((s, l) => s + L(l.lift), 0);
    const cg = L(plannedW(b, false) / plannedW(a, false));
    const ca = L(plannedW(b, true) / plannedW(a, true)) - cg;
    const techAt = (m: number) => plan.techSteps.reduce((s, st) => s + L(st.lift) * Math.max(0, Math.min(1, (m - st.from) / (st.to - st.from))), 0);
    const tech = techAt(b) - techAt(a);
    const shares = L((1 - handShare(b)) / (1 - handShare(a)));
    const pl = tg + shares - gate - cap - cg - ca - tech;
    tot = { tg: tot.tg + tg, gate: tot.gate + gate, cap: tot.cap + cap, cg: tot.cg + cg, ca: tot.ca + ca, tech: tot.tech + tech, pl: tot.pl + pl };
    console.log(`${r.era.padEnd(11)}  ${tg.toFixed(2).padStart(6)}   ${gate.toFixed(2).padStart(5)}   ${cap.toFixed(2).padStart(8)}               ${cg.toFixed(2).padStart(5)}            ${ca.toFixed(2).padStart(5)}        ${tech.toFixed(2).padStart(5)}   ${pl.toFixed(2).padStart(8)}                  ${shares.toFixed(2).padStart(6)}`);
  });
  console.log(`TOTAL 45-480 ${tot.tg.toFixed(2)}   gates ${tot.gate.toFixed(2)} (${(100 * tot.gate / tot.tg).toFixed(0)}%)  caps ${tot.cap.toFixed(2)} (${(100 * tot.cap / tot.tg).toFixed(0)}%)  ground circuits ${tot.cg.toFixed(2)} (${(100 * tot.cg / tot.tg).toFixed(0)}%)  air circuits ${tot.ca.toFixed(2)} (${(100 * tot.ca / tot.tg).toFixed(0)}%)  tech ${tot.tech.toFixed(2)} (${(100 * tot.tech / tot.tg).toFixed(0)}%)  places ${tot.pl.toFixed(2)} (${(100 * tot.pl / tot.tg).toFixed(0)}%)`);
}
