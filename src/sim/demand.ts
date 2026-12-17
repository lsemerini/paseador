import { AREA_IDS, type AreaId } from '../config/stages';
import { standardCircuits } from './circuits';
import type { SimWorld } from './world';

/**
 * The meter (docs/core/07-proposal.md §4.1, M1): read-only for now. For each
 * place, over the last 60 s, the share of time the dogs on its circuits were
 * not left waiting ("Demanda atendida"). A door counts once it is unlocked and
 * on a circuit (a standard circuit or someone's recorded route); it waits
 * while its dog is ready and nobody has picked it up. Unstaffed circuits wait
 * all the time, so the bar fills as robots arrive.
 */
export interface PlaceDemand {
  /** Residential doors of the place (one client each). */
  doors: number;
  /** Doors whose client takes walks (heard of you). */
  unlocked: number;
  /** Unlocked doors on a circuit (standard or recorded). */
  onCircuit: number;
  /** Employees working the place on a route. */
  staffed: number;
  /** Standard circuits the place has. */
  circuits: number;
  /** 0..1: share of client-seconds on a circuit not left waiting, last 60 s (nothing to serve: 1 if staffed, else 0). */
  atendida: number;
  /** Ground income of the place, last 60 s ($/min; M3). */
  income: number;
  /** What it would earn fully served ($/min; the bar's "de $X"): income / atendida, or while nothing is served its ceiling (sim/local.ts placeCeiling). */
  ceiling: number;
}

const WINDOW = 60;

interface Ring {
  /** Client-seconds on a circuit, and of those waiting, per second sampled. */
  on: number[];
  wait: number[];
  i: number;
}

export interface DemandSave {
  acc: number;
  rings: Partial<Record<AreaId, Ring>>;
}

export class Demand {
  private acc = 0;
  private readonly rings = new Map<AreaId, Ring>();
  /** Per-area door totals (static per map). */
  private doorsBy: Map<AreaId, number> | null = null;

  constructor(private readonly sim: SimWorld) {}

  toSave(): DemandSave {
    return { acc: this.acc, rings: structuredClone(Object.fromEntries(this.rings)) };
  }

  fromSave(saved?: DemandSave): void {
    if (!saved) return;
    this.acc = Number.isFinite(saved.acc) && saved.acc >= 0 && saved.acc < 1 ? saved.acc : 0;
    const valid = (a: number[]) => Array.isArray(a) && a.length === WINDOW && a.every(n => Number.isSafeInteger(n) && n >= 0);
    for (const area of AREA_IDS) {
      const r = saved.rings?.[area];
      if (!r || !Number.isInteger(r.i) || r.i < 0 || r.i >= WINDOW || !valid(r.on) || !valid(r.wait)) continue;
      if (r.wait.every((n, i) => n <= r.on[i]!)) this.rings.set(area, structuredClone(r));
    }
  }

  /** Sample once a sim second. */
  step(dt: number): void {
    this.acc += dt;
    if (this.acc < 1) return;
    this.acc -= 1;
    const sim = this.sim;
    const counted = this.circuitDoors();
    const on = new Map<AreaId, number>();
    const wait = new Map<AreaId, number>();
    for (const c of sim.clients) {
      if (c.status === 'locked' || !counted.has(c.id)) continue;
      on.set(c.area, (on.get(c.area) ?? 0) + 1);
      if (c.status === 'available') wait.set(c.area, (wait.get(c.area) ?? 0) + 1);
    }
    for (const a of sim.openAreas()) {
      let r = this.rings.get(a);
      if (!r) this.rings.set(a, (r = { on: new Array(WINDOW).fill(0), wait: new Array(WINDOW).fill(0), i: 0 }));
      r.on[r.i] = on.get(a) ?? 0;
      r.wait[r.i] = wait.get(a) ?? 0;
      r.i = (r.i + 1) % WINDOW;
    }
  }

  /** Doors on some circuit: every standard circuit of the open places, and every recorded route. */
  private circuitDoors(): Set<number> {
    const out = new Set<number>();
    for (const a of this.sim.openAreas()) for (const c of standardCircuits(this.sim, a)) for (const id of c.doors) out.add(id);
    for (const e of this.sim.employees) for (const id of e.eligible) out.add(id);
    return out;
  }

  of(area: AreaId): PlaceDemand {
    const sim = this.sim;
    if (!this.doorsBy) {
      this.doorsBy = new Map(AREA_IDS.map((a) => [a, 0]));
      for (const c of sim.clients) this.doorsBy.set(c.area, (this.doorsBy.get(c.area) ?? 0) + 1);
    }
    const circuits = sim.areaOpen(area) ? standardCircuits(sim, area) : [];
    const onSet = new Set<number>();
    for (const c of circuits) for (const id of c.doors) onSet.add(id);
    const emps = sim.employeesIn(area);
    for (const e of emps) for (const id of e.eligible) onSet.add(id);
    let unlocked = 0;
    let onCircuit = 0;
    let waitingNow = 0;
    for (const c of sim.clients) {
      if (c.area !== area || c.status === 'locked') continue;
      unlocked++;
      if (!onSet.has(c.id)) continue;
      onCircuit++;
      if (c.status === 'available') waitingNow++;
    }
    const r = this.rings.get(area);
    let on = 0;
    let wait = 0;
    if (r) for (let k = 0; k < WINDOW; k++) {
      on += r.on[k]!;
      wait += r.wait[k]!;
    }
    // Not sampled yet (just opened, or a save just loaded): read the doors as they are now.
    if (on === 0) {
      on = onCircuit;
      wait = waitingNow;
    }
    const staffed = emps.filter((e) => e.route).length;
    const atendida = on > 0 ? 1 - wait / on : staffed > 0 ? 1 : 0;
    const income = sim.local.groundIncome(area);
    const ceiling = atendida > 0.02 && income > 0 ? income / atendida : area === 'villa' ? income : sim.local.placeCeiling(area);
    return {
      doors: this.doorsBy.get(area) ?? 0,
      unlocked,
      onCircuit,
      staffed,
      circuits: circuits.length,
      // Nothing to serve at all: full if someone works there, empty if nobody does.
      atendida,
      income,
      ceiling,
    };
  }
}
