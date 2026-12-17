/**
 * Pace report: the bot plays the whole run with the real simulation and we
 * compare it with the plan in src/config/progression.ts.
 *
 *   bun run pace              # seed 1, until the trip to Mars (or RUN_END + 60 min)
 *   bun run pace 2            # another seed
 *   bun run pace 1 200        # stop at minute 200 (quick look at the first half)
 *   bun run pace 1 330 --snap # also save the run at minute 330 to pace/snap-330.json
 *   bun run pace 1 --from pace/snap-330.json   # resume from a snapshot (tuning the late game
 *                             # without replaying the first hours; stages before it read "—")
 *   bun run pace --profile human   # another way of playing (sim/bot.ts BotProfile)
 *   bun run pace --bones 21        # isolate the income multiplier, no free goals
 *   bun run pace --runs 2          # use real retirement carry-over at Mars
 *   bun run pace --runs 2 --retire-at 300  # retire each run once eligible at/after minute 300
 *   bun run pace --out pace/human  # write pace.json and index.html there (two runs at once)
 *   bun run pace 1 330 --fit  # M3's fit: one payMul per place, from in-memory snapshots, against
 *                             # the curve without the sky; prints the table to copy into
 *                             # config/stages.ts, cities.ts and craters.ts (writes no source file),
 *                             # then plays the run with the fitted values
 *
 * The run fails (exit code 1) when any sample of pace.json has a NaN or an Infinity.
 *
 * Writes <out>/pace.json (all the numbers; out defaults to pace/) and <out>/index.html (three charts:
 * $/min planned vs actual, time between purchases, the progression tree), and
 * prints a short table. See ECONOMY.md, "How to rebalance".
 */
import { CITIES } from '../src/config/cities';
import { UNITS } from '../src/config/empire';
import { CURVE, ERA_ROWS, NODES, RUN_END, WALL_MINUTES, node, price, targetIncome, type NodeDef } from '../src/config/progression';
import { t, type StringKey } from '../src/i18n/strings';
import { BOT_PROFILES, runBot, type BotProfile, type BotPurchase } from '../src/sim/bot';
import { incomePerMinute } from '../src/sim/clients';
import type { AreaId } from '../src/config/stages';
import { RULE_AREAS } from '../src/config/local';
import { DISTRICTS, PLACE_CHAIN, type DistrictId } from '../src/config/stages';
import { CRATERS, isCrater } from '../src/config/craters';
import { CAPS } from '../src/config/capabilities';
import type { RuleArea } from '../src/config/local';
import type { MinuteSample } from '../src/sim/bot';
import { CRATER_IDS } from '../src/config/craters';
import { parseSave, restore, retiredSave, serialize } from '../src/sim/save';
import { SimWorld } from '../src/sim/world';
import { PaceMetrics } from './paceMetrics';
import type { LedgerEntry } from '../src/sim/clients';
import { money } from '../src/ui/upgradeInfo';
import { WORLD } from '../src/world/map';

const argv = (globalThis as { process?: { argv: string[] } }).process?.argv ?? [];
// Numbers that are not the value of a flag (--out 2 would be a folder).
const values = ['--out', '--profile', '--from', '--pay', '--bones', '--runs', '--retire-at'];
const nums = argv.slice(2).filter((a, i, all) => /^\d+(\.\d+)?$/.test(a) && !values.includes(all[i - 1] ?? '')).map(Number);
const fitting = argv.includes('--fit');
const seed = nums[0] ?? 1;
const limit = nums[1] ?? RUN_END + 60;
const snap = argv.includes('--snap');
const fromFile = argv[argv.indexOf('--from') + 1];
const from = argv.includes('--from') ? fromFile : undefined;
const flag = (name: string): string | undefined => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
const outDir = (flag('--out') ?? 'pace').replace(/[\\/]+$/, '');
const profileArg = flag('--profile') ?? 'default';
if (!BOT_PROFILES.includes(profileArg as BotProfile)) throw new Error(`pace: unknown profile ${profileArg} (${BOT_PROFILES.join(', ')})`);
const profile = profileArg as BotProfile;
function countFlag(name: string, fallback: number, min: number): number {
  if (!argv.includes(name)) return fallback;
  const n = Number(flag(name));
  if (!Number.isSafeInteger(n) || n < min) throw new Error(`pace: ${name} needs an integer ≥ ${min}`);
  return n;
}
const runs = countFlag('--runs', 1, 1);
const bones = countFlag('--bones', 0, 0);
const retireAt = countFlag('--retire-at', Infinity, 0);
const retire = (s: SimWorld) => s.time >= retireAt * 60 && s.canRetire();

// Bun.write creates the folder (no node types in this project).
const bun = (globalThis as unknown as { Bun: { write(path: string, data: string): Promise<number>; file(path: string): { text(): Promise<string> } } }).Bun;

// --- play -----------------------------------------------------------------------

/** The ledger alongside the save is retained for compatibility with v12 snapshots. */
interface Snapshot {
  minute: number;
  save: unknown;
  ledger: LedgerEntry[];
}

/** `--pay '{"laboca":3}'`: try payMul values without editing the config (a place's old city parts scale with it). */
function setPayMul(p: AreaId, v: number): void {
  if (isCrater(p as DistrictId)) {
    DISTRICTS[p as DistrictId].payMul = v;
    (CRATERS[p as keyof typeof CRATERS] as { payMul: number }).payMul = v;
    return;
  }
  const cur = DISTRICTS[p as DistrictId].payMul;
  for (const d of Object.keys(DISTRICTS) as DistrictId[]) {
    if (DISTRICTS[d].area !== p || isCrater(d)) continue;
    DISTRICTS[d].payMul = d === p ? v : DISTRICTS[d].payMul * (v / cur);
  }
  const c = CITIES.find((x) => x.id === p);
  if (c) (c as { payMul: number }).payMul = v;
}
const payArg = flag('--pay');
if (payArg) for (const [p, v] of Object.entries(JSON.parse(payArg) as Record<string, number>)) setPayMul(p as AreaId, v);

