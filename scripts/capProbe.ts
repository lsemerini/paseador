/**
 * M5a probe: resume a pace snapshot, let the bot play N minutes, and print each
 * capability rule's numbers by place (walks a minute, walk income, canil,
 * postal, mediodía capture, abonos, piers) and estimate vs measured.
 *   bun scripts/capProbe.ts pace/m5a-try/snap-200.json 10
 */
import { parseSave, restore } from '../src/sim/save';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';
import { runBot } from '../src/sim/bot';
import { CAP_RULE_LIST } from '../src/sim/caps';
import { canilCapacity, canilServed } from '../src/sim/caps/caniles';
import { hasPier } from '../src/sim/caps/lanchas';
import { companyIncome } from '../src/sim/inbox';

const argv = (globalThis as { process?: { argv: string[] } }).process?.argv ?? [];
const file = argv[2]!;
const minutes = Number(argv[3] ?? 10);
const bun = (globalThis as unknown as { Bun: { file(p: string): { text(): Promise<string> } } }).Bun;
const s = JSON.parse(await bun.file(file).text()) as { minute: number; save: unknown; ledger: never[] };
const sim = new SimWorld(WORLD, 1);
sim.time = s.minute * 60;
const saved = parseSave(s.save)!;
restore(sim, saved);
if (!saved.economy) {
  sim.local.recoveringUntil = 0;
  sim.business.ledger = s.ledger;
}
runBot(sim, sim.time + minutes * 60, undefined, {});
const c = sim.caps;
const rows = [];
for (const a of sim.openAreas()) {
  const robots = sim.employees.filter((e) => e.area === a && e.route);
  rows.push({
    area: a, robots: robots.length, walksMin: Math.round(c.walksPerMin(a)), walkInc: Math.round(c.walkIncome(a)), ground: Math.round(sim.local.groundIncome(a)),
    canil: c.bought('caniles', a) ? `${canilServed(c, a)}/${canilCapacity(c, a)}` : '', lm: (c.landmarks.get(a) ?? []).length,
    capt: c.captured.get(a) ? `${c.captured.get(a)!.taken}/${c.captured.get(a)!.of}` : '', abono: c.abonos.get(a) ? `${c.abonos.get(a)!.paid}/${c.abonos.get(a)!.of}` : '',
    piers: robots.filter((e) => hasPier(sim, e.route)).length, caps: (sim.business.capCircuits[a] ?? []).join(','),
  });
}
console.table(rows);
console.log('totalWalkIncome', Math.round(c.totalWalkIncome()), 'groundIncome', Math.round(sim.local.groundIncome()), 'company', Math.round(companyIncome(sim.business, sim.time)));
for (const r of CAP_RULE_LIST) {
  const st = c.stats[r.id];
  console.log(r.id.padEnd(11), 'estimate', c.estimate(r.id).toFixed(3), 'recent', c.recentFactor(r.id).toFixed(3), 'cum', st && st.base > 0 ? (1 + st.extra / st.base).toFixed(3) : '-');
}
