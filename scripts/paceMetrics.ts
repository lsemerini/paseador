import type { CapId } from '../src/config/capabilities';
import type { AreaId } from '../src/config/stages';
import type { IncomeSource } from '../src/sim/clients';
import type { SimWorld } from '../src/sim/world';
import { CAP_RULE_LIST, capArea } from '../src/sim/caps';
import { CAPS } from '../src/config/capabilities';

const sources = () => ({ hand: 0, ground: 0, sky: 0, engine: 0 });
const ratio = (n: number, d: number) => d > 0 ? Math.round(n / d * 1000) / 10 : 0;
const factor = (extra: number, base: number) => base > 0 ? Math.round((1 + extra / base) * 1000) / 1000 : null;
const capValues = () => ({ base: 0, extra: 0, estimated: 0, manual: 0 });

/** Store one record per observed minute. Do not resample the rolling HUD ledger,
 * which can drop, duplicate or round a payout near a minute boundary. */
function bucket() {
  return {
    bySource: sources(),
    byArea: {} as Partial<Record<AreaId, number>>,
    groundByArea: {} as Partial<Record<AreaId, number>>,
    rewards: { pedido: 0, oportunidad: 0, fiesta: 0, semilla: 0 },
    firstPaid: { oportunidad: 0, fiesta: 0 },
    caps: {} as Partial<Record<CapId, ReturnType<typeof capValues>>>,
  };
}

export class PaceMetrics {
  readonly minutes = new Map<number, ReturnType<typeof bucket>>();
  private current = bucket();
  private prevStats: SimWorld['caps']['stats'];
  private prevPaid: SimWorld['inbox']['paid'];
  private prevFirst: SimWorld['inbox']['firstPaid'];
  private prevManual: SimWorld['caps']['manualExtra'] = {};

  constructor(private sim: SimWorld, readonly start: number) {
    this.prevStats = structuredClone(sim.caps.stats);
    this.prevPaid = { ...sim.inbox.paid };
    this.prevFirst = { ...sim.inbox.firstPaid };
    this.prevManual = { ...sim.caps.manualExtra };
  }

  book = (amount: number, source: IncomeSource, area?: AreaId): void => {
    const row = this.current;
    row.bySource[source] += amount;
    if (area) row.byArea[area] = (row.byArea[area] ?? 0) + amount;
    if (area && source === 'ground') row.groundByArea[area] = (row.groundByArea[area] ?? 0) + amount;
  };

  close = (minute: number): void => {
    const { caps, inbox } = this.sim;
    const row = this.current;
    for (const { id } of CAP_RULE_LIST) {
      const s = caps.stats[id];
      const base = (s?.base ?? 0) - (this.prevStats[id]?.base ?? 0);
      const extra = (s?.extra ?? 0) - (this.prevStats[id]?.extra ?? 0);
      const manual = (caps.manualExtra[id] ?? 0) - (this.prevManual[id] ?? 0);
      if (base || extra || manual) row.caps[id] = { base, extra, manual, estimated: base * (caps.estimate(id) - 1) };
    }
    for (const key of ['pedido', 'oportunidad', 'fiesta'] as const) row.rewards[key] = inbox.paid[key] - this.prevPaid[key];
    row.rewards.semilla = row.caps.inversores?.extra ?? 0;
    for (const key of ['oportunidad', 'fiesta'] as const) row.firstPaid[key] = inbox.firstPaid[key] - this.prevFirst[key];
    this.prevFirst = { ...inbox.firstPaid };
    this.prevPaid = { ...inbox.paid };
    this.prevStats = structuredClone(caps.stats);
    this.prevManual = { ...caps.manualExtra };
    this.minutes.set(minute, row);
    this.current = bucket();
  };

  sum(from: number, to: number) {
    const row = bucket();
    for (let m = Math.floor(from) + 1; m <= Math.ceil(to); m++) {
      const x = this.minutes.get(m);
      if (!x) continue;
      for (const k of Object.keys(row.bySource) as IncomeSource[]) row.bySource[k] += x.bySource[k];
      for (const k of Object.keys(row.rewards) as (keyof typeof row.rewards)[]) row.rewards[k] += x.rewards[k];
      for (const k of ['oportunidad', 'fiesta'] as const) row.firstPaid[k] += x.firstPaid[k];
      for (const { id } of CAP_RULE_LIST) {
        const sample = x.caps[id];
        if (!sample) continue;
        const r = row.caps[id] ??= capValues();
        r.base += sample.base;
        r.extra += sample.extra;
        r.manual += sample.manual;
        r.estimated += sample.estimated;
      }
    }
    const { ground, hand, sky, engine } = row.bySource;
    const total = hand + ground + sky + engine;
    const { pedido, oportunidad, fiesta } = row.rewards;
    const first = row.firstPaid.oportunidad + row.firstPaid.fiesta;
    return {
      from, to, total, cash: row.bySource, rewards: row.rewards,
      hand: ratio(hand, total), ground: ratio(ground, total), sky: ratio(sky, total), engine: ratio(engine, total),
      inboxPctTotal: ratio(pedido + oportunidad + fiesta, total),
      firstPaid: row.firstPaid,
      recurringPctTotal: ratio(Math.max(0, pedido + oportunidad + fiesta - first), total),
      firstPctTotal: ratio(first + row.rewards.semilla, total),
      rewardsPctAutomation: ratio(engine, ground + sky),
      caps: row.caps,
    };
  }

  windows(size: number, end: number) {
    const out = [];
    for (let from = this.start; from < end; ) {
      const to = Math.min((Math.floor(from / size) + 1) * size, end);
      out.push({ ...this.sum(from, to), partial: to - from < size });
      from = to;
    }
    return out;
  }

  rules(end: number) {
    const totals = this.sum(this.start, end);
    const windows = this.windows(30, end);
    return Object.fromEntries(CAP_RULE_LIST.map(({ id }) => {
      const def = CAPS[capArea(id)];
      const flat = def.kind === 'circuit' ? 1 + (def.weight ?? 0) : (def.lift ?? 1);
      const s = totals.caps[id] ?? capValues();
      const by30 = windows.map(w => {
        const c = w.caps[id];
        return c ? factor(c.extra, c.base) : null;
      });
      return [id, { flat, estimate: factor(s.estimated, s.base), measured: factor(s.extra, s.base), by30, ...s }];
    }));
  }
}
