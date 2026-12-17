import type { Business } from '../sim/clients';
import type { UnitId } from './empire';
import type { AreaId } from './stages';
import { STAGE } from './stages';

/**
 * One short-term objective at a time, in order. Each one nudges the player
 * toward the next mechanic or the next stage. `reward` is a cash bonus on
 * completion, sized to the income of its stage.
 */
export interface ObjectiveDef {
  id: string;
  /** Progress toward the goal, as [current, target]. */
  progress: (b: Business, ctx: ObjectiveContext) => [number, number];
  reward: number;
}

export interface ObjectiveContext {
  /** Client dogs being walked by the player right now. */
  packNow: number;
  employees: number;
  /** Employees that have a route. */
  routed: number;
  routedPalermo: number;
  area: AreaId;
  /** Income per minute right now. */
  perMin: number;
  /** Robots working: on a circuit (every employee is a robot from the Robots stage on). */
  robots: number;
  /** Franchises bought abroad, and how many are inaugurated. */
  cities: number;
  citiesOpen: number;
}

const flag = (v: boolean): [number, number] => [v ? 1 : 0, 1];
const upTo = (v: number, target: number): [number, number] => [Math.min(Math.floor(v), target), target];
const units = (b: Business, id: UnitId, target: number) => upTo(b.empire.units[id].count, target);

