/**
 * The irrational layers (stage Nordelta onwards). Past a point you stop
 * walking dogs one by one: you own *units* that walk them for you, and some
 * units build other units. Every number of the late game lives here.
 *
 * - An "earner" walks `walksPerSec` dogs a second, each paying `payPerWalk`
 *   (before the multipliers below).
 * - A "producer" earns nothing; each one builds `makes.perSec` of another unit
 *   a second (robots building robots), which is what makes growth exponential.
 * - Price of the next unit = floor(baseCost * growth ** bought). Units built by
 *   producers are free: they don't raise the price.
 * - Every unit doubles its output (x milestoneMul) at each count in MILESTONES.
 *
 * Tuned by `bun scripts/economySim.ts 480`; see ECONOMY.md.
 */
import { STAGE } from './stages';

/**
 * Only the air layer (balloons, drones) still runs as computed units. The
 * ground layers moved onto the map: robots walk your circuits
 * (sim/world.ts), Nordelta and the cities are real places, clones and rockets
 * are upgrades. SimWorld.airLimit bounds paid flights by recent Earth service.
 */
export type UnitId = 'globo' | 'taller' | 'drone' | 'hangar';

export interface UnitDef {
  id: UnitId;
  stage: number;
  baseCost: number;
  growth: number;
  /** Earners: dogs walked per second by one unit. */
  walksPerSec: number;
  /** Earners: pay per walk before multipliers. */
  payPerWalk: number;
  /** Producers: builds this many of `unit` per second, per producer. */
  makes?: { unit: UnitId; perSec: number };
}

const earner = (id: UnitId, stage: number, baseCost: number, growth: number, walksPerSec: number, payPerWalk: number): UnitDef => ({
  id, stage, baseCost, growth, walksPerSec, payPerWalk,
});
const producer = (id: UnitId, stage: number, baseCost: number, growth: number, unit: UnitId, perSec: number): UnitDef => ({
  id, stage, baseCost, growth, walksPerSec: 0, payPerWalk: 0, makes: { unit, perSec },
});

export const UNITS: readonly UnitDef[] = [
  // Hot-air balloons with a basket full of dogs, and the workshops that sew more.
  earner('globo', STAGE.globos, 3.6e10, 1.12, 20, 1.9e6),
  producer('taller', STAGE.globos, 1.8e11, 1.25, 'globo', 0.003),
  // Drones: walks over the rooftops, and hangars that build drones.
  earner('drone', STAGE.drones, 4.3e12, 1.12, 200, 2.25e7),
  producer('hangar', STAGE.drones, 2.2e13, 1.25, 'drone', 0.003),
];

export const UNIT_IDS = UNITS.map((u) => u.id);

export function unitDef(id: UnitId): UnitDef {
  return UNITS.find((u) => u.id === id)!;
}

/** Counts at which a unit's output doubles. */
export const MILESTONES = [10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000] as const;
export const MILESTONE_MUL = 2;

/**
 * Jubilarse (retire): start over for golden bones, each +`mulPerBone` to all
 * income forever. Pay one bone per order of magnitude, plus completion and first stars.
 */
export const PRESTIGE = {
  /** Stage from which you can retire. */
  minStage: STAGE.robots,
  scale: 2e10,
  finish: 6,
  starsPerBone: 10,
  mulPerBone: 0.1,
} as const;
