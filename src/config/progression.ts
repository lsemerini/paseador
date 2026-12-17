/**
 * The progression tree and the pace of the whole run, in one place.
 *
 * 1. CURVE: the target income ($/min) over the run. One row per era: the
 *    income when the era opens and how many orders of magnitude it climbs per
 *    hour inside it (log-linear). A row that starts above where the previous
 *    one ended is a visible step: the new layer. An era can have extra rows
 *    (`step`): a jump inside it, from one purchase that multiplies income
 *    (an infrastructure that inaugurates a city, say).
 * 2. NODES: every purchase that shapes progression (stage gates, upgrades,
 *    hires, cities, air units, local infrastructure), with the nodes
 *    it needs first (`requires`: the tree), the minute it is planned for, and
 *    `wait`: how many minutes of target income at that moment it costs.
 * 3. Prices are derived: cost = targetIncome(minute) x wait, rounded to a
 *    "nice" number (1, 1.5, 2, 2.5, 3, 4, 5, 6, 8 x 10^k). `cost` overrides it
 *    where a price is hand-set on purpose (the first minutes of play).
 *
 * stages.ts, upgrades.ts and cities.ts read their prices from here, so
 * editing the curve rebalances everything. `bun run pace` plays the bot
 * through the run and draws planned vs actual in pace/index.html (see
 * ECONOMY.md, "How to rebalance").
 *
 * This module imports no values from the other configs (they import it), only types.
 */
import type { AreaId, StageId } from './stages';
import { originsFor } from './network';

// --- 1. the target income curve ------------------------------------------------

export interface CurveRow {
  era: StageId;
  /** Minute the era opens (its gate is planned for this minute). */
  start: number;
  /** Target $/min right after the era opens. */
  income: number;
  /** Orders of magnitude of income gained per hour inside the era. */
  oomPerHour: number;
  /** A jump inside the era (not its opening), caused by this node. */
  step?: string;
}

/** Eras in order. The first five are the tuned map stages (ECONOMY.md); keep them close. */
export const CURVE: readonly CurveRow[] = [
  { era: 'paseador', start: 0, income: 60, oomPerHour: 4.8 },
  { era: 'cuadra', start: 10, income: 400, oomPerHour: 4.4 },
  { era: 'empleados', start: 25, income: 5200, oomPerHour: 3.05 },
  { era: 'palermo', start: 45, income: 5.5e4, oomPerHour: 3.4 },
  // M3 (the economy flip, docs/core/07-proposal.md §8.1): Buenos Aires is an
  // expansion act, new barrios at 40% of ground income carry the climb.
  { era: 'agencia', start: 75, income: 2.76e6, oomPerHour: 1.8 },
  { era: 'nordelta', start: 120, income: 6.2e7, oomPerHour: 1.6 },
  { era: 'robots', start: 160, income: 7e9, oomPerHour: 3.5 },
  // Staffed circuits carry the middle act. Air delivers a bounded share of
  // their work, so the old prices funded by unlimited drones no longer apply.
  { era: 'globos', start: 220, income: 2.25e13, oomPerHour: 1.45 },
  { era: 'drones', start: 255, income: 2.8e14, oomPerHour: 2.4 },
  { era: 'franquicia', start: 300, income: 2e16, oomPerHour: 1.52 },
  // Both clone and rocket levels double fares. Price the Moon for their
  // combined output, before the dome, so its bases remain separate decisions.
  { era: 'clones', start: 355, income: 1.1e18, oomPerHour: 1.9 },
  { era: 'espacio', start: 410, income: 6.4e19, oomPerHour: 4.22 },
  { era: 'espacio', start: 450, income: 4.4e22, oomPerHour: 5.3, step: 'infra:marte' },
];

/** The minute the run is planned to end (the trip to Mars). */
export const RUN_END = 480;

/** Minutes without a purchase that count as a wall in the pace report. */
export const WALL_MINUTES = 5;

/** The row that opens each era, in order (CURVE without the steps). */
export const ERA_ROWS: readonly CurveRow[] = CURVE.filter((r) => !r.step);

/** The curve row in force at a minute (the last one that started). */
export function curveRow(minute: number): CurveRow {
  let row = CURVE[0]!;
  for (const r of CURVE) if (r.start <= minute) row = r;
  return row;
}

/**
 * Target income ($/min) at a minute. `before`: just before the minute (the
 * income you save a purchase with; matters at an era's step).
 */
