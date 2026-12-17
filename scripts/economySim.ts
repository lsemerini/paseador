/**
 * Headless economy simulator: a bot plays the real simulation and reports
 * when each stage opens, against the plan in ECONOMY.md. Past the map stages
 * it keeps playing the real map: robots only earn while they walk. The
 * bot stops when it buys the trip to Mars (the last upgrade).
 *
 *   bun run sim:economy                 # 480 minutes, seeds 1-2, no retirement
 *   bun run sim:economy 120 3           # 120 minutes, seeds 1-3
 *   bun run sim:economy 480 1 curve     # also print the curve every 5 minutes
 *   bun run sim:economy 480 1 log       # ...and every purchase of seed 1
 *   bun run sim:economy 480 2 retire    # also play a run that retires once (Jubilarse) and replays
 *
 * Keywords (retire, curve, log) can go in any order after minutes and seeds.
 */
import { OBJECTIVES } from '../src/config/objectives';
import { STAGE, STAGES } from '../src/config/stages';
import { runBot, type BotReport } from '../src/sim/bot';
import { legacyMul } from '../src/sim/empire';
import { retiredSave, restore } from '../src/sim/save';
import { SimWorld } from '../src/sim/world';
import { money } from '../src/ui/upgradeInfo';
import { WORLD } from '../src/world/map';

const argv = (globalThis as { process?: { argv: string[] } }).process?.argv ?? [];
const nums = argv.slice(2).filter((a) => /^\d+(\.\d+)?$/.test(a));
const words = new Set(argv.slice(2));
const minutes = Number(nums[0] ?? 480);
const seeds = Number(nums[1] ?? 2);
const showLog = words.has('log');
const curve = words.has('curve') || showLog;
const retire = words.has('retire');
/** The retire scenario: retire once, this long after Drones opens. */
const RETIRE_AFTER_DRONES = 15 * 60;

const fmt = (s: number | null) => (s === null ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);
const short = (n: number) => (Number.isFinite(n) ? money(n) : String(n));

interface Run {
  /** Seconds from the start of play to each stage opening (the last run's, when retiring). */
  stageAt: (number | null)[];
  perMinute: number[];
  walksPerMinute: number[];
  payPerWalk: number[];
  reports: BotReport[];
  retiredAt: number | null;
  bones: number;
}

function play(seed: number, scenarioRetire: boolean): Run {
  const log = showLog && seed === 1 ? (l: string) => console.log(l) : undefined;
  const sim = new SimWorld(WORLD, seed);
  if (!scenarioRetire) {
    const r = runBot(sim, minutes * 60, log);
    return { stageAt: r.stageAt, perMinute: r.perMinute, walksPerMinute: r.walksPerMinute, payPerWalk: r.payPerWalk, reports: [r], retiredAt: null, bones: 0 };
  }
  let dronesAt: number | null = null;
  const first = runBot(sim, minutes * 60, log, {
    retire: (s) => {
      if (s.business.stage >= STAGE.drones) dronesAt ??= s.time;
      return dronesAt !== null && s.time - dronesAt >= RETIRE_AFTER_DRONES;
    },
  });
  const at = first.retiredAt;
  if (at === null) return { stageAt: first.stageAt, perMinute: first.perMinute, walksPerMinute: first.walksPerMinute, payPerWalk: first.payPerWalk, reports: [first], retiredAt: null, bones: 0 };
  const next = new SimWorld(WORLD, seed + 100);
  restore(next, retiredSave(sim));
  const second = runBot(next, minutes * 60 - at, log);
  const offset = Math.ceil(at / 60) * 60;
  return {
    stageAt: second.stageAt.map((x) => (x === null ? null : x + offset)),
    perMinute: [...first.perMinute, ...second.perMinute],
    walksPerMinute: [...first.walksPerMinute, ...second.walksPerMinute],
    payPerWalk: [...first.payPerWalk, ...second.payPerWalk],
    reports: [first, second],
    retiredAt: at,
    bones: next.business.legacy.bones,
  };
}