/** Hash the working sources including uncommitted tuning and map changes. */
async function sourceFingerprint(): Promise<string> {
  const runtime = bun as typeof bun & {
    Glob: new (pattern: string) => { scanSync(): Iterable<string> };
    CryptoHasher: new (algorithm: string) => { update(data: string): void; digest(format: 'hex'): string };
  };
  const hash = new runtime.CryptoHasher('sha256');
  const paths = [...new runtime.Glob('src/**/*.ts').scanSync(), 'scripts/pace.ts', 'scripts/paceMetrics.ts', 'package.json'];
  for (const path of paths.map(p => p.replaceAll('\\', '/')).sort()) {
    hash.update(path + '\0');
    hash.update((await bun.file(path).text()).replaceAll('\r\n', '\n') + '\0');
  }
  return hash.digest('hex');
}
const source = await sourceFingerprint();
const purchases: BotPurchase[] = [];
const t0 = performance.now();
const fitRows = fitting ? fit(from ? (JSON.parse(await bun.file(from).text()) as Snapshot) : null) : [];
let sim = new SimWorld(WORLD, seed);
if (from) {
  const s = JSON.parse(await bun.file(from).text()) as Snapshot;
  const data = parseSave(s.save);
  if (!data) throw new Error(`pace: ${from} is not a usable save`);
  sim.time = s.minute * 60;
  restore(sim, data);
  if (!data.economy) sim.local.recoveringUntil = 0; // pre-v13 snapshots supply their own history
  if (!data.economy) sim.business.ledger = s.ledger.map((e) => ({ ...e, src: e.src ?? (e.auto ? 'ground' : 'hand') }));
  console.log(`resuming from ${from} (minute ${s.minute})`);
}
if (argv.includes('--bones')) sim.business.legacy.bones = bones;
// Keep the charts on one clock. Earlier generations contribute to the
// retirement comparison only, and use the same reset as the game.
function generation(s: SimWorld, reachedMars: boolean, retired: boolean) {
  const l = s.business.legacy;
  const minutes = s.time / 60;
  const gain = s.bonesNow();
  return {
    generation: l.retirements + 1, startingBones: l.bones, known: l.known?.length ?? 0,
    minutes, gain, result: reachedMars ? 'mars' : retired ? 'retired' : 'limit',
    bonesPerHour: minutes > 0 ? gain * 60 / minutes : 0,
  };
}
const generations: ReturnType<typeof generation>[] = [];
for (let run = 1; run < runs; run++) {
  const earlier = runBot(sim, limit * 60, undefined, { profile, retire });
  if (earlier.marteAt === null && earlier.retiredAt === null)
    throw new Error(`pace: generation ${run} reached the ${limit} min limit before retirement`);
  generations.push(generation(sim, earlier.marteAt !== null, earlier.retiredAt !== null));
  const next = new SimWorld(WORLD, seed);
  restore(next, retiredSave(sim));
  sim = next;
}
const bySample = new Map<number, MinuteSample>();
const minuteOf = (seconds: number) => Math.round(seconds / 60 * 1e6) / 1e6;
const startedAt = minuteOf(sim.time);
const initialEarned = sim.business.totalEarned;
const metrics = new PaceMetrics(sim, startedAt);
sim.onIncome = metrics.book;
const report = runBot(sim, limit * 60, undefined, {
  profile,
  retire,
  onBuy: (p) => purchases.push(p),
  onMinute: (s) => {
    bySample.set(s.minute, s);
    metrics.close(s.minute);
  },
});
generations.push(generation(sim, report.marteAt !== null, report.retiredAt !== null));
const totalRunMinutes = generations.reduce((v, g) => v + g.minutes, 0);
const totalBones = generations.reduce((v, g) => v + g.gain, 0);
const until = minuteOf(sim.time);
const elapsed = until - startedAt;
if (until > startedAt && !metrics.minutes.has(Math.ceil(until))) metrics.close(Math.ceil(until));
const observed = metrics.sum(startedAt, until);
const sharesBy30 = metrics.windows(30, until).map(({ caps, ...w }) => w);
const sharesBy60 = metrics.windows(60, until).map(({ caps, ...w }) => w);
if (snap) {
  const s: Snapshot = { minute: sim.time / 60, save: serialize(sim), ledger: sim.business.ledger };
  await bun.write(`${outDir}/snap-${Math.round(until)}.json`, JSON.stringify(s));
  console.log(`wrote ${outDir}/snap-${Math.round(until)}.json`);
}
const wallSeconds = (performance.now() - t0) / 1000;
const endMinute = (report.marteAt ?? sim.time) / 60;

// --- numbers ----------------------------------------------------------------------

const r1 = (x: number) => Math.round(x * 10) / 10;
const label = (n: NodeDef): string => {
  const [kind, id] = n.id.split(':') as [string, string | undefined];
  const tr = (k: string) => {
    const s = t(k as StringKey) as string | undefined;
    return s && s !== k ? s : null;
  };
  if (kind === 'stage') return tr(`stage.${id}`) ?? id!;
  if (kind === 'up') return tr(`up.${id}`) ?? id!;
  if (kind === 'unit') return tr(`unit.${id}`) ?? id!;
  if (kind === 'city') return CITIES.find((c) => c.id === id)?.name ?? tr(`area.${id}`) ?? id!;
  if (kind === 'infra') return tr(`infra.${id}`) ?? `Infra ${id}`;
  if (n.id === 'hire') return 'Contratar';
  return n.id;
};
/** Planned price of a node (air units: their price in config/empire.ts). */
const plannedCost = (n: NodeDef): number => {
  if (n.priced === false) return UNITS.find((u) => `unit:${u.id}` === n.id)?.baseCost ?? 0;
  return price(n.id);
};

const round = <T extends Record<string, number>>(o: T): T => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)])) as T;
const samples = Array.from({ length: Math.ceil(until) }, (_, i) => {
  const income = report.perMinute[i] ?? incomePerMinute(sim.business, sim.time);
  const booked = metrics.minutes.get(i + 1);
  const x = bySample.get(i + 1);
  return {
    minute: i + 1,
    income,
    planned: targetIncome(i + 1),
    air: report.empirePerMinute[i] ?? 0,
    partial: i < startedAt || i + 1 > until,
    bySource: booked?.bySource ?? { hand: 0, ground: 0, sky: 0, engine: 0 },
    byArea: booked?.byArea ?? {},
    groundByArea: booked?.groundByArea ?? {},
    places: x?.places ?? {},
  };
});

let prev = startedAt;
let moved = 0;
let saved = 0;
const buys = purchases.map((p) => {
  const minute = p.t / 60;
  const gap = minute - prev;
  prev = minute;
  const moving = p.moving - moved;
  const saving = p.saving - saved;
  moved = p.moving;
  saved = p.saving;
  return { node: p.node, label: p.label, minute, cost: p.cost, income: p.income, gap, moving, saving, waitAtIncome: p.income > 0 ? p.cost / p.income : null };
});
const walls = buys.filter((b) => b.gap > WALL_MINUTES).map((b) => ({ from: b.minute - b.gap, to: b.minute, minutes: b.gap, then: b.node, saving: b.saving, moving: b.moving }));