export function targetIncome(minute: number, before = false): number {
  let row = CURVE[0]!;
  for (const r of CURVE) if (before ? r.start < minute : r.start <= minute) row = r;
  return row.income * 10 ** ((row.oomPerHour * (minute - row.start)) / 60);
}

/** Minute an era opens. */
export function eraStart(era: StageId): number {
  return ERA_ROWS.find((r) => r.era === era)!.start;
}

const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** The nearest "nice" price (1, 1.5, 2, 2.5, 3, 4, 5, 6, 8 x 10^k), by ratio. */
export function nice(x: number): number {
  if (!(x > 0)) return 0;
  const k = Math.floor(Math.log10(x));
  const m = x / 10 ** k;
  let best = 1;
  for (const s of NICE_STEPS) if (Math.abs(Math.log(m / s)) < Math.abs(Math.log(m / best))) best = s;
  const v = best * 10 ** k;
  return v >= 10 && v < 1e15 ? Math.round(v) : Number(v.toPrecision(2));
}

// --- 2. the nodes --------------------------------------------------------------

export type NodeKind = 'stage' | 'level' | 'service' | 'hire' | 'city' | 'unit' | 'infra' | 'device' | 'part';

export interface NodeDef {
  /** 'stage:cuadra', 'up:correas', 'hire', 'city:lima', 'unit:globo', 'infra:...' (city/infra: also the crater bases), 'dev:celu', 'part:clones:pabellon'. */
  id: string;
  kind: NodeKind;
  era: StageId;
  /** Nodes that must come first: the edges of the tree. */
  requires: string[];
  /** A single operating line suffices, alongside all mandatory requirements. */
  requiresAny?: string[];
  /** Planned minute of the (first) purchase. */
  minute: number;
  /** Price in minutes of target income at `minute` (level nodes: of the first level). */
  wait: number;
  /** Level nodes: price x growth per level bought. */
  growth?: number;
  /** Hand-set price instead of the derived one. */
  cost?: number;
  /** false: priced elsewhere (the air units, config/empire.ts); only planned here. */
  priced?: boolean;
}

/**
 * An era's gate. `requires`: the places (their inauguration, `infra:<area>`,
 * locked until the place's pioneer goal: config/capabilities.ts) and parts it
 * asks for. A route unlocks a destination. Its era may still require
 * infrastructure from several branches before the next gate.
 */
const gate = (era: StageId, prev: StageId, wait: number, requires: string[] = []): NodeDef => ({
  id: `stage:${era}`, kind: 'stage', era, requires: [`stage:${prev}`, ...requires], minute: eraStart(era), wait,
});
/** A part of the next era's gate (M2): bought once, from the desk, after its place is inaugurated. */
const part = (id: string, era: StageId, minute: number, wait: number, requires: string[]): NodeDef => ({
  id: `part:${id}`, kind: 'part', era, requires: [`stage:${era}`, ...requires], minute, wait,
});
const lv = (id: string, era: StageId, minute: number, wait: number, growth: number, requires: string[] = [], cost?: number): NodeDef => ({
  id: `up:${id}`, kind: 'level', era, requires: [`stage:${era}`, ...requires], minute, wait, growth, cost,
});
const svc = (id: string, era: StageId, minute: number, wait: number, requires: string[] = []): NodeDef => ({
  id: `up:${id}`, kind: 'service', era, requires: [`stage:${era}`, ...requires], minute, wait,
});
const city = (id: string, era: StageId, minute: number, wait: number, requires: string[] = []): NodeDef => ({
  id: `city:${id}`, kind: 'city', era, requires: [`stage:${era}`, ...requires], minute, wait,
});
const unit = (id: string, era: StageId, minute: number, requires: string[] = []): NodeDef => ({
  id: `unit:${id}`, kind: 'unit', era, requires: [`stage:${era}`, ...requires], minute, wait: 0, priced: false,
});

const infra = (area: string, era: StageId, minute: number, wait: number, requires: string[]): NodeDef => ({
  id: `infra:${area}`, kind: 'infra', era, requires: [`stage:${era}`, ...requires], minute, wait,
});

/**
 * The places in planning order. `city:<area>`
 * opens a place (a barrio's first local, a country's franchise), `infra:<area>`
 * is its infrastructure (config/local.ts), which inaugurates it and lets the
 * connecting lines open. Rows: area, era, minute it opens, wait, infra minute, infra
 * wait, and optional extra `requires` of its `city:` node (Uruguay: LANCHAS).
 * Palermo opens with its gate, the Moon with Espacio, Mars with the rocket.
 */