const rows: Record<string, string[]> = {};
const add = (k: string, v: string) => (rows[k] ??= []).push(v);
const runs: Run[] = [];
const t0 = performance.now();
for (const scenario of retire ? [false, true] : [false]) {
  for (let seed = 1; seed <= seeds; seed++) {
    const run = play(seed, scenario);
    runs.push(run);
    const r = run.reports[0]!;
    const last = run.reports[run.reports.length - 1]!;
    add('run', `${scenario ? 'retire' : 'plain'} s${seed}`);
    add('first upgrade (0:15–0:30)', fmt(r.firstUpgrade));
    STAGES.forEach((s, i) => {
      if (i === 0) return;
      const at = run.stageAt[i] ?? null;
      const dev = at === null ? '' : ` ${at / 60 / s.plannedStart >= 1 ? '+' : ''}${Math.round((at / 60 / s.plannedStart - 1) * 100)}%`;
      add(`stage ${i + 1} ${s.id} (plan ${s.plannedStart}:00)`, fmt(at) + dev);
    });
    add('marte bought (plan 480:00)', fmt(last.marteAt === null ? null : last.marteAt + (run.reports.length > 1 ? Math.ceil(run.retiredAt! / 60) * 60 : 0)));
    STAGES.forEach((s, i) => {
      const at = run.stageAt[i] ?? null;
      if (i < STAGE.nordelta || at === null) return;
      add(`$/min as ${s.id} opens`, short(run.perMinute[Math.max(0, Math.floor(at / 60) - 1)] ?? 0));
    });
    if (scenario) {
      add('retired at / bones', run.retiredAt === null ? '—' : `${fmt(run.retiredAt)} ${run.bones}b x${legacyMul({ bones: run.bones, retirements: 1, earned: 0 }).toFixed(1)}`);
      const s1 = r.stageAt;
      add('1st run stages 6-8', `${fmt(s1[STAGE.nordelta] ?? null)} ${fmt(s1[STAGE.robots] ?? null)} ${fmt(s1[STAGE.drones] ?? null)}`);
      if (run.reports[1]) {
        const s2 = run.reports[1].stageAt;
        add('2nd run (own clock) 6-8', `${fmt(s2[STAGE.nordelta] ?? null)} ${fmt(s2[STAGE.robots] ?? null)} ${fmt(s2[STAGE.drones] ?? null)}`);
      }
    }
    const purchases = run.reports.reduce((a, x) => a + x.purchases, 0);
    add('purchases', String(purchases));
    add('purchases/hour', `${Math.round(purchases / (minutes / 60))}`);
    add('longest without buying', `${Math.round(Math.max(...run.reports.map((x) => x.longestNoBuy)))}s`);
    add('worst no-buy per hour', r.noBuyPerHour.map((x) => Math.round(x / 60)).join('/') + 'm');
    add('fast-forward from', fmt(last.fastFrom));
    add('final $/min', short(run.perMinute[run.perMinute.length - 1] ?? 0));
    add('money', short(last.money));
    add('longest drought', `${Math.round(Math.max(...run.reports.map((x) => x.longestDrought)))}s`);
    add('objectives done', String(last.objectivesDone));
    const bad = [...run.perMinute, ...run.payPerWalk, last.money].some((x) => !Number.isFinite(x));
    add('NaN/Infinity', bad ? 'YES' : 'no');
  }
}
console.log(`\n${minutes} min, seeds 1-${seeds}${retire ? ', plain + retire' : ''}  (${((performance.now() - t0) / 1000).toFixed(1)}s)\n`);
const w = Math.max(...Object.keys(rows).map((k) => k.length));
for (const [k, v] of Object.entries(rows)) console.log(`${k.padEnd(w)}  ${v.map((x) => x.padStart(18)).join('')}`);

// Objectives of the irrational layers (from Nordelta on), plain run of seed 1.
{
  const r = runs[0]!.reports[0]!;
  const from = OBJECTIVES.findIndex((o) => o.id === 'openNordelta');
  console.log(`\nobjectives (plain, seed 1): ${OBJECTIVES.slice(from).map((o, k) => `${o.id} ${fmt(r.objectiveAt[from + k] ?? null)}`).join(' · ')}`);
}

for (const [i, run] of runs.entries()) {
  if (i > 0 && !(retire && i === seeds)) continue;
  console.log(`\nminute     $/min   walks/min   $/walk   (${retire && i === seeds ? 'retire' : 'plain'}, seed 1)`);
  const every = curve ? 5 : 30;
  for (let m = every; m <= run.perMinute.length; m += every) {
    const k = m - 1;
    console.log(`${String(m).padStart(6)}  ${short(run.perMinute[k]!).padStart(8)}  ${short(run.walksPerMinute[k]!).padStart(10)}  ${short(run.payPerWalk[k]!).padStart(7)}`);
  }
}
