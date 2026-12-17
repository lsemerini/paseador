import { AUTOMATION, CLONE_LINE_MUL, EFFECT, FIRULAIS, SERVICE_PAY, firuCountry, isCloneLine, isFiru, type UpgradeId } from '../config/upgrades';
import { BREEDS } from '../config/breeds';
import type { AreaId } from '../config/stages';
import { isCrater } from '../config/craters';
import { LOCAL } from '../config/local';
import { cloneLineOf, districtOpen, employeeCapacity, growthMul, lvl, maxTier, robotPayMul, walkPay } from './clients';
import { ECONOMY } from '../config/economy';
import type { SimWorld } from './world';

/**
 * What the routed walkers' clients pay per walk, summed by cloning line and by
 * area (robots at their pay): the share of automatic map income each line or
 * place carries, for the late upgrades that multiply one of them. Cached per
 * sim time (the bot asks many times a step).
 */
interface Served {
  total: number;
  byLine: Map<string, number>;
  byArea: Map<AreaId, number>;
}
let servedCache: { sim: SimWorld; t: number; v: Served } | null = null;
export function servedPay(sim: SimWorld): Served {
  if (servedCache && servedCache.sim === sim && servedCache.t === sim.time) return servedCache.v;
  const b = sim.business;
  const v: Served = { total: 0, byLine: new Map(), byArea: new Map() };
  const robot = robotPayMul(b);
  for (const e of sim.employees) {
    if (!e.route) continue;
    // Before its infrastructure a place pays automation a tenth: count it so.
    const m = e.robot ? robot : 1;
    for (const id of e.eligible) {
      const c = sim.clients[id - 1];
      if (!c || c.status === 'locked') continue;
      const working = isCrater(c.district) ? sim.local.craterInfra(c.district) : sim.local.infra(c.area);
      const p = walkPay(b, BREEDS[c.breed].payMul, c.tier, c.district, c.breed) * growthMul(c, b.stage) * m * (working ? 1 : LOCAL.preInfraAutoMul);
      v.total += p;
      const line = cloneLineOf(c.breed);
      if (line) v.byLine.set(line, (v.byLine.get(line) ?? 0) + p);
      v.byArea.set(c.area, (v.byArea.get(c.area) ?? 0) + p);
    }
  }
  servedCache = { sim, t: sim.time, v };
  return v;
}

/** Use the same trailing window for every source. Subtracting today's sky rate
 * from past earnings goes negative immediately after a milestone. */
function readIncome(sim: SimWorld) {
  const rates = { hand: 0, ground: 0, sky: 0, engine: 0 };
  let total = 0;
  const mapByArea = new Map<AreaId, number>();
  const since = sim.time - ECONOMY.incomeWindow;
  for (const e of sim.business.ledger) {
    if (e.t < since) continue;
    const amount = (60 / ECONOMY.incomeWindow) * e.amount;
    rates[e.src] += amount;
    total += amount;
    if (e.area && (e.src === 'hand' || e.src === 'ground'))
      mapByArea.set(e.area, (mapByArea.get(e.area) ?? 0) + amount);
  }
  return { ...rates, mapByArea, total: Math.round(total) };
}

// A shop comparison can request dozens of estimates in one tick. Invalidate
// even inside that tick if a new booking arrives or a save replaces the ledger.
type Income = ReturnType<typeof readIncome>;
const incomeCache = new WeakMap<SimWorld, { t: number; length: number; last: unknown; rates: Income }>();
export function recentIncome(sim: SimWorld): Income {
  const ledger = sim.business.ledger;
  const last = ledger.at(-1);
  const hit = incomeCache.get(sim);
  if (hit && hit.t === sim.time && hit.length === ledger.length && hit.last === last) return hit.rates;
  const rates = readIncome(sim);
  incomeCache.set(sim, { t: sim.time, length: ledger.length, last, rates });
  return rates;
}

export function mapAutoIncome(sim: SimWorld): number {
  return recentIncome(sim).ground;
}

/** Share of automatic map income from one cloning line / one area (0..1). */
export function lineShare(sim: SimWorld, line: string): number {
  const s = servedPay(sim);
  return s.total > 0 ? (s.byLine.get(line) ?? 0) / s.total : 0;
}
export function areaShare(sim: SimWorld, area: AreaId): number {
  const s = servedPay(sim);
  return s.total > 0 ? (s.byArea.get(area) ?? 0) / s.total : 0;
}

/**
 * The late upgrades that multiply one slice of the map (Clonar razas,
 * Firulaisear, Combustible) or the robots (Escotilla): extra income a minute.
 * Null for anything else.
 */
