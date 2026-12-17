/**
 * The irrational layers, computed instead of simulated: no dog on the map is
 * involved, just counts, rates and multipliers (config/empire.ts). Pure.
 */
import { MILESTONES, MILESTONE_MUL, PRESTIGE, UNITS, UNIT_IDS, unitDef, type UnitId } from '../config/empire';
import type { AreaId } from '../config/stages';
import type { Vec } from './vec';

export interface UnitState {
  /** Units owned, including the ones producers built (fractional while building). */
  count: number;
  /** Units bought: sets the price of the next one. */
  bought: number;
}

export interface EmpireState {
  units: Record<UnitId, UnitState>;
  /** Earned and walked by units this run. */
  earned: number;
  walks: number;
}

/** What survives Jubilarse. */
export interface Legacy {
  bones: number;
  retirements: number;
  /** Earned across all runs, the current one excluded. */
  earned: number;
  /**
   * Stars ever earned, per place (sim/stars.ts; M4): bit i is STAR_KEYS[i].
   * Every 10 first-time stars are a golden bone at Jubilarse (M7).
   */
  stars: Partial<Record<string, number>>;
  /** Completed groups already paid. A partial group carries across generations. */
  starAwards?: number;
  /** A known frontier is distinct from stars earned during the current run. */
  known?: AreaId[];
  routes?: Partial<Record<AreaId, { points: Vec[]; stars: 1 | 2 | 3; gain: number }>>;
  /**
   * What has already paid its first time in person (docs/core/07-proposal.md §4.6, M4):
   * the places whose fiesta you attended (M5a) and the oportunidad types you answered there.
   */
  firsts: { fiestas: string[]; oportunidades: string[] };
}

export function createEmpire(): EmpireState {
  return {
    units: Object.fromEntries(UNIT_IDS.map((id) => [id, { count: 0, bought: 0 }])) as Record<UnitId, UnitState>,
    earned: 0,
    walks: 0,
  };
}

export function createLegacy(): Legacy {
  return { bones: 0, retirements: 0, earned: 0, stars: {}, firsts: { fiestas: [], oportunidades: [] } };
}

/** Price of buying `n` more units (geometric sum). */
export function unitCost(id: UnitId, bought: number, n = 1): number {
  const d = unitDef(id);
  if (n === 1) return Math.floor(d.baseCost * d.growth ** bought);
  return Math.floor((d.baseCost * d.growth ** bought * (d.growth ** n - 1)) / (d.growth - 1));
}

/** How many units `money` buys right now (at least 0). */
export function affordable(id: UnitId, bought: number, money: number): number {
  const d = unitDef(id);
  const first = d.baseCost * d.growth ** bought;
  if (money < first) return 0;
  return Math.max(1, Math.floor(Math.log((money * (d.growth - 1)) / first + 1) / Math.log(d.growth)));
}

/** Output multiplier from milestones reached with `count` units. */
export function milestoneMul(count: number): number {
  let m = 1;
  for (const c of MILESTONES) if (count >= c) m *= MILESTONE_MUL;
  return m;
}

/** Next milestone count, or null past the last one. */
export function nextMilestone(count: number): number | null {
  return MILESTONES.find((c) => c > count) ?? null;
}

/** Permanent multiplier from golden bones. */
export function legacyMul(l: Pick<Legacy, 'bones'> & Partial<Legacy>): number {
  return 1 + PRESTIGE.mulPerBone * l.bones;
}

/** Bones a retirement now would give, for a run that earned `earned`. */
export function bonesFor(earned: number, finished = false, stars = 0, paidGroups = 0): number {
  const cash = earned > 0 && Number.isFinite(earned) ? Math.max(0, Math.floor(Math.log10(earned / PRESTIGE.scale))) : 0;
  const firsts = Math.max(0, Math.floor(stars / PRESTIGE.starsPerBone) - paidGroups);
  return cash + (finished ? PRESTIGE.finish : 0) + firsts;
}

export interface UnitRate {
  walksPerSec: number;
  incomePerSec: number;
  /** Producers: units built per second. */
  makesPerSec: number;
}

/** Output of all units of one kind. `mul` is the global multiplier (bones etc.). */
export function unitRate(e: EmpireState, id: UnitId, mul: number): UnitRate {
  const d = unitDef(id);
  const n = Math.floor(e.units[id].count);
  const m = milestoneMul(n);
  if (d.makes) return { walksPerSec: 0, incomePerSec: 0, makesPerSec: n * d.makes.perSec * m };
  const walks = n * d.walksPerSec * m;
  return { walksPerSec: walks, incomePerSec: walks * d.payPerWalk * mul, makesPerSec: 0 };
}

export function empireRates(e: EmpireState, mul: number): { walksPerSec: number; incomePerSec: number } {
  let walksPerSec = 0;
  let incomePerSec = 0;
  for (const u of UNITS) {
    const r = unitRate(e, u.id, mul);
    walksPerSec += r.walksPerSec;
    incomePerSec += r.incomePerSec;
  }
  return { walksPerSec, incomePerSec };
}

/** Advance the empire by dt seconds: producers build, earners earn. Returns what was earned and walked. */
export function stepEmpire(e: EmpireState, dt: number, mul: number, demandPerMinute = Infinity): { earned: number; walks: number } {
  for (const u of UNITS) {
    if (!u.makes) continue;
    const r = unitRate(e, u.id, mul);
    if (r.makesPerSec > 0) e.units[u.makes.unit].count += r.makesPerSec * dt;
  }
  const { walksPerSec, incomePerSec } = empireRates(e, mul);
  // Idle units can still be built, but only flown jobs count as income or walks.
  const utilization = incomePerSec > 0 ? Math.min(1, Math.max(0, demandPerMinute) / (incomePerSec * 60)) : 0;
  const earned = incomePerSec * utilization * dt;
  const walks = walksPerSec * utilization * dt;
  e.earned += earned;
  e.walks += walks;
  return { earned, walks };
}