const tail = Math.max(0, until - prev);
if (tail > WALL_MINUTES) walls.push({ from: prev, to: until, minutes: tail, then: 'end', saving: report.savingMinutes - saved, moving: report.motionMinutes - moved });
const substantial = buys.filter(b => b.waitAtIncome !== null && b.waitAtIncome >= 0.1);
const first = new Map<string, (typeof buys)[number]>();
for (const b of buys) if (!first.has(b.node)) first.set(b.node, b);
const nodes = NODES.map((n) => {
  const f = n.id === 'stage:paseador' ? { minute: 0, cost: 0 } : first.get(n.id);
  return {
    id: n.id,
    name: label(n),
    kind: n.kind,
    era: n.era,
    requires: n.requires,
    requiresAny: n.requiresAny ?? [],
    planned: n.minute,
    actual: f ? f.minute : null,
    deviation: f ? r1(f.minute - n.minute) : null,
    wait: n.wait,
    plannedCost: plannedCost(n),
    override: n.cost !== undefined,
  };
});
const stages = ERA_ROWS.map((r) => {
  const n = nodes.find((x) => x.id === `stage:${r.era}`)!;
  return { era: r.era, name: n.name, planned: r.start, actual: n.actual, deviation: n.deviation };
});
/** Per era: the bot's income when it opened and closed, and its growth (orders of magnitude per hour) vs the plan's. */
const incomeAt = (m: number) => samples[Math.max(0, Math.min(samples.length - 1, Math.round(m) - 1))]?.income ?? 0;
const eras = stages.map((st, i) => {
  const from = st.actual;
  const to = stages[i + 1]?.actual ?? (report.marteAt === null ? null : endMinute);
  if (from === null) return { era: st.era, from: null, to: null, open: null, close: null, oomPerHour: null, planOomPerHour: ERA_ROWS[i]!.oomPerHour };
  const end = to ?? sim.time / 60;
  const open = incomeAt(from + 1);
  const close = incomeAt(end - 0.5);
  const oom = open > 0 && close > 0 && end - from > 2 ? Math.round((Math.log10(close / open) / (end - from)) * 60 * 100) / 100 : null;
  return { era: st.era, from, to, open, close, oomPerHour: oom, planOomPerHour: ERA_ROWS[i]!.oomPerHour };
});
const gaps = buys.map((b) => b.gap);
const summary = {
  seed,
  provenance: { sourceSha256: source, args: argv.slice(2), startedAt, until, initialEarned, pay: payArg ? JSON.parse(payArg) : {}, from: from ?? null },
  walkCash: sim.caps.walkCash,
  purchasesOver6s: substantial.length,
  // One shop visit can deliver several purchases at the same simulation tick.
  shoppingTicks: new Set(purchases.map(p => p.t)).size,
  savingMinutes: r1(report.savingMinutes),
  progress: {
    gates: stages.map(({ era, actual, deviation }) => ({ era, actual, deviation })),
    open: sim.openAreas(),
    overAirLimit: sharesBy30.filter(w => !w.partial && w.cash.sky > w.total * 0.35).map(w => w.from),
    finishDelta: report.marteAt === null ? null : r1(endMinute - RUN_END),
  },
  purchasesByHour: sharesBy60.map(w => ({
    from: w.from, to: w.to, partial: w.partial,
    total: buys.filter(b => b.minute >= w.from && b.minute < w.to).length,
    atLeast6s: substantial.filter(b => b.minute >= w.from && b.minute < w.to).length,
  })),
  wallSeconds: r1(wallSeconds),
  simulatedMinutes: r1(sim.time / 60),
  endMinute: report.marteAt === null ? null : r1(endMinute),
  plannedEnd: RUN_END,
  purchases: buys.length,
  purchasesPerHour: elapsed > 0 ? r1(buys.length * 60 / elapsed) : 0,
  medianGap: r1([...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)] ?? 0),
  longestGap: r1(Math.max(tail, ...gaps)),
  walls: walls.length,
  finalIncome: incomePerMinute(sim.business, sim.time),
  totalEarned: report.totalEarned,
  neverBought: nodes.filter((n) => n.actual === null).map((n) => n.id),
  prestige: {
    formula: 'log10', bones: sim.bonesNow(), generations,
    bonesPerHour: totalRunMinutes > 0 ? r1(60 * totalBones / totalRunMinutes) : 0,
  },
  profile,
  /** Trips taken, minutes the walker spent in each place, circuits a person records by hand, hires per place. */
  trips: report.trips,
  travels: report.travels,
  onSite: round(report.onSite as Record<string, number>),
  onSiteExact: Object.fromEntries(Object.entries(report.onSite).map(([k, v]) => [k, r1(v ?? 0)])),
  handRecorded: report.handRecorded,
  hiresByArea: report.hiresByArea,
  /** Walks by hand paid as a pioneer's, per place and crater base (sim/local.ts LocalState.walks). */
  pioneerWalks: Object.fromEntries([...RULE_AREAS, ...CRATER_IDS].map((a) => [a, sim.business.local[a]?.walks ?? 0]).filter(([, w]) => (w as number) > 0)),
  /** Pioneer goals (M2): minutes from the first dog-point to the capability, per place and crater base (null: not done). */
  goalMinutes: Object.fromEntries(Object.entries(report.goals).map(([a, g]) => [a, g.first !== null && g.done !== null ? r1(g.done - g.first) : null])),
  /** Minute each capability was earned. */
  goalAt: Object.fromEntries(Object.entries(report.goals).map(([a, g]) => [a, g.done === null ? null : r1(g.done)])),
  /** What the next gate still asked for when the run stopped (empty: nothing but money). */
  gateMissing: report.gateMissing,
  /** Exact ledger bookings from the observed interval, including the last partial minute. */
  earnedBySource: observed.cash,
  ledgerResidual: report.totalEarned - initialEarned - observed.total,
  sharesBy30,
  sharesBy60,
  rolling60: Array.from({ length: Math.max(0, Math.floor(until) - Math.ceil(startedAt) - 59) }, (_, i) => {
    const from = Math.ceil(startedAt) + i;
    const w = metrics.sum(from, from + 60);
    return { from, to: w.to, sky: w.sky, engine: w.engine, inboxPctTotal: w.inboxPctTotal };
  }),
  /** Old onFoot counts presence in unfinished places. Separate actual movement. */
  motionMinutes: r1(report.motionMinutes),
  openingMotionMinutes: r1(report.openingMotionMinutes),
  onFoot: r1(report.onFoot),
  onFootPct: r1((report.onFoot / Math.max(1, elapsed)) * 100),
  /** Per place: atendida once Completo (every circuit staffed): median over those minutes, and the minute it first was. */
  atendidaCompleto: atendidaCompleto(),
  /** Per place: its share of ground income 6 minutes after its inauguration (newest place: 35 to 55%, 70% Paraguay to Colombia). */
  newestShare: newestShare(),
  /** The sky's share of income by half-hour, against its plan (8.3; plan B: the air thread owns it). */
  skyBy30: sharesBy30.map(w => ({ from: w.from, to: w.to, partial: w.partial, sky: w.sky, plan: Math.round(skyTarget(w.from) * 100) })),
  fit: fitRows,
  /** Between minutes 10 and 300 (M3 acceptance): longest stretch without a purchase, and the 10-minute windows with fewer than 5 purchases. */
  buyRhythm: (() => {
    const start = Math.max(10, startedAt);
    const end = Math.min(300, until);
    const times = [start, ...buys.filter(x => x.minute > start && x.minute < end).map(x => x.minute), end];
    const longest = Math.max(0, ...times.slice(1).map((t, i) => t - times[i]!));
    const thin: { from: number; n: number }[] = [];
    for (let w = Math.ceil(start / 10) * 10; w + 10 <= end; w += 10) {
      const n = buys.filter(x => x.minute >= w && x.minute < w + 10).length;
      if (n < 5) thin.push({ from: w, n });
    }
    return { longest: r1(longest), thin };
  })(),
  /** M4: seconds of company income paid for being there (0 for afar; engaged at most 1,107 with M5a's fiestas). */
  presenceSeconds: r1(report.presenceSeconds),
  /** M4: GuauSap and the desk: pedidos met/expired, oportunidades answered, slips shown (and the most in any hour), robots the policies bought. */
  desk: { ...report.desk, policyHires: report.policyHires, paid: round({ ...sim.inbox.paid }), serieAAt: report.serieAAt === null ? null : r1(report.serieAAt) },
  /** Legacy ratios are relative to automation. The proposal's chart uses sharesBy30.engine (% of all). */
  engineShare: {
    from78: metrics.sum(78, Math.min(128, until)).rewardsPctAutomation,
    from128: metrics.sum(128, until).rewardsPctAutomation,
    byHour: sharesBy60.map(w => w.rewardsPctAutomation),
    pctTotal78: metrics.sum(78, Math.min(128, until)).engine,
    pctTotal128: metrics.sum(128, until).engine,
  },
  capRules: metrics.rules(until),
};
const data = { generatedAt: new Date().toISOString(), wallMinutes: WALL_MINUTES, curve: CURVE, summary, stages, eras, nodes, walls, samples, purchases: buys };

// A NaN or an Infinity anywhere in a sample fails the run (docs/core/07-proposal.md M3 item 9).
const badSamples = samples.filter((smp) => !finiteDeep(smp)).map((smp) => smp.minute);

await bun.write(`${outDir}/pace.json`, JSON.stringify(data, null, 1));
await bun.write(`${outDir}/index.html`, html());

// --- console ------------------------------------------------------------------------