const PLACES: readonly (readonly [string, StageId, number, number, number, number, string[]?])[] = [
  ['caballito', 'empleados', 35, 2, 40, 1.5],
  // infra:palermo 4 → 3: its wait paid La Guía (M4, docs/core/07-proposal.md §4.4).
  ['palermo', 'palermo', 45, 0, 55, 3],
  ['laboca', 'palermo', 62, 2, 70, 3.5],
  ['recoleta', 'agencia', 80, 2, 88, 3.5],
  ['belgrano', 'agencia', 95, 2, 103, 3.5],
  ['microcentro', 'agencia', 110, 2, 116, 3.5],
  ['puertomadero', 'nordelta', 125, 3, 132, 5.5],
  ['tigre', 'nordelta', 140, 3, 146, 5.5],
  ['nordelta', 'nordelta', 150, 3, 155, 5.5],
  ['argentina', 'robots', 165, 3, 175, 5.5],
  ['uruguay', 'robots', 185, 3, 195, 6, ['infra:tigre']],
  ['chile', 'robots', 205, 4, 212, 6],
  ['paraguay', 'globos', 225, 3.5, 232, 6],
  ['bolivia', 'globos', 240, 4, 247, 6],
  ['brasil', 'drones', 260, 3, 270, 5],
  ['peru', 'franquicia', 305, 4, 312, 4],
  ['ecuador', 'franquicia', 320, 4, 330, 4],
  ['colombia', 'franquicia', 340, 2.5, 347, 3.5],
  ['venezuela', 'clones', 360, 2, 368, 3.5],
  ['guianas', 'clones', 380, 2, 390, 3.5],
];

const PLACE_NODES: NodeDef[] = PLACES.flatMap(([area, era, minute, wait, infraMinute, infraWait, extra = []]) => {
  const lines = originsFor(area as AreaId).filter(a => a !== 'villa').map(a => `infra:${a}`);
  const purchase = city(area, era, minute, wait, [...(lines.length === 1 ? lines : []), ...extra]);
  if (lines.length > 1) purchase.requiresAny = lines;
  const opens = area === 'palermo' ? [] : [purchase];
  return [...opens, infra(area, era, infraMinute, infraWait, area === 'palermo' ? [] : [`city:${area}`])];
});

/** Space: the Moon opens with Espacio, Mars once you have a rocket. */
const SPACE_INFRA: NodeDef[] = [
  infra('luna', 'espacio', 416, 1, []),
  infra('marte', 'espacio', 450, 5, ['infra:luna', 'up:cohete']),
];

/**
 * Bases lunares (config/craters.ts): crater bases on the Moon, one at a time
 * after its infrastructure, each with its own pioneer walks and infrastructure.
 * Rows: crater, minute it is founded, wait, infra minute, infra wait.
 */
const CRATER_PLACES: readonly [string, number, number, number, number][] = [
  ['copernico', 423, 1.5, 428, 2.5],
  ['kepler', 432, 1.5, 437, 2.5],
  ['tycho', 441, 1.5, 446, 2.5],
  ['shackleton', 455, 1.5, 460, 2.5],
];
const CRATER_NODES: NodeDef[] = CRATER_PLACES.flatMap(([id, minute, wait, infraMinute, infraWait], i) => [
  city(id, 'espacio', minute, wait, [i > 0 ? `infra:${CRATER_PLACES[i - 1]![0]}` : 'infra:luna']),
  infra(id, 'espacio', infraMinute, infraWait, [`city:${id}`]),
]);

/**
 * Firulaisear un país (Clones): one per inaugurated country, cheap for the
 * old ones (their walks are a sliver of income), dear for the newest.
 * Rows: country, minute, wait.
 */
const FIRU: readonly [string, number, number][] = [
  ['argentina', 361, 0.25],
  ['uruguay', 363, 0.25],
  ['chile', 367, 0.3],
  ['paraguay', 369, 0.2],
  ['bolivia', 374, 0.3],
  ['brasil', 377, 1],
  ['peru', 381, 0.6],
  ['ecuador', 388, 0.4],
  ['colombia', 392, 0.5],
  ['venezuela', 400, 0.5],
  ['guianas', 406, 0.5],
];
const FIRU_NODES: NodeDef[] = FIRU.map(([c, minute, wait]) => svc(`firu${c[0]!.toUpperCase()}${c.slice(1)}`, 'clones', minute, wait, [`infra:${c}`]));

