/**
 * Upgrades, services and automation. Their prices come from the progression
 * tree (config/progression.ts); effects and level caps live here.
 *
 * - "level" upgrades repeat: cost = floor(baseCost * growth ** level).
 * - "service" upgrades are one-off milestones: a big multiplier for one price.
 *
 * An upgrade shows up once its stage is open. See ECONOMY.md for the plan.
 */
import type { BreedId } from '../art/sprites/dogs';
import type { CityId } from './cities';
import { STAGE } from './stages';
import { growth as nodeGrowth, price } from './progression';

/** Clonar razas: one cloning line per group of breeds (walks of those breeds pay CLONE_LINE_MUL). */
export type CloneLineId = 'clonMestizo' | 'clonBarrio' | 'clonPalermo' | 'clonGrandes' | 'clonCriollos';
/** Firulaisear un país: one per country (its walks pay FIRULAIS.mul). */
export type FiruId = `firu${Capitalize<CityId>}`;

export type UpgradeId =
  // Stage 1: you
  | 'zapatillas' | 'correas' | 'premios' | 'silbato' | 'propinas'
  // Stage 2: the neighbourhood
  | 'volantes' | 'reputacion' | 'paseoLargo'
  // Stage 3: employees
  | 'mochila' | 'capacitacion' | 'bano' | 'adiestramiento'
  // Stage 4: Palermo
  | 'vip'
  // Stage 5: the agency
  | 'tarifa' | 'coordinador' | 'bicicleta' | 'peluqueria' | 'guarderia'
  // Robots: walkers become robots; new models pay more, the factory makes them bigger
  | 'galpon' | 'fabrica'
  // Clones: every dog comes with its clones; cloning lines per breed group; firulaisear a country
  | 'clonacion' | CloneLineId | FiruId
  // Space: rockets multiply robot pay (and their parts: fuel, the dog hatch, boosters); Mars ends the run
  | 'cohete' | 'combustible' | 'escotilla' | 'propulsores' | 'domo' | 'marte';

export type UpgradeKind = 'level' | 'service';

export interface UpgradeDef {
  id: UpgradeId;
  stage: number;
  kind: UpgradeKind;
  baseCost: number;
  growth: number;
  maxLevel: number;
}

/**
 * Clonar razas: the breeds each cloning line covers (every breed is in exactly
 * one; tests/breeds.test.ts checks it). Barrio: the everyday dogs of Villa del
 * Parque; Palermo: the fancy ones; Grandes: Nordelta's; Criollos: one per country.
 */
export const CLONE_LINES: Readonly<Record<CloneLineId, readonly BreedId[]>> = {
  clonMestizo: ['mestizo'],
  clonBarrio: ['salchicha', 'labrador', 'beagle', 'caniche', 'pug', 'cocker', 'schnauzer', 'yorkie', 'chihuahua', 'boxer', 'border', 'pila'],
  clonPalermo: ['golden', 'bulldog', 'pomerania', 'shiba', 'corgi', 'samoyedo', 'bullterrier'],
  clonGrandes: ['dalmata', 'pastor', 'husky', 'boyero', 'dogo', 'galgo', 'bobtail'],
  clonCriollos: ['cimarron', 'sinpelo', 'brasileno', 'chileno'],
};
/** Walks of a cloned breed pay this much more (the dog and its clone). */
export const CLONE_LINE_MUL = 2;
function CLONE_LINE_IDS(): CloneLineId[] {
  return Object.keys(CLONE_LINES) as CloneLineId[];
}

/** The countries you can Firulaisear, in the order they open (config/stages.ts PLACE_CHAIN). */
export const FIRU_COUNTRIES: readonly CityId[] = ['argentina', 'uruguay', 'chile', 'paraguay', 'bolivia', 'brasil', 'peru', 'ecuador', 'colombia', 'venezuela', 'guianas'];
export const firuId = (c: CityId): FiruId => `firu${c[0]!.toUpperCase()}${c.slice(1)}` as FiruId;
export const firuCountry = (id: FiruId): CityId => FIRU_COUNTRIES.find((c) => firuId(c) === id)!;
/** Firulaisear: walks in that country pay this much more (every dog comes with its Firulais clones). */
export const FIRULAIS = { mul: 2 } as const;