export function sliceGainPerMin(sim: SimWorld, id: UpgradeId): number | null {
  const b = sim.business;
  if (isCloneLine(id)) return mapAutoIncome(sim) * lineShare(sim, id) * (CLONE_LINE_MUL - 1);
  if (isFiru(id)) return (recentIncome(sim).mapByArea.get(firuCountry(id)) ?? 0) * (FIRULAIS.mul - 1);
  if (id === 'combustible') {
    const l = lvl(b, 'combustible');
    const { mapByArea } = recentIncome(sim);
    const space = (mapByArea.get('luna') ?? 0) + (mapByArea.get('marte') ?? 0);
    return space * (EFFECT.spaceFuel(l + 1) / EFFECT.spaceFuel(l) - 1);
  }
  // Every employee becomes a robot at the Robots gate.
  if (id === 'escotilla') return mapAutoIncome(sim) * (EFFECT.hatch(1) - 1);
  return null;
}

/**
 * Rough share of income an upgrade's next level would add (0.12 = +12%).
 * Shown in tooltips as "+$X/min" and used by the balancing bot to compare
 * purchases. It is an estimate from the recent income mix, not a promise.
 */
export function estimateGain(sim: SimWorld, id: UpgradeId): number {
  const b = sim.business;
  const { total, ground, hand } = recentIncome(sim);
  if (total <= 0) return 0;
  const autoShare = ground / total;
  const playerShare = hand / total;
  const mapShare = (ground + hand) / total;
  const l = lvl(b, id);
  const service = SERVICE_PAY[id];
  if (service !== undefined) return mapShare * (service - 1);

  switch (id) {
    case 'propinas':
      return mapShare * (EFFECT.pay(l + 1) / EFFECT.pay(l) - 1);
    case 'tarifa':
      return mapShare * (EFFECT.tarifa(l + 1) / EFFECT.tarifa(l) - 1);
    case 'vip':
      return mapShare * (EFFECT.vip(l + 1) / EFFECT.vip(l) - 1);
    case 'correas': {
      const area = sim.area;
      const open = sim.clients.filter((c) => c.area === area && c.status !== 'locked').length;
      const cap = b.capacity;
      // A leash only helps if there are dogs to put on it.
      const room = Math.max(0, Math.min(1, open - cap));
      return playerShare * (1 / cap) * 0.8 * room;
    }
    case 'zapatillas':
      return mapShare * (EFFECT.speed(l + 1) / EFFECT.speed(l) - 1) * 0.7;
    case 'premios':
      return mapShare * (EFFECT.walkDistance(l) / EFFECT.walkDistance(l + 1) - 1) * 0.4;
    case 'silbato':
      return 0.04 * playerShare;
    case 'volantes': {
      const waiting = sim.clients.filter((c) => sim.lockReason(c) === 'referrals').length;
      return mapShare * (waiting > 0 ? 0.08 : 0.04);
    }
    case 'reputacion': {
      const next = maxTier(b) + 1;
      const pay = (c: (typeof sim.clients)[number]) => walkPay(b, BREEDS[c.breed].payMul, c.tier, c.district, c.breed);
      const gained = sim.clients.filter((c) => c.tier === next && districtOpen(b, c.district)).reduce((a, c) => a + pay(c), 0);
      const now = sim.clients.filter((c) => c.status !== 'locked').reduce((a, c) => a + pay(c), 0);
      return now > 0 ? mapShare * Math.min(1.5, (gained / now) * 0.8) : 0;
    }
    case 'mochila':
      return autoShare * (1 / employeeCapacity(b)) * 0.7;
    case 'capacitacion':
      return autoShare * (EFFECT.employeeSpeed(l + 1) / EFFECT.employeeSpeed(l) - 1) * 0.8;
    case 'bicicleta': {
      const cap = employeeCapacity(b);
      return autoShare * (((cap + AUTOMATION.bikeCapacity) / cap) * AUTOMATION.bikeSpeed - 1) * 0.5;
    }
    case 'coordinador':
      // Two more slots in every open area.
      return sim.employees.length > 0 ? autoShare * ((AUTOMATION.coordinadorSlots * sim.openAreas().length) / sim.employees.length) * 0.7 : 0;
    case 'galpon':
      // A new model: every robot walk pays x2.
      return autoShare * (EFFECT.robotModel(l + 1) / EFFECT.robotModel(l) - 1);
    case 'fabrica': {
      // One more dog per robot: worth it while the circuits have dogs to spare.
      const robots = sim.employees.filter((e) => e.robot && e.route);
      if (robots.length === 0) return 0;
      const cap = employeeCapacity(b, true);
      const full = robots.filter((e) => e.eligible.size > cap).length / robots.length;
      return autoShare * (1 / cap) * Math.max(0.1, full);
    }
    case 'clonacion':
      return mapShare * (EFFECT.clones(l + 1) / EFFECT.clones(l) - 1);
    case 'cohete':
      return autoShare * (EFFECT.rockets(l + 1) / EFFECT.rockets(l) - 1);
    case 'propulsores':
    case 'marte':
      // Doubling pioneer points and ending a run have no direct cash return.
      return 0;
    default: {
      const slice = sliceGainPerMin(sim, id);
      if (slice !== null) return total > 0 ? slice / total : 0;
      return 0;
    }
  }
}

/** Estimated extra income per minute from the next level. */
export function estimateGainPerMin(sim: SimWorld, id: UpgradeId): number {
  return estimateGain(sim, id) * recentIncome(sim).total;
}