export const NODES: readonly NodeDef[] = [
  // Paseador: hand-set prices, the opening is tuned by feel (ECONOMY.md).
  { id: 'stage:paseador', kind: 'stage', era: 'paseador', requires: [], minute: 0, wait: 0, cost: 0 },
  lv('zapatillas', 'paseador', 0.5, 0, 1.75, [], 10),
  lv('propinas', 'paseador', 0.7, 0, 1.78, [], 10),
  lv('correas', 'paseador', 0.8, 0, 1.7, [], 20),
  lv('silbato', 'paseador', 1.5, 0, 1.8, [], 25),
  lv('premios', 'paseador', 2, 0, 1.9, [], 30),

  // La cuadra.
  gate('cuadra', 'paseador', 4),
  lv('volantes', 'cuadra', 11, 1.05, 2),
  lv('reputacion', 'cuadra', 12, 1.05, 6),
  svc('paseoLargo', 'cuadra', 13, 1.5),

  // Empleados.
  gate('empleados', 'cuadra', 4),
  { id: 'hire', kind: 'hire', era: 'empleados', requires: ['stage:empleados'], minute: 27, wait: 1.4, growth: 1.75 },
  lv('capacitacion', 'empleados', 30, 1.1, 1.8, ['hire']),
  lv('mochila', 'empleados', 31, 1.2, 1.8, ['hire']),
  svc('bano', 'empleados', 32, 1.05),
  svc('adiestramiento', 'empleados', 38, 1.7),

  // El celu (config/devices.ts): hire onto a standard circuit from anywhere once
  // LA LÍNEA (Caballito) is earned. Its wait came out of the Palermo gate (3 → 2).
  { id: 'dev:celu', kind: 'device', era: 'empleados', requires: ['stage:empleados', 'infra:caballito'], minute: 41, wait: 1.2 },

  // Palermo.
  gate('palermo', 'empleados', 2, ['infra:caballito']),
  lv('vip', 'palermo', 48, 2.1, 1.6),
  // La Guía (M4): the map as the tree, the plano of a place, rutas de autor. Needs CANILES (Palermo inaugurated).
  { id: 'dev:guia', kind: 'device', era: 'palermo', requires: ['stage:palermo', 'dev:celu', 'infra:palermo'], minute: 58, wait: 1 },

  // Agencia. Its gate wait 5 → 3: the rest paid La compu (M4).
  gate('agencia', 'palermo', 3, ['infra:laboca']),
  lv('tarifa', 'agencia', 76, 0.6, 1.2),
  // La compu (M4): the planilla, bulk hires, pedidos, el ahorro.
  { id: 'dev:compu', kind: 'device', era: 'agencia', requires: ['stage:agencia', 'dev:guia'], minute: 78, wait: 2.5 },
  svc('coordinador', 'agencia', 85, 3.5, ['hire']),
  svc('peluqueria', 'agencia', 90, 3.5),
  svc('bicicleta', 'agencia', 95, 3.4, ['hire']),
  // Guardería 4 → 2.5 and the Nordelta gate 4 → 2.5: their waits paid La oficina (M4).
  svc('guarderia', 'agencia', 105, 2.5, ['infra:palermo']),

  // Nordelta: the business goes irrational.
  gate('nordelta', 'agencia', 2.5, ['infra:microcentro', 'infra:recoleta', 'infra:belgrano']),
  // La oficina (M4): oportunidades with two answers (especialidades and the fiesta calendar come with M5a).
  { id: 'dev:oficina', kind: 'device', era: 'nordelta', requires: ['stage:nordelta', 'dev:compu'], minute: 128, wait: 2 },
  // The Serie A card (INVERSORES, Nordelta): a part with no price, signed on the Robots gate's card once
  // five inaugurated places are Cubiertos (sim/world.ts canBuyPart).
  { ...part('robots:serieA', 'nordelta', 158, 0, ['infra:nordelta', 'infra:puertomadero']), priced: false },

  // Robots: every walker becomes a robot (Modelo nuevo x2 their pay); the world map opens.
  gate('robots', 'nordelta', 3, ['infra:nordelta', 'infra:puertomadero', 'part:robots:serieA']),
  lv('galpon', 'robots', 163, 2.7, 6.8, ['hire']),
  lv('fabrica', 'robots', 165, 1, 4, ['hire']),

  // Globos (the air layer is priced in config/empire.ts).
  gate('globos', 'robots', 6, ['infra:argentina', 'infra:chile', 'infra:uruguay', 'infra:belgrano', 'infra:laboca']),
  unit('globo', 'globos', 221),
  unit('taller', 'globos', 225, ['unit:globo']),

  // Drones.
  gate('drones', 'globos', 5, ['infra:bolivia', 'infra:paraguay']),
  unit('drone', 'drones', 256),
  unit('hangar', 'drones', 260, ['unit:drone']),

  // Franquicia. Its last stretch builds the Clones gate's two parts: the Pabellón
  // (LINAJE, Perú: registered breeds) and the Incubadora (EL DOBLE, Ecuador).
  gate('franquicia', 'drones', 4, ['infra:brasil', 'infra:uruguay']),
  part('clones:pabellon', 'franquicia', 349, 2, ['infra:peru']),
  part('clones:incubadora', 'franquicia', 352, 2, ['infra:ecuador']),

  // Clones: its gate wait 6 is split in three payments of 2 (the two parts and the gate).
  gate('clones', 'franquicia', 2, ['part:clones:pabellon', 'part:clones:incubadora', 'infra:colombia']),
  lv('clonacion', 'clones', 357, 0.5, 6.45),
  // Clonar razas: a cloning line per breed group.
  svc('clonMestizo', 'clones', 359, 0.8, ['infra:chile']),
  svc('clonPalermo', 'clones', 365, 0.5, ['infra:peru']),
  svc('clonGrandes', 'clones', 371, 0.5, ['infra:peru']),
  svc('clonCriollos', 'clones', 384, 1.2, ['infra:peru']),
  svc('clonBarrio', 'clones', 396, 1.2, ['infra:peru']),
  // The Espacio gate's parts: the Rampa at Kourou (PUERTO ESPACIAL, the Guayanas) and the Tanque (PARARRAYOS, Venezuela).
  part('espacio:rampa', 'clones', 398, 2, ['infra:guianas']),
  part('espacio:tanque', 'clones', 404, 2, ['infra:venezuela']),
  ...FIRU_NODES,

  // Espacio: rockets and their parts, the Moon and its crater bases, and the trip to Mars that ends the run.
  gate('espacio', 'clones', 2, ['part:espacio:rampa', 'part:espacio:tanque']),
  lv('cohete', 'espacio', 412, 1, 9.3),
  lv('combustible', 'espacio', 416, 1.5, 8),
  svc('escotilla', 'espacio', 425, 2, ['up:cohete']),
  svc('propulsores', 'espacio', 434, 2, ['up:cohete']),
  lv('domo', 'espacio', 452, 0.5, 1.35, ['infra:marte']),
  // Founding the colony needs COLONIA: Mars inaugurated after its pioneer goal.
  // Also check the Moon directly for saves that bought a dome before the prerequisite was enforced.
  svc('marte', 'espacio', 475, 5, ['up:cohete', 'infra:luna', 'infra:marte', 'up:domo']),

  ...PLACE_NODES,
  ...SPACE_INFRA,
  ...CRATER_NODES,
];