/** Prices (first level and growth) come from the progression tree (config/progression.ts). */
const level = (id: UpgradeId, stage: number, maxLevel: number): UpgradeDef => ({
  id, stage, kind: 'level', baseCost: price(`up:${id}`), growth: nodeGrowth(`up:${id}`), maxLevel,
});
const service = (id: UpgradeId, stage: number): UpgradeDef => ({
  id, stage, kind: 'service', baseCost: price(`up:${id}`), growth: 1, maxLevel: 1,
});

export const UPGRADES: readonly UpgradeDef[] = [
  // Walk faster (you and your employees).
  level('zapatillas', STAGE.paseador, 10),
  // One more dog at a time: the big early multiplier.
  level('correas', STAGE.paseador, 11),
  // Treats: dogs are satisfied sooner.
  level('premios', STAGE.paseador, 6),
  // Whistle: dogs come out from further away.
  level('silbato', STAGE.paseador, 5),
  // Better service: every walk pays more. Grows all game long.
  level('propinas', STAGE.paseador, 20),

  // Flyers: new clients sooner, and they want walks more often.
  level('volantes', STAGE.cuadra, 6),
  // Reputation: PH (tier 1) and edificio (tier 2) clients.
  level('reputacion', STAGE.cuadra, 2),
  service('paseoLargo', STAGE.cuadra),

  // Employees carry more dogs (their own leashes) and walk faster.
  level('mochila', STAGE.empleados, 8),
  level('capacitacion', STAGE.empleados, 8),
  service('bano', STAGE.empleados),
  service('adiestramiento', STAGE.empleados),

  // Palermo's word of mouth: VIP clients pay more everywhere.
  level('vip', STAGE.palermo, 8),

  // Raise prices everywhere.
  level('tarifa', STAGE.agencia, 50),
  service('coordinador', STAGE.agencia),
  service('bicicleta', STAGE.agencia),
  service('peluqueria', STAGE.agencia),
  service('guarderia', STAGE.agencia),

  // Robots: each new model earns x2 per walk; the factory builds them bigger (+1 dog).
  level('galpon', STAGE.robots, 8),
  level('fabrica', STAGE.robots, 10),
  // Clones: each dog walked brings its clones (x2 per level).
  level('clonacion', STAGE.clones, 10),
  // Clonar razas: a cloning line per breed group (x2 for those breeds).
  ...CLONE_LINE_IDS().map((id) => service(id, STAGE.clones)),
  // Firulaisear un país: every dog there is a Firulais clone (its walks pay FIRULAIS.mul).
  ...FIRU_COUNTRIES.map((c) => service(firuId(c), STAGE.clones)),
  // Space: rockets x2 every robot's pay; the trip to Mars closes the run.
  level('cohete', STAGE.espacio, 8),
  // ...and the rocket's parts: yerba fuel (space walks x1.5 a level), the dog hatch (robots x2), boosters (pioneer pay x2).
  level('combustible', STAGE.espacio, 3),
  service('escotilla', STAGE.espacio),
  service('propulsores', STAGE.espacio),
  level('domo', STAGE.espacio, 15),
  service('marte', STAGE.espacio),
];

export const UPGRADE_IDS = UPGRADES.map((u) => u.id);

/** Is it a Clonar razas line / a Firulaisear purchase. */
export const isCloneLine = (id: string): id is CloneLineId => id in CLONE_LINES;
export const isFiru = (id: string): id is FiruId => FIRU_COUNTRIES.some((c) => firuId(c) === id);

export function upgradeDef(id: UpgradeId): UpgradeDef {
  return UPGRADES.find((u) => u.id === id)!;
}

export function upgradeMax(id: UpgradeId): number {
  return upgradeDef(id).maxLevel;
}