const mm = (m: number | null) => (m === null ? '   —  ' : `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`.padStart(6));
const sign = (d: number | null) => (d === null ? '' : `${d >= 0 ? '+' : ''}${d.toFixed(1)}`);
for (const [id, r] of Object.entries(summary.capRules)) console.log(`cap ${id.padEnd(10)} flat ${r.flat.toFixed(2)} · estimate ${r.estimate?.toFixed(3) ?? "-"} · measured ${r.measured?.toFixed(3) ?? "-"} · by 30 min ${r.by30.map((x) => (x === null ? '-' : x.toFixed(2))).join(' ')}`);
console.log(`\nPace, seed ${seed}: ${summary.simulatedMinutes} min simulated in ${summary.wallSeconds}s\n`);
console.log('stage        plan   actual    dev   $/min at open (plan / bot)   OOM/h in era (plan / bot)');
for (const s of stages) {
  if (s.planned === 0) {
    const e = eras[0]!;
    console.log(`${s.era.padEnd(11)}   0:00    0:00                                      ${e.planOomPerHour} / ${e.oomPerHour ?? '—'}`);
    continue;
  }
  const at = s.actual === null ? null : report.perMinute[Math.max(0, Math.floor(s.actual) - 1)] ?? null;
  const e = eras.find((x) => x.era === s.era)!;
  console.log(`${s.era.padEnd(11)} ${mm(s.planned)}  ${mm(s.actual)}  ${sign(s.deviation).padStart(6)}   ${money(targetIncome(s.planned, true)).padStart(6)} / ${(at === null ? '—' : money(at)).padEnd(8)}       ${e.planOomPerHour} / ${e.oomPerHour ?? '—'}`);
}
console.log(`marte       ${mm(RUN_END)}  ${mm(summary.endMinute)}`);
const off = nodes.filter((n) => n.kind !== 'stage' && n.deviation !== null && Math.abs(n.deviation) > 10).sort((a, b) => Math.abs(b.deviation!) - Math.abs(a.deviation!));
if (off.length) console.log(`\nnodes > 10 min off plan: ${off.slice(0, 14).map((n) => `${n.id} ${sign(n.deviation)}`).join(' · ')}`);
if (summary.neverBought.length) console.log(`never bought: ${summary.neverBought.join(', ')}`);
console.log(`\nwalls (> ${WALL_MINUTES} min without buying): ${walls.length ? walls.map((w) => `${mm(w.from).trim()}→${mm(w.to).trim()} (${w.minutes}m, then ${w.then})`).join(' · ') : 'none'}`);
console.log(`purchases ${summary.purchases} (${summary.purchasesPerHour}/h), median gap ${summary.medianGap}m, longest ${summary.longestGap}m, final ${money(summary.finalIncome)}/min`);
console.log(`prestige: ${summary.prestige.bones} bones on retirement · ${summary.prestige.bonesPerHour} bones/hour across ${generations.length} run(s)`);
console.log(`profile ${profile}: trips ${summary.trips}, hand-recorded circuits ${summary.handRecorded}, hires ${Object.values(summary.hiresByArea).reduce((a, b) => a + (b ?? 0), 0)}`);
console.log(`on site (min): ${Object.entries(summary.onSiteExact).filter(([, v]) => v >= 0.5).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
console.log(`pioneer walks: ${Object.entries(summary.pioneerWalks).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
{
  const gm = Object.values(summary.goalMinutes).filter((v): v is number => v !== null).sort((a, b) => a - b);
  console.log(`goal minutes (median ${gm[Math.floor(gm.length / 2)] ?? '-'}, max ${gm[gm.length - 1] ?? '-'}): ${Object.entries(summary.goalMinutes).map(([k, v]) => `${k} ${v ?? '-'}@${summary.goalAt[k] ?? '-'}`).join(' · ')}`);
  if (summary.gateMissing.length) console.log(`next gate still needs: ${summary.gateMissing.join(', ')}`);
}
console.log(`income by source, % per 30 min (hand/ground/sky/engine): ${summary.sharesBy30.map((w) => `${w.from}: ${w.hand}/${w.ground}/${w.sky}/${w.engine}`).join(' · ')}`);
console.log(`10–300: longest stretch without buying ${summary.buyRhythm.longest} min; 10-min windows under 5 purchases: ${summary.buyRhythm.thin.map((w) => `${w.from} (${w.n})`).join(' · ') || 'none'}`);
console.log(`desk (M4): presence ${summary.presenceSeconds} s · pedidos ${summary.desk.pedidosDone} done / ${summary.desk.pedidosExpired} expired · oportunidades ${summary.desk.afar} afar / ${summary.desk.here} here · slips ${summary.desk.slips} (max ${summary.desk.maxSlipsPerHour}/h) · policy hires ${summary.desk.policyHires} · Serie A ${summary.desk.serieAAt ?? '-'} · engine % of company: 78–128 ${summary.engineShare.from78}, 128+ ${summary.engineShare.from128} (by hour ${summary.engineShare.byHour.join('/')})`);
console.log(`moving ${summary.motionMinutes} min, moving while opening ${summary.openingMotionMinutes} min; presence while opening ${summary.onFoot} min (${summary.onFootPct}% of the run; plan 35–55%)`);
console.log(`sky share by 30 min (bot/plan %): ${summary.skyBy30.map((w) => `${w.from}: ${w.sky}/${w.plan}`).join(' · ')}`);
console.log(`newest place's share of ground, 6 min after its inauguration: ${Object.entries(summary.newestShare).map(([k, v]) => `${k} ${v === null ? '-' : Math.round(v * 100) + '%'}`).join(' · ')}`);
console.log(`atendida once Completo (median): ${Object.entries(summary.atendidaCompleto).map(([k, v]) => `${k} ${Math.round(v.median * 100)}%@${v.from}`).join(' · ')}`);
if (fitRows.length) printFit(fitRows);
console.log(`\nwrote ${outDir}/pace.json and ${outDir}/index.html\n`);
if (badSamples.length) {
  console.error(`pace: NaN or Infinity in the samples of minutes ${badSamples.slice(0, 20).join(', ')}`);
  (globalThis as { process?: { exit(code: number): void } }).process?.exit(1);
}

// --- M3: the measures -------------------------------------------------------------------

/** Every number in a value is finite. */
function finiteDeep(v: unknown): boolean {
  if (typeof v === 'number') return Number.isFinite(v);
  if (v && typeof v === 'object') return Object.values(v).every(finiteDeep);
  return true;
}

/** The sky's planned share of income in the half-hour of a minute (8.3's Sky column). */
function skyTarget(m: number): number {
  const SKY = [0, 0, 0, 0, 0, 0, 0, 11, 22, 28, 25, 23, 22, 19, 9, 4];
  return (SKY[Math.min(SKY.length - 1, Math.max(0, Math.floor(m / 30)))] ?? 0) / 100;
}

function atendidaCompleto(): Record<string, { median: number; from: number }> {
  const out: Record<string, { median: number; from: number }> = {};
  const by = new Map<string, { from: number; v: number[] }>();
  for (const smp of samples)
    for (const [a, d] of Object.entries(smp.places)) {
      if (!d || d.circuits <= 0 || d.staffed < d.circuits) continue;
      const x = by.get(a) ?? by.set(a, { from: smp.minute, v: [] }).get(a)!;
      x.v.push(d.att);
    }
  for (const [a, x] of by) {
    const v = [...x.v].sort((p, q) => p - q);
    out[a] = { median: Math.round((v[Math.floor(v.length / 2)] ?? 0) * 100) / 100, from: x.from };
  }
  return out;
}

function newestShare(): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const p of [...PLACE_CHAIN, 'luna', 'marte'] as AreaId[]) {
    const at = buys.find((b) => b.node === `infra:${p}`);
    if (!at) continue;
    const smp = samples[Math.round(at.minute + 6) - 1];
    if (!smp) {
      out[p] = null;
      continue;
    }
    const all = Object.values(smp.groundByArea).reduce((x: number, y) => x + (y ?? 0), 0);
    out[p] = all > 0 ? Math.round(((smp.groundByArea[p] ?? 0) / all) * 100) / 100 : null;
  }
  return out;
}

