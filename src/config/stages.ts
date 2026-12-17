/**
 * The stages of the business. Each one is opened by a one-off purchase (its
 * gate). The first five are a dog-walking business on the map; from Nordelta
 * on, the business goes irrational: robots, balloons, drones, franchises, clones, space.
 * Those later layers run as "empire" units (config/empire.ts, sim/empire.ts).
 * `plannedStart` is the minute the pace plan aims for (config/progression.ts);
 * `bun run pace` checks the bot against it.
 */
import type { CityId } from './cities';
import { CRATERS, type CraterId } from './craters';
import { ERA_ROWS, price, RUN_END } from './progression';
export type StageId =
  | 'paseador' | 'cuadra' | 'empleados' | 'palermo' | 'agencia'
  | 'nordelta' | 'robots' | 'globos' | 'drones' | 'franquicia' | 'clones' | 'espacio';

export interface StageDef {
  id: StageId;
  /** Price of the gate that opens this stage (0 for the first). */
  gateCost: number;
  /** Planned start, in minutes of play. */
  plannedStart: number;
}

/**
 * In curve order. Gate prices and planned minutes are derived from the pace
 * curve (config/progression.ts): edit them there.
 */
export const STAGES: readonly StageDef[] = ERA_ROWS.map((r) => ({ id: r.era, gateCost: price(`stage:${r.era}`), plannedStart: r.start }));

/** Minute the whole arc is planned to last (final objective around here). */
export const PLANNED_END = RUN_END;

export const STAGE_COUNT = STAGES.length;
/** Stage indices, for readable checks (`stage >= STAGE.empleados`). */
export const STAGE = {
  paseador: 0, cuadra: 1, empleados: 2, palermo: 3, agencia: 4,
  nordelta: 5, robots: 6, globos: 7, drones: 8, franquicia: 9, clones: 10, espacio: 11,
} as const;

/**
 * The places you can be, grouped in three worlds (world/atlas.ts):
 *   Buenos Aires: the city's barrios, contiguous (you walk from one into the
 *     next: Villa del Parque, Palermo, Caballito...), plus Tigre (train) and
 *     Nordelta (remís), each on its own.
 *   Sudamérica: one place per country (plane), each mixing the landmarks of
 *     the whole country; the old city maps are parts of their country.
 *   Espacio: the Moon and Mars (rocket).
 */
export type BarrioId = 'villa' | 'palermo' | 'caballito' | 'recoleta' | 'belgrano' | 'microcentro' | 'laboca' | 'puertomadero';
export type AreaId = BarrioId | 'tigre' | 'nordelta' | CityId | 'luna' | 'marte';

/** The contiguous barrios of the city (Capital Federal), in map order. */
export const BARRIO_IDS: readonly BarrioId[] = ['villa', 'palermo', 'belgrano', 'caballito', 'recoleta', 'microcentro', 'laboca', 'puertomadero'];

/** Every area, in map order: Buenos Aires, Sudamérica, Espacio. */
export const AREA_IDS: readonly AreaId[] = [
  ...BARRIO_IDS, 'tigre', 'nordelta',
  'argentina', 'uruguay', 'brasil', 'chile', 'paraguay', 'bolivia', 'peru', 'ecuador', 'colombia', 'venezuela', 'guianas',
  'luna', 'marte',
];

/** The six city maps from before countries: each is now a part (a district) of its country. */
export type LegacyCityId = 'montevideo' | 'santiago' | 'saopaulo' | 'rio' | 'lima' | 'bogota';
export const LEGACY_CITY_AREA: Readonly<Record<LegacyCityId, CityId>> = {
  montevideo: 'uruguay', santiago: 'chile', saopaulo: 'brasil', rio: 'brasil', lima: 'peru', bogota: 'colombia',
};

/**
 * Districts set who you can walk for and how much they pay. They open with a
 * stage; tiles of a closed district are fenced off. A district belongs to one
 * area; an area can hold several (Villa: 'villa' + 'cuadra'; Brasil: 'rio' +
 * 'saopaulo' + 'brasil' for the rest of the country).
 */
export type DistrictId = 'villa' | 'cuadra' | Exclude<AreaId, 'villa'> | LegacyCityId | CraterId;

/**
 * `referrals` scales how many walks word of mouth needs there. `payMul` is a
 * place's own pay. Since M3 it carries the part of the old global ×inaugMul
 * that the capabilities do not give ("the fold", docs/core/07-proposal.md M3),
 * fitted per place with `bun run pace --fit`; it must keep rising along
 * PLACE_CHAIN (tests/pace.test.ts). CityDef.payMul (config/cities.ts) and
 * CRATERS[c].payMul (config/craters.ts) mirror it.
 *
 * ORDER MATTERS: client ids are numbered by district in this order (saves
 * store walks by client id). The first twelve are the districts of save v4;
 * new districts are only ever APPENDED.
 */