export function upgradeCost(id: UpgradeId, level: number): number {
  const d = upgradeDef(id);
  return Math.floor(d.baseCost * d.growth ** level);
}

/** Pay multiplier of each service once bought. */
export const SERVICE_PAY: Partial<Record<UpgradeId, number>> = {
  paseoLargo: 1.5,
  bano: 1.3,
  adiestramiento: 1.5,
  peluqueria: 1.4,
  guarderia: 1.5,
};

/** Effect of each upgrade at a level. Pure, so the UI can show "now → next". */
export const EFFECT = {
  /** Walker (and pack) speed multiplier. */
  speed: (l: number) => 1 + 0.08 * l,
  /** Dogs at once. */
  capacity: (l: number) => 1 + l,
  /** Required walking distance multiplier. */
  walkDistance: (l: number) => 0.85 ** l,
  /** Pickup / drop-off radius in pixels. */
  reach: (l: number) => 18 + 6 * l,
  /** Pay multiplier and extra tip chance. */
  pay: (l: number) => 1.08 ** l,
  tipBonus: (l: number) => Math.min(0.3, 0.015 * l),
  /** Client rest time multiplier and word-of-mouth threshold multiplier. */
  cooldown: (l: number) => 0.85 ** l,
  referrals: (l: number) => 0.78 ** l,
  /** Highest premium tier unlocked. */
  tier: (l: number) => l,
  /** Dogs each employee carries: their own leashes (before the bicycle). */
  employeeCapacity: (l: number) => 3 + l,
  /** Employee speed multiplier (on top of Zapatillas). */
  employeeSpeed: (l: number) => 0.9 * (1 + 0.08 * l),
  /** Price level of the agency. */
  tarifa: (l: number) => 1.05 ** l,
  /** VIP clients (Palermo). */
  vip: (l: number) => 1.1 ** l,
  /** New robot model (Galpón): robot pay multiplier. */
  robotModel: (l: number) => 2 ** l,
  /** Factory: extra dogs every robot carries. */
  robotCapacity: (l: number) => l,
  /** Clones that come with each dog: pay multiplier. */
  clones: (l: number) => 2 ** l,
  /** Rockets: robot pay multiplier. */
  rockets: (l: number) => 2 ** l,
  /** Combustible de yerba: pay of walks in space (the Moon, its bases, Mars). */
  spaceFuel: (l: number) => 1.5 ** l,
  /** Escotilla perruna: robot pay multiplier once bought. */
  hatch: (l: number) => (l > 0 ? 2 : 1),
  /** Propulsores: pioneer pay multiplier once bought. */
  boosters: (l: number) => (l > 0 ? 2 : 1),
} as const;

/**
 * Robots: from the Robots stage every walker is a robot (same recorded circuit,
 * new hires come out of the factory). A robot is faster, carries more dogs and
 * every walk it finishes pays more.
 */
export const ROBOTS = {
  /** A robot is faster and carries more dogs than a person. */
  speedMul: 1.6,
  extraCapacity: 4,
  /** A robot's walk pays this many times a person's (before models and rockets). */
  payMul: 10,
} as const;


/** Route recording and employees. */
export const AUTOMATION = {
  /** Hiring cost of employee n (0-based, over every area): floor(base * growth ** n). */
  hireBase: price('hire'),
  hireGrowth: nodeGrowth('hire'),
  /** Employees per area; the coordinador adds more. */
  slotsPerArea: 4,
  coordinadorSlots: 2,
  /** The bicycle with a dog trailer. */
  bikeCapacity: 4,
  bikeSpeed: 1.25,
  /** A door counts as "on the route" if it is this close to the recorded path. */
  routeReach: 26,
  /** Recording: keep a point every N pixels; a circuit needs at least this length. */
  recordSpacing: 8,
  minRouteLength: 160,
  /** The circuit is closed when you come back this close to where you started. */
  closeDistance: 20,
} as const;

export function hireCost(n: number): number {
  return Math.floor(AUTOMATION.hireBase * AUTOMATION.hireGrowth ** n);
}