// --- M3: --fit (docs/core/07-proposal.md M3, "The fit") ------------------------------------

interface FitRow {
  place: string;
  fold: number;
  fitted: number;
  passes: number;
  /** Income without the sky over the plan's (I / T) at the last measure, and the place's share of ground income. */
  ratio: number;
  share: number;
  warn: string;
}

function fit(start: Snapshot | null): FitRow[] {
  const rr = (x: number) => Math.round(x * 10) / 10;
  type Snap = { minute: number; save: ReturnType<typeof serialize> };
  const take = (s: SimWorld): Snap => ({ minute: s.time / 60, save: serialize(s) });
  const resume = (sn: Snap): SimWorld => {
    const s = new SimWorld(WORLD, seed);
    s.time = sn.minute * 60;
    restore(s, structuredClone(sn.save));
    return s;
  };
  const order: AreaId[] = [...PLACE_CHAIN, 'luna', 'marte'];
  /** The minute a place opens in the plan (Palermo: its gate; the Moon and Mars: 6 minutes before their infrastructure). */
  const opensAt = (p: AreaId) => (p === 'palermo' ? node('stage:palermo').minute : p === 'luna' || p === 'marte' ? node(`infra:${p}`).minute - 6 : node(`city:${p}`).minute);
  const opened = (s: SimWorld, p: AreaId) => (p === 'luna' || p === 'marte' ? s.time / 60 >= opensAt(p) : s.areaOpen(p));
  const payOf = (p: AreaId) => DISTRICTS[p as DistrictId].payMul;
  const setPay = setPayMul;
  const prevPay = (p: AreaId) => {
    const i = order.indexOf(p);
    if (i <= 0) return DISTRICTS.cuadra.payMul;
    // Mars comes after the crater bases.
    if (p === 'marte') return Math.max(payOf('luna'), ...Object.values(CRATERS).map((c) => c.payMul));
    return payOf(order[i - 1]!);
  };
  /** Income without the sky, the place's ground income and all ground income ($/min), averaged over the minutes m-2..m. */
  const measure = (smp: Map<number, MinuteSample>, m: number, p: AreaId) => {
    let I = 0;
    let g = 0;
    let ground = 0;
    let n = 0;
    for (let k = m - 2; k <= m; k++) {
      const x = smp.get(k);
      if (!x) continue;
      n++;
      I += x.bySource.hand + x.bySource.ground + x.bySource.engine;
      ground += x.bySource.ground;
      g += x.groundByArea[p] ?? 0;
    }
    n = Math.max(1, n);
    return { I: I / n, g: g / n, ground: ground / n };
  };
  const rows: FitRow[] = [];
  let sim = new SimWorld(WORLD, seed);
  if (start) {
    sim.time = start.minute * 60;
    const saved = parseSave(start.save)!;
    restore(sim, saved);
    if (!saved.economy) sim.local.recoveringUntil = 0;
    if (!saved.economy) sim.business.ledger = start.ledger.map((e) => ({ ...e, src: e.src ?? (e.auto ? 'ground' : 'hand') }));
  }
  /** Fit only from this place on (`--fit-from <area>`); the ones before keep their values. */
  const fromPlace = flag('--fit-from') as AreaId | undefined;
  for (const p of order) {
    if (fromPlace && order.indexOf(p) < order.indexOf(fromPlace)) continue;
    // Resuming a snapshot: places already open there are not refitted.
    if (start && opened(sim, p) && !fromPlace) continue;
    const m = node(`infra:${p}`).minute + 6;
    if (m > limit) break;
    runBot(sim, limit * 60, undefined, { profile, retire: (s) => opened(s, p) });
    if (!opened(sim, p)) {
      console.log(`fit: ${p} never opened (minute ${rr(sim.time / 60)}); stopping`);
      break;
    }
    const sn = take(sim);
    const raiseOnly = opensAt(p) >= 300;
    const fold = payOf(p);
    if (payOf(p) < 1.05 * prevPay(p)) setPay(p, 1.05 * prevPay(p));
    let last = { ratio: 0, share: 0 };
    let best = { err: Infinity, pay: payOf(p), ratio: 0, share: 0 };
    let passes = 0;
    let warn = '';
    for (let it = 0; it < 3; it++) {
      const s2 = resume(sn);
      const smp = new Map<number, MinuteSample>();
      runBot(s2, m * 60, undefined, { profile, onMinute: (x) => smp.set(x.minute, x) });
      passes++;
      const { I, g, ground } = measure(smp, m, p);
      const T = targetIncome(m) * (1 - skyTarget(m));
      last = { ratio: I / T, share: ground > 0 ? g / ground : 0 };
      const err = Math.abs(Math.log(Math.max(1e-9, I / T)));
      if (err < best.err) best = { err, pay: payOf(p), ...last };
      console.log(`fit ${p} pass ${passes}: payMul ${nice3(payOf(p))}, at ${m} I/T ${rr((I / T) * 100)}%, share of ground ${Math.round(last.share * 100)}% (opened ${rr(sn.minute)})`);
      if (Math.abs(I / T - 1) < 0.1) break;
      if (last.share < 0.03) {
        warn = 'not earning by its minute (late?)';
        break;
      }
      // Damped (the bot's progress feeds back on its income): a 0.6 power of the spec's step.
      const f = Math.max(raiseOnly ? 1 : 0.5, Math.min(2, 1 + (T - I) / g)) ** 0.6;
      const next = nice3(Math.max(payOf(p) * f, 1.05 * prevPay(p)));
      if (next === nice3(payOf(p)) || it === 2) break;
      setPay(p, next);
    }
    // Keep the best measured value (a last suggestion nobody measured is not kept).
    setPay(p, best.pay);
    last = { ratio: best.ratio, share: best.share };
    if (best.err > Math.log(1.1) && !warn) warn = `I/T ${Math.round(best.ratio * 100)}% after ${passes} passes`;
    const win = ['paraguay', 'bolivia', 'brasil', 'peru', 'ecuador', 'colombia'].includes(p) ? [0.35, 0.7] : [0.35, 0.55];
    if (!warn && (last.share < win[0]! || last.share > win[1]!)) warn = `share ${Math.round(last.share * 100)}% outside ${win[0]! * 100}–${win[1]! * 100}%`;
    if (warn && !warn.startsWith('share') && (last.share < win[0]! || last.share > win[1]!)) warn += `; share ${Math.round(last.share * 100)}%`;
    rows.push({ place: p, fold, fitted: nice3(payOf(p)), passes, ratio: Math.round(last.ratio * 100) / 100, share: Math.round(last.share * 100) / 100, warn });
    sim = resume(sn);
  }
  printFit(rows);
  return rows;
}

/** Three significant digits (the fold table's precision). */
function nice3(v: number): number {
  return Number(v.toPrecision(3));
}

function printFit(rows: FitRow[]): void {
  console.log('\nfit (copy payMul into config/stages.ts DISTRICTS, config/cities.ts and config/craters.ts):');
  console.log('place          fold      fitted    passes  I/T    share  ');
  for (const r of rows) console.log(`${r.place.padEnd(13)} ${String(r.fold).padStart(9)} ${String(r.fitted).padStart(9)}   ${r.passes}     ${r.ratio.toFixed(2)}   ${Math.round(r.share * 100)}%  ${r.warn}`);
  console.log(`fitted: ${JSON.stringify(Object.fromEntries(rows.map((r) => [r.place, r.fitted])))}`);
}

// --- the report page -------------------------------------------------------------------