export const DISTRICTS: Record<DistrictId, { area: AreaId; stage: number; payMul: number; referrals: number }> = {
  villa: { area: 'villa', stage: STAGE.paseador, payMul: 1, referrals: 1 },
  cuadra: { area: 'villa', stage: STAGE.cuadra, payMul: 1.25, referrals: 1.5 },
  palermo: { area: 'palermo', stage: STAGE.palermo, payMul: 1.38, referrals: 4 },
  // Places beyond. Country numbers mirror CityDef (stage, payMul): cities.ts
  // imports STAGE from here, so they can't be read from there at load time;
  // tests/areas.test.ts checks they stay in sync.
  nordelta: { area: 'nordelta', stage: STAGE.nordelta, payMul: 26.7, referrals: 4 },
  // The old city maps, now parts of their country (their pay scales with their country's).
  montevideo: { area: 'uruguay', stage: STAGE.robots, payMul: 93.4, referrals: 4 },
  santiago: { area: 'chile', stage: STAGE.robots, payMul: 249, referrals: 4.5 },
  saopaulo: { area: 'brasil', stage: STAGE.drones, payMul: 5614, referrals: 5 },
  rio: { area: 'brasil', stage: STAGE.drones, payMul: 7490, referrals: 5 },
  lima: { area: 'peru', stage: STAGE.franquicia, payMul: 22695, referrals: 5.5 },
  bogota: { area: 'colombia', stage: STAGE.franquicia, payMul: 56610, referrals: 5.5 },
  luna: { area: 'luna', stage: STAGE.espacio, payMul: 182000, referrals: 6 },
  marte: { area: 'marte', stage: STAGE.espacio, payMul: 2660000, referrals: 6 },
  // --- appended with the Buenos Aires barrios and the countries (save v5) ---
  caballito: { area: 'caballito', stage: STAGE.empleados, payMul: 1.31, referrals: 2 },
  recoleta: { area: 'recoleta', stage: STAGE.agencia, payMul: 3.8, referrals: 4 },
  belgrano: { area: 'belgrano', stage: STAGE.agencia, payMul: 4.4, referrals: 4 },
  microcentro: { area: 'microcentro', stage: STAGE.agencia, payMul: 5.1, referrals: 4 },
  laboca: { area: 'laboca', stage: STAGE.palermo, payMul: 3, referrals: 4 },
  puertomadero: { area: 'puertomadero', stage: STAGE.nordelta, payMul: 7, referrals: 4 },
  tigre: { area: 'tigre', stage: STAGE.nordelta, payMul: 10.7, referrals: 4 },
  argentina: { area: 'argentina', stage: STAGE.robots, payMul: 52.6, referrals: 4 },
  uruguay: { area: 'uruguay', stage: STAGE.robots, payMul: 93.4, referrals: 4 },
  chile: { area: 'chile', stage: STAGE.robots, payMul: 249, referrals: 4.5 },
  paraguay: { area: 'paraguay', stage: STAGE.globos, payMul: 1393, referrals: 4.5 },
  bolivia: { area: 'bolivia', stage: STAGE.globos, payMul: 1960, referrals: 4.5 },
  brasil: { area: 'brasil', stage: STAGE.drones, payMul: 6552, referrals: 5 },
  peru: { area: 'peru', stage: STAGE.franquicia, payMul: 22695, referrals: 5.5 },
  ecuador: { area: 'ecuador', stage: STAGE.franquicia, payMul: 33065, referrals: 5.5 },
  colombia: { area: 'colombia', stage: STAGE.franquicia, payMul: 56610, referrals: 5.5 },
  venezuela: { area: 'venezuela', stage: STAGE.clones, payMul: 90950, referrals: 5.5 },
  guianas: { area: 'guianas', stage: STAGE.clones, payMul: 144500, referrals: 5.5 },
  // --- appended with the Moon's crater bases (config/craters.ts): districts of the 'luna' area ---
  copernico: { area: 'luna', stage: STAGE.espacio, payMul: CRATERS.copernico.payMul, referrals: 6 },
  kepler: { area: 'luna', stage: STAGE.espacio, payMul: CRATERS.kepler.payMul, referrals: 6 },
  tycho: { area: 'luna', stage: STAGE.espacio, payMul: CRATERS.tycho.payMul, referrals: 6 },
  shackleton: { area: 'luna', stage: STAGE.espacio, payMul: CRATERS.shackleton.payMul, referrals: 6 },
};

/** The district that carries an area's own name (its stage opens the area). */
export const areaDistrict = (a: AreaId): DistrictId => a;

/**
 * Stable display and planning order. network.ts defines the transport options
 * and progression.ts combines them with explicit capability and stage locks.
 * Palermo is opened by its own gate, the Moon by Espacio and
 * Mars by the rocket; every other place is bought (world map), at the price of
 * its `city:<id>` node in config/progression.ts.
 */
export const PLACE_CHAIN: readonly AreaId[] = [
  'caballito', 'palermo', 'laboca', 'recoleta', 'belgrano', 'microcentro', 'puertomadero', 'tigre', 'nordelta',
  'argentina', 'uruguay', 'chile', 'paraguay', 'bolivia', 'brasil', 'peru', 'ecuador', 'colombia', 'venezuela', 'guianas',
];

/** Barrios you open by buying them (their district opens when bought: Business.openedAt). */
export type BoughtBarrio = 'caballito' | 'laboca' | 'recoleta' | 'belgrano' | 'microcentro' | 'puertomadero' | 'tigre' | 'nordelta';
export const BOUGHT_BARRIOS: readonly BoughtBarrio[] = ['caballito', 'laboca', 'recoleta', 'belgrano', 'microcentro', 'puertomadero', 'tigre', 'nordelta'];
export const isBoughtBarrio = (a: string): a is BoughtBarrio => (BOUGHT_BARRIOS as readonly string[]).includes(a);

/**
 * The stage each bought barrio opened with before places were bought one at a
 * time (save v6 and older): a save past it keeps the barrio open (sim/save.ts).
 */
export const OLD_BARRIO_STAGE: Readonly<Record<BoughtBarrio, number>> = {
  caballito: STAGE.empleados, recoleta: STAGE.agencia, belgrano: STAGE.agencia, microcentro: STAGE.nordelta,
  laboca: STAGE.nordelta, puertomadero: STAGE.nordelta, tigre: STAGE.nordelta, nordelta: STAGE.nordelta,
};

/** Price to open a bought place (barrio or country): its `city:<id>` node. */
export function placeCost(a: AreaId): number {
  return price(`city:${a}`);
}