export const OBJECTIVES: readonly ObjectiveDef[] = [
  // 1. Paseador
  { id: 'firstWalk', progress: (b) => upTo(b.totalWalks, 1), reward: 0 },
  { id: 'buyShoes', progress: (b) => flag(b.upgrades.zapatillas > 0), reward: 5 },
  { id: 'secondLeash', progress: (b) => flag(b.upgrades.correas > 0), reward: 10 },
  { id: 'threeAtOnce', progress: (_b, c) => upTo(c.packNow, 3), reward: 15 },
  { id: 'newBreed', progress: (b) => upTo(b.discovered.length, 3), reward: 15 },
  { id: 'earn100', progress: (b) => upTo(b.totalEarned, 100), reward: 20 },
  { id: 'plaza', progress: (b) => upTo(b.stats.plazaDistance, 400), reward: 20 },
  { id: 'earn1000', progress: (b) => upTo(b.totalEarned, 1000), reward: 50 },
  { id: 'openCuadra', progress: (b) => flag(b.stage >= STAGE.cuadra), reward: 100 },
  // 2. La cuadra
  { id: 'reputation', progress: (b) => flag(b.upgrades.reputacion > 0), reward: 150 },
  { id: 'paseoLargo', progress: (b) => flag(b.upgrades.paseoLargo > 0), reward: 200 },
  { id: 'sixAtOnce', progress: (_b, c) => upTo(c.packNow, 6), reward: 300 },
  { id: 'premium', progress: (b) => flag(b.upgrades.reputacion >= 2), reward: 400 },
  { id: 'perMin2k', progress: (_b, c) => upTo(c.perMin, 2000), reward: 500 },
  { id: 'openEmpleados', progress: (b) => flag(b.stage >= STAGE.empleados), reward: 0 },
  // 3. Empleados
  { id: 'hire', progress: (_b, c) => flag(c.employees > 0), reward: 0 },
  { id: 'record', progress: (_b, c) => flag(c.routed > 0), reward: 500 },
  { id: 'autoIncome', progress: (b) => flag(b.stats.autoEarned > 0), reward: 500 },
  { id: 'bano', progress: (b) => flag(b.upgrades.bano > 0), reward: 2000 },
  { id: 'threeEmployees', progress: (_b, c) => upTo(c.routed, 3), reward: 3000 },
  { id: 'perMin20k', progress: (_b, c) => upTo(c.perMin, 20000), reward: 5000 },
  { id: 'openPalermo', progress: (b) => flag(b.stage >= STAGE.palermo), reward: 0 },
  // 4. Palermo
  { id: 'travel', progress: (_b, c) => flag(c.area === 'palermo'), reward: 10000 },
  { id: 'allBreeds', progress: (b) => upTo(b.discovered.length, 7), reward: 20000 },
  { id: 'palermoStaff', progress: (_b, c) => upTo(c.routedPalermo, 1), reward: 20000 },
  { id: 'perMin200k', progress: (_b, c) => upTo(c.perMin, 200000), reward: 50000 },
  { id: 'openAgencia', progress: (b) => flag(b.stage >= STAGE.agencia), reward: 0 },
  // 5. Agencia
  { id: 'bicicleta', progress: (b) => flag(b.upgrades.bicicleta > 0), reward: 0 },
  { id: 'coordinador', progress: (b) => flag(b.upgrades.coordinador > 0), reward: 0 },
  { id: 'perMin1M', progress: (_b, c) => upTo(c.perMin, 1000000), reward: 0 },
  { id: 'biggest', progress: (_b, c) => upTo(c.perMin, 3000000), reward: 0 },
  // 6-12: the irrational layers. No cash rewards from here on: they'd be noise.
  // Minutes are when the bot gets there (bun run sim:economy), for pacing.
  // 6. Nordelta: a neighbourhood of mansions.
  { id: 'openNordelta', progress: (b) => flag(b.stage >= STAGE.nordelta), reward: 0 },
  { id: 'visitNordelta', progress: (_b, c) => flag(c.area === ('nordelta' as AreaId)), reward: 0 },
  { id: 'perMin20M', progress: (_b, c) => upTo(c.perMin, 2e7), reward: 0 },
  { id: 'openRobots', progress: (b) => flag(b.stage >= STAGE.robots), reward: 0 },
  // 7. Robots: your walkers become robots; better models and a bigger factory.
  { id: 'robotModel', progress: (b) => upTo(b.upgrades.galpon ?? 0, 1), reward: 0 },
  { id: 'robots8', progress: (_b, c) => upTo(c.robots, 8), reward: 0 },
  { id: 'fabrica3', progress: (b) => upTo(b.upgrades.fabrica ?? 0, 3), reward: 0 },
  { id: 'perMin1B', progress: (_b, c) => upTo(c.perMin, 1e9), reward: 0 },
  { id: 'openGlobos', progress: (b) => flag(b.stage >= STAGE.globos), reward: 0 },
  // 8. Globos (air layer).
  { id: 'globo', progress: (b) => units(b, 'globo', 1), reward: 0 },
  { id: 'globos10', progress: (b) => units(b, 'globo', 10), reward: 0 },
  { id: 'openDrones', progress: (b) => flag(b.stage >= STAGE.drones), reward: 0 },
  // 9. Drones (air layer).
  { id: 'drones10', progress: (b) => units(b, 'drone', 10), reward: 0 },
  { id: 'hangar', progress: (b) => units(b, 'hangar', 1), reward: 0 },
  { id: 'openFranquicia', progress: (b) => flag(b.stage >= STAGE.franquicia), reward: 0 },
  // 10. Franquicia: the South American cities.
  { id: 'cityBought', progress: (_b, c) => upTo(c.cities, 1), reward: 0 },
  { id: 'cityOpen', progress: (_b, c) => upTo(c.citiesOpen, 1), reward: 0 },
  { id: 'cities6', progress: (_b, c) => upTo(c.citiesOpen, 6), reward: 0 },
  { id: 'perMin1Qa', progress: (_b, c) => upTo(c.perMin, 1e15), reward: 0 },
  { id: 'openClones', progress: (b) => flag(b.stage >= STAGE.clones), reward: 0 },
  // 11. Clones.
  { id: 'clones5', progress: (b) => upTo(b.upgrades.clonacion ?? 0, 5), reward: 0 },
  { id: 'perMin1Qi', progress: (_b, c) => upTo(c.perMin, 1e18), reward: 0 },
  { id: 'openEspacio', progress: (b) => flag(b.stage >= STAGE.espacio), reward: 0 },
  // 12. Espacio, to the end of the run.
  { id: 'cohete', progress: (b) => flag((b.upgrades.cohete ?? 0) > 0), reward: 0 },
  { id: 'visitLuna', progress: (_b, c) => flag(c.area === ('luna' as AreaId)), reward: 0 },
  { id: 'perMin1Sx', progress: (_b, c) => upTo(c.perMin, 1e21), reward: 0 },
  { id: 'intergalactic', progress: (b) => flag((b.upgrades.marte ?? 0) > 0), reward: 0 },
];

/**
 * The stage each objective belongs to: the one opened by the last "open..."
 * objective before it (the "open..." gate itself belongs to the era it closes).
 */
export const OBJECTIVE_ERA: readonly number[] = (() => {
  let era = 0;
  return OBJECTIVES.map((o) => {
    const here = era;
    const opened = /^open([A-Z]\w*)$/.exec(o.id)?.[1];
    if (opened) era = STAGE[(opened[0]!.toLowerCase() + opened.slice(1)) as keyof typeof STAGE] ?? era;
    return here;
  });
})();

/**
 * Whether objective `i` is left over from an era the business is already past.
 * From the Robots era on those are skipped: "Comprá tus primeras zapatillas" or
 * "Contratá coordinadores" would contradict a business run by robots (the people
 * gear isn't even in the shop any more). Earlier eras keep every objective in order.
 */
export function objectiveStale(i: number, stage: number): boolean {
  return stage >= STAGE.robots && (OBJECTIVE_ERA[i] ?? stage) < stage;
}