function html(): string {
  const W = 1080;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const xMax = Math.max(RUN_END, Math.ceil(sim.time / 60 / 10) * 10);
  const fmtM = (m: number) => `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}`;
  const eraEnd = (i: number) => ERA_ROWS[i + 1]?.start ?? xMax;

  // (a) $/min, log scale.
  const A = { l: 64, r: 20, t: 44, b: 36, h: 380 };
  const ax = (m: number) => A.l + (m / xMax) * (W - A.l - A.r);
  const vals = [...samples.map((s) => s.income).filter((v) => v > 0), ...samples.map((s) => s.planned)];
  const yLo = Math.floor(Math.log10(Math.max(1, Math.min(...vals))));
  const yHi = Math.ceil(Math.log10(Math.max(...vals)));
  const ay = (v: number) => A.t + (1 - (Math.log10(Math.max(v, 10 ** yLo)) - yLo) / (yHi - yLo)) * A.h;
  let a = '';
  ERA_ROWS.forEach((r, i) => {
    const x0 = ax(r.start);
    const x1 = ax(eraEnd(i));
    a += `<rect x="${x0}" y="${A.t}" width="${x1 - x0}" height="${A.h}" class="${i % 2 ? 'band2' : 'band1'}"/>`;
    // Narrow eras (the first minutes) take turns on two lines so their names don't collide.
    const lift = x1 - x0 < 70 && i % 2 ? 13 : 0;
    a += `<text x="${(x0 + x1) / 2}" y="${A.t - 6 - lift}" class="era" text-anchor="middle">${esc(stages[i]!.name)}</text>`;
  });
  for (let k = yLo; k <= yHi; k++) a += `<line x1="${A.l}" x2="${W - A.r}" y1="${ay(10 ** k)}" y2="${ay(10 ** k)}" class="grid"/><text x="${A.l - 6}" y="${ay(10 ** k) + 4}" class="tick" text-anchor="end">${money(10 ** k)}</text>`;
  for (let m = 0; m <= xMax; m += 60) a += `<text x="${ax(m)}" y="${A.t + A.h + 18}" class="tick" text-anchor="middle">${fmtM(m)}</text>`;
  let planPath = '';
  for (let m = 0; m <= xMax; m += 0.5) {
    const x = ax(m);
    // A vertical step where an era opens.
    const atStep = CURVE.some((r) => r.start > m - 0.5 && r.start <= m);
    planPath += `${planPath ? (atStep ? `L${x},${ay(targetIncome(m, true))}L` : 'L') : 'M'}${x},${ay(targetIncome(m))}`;
  }
  a += `<path d="${planPath}" class="plan"/>`;
  // The planned sawtooth (§8.3): a place opens with income its share under the curve and matures onto it 6 minutes after its inauguration.
  const saw: [number, number][] = [];
  for (const p of [...PLACE_CHAIN, 'luna', 'marte'] as RuleArea[]) {
    const open = p === 'palermo' ? node('stage:palermo').minute : p === 'luna' || p === 'marte' ? node(`infra:${p}`).minute - 6 : node(`city:${p}`).minute;
    const ripe = node(`infra:${p}`).minute + 6;
    if (open > xMax) break;
    saw.push([open, targetIncome(open, true) * (1 - (CAPS[p].share ?? 0.4))], [ripe, targetIncome(ripe)]);
  }
  a += `<path d="${saw.map(([m, v], i) => `${i ? 'L' : 'M'}${ax(m)},${ay(v)}`).join('')}" class="saw"/>`;
  a += `<path d="${samples.filter((s) => s.air > 0).map((s, i) => `${i ? 'L' : 'M'}${ax(s.minute)},${ay(s.air)}`).join('')}" class="air"/>`;
  a += `<path d="${samples.filter((s) => s.income > 0).map((s, i) => `${i ? 'L' : 'M'}${ax(s.minute)},${ay(s.income)}`).join('')}" class="actual"/>`;
  for (const s of stages) {
    if (s.actual === null || s.planned === 0) continue;
    const v = samples[Math.max(0, Math.floor(s.actual) - 1)]?.income ?? 1;
    a += `<circle cx="${ax(s.actual)}" cy="${ay(v)}" r="4.5" class="dot"><title>${esc(s.name)}: plan ${fmtM(s.planned)}, bot ${fmtM(s.actual)}</title></circle>`;
  }
  a += `<line id="cross" x1="0" x2="0" y1="${A.t}" y2="${A.t + A.h}" class="cross" visibility="hidden"/>`;
  a += `<rect id="hitA" x="${A.l}" y="${A.t}" width="${W - A.l - A.r}" height="${A.h}" fill="transparent"/>`;

  // (b) minutes between purchases.
  const B = { l: 64, r: 20, t: 14, b: 36, h: 220 };
  const bx = (m: number) => B.l + (m / xMax) * (W - B.l - B.r);
  const gMax = Math.max(WALL_MINUTES * 2, Math.ceil(Math.max(0, ...gaps)));
  const by = (g: number) => B.t + (1 - g / gMax) * B.h;
  let bsv = '';
  ERA_ROWS.forEach((r, i) => {
    bsv += `<rect x="${bx(r.start)}" y="${B.t}" width="${bx(eraEnd(i)) - bx(r.start)}" height="${B.h}" class="${i % 2 ? 'band2' : 'band1'}"/>`;
  });
  for (let g = 0; g <= gMax; g += gMax > 20 ? 5 : 2) bsv += `<line x1="${B.l}" x2="${W - B.r}" y1="${by(g)}" y2="${by(g)}" class="grid"/><text x="${B.l - 6}" y="${by(g) + 4}" class="tick" text-anchor="end">${g} min</text>`;
  for (let m = 0; m <= xMax; m += 60) bsv += `<text x="${bx(m)}" y="${B.t + B.h + 18}" class="tick" text-anchor="middle">${fmtM(m)}</text>`;
  bsv += `<line x1="${B.l}" x2="${W - B.r}" y1="${by(WALL_MINUTES)}" y2="${by(WALL_MINUTES)}" class="wallLine"/><text x="${W - B.r - 4}" y="${by(WALL_MINUTES) - 5}" class="tick wallText" text-anchor="end">muro: más de ${WALL_MINUTES} min sin comprar</text>`;
  for (const b of buys) {
    const wall = b.gap > WALL_MINUTES;
    const x = bx(b.minute);
    bsv += `<g class="${wall ? 'wall' : 'gap'}"><line x1="${x}" x2="${x}" y1="${by(0)}" y2="${by(b.gap)}"/><circle cx="${x}" cy="${by(b.gap)}" r="${wall ? 4.5 : 2.5}"/><title>${fmtM(b.minute)} · ${esc(b.label)} · $${money(b.cost)} · ${r1(b.gap)} min desde la compra anterior</title></g>`;
  }
  // Name only the longest walls (the rest have a tooltip), so labels don't pile up.
  const named = [...walls].sort((p, q) => q.minutes - p.minutes).slice(0, 6);
  for (const w of named) bsv += `<text x="${bx(w.to) + 6}" y="${by(w.minutes) + 4}" class="tick wallText">${w.minutes}′ → ${esc(nodes.find((n) => n.id === w.then)?.name ?? w.then)}</text>`;

  // (c) the tree: one row per era, nodes in planned order.
  const C = { head: 118, cw: 138, ch: 44, gx: 6, gy: 16, t: 8 };
  const pos = new Map<string, { x: number; y: number }>();
  let c = '';
  ERA_ROWS.forEach((r, i) => {
    const y = C.t + i * (C.ch + C.gy);
    c += `<text x="4" y="${y + 18}" class="rowName">${esc(stages[i]!.name)}</text><text x="4" y="${y + 34}" class="tick">${fmtM(r.start)} · ${money(r.income)}/min</text>`;
    nodes
      .filter((n) => n.era === r.era)
      .sort((p, q) => p.planned - q.planned)
      .forEach((n, k) => pos.set(n.id, { x: C.head + k * (C.cw + C.gx), y }));
  });
  const rows = ERA_ROWS.length;
  const cH = C.t + rows * (C.ch + C.gy);
  const cW = Math.max(W, ...[...pos.values()].map((p) => p.x + C.cw + 4));
  // Edges first (under the boxes), except to the node's own era gate: the row says it.
  for (const n of nodes) {
    const p = pos.get(n.id)!;
    for (const req of [...n.requires, ...n.requiresAny]) {
      if (req === `stage:${n.era}` && n.kind !== 'stage') continue;
      const q = pos.get(req);
      if (!q) continue;
      const x1 = q.x + C.cw / 2;
      const y1 = q.y + C.ch;
      const x2 = p.x + C.cw / 2;
      const y2 = p.y;
      const style = n.requiresAny.includes(req) ? ' stroke-dasharray="4 3"' : '';
      c += q.y === p.y
        ? `<path d="M${q.x + C.cw},${q.y + C.ch / 2}L${p.x},${p.y + C.ch / 2}" class="edge"${style}/>`
        : `<path d="M${x1},${y1}C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}" class="edge"${style}/>`;
    }
  }
  const devClass = (d: number | null) => (d === null ? 'dNone' : d <= -15 ? 'dE3' : d <= -6 ? 'dE2' : d < -2 ? 'dE1' : d <= 2 ? 'd0' : d < 6 ? 'dL1' : d < 15 ? 'dL2' : 'dL3');
  for (const n of nodes) {
    const p = pos.get(n.id)!;
    c += `<g class="node ${devClass(n.deviation)}"><rect x="${p.x}" y="${p.y}" width="${C.cw}" height="${C.ch}" rx="5"/>`;
    c += `<text x="${p.x + 7}" y="${p.y + 17}" class="nName">${esc(n.name.length > 18 ? n.name.slice(0, 17) + '…' : n.name)}</text>`;
    c += `<text x="${p.x + 7}" y="${p.y + 34}" class="nSub">${fmtM(n.planned)} → ${n.actual === null ? 'nunca' : fmtM(n.actual)}${n.deviation === null ? '' : ` (${n.deviation >= 0 ? '+' : ''}${Math.round(n.deviation)})`}</text>`;
    const via = n.requiresAny.length ? `\nuna conexión (línea punteada): ${esc(n.requiresAny.join(' o '))}` : '';
    c += `<title>${esc(n.id)} · ${esc(n.name)}\nplan ${fmtM(n.planned)} · bot ${n.actual === null ? 'nunca' : fmtM(n.actual)}\nprecio $${money(n.plannedCost)}${n.override ? ' (fijado a mano)' : n.kind === 'unit' ? ' (config/empire.ts)' : ` = ${n.wait} min de ingreso`}\nrequiere: ${esc(n.requires.join(', ') || '—')}${via}</title></g>`;
  }

  const stageRows = stages
    .filter((s) => s.planned > 0)
    .map((s) => `<tr><td>${esc(s.name)}</td><td>${fmtM(s.planned)}</td><td>${s.actual === null ? '—' : fmtM(s.actual)}</td><td class="${devClass(s.deviation)}t">${s.deviation === null ? '' : `${s.deviation >= 0 ? '+' : ''}${s.deviation.toFixed(1)}`}</td></tr>`)
    .join('');
  const curveRows = CURVE.map((r, i) => {
    const name = stages.find((x) => x.era === r.era)!.name;
    const e = eras.find((x) => x.era === r.era)!;
    return `<tr><td>${esc(r.step ? `  ↳ salto: ${nodes.find((n) => n.id === r.step)?.name ?? r.step}` : name)}</td><td>${fmtM(r.start)}</td><td>$${money(r.income)}</td><td>${r.oomPerHour}</td><td>$${money(targetIncome(CURVE[i + 1]?.start ?? xMax, true))}</td><td>${r.step ? '' : (e.oomPerHour ?? '—')}</td></tr>`;
  }).join('');
  const chartData = JSON.stringify({ xMax, l: A.l, r: A.r, W, samples: samples.map((s) => [s.minute, s.income, s.planned, s.air]) });

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Paseador · ritmo</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root { --surface:#fff; --ink:#191919; --ink2:#666; --grid:#e6e6e6; --band1:#fafafa; --band2:#f1f1f1; --actual:#257de0; --plan:#8a8a8a; --wall:#d03b3c;
    --e3:#1b64be; --e2:#6aabf1; --e1:#cce3fd; --n0:#efefef; --l1:#fbd3d3; --l2:#f08a8b; --l3:#c02f30; }
  body { font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink); background: var(--surface); margin: 24px auto; max-width: ${W + 40}px; padding: 0 20px; }
  h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 16px; margin: 28px 0 2px; } p.sub { color: var(--ink2); margin: 0 0 8px; }
  .kpis { display: flex; gap: 28px; flex-wrap: wrap; margin: 14px 0 4px; } .kpi b { display: block; font-size: 22px; } .kpi span { color: var(--ink2); font-size: 12px; }
  svg { display: block; overflow: visible; } text { fill: var(--ink); font-size: 12px; } .tick { fill: var(--ink2); font-size: 11px; }
  .era { fill: var(--ink2); font-size: 11px; } .band1 { fill: var(--band1); } .band2 { fill: var(--band2); } .grid { stroke: var(--grid); }
  .plan { fill: none; stroke: var(--plan); stroke-width: 2; stroke-dasharray: 6 4; } .actual { fill: none; stroke: var(--actual); stroke-width: 2; } .saw { fill: none; stroke: var(--plan); stroke-width: 1; opacity: 0.6; }
  .air { fill: none; stroke: #f47230; stroke-width: 1.5; stroke-dasharray: 2 3; } .dot { fill: var(--actual); stroke: var(--surface); stroke-width: 2; } .cross { stroke: var(--ink2); stroke-width: 1; }
  .gap line { stroke: #9dc8f7; stroke-width: 1; } .gap circle { fill: var(--actual); } .wall line { stroke: var(--wall); stroke-width: 2; } .wall circle { fill: var(--wall); }
  .wallLine { stroke: var(--wall); stroke-dasharray: 4 4; } .wallText { fill: var(--wall); }
  .edge { fill: none; stroke: #b9b9b9; stroke-width: 1.2; } .rowName { font-weight: 600; font-size: 13px; }
  .node rect { stroke: #fff; stroke-width: 2; } .nName { font-weight: 600; } .nSub { font-size: 11px; fill: var(--ink); }
  .dE3 rect { fill: var(--e3); } .dE3 text { fill: #fff; } .dE2 rect { fill: var(--e2); } .dE1 rect { fill: var(--e1); } .d0 rect { fill: var(--n0); }
  .dL1 rect { fill: var(--l1); } .dL2 rect { fill: var(--l2); } .dL3 rect { fill: var(--l3); } .dL3 text { fill: #fff; } .dNone rect { fill: #fff; stroke: #999; stroke-dasharray: 4 3; }
  .legend { display: flex; gap: 14px; flex-wrap: wrap; color: var(--ink2); font-size: 12px; margin: 4px 0 8px; } .legend i { display: inline-block; width: 18px; height: 10px; margin-right: 5px; vertical-align: middle; border-radius: 2px; }
  #tip { position: absolute; pointer-events: none; background: #191919; color: #fff; padding: 6px 9px; border-radius: 6px; font-size: 12px; display: none; white-space: nowrap; }
  table { border-collapse: collapse; margin: 6px 24px 0 0; font-size: 13px; } td, th { padding: 3px 10px; text-align: right; border-bottom: 1px solid var(--grid); } td:first-child, th:first-child { text-align: left; }
  .tables { display: flex; flex-wrap: wrap; align-items: flex-start; }
  .dE3t, .dE2t { color: var(--e3); } .dL2t, .dL3t { color: var(--l3); }
</style></head><body>
<h1>Paseador · ritmo de la partida</h1>
<p class="sub">Bot ${esc(profile)} · semilla ${seed} · código ${source.slice(0, 12)} · minutos ${startedAt}–${r1(until)}, comparado con el plan de <code>src/config/progression.ts</code>. Generado ${esc(new Date().toLocaleString('es-AR'))}.</p>
<div class="kpis">
  <div class="kpi"><b>${summary.endMinute === null ? 'no llegó' : fmtM(summary.endMinute)}</b><span>viaje a Marte (plan ${fmtM(RUN_END)})</span></div>
  <div class="kpi"><b>${summary.purchases}</b><span>compras · ${summary.purchasesPerHour}/hora</span></div>
  <div class="kpi"><b>${summary.medianGap} min</b><span>mediana entre compras</span></div>
  <div class="kpi"><b style="color:${walls.length ? 'var(--wall)' : 'inherit'}">${walls.length}</b><span>muros (&gt; ${WALL_MINUTES} min sin comprar)</span></div>
  <div class="kpi"><b>$${money(summary.finalIncome)}</b><span>por minuto al final</span></div>
</div>

<h2>Ingreso por minuto (escala logarítmica)</h2>
<p class="sub">Cada franja es una era. El plan sube en escalón al abrir cada capa.</p>
<div class="legend"><span><i style="background:var(--actual)"></i>Bot</span><span><i style="background:repeating-linear-gradient(90deg,var(--plan) 0 6px,transparent 6px 10px)"></i>Plan</span><span><i style="background:var(--plan);opacity:.6;height:2px"></i>Plan en serrucho (lugares)</span><span><i style="background:repeating-linear-gradient(90deg,#f47230 0 2px,transparent 2px 5px)"></i>Bot: parte de globos y drones</span><span><i style="background:var(--actual);width:10px;border-radius:5px"></i>Apertura de etapa</span></div>
<svg id="chartA" width="${W}" height="${A.t + A.h + A.b}" viewBox="0 0 ${W} ${A.t + A.h + A.b}">${a}</svg>

<h2>De dónde vino la plata</h2>
<p class="sub">Las columnas muestran porcentajes de todo lo ganado. La última compara los premios con el ingreso de robots, paseadores y unidades aéreas. El asterisco indica un período incompleto.</p>
<p class="sub">Los premios incluyen los pagos habituales y los extras únicos de primera visita e inversores.</p>
<table><tr><th>Minutos</th><th>A mano</th><th>Equipo</th><th>Aire</th><th>Premios</th><th>Habituales</th><th>Únicos</th><th>Premios / automático</th></tr>
${sharesBy30.map(w => `<tr><td>${w.from}–${r1(w.to)}${w.partial ? '*' : ''}</td><td>${w.hand}%</td><td>${w.ground}%</td><td>${w.sky}%</td><td>${w.engine}%</td><td>${w.recurringPctTotal}%</td><td>${w.firstPctTotal}%</td><td>${w.cash.ground + w.cash.sky > 0 ? w.rewardsPctAutomation + '%' : '—'}</td></tr>`).join('')}
</table>
<p class="sub">El bot se movió ${summary.motionMinutes} min. De los ${summary.onFoot} min que pasó en lugares por inaugurar, caminó ${summary.openingMotionMinutes} min.</p>
<h2>Minutos entre compras</h2>
<p class="sub">${summary.purchasesOver6s} compras costaron al menos seis segundos de ingresos al ritmo del momento. Hubo compras en ${summary.shoppingTicks} instantes distintos.</p>
<p class="sub">El bot pasó ${summary.savingMinutes} min ahorrando para su compra preferida. Podía caminar al mismo tiempo.</p>
<p class="sub">Cada palito es una compra; la altura es cuánto se esperó desde la anterior. En rojo, los muros.</p>
<svg width="${W}" height="${B.t + B.h + B.b}" viewBox="0 0 ${W} ${B.t + B.h + B.b}">${bsv}</svg>

<h2>Árbol de progresión</h2>
<p class="sub">Cada fila es una etapa. Cada caja muestra el minuto previsto → el minuto del bot. Las líneas continuas son requisitos. Entre las punteadas alcanza con una conexión.</p>
<div class="legend"><span><i style="background:var(--e3)"></i>15+ min antes</span><span><i style="background:var(--e2)"></i>6–15 antes</span><span><i style="background:var(--e1)"></i>2–6 antes</span><span><i style="background:var(--n0)"></i>a tiempo (±2)</span><span><i style="background:var(--l1)"></i>2–6 después</span><span><i style="background:var(--l2)"></i>6–15 después</span><span><i style="background:var(--l3)"></i>15+ después</span><span><i style="border:1px dashed #999"></i>nunca</span></div>
<svg width="${cW}" height="${cH}" viewBox="0 0 ${cW} ${cH}">${c}</svg>

<div class="tables">
<div><h2>Etapas</h2><table><tr><th>Etapa</th><th>Plan</th><th>Bot</th><th>Dif. (min)</th></tr>${stageRows}</table></div>
<div><h2>Curva objetivo</h2><table><tr><th>Era</th><th>Abre</th><th>$/min al abrir</th><th>Órdenes/hora</th><th>$/min al cerrar</th><th>Bot órdenes/hora</th></tr>${curveRows}</table></div>
</div>
<h2>Generaciones · ${summary.prestige.bonesPerHour} huesos por hora</h2>
<p class="sub">Los gráficos muestran la última generación. El límite de simulación muestra cuántos huesos se podrían cobrar al cerrar la prueba.</p>
<table><tr><th>Generación</th><th>Huesos al empezar</th><th>Lugares conocidos</th><th>Minutos</th><th>Resultado</th><th>Huesos nuevos</th><th>Por hora</th></tr>
${generations.map(g => `<tr><td>${g.generation}</td><td>${g.startingBones}</td><td>${g.known}</td><td>${r1(g.minutes)}</td><td>${g.result === 'mars' ? 'Marte' : g.result === 'retired' ? 'Jubilación' : 'Límite'}</td><td>${g.gain}</td><td>${r1(g.bonesPerHour)}</td></tr>`).join('')}</table>
<p class="sub">Simulado en ${summary.wallSeconds} s.</p>
<div id="tip"></div>
<script>
(() => {
  const d = ${chartData};
  const svg = document.getElementById('chartA'), hit = document.getElementById('hitA'), cross = document.getElementById('cross'), tip = document.getElementById('tip');
  const f = (n) => { if (!(n > 0)) return '0'; const u = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp']; let k = 0; while (n >= 1000 && k < u.length - 1) { n /= 1000; k++; } return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : n.toFixed(0)) + u[k]; };
  hit.addEventListener('mousemove', (e) => {
    const r = svg.getBoundingClientRect();
    const x = (e.clientX - r.left) * (d.W / r.width);
    const m = Math.round(((x - d.l) / (d.W - d.l - d.r)) * d.xMax);
    const s = d.samples[Math.min(d.samples.length - 1, Math.max(0, m - 1))];
    if (!s) return;
    const cx = d.l + (s[0] / d.xMax) * (d.W - d.l - d.r);
    cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
    tip.style.display = 'block'; tip.style.left = (e.pageX + 14) + 'px'; tip.style.top = (e.pageY - 10) + 'px';
    tip.innerHTML = 'minuto ' + s[0] + '<br>bot $' + f(s[1]) + '/min' + (s[3] > 0 ? ' (aire $' + f(s[3]) + ')' : '') + '<br>plan $' + f(s[2]) + '/min';
  });
  hit.addEventListener('mouseleave', () => { tip.style.display = 'none'; cross.setAttribute('visibility', 'hidden'); });
})();
</script>
</body></html>`;
}