// --- 3. derived prices -----------------------------------------------------------

const byId = new Map(NODES.map((n) => [n.id, n]));

export function node(id: string): NodeDef {
  const n = byId.get(id);
  if (!n) throw new Error(`progression: no node ${id}`);
  return n;
}

/** The derived price before rounding (what the curve asks for). */
export function rawPrice(n: NodeDef): number {
  return targetIncome(n.minute, true) * n.wait;
}

/** Price of a node (its first level): the override, else the curve's, rounded nice. */
export function price(id: string): number {
  const n = node(id);
  if (n.cost !== undefined) return n.cost;
  return nice(rawPrice(n));
}

/** Level growth of a node (1 for one-off purchases). */
export function growth(id: string): number {
  return node(id).growth ?? 1;
}

/** The parts of the gates (`part:<id>` nodes), as Business.parts stores them: 'clones:pabellon'... */
export const PART_IDS: readonly string[] = NODES.filter((n) => n.kind === 'part').map((n) => n.id.slice('part:'.length));

/** Ids of the nodes whose `requires` names `infra:<area>`: who asks for a place's capability (the card's "lo pide"). */
export function consumers(area: string): string[] {
  const id = `infra:${area}`;
  return NODES.filter((n) => n.requires.includes(id) || n.requiresAny?.includes(id)).map((n) => n.id);
}
