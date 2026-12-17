/**
 * Local rules: every place past Villa del Parque has a problem that hampers
 * automation there, a thing you do by hand that pays well, and one piece of
 * infrastructure that fixes it (and "inaugurates" the place).
 *
 *   1. You arrive. Employees / robots working there earn only `preInfraAutoMul`.
 *   2. You walk there by hand, as a pioneer: a full pack walked there pays
 *      `pioneerSeconds` of what the place still lacks (its ceiling × (1 −
 *      atendida); docs/core/07-proposal.md §4.1 "Hands", sim/local.ts handWorth),
 *      never less than its normal pay; double for a dog that did the local thing.
 *   3. Its pioneer goal earns its capability (config/capabilities.ts), which
 *      lifts the whole company; then you buy the place's infrastructure (INFRA below).
 *   4. Automation there works fully and the problem becomes a bonus for robots
 *      (`autoBonus`). The place's ceiling is frozen in dollars that day.
 *
 * The behaviour lives in sim/local.ts; every number lives here.
 */
import { node, price } from './progression';
import { AREA_IDS, DISTRICTS, type AreaId } from './stages';

/** Places with a local rule (all but Villa del Parque). */
export type RuleArea = Exclude<AreaId, 'villa'>;

/** In map order (config/stages.ts AREA_IDS). */
export const RULE_AREAS: readonly RuleArea[] = AREA_IDS.filter((a): a is RuleArea => a !== 'villa');

export const hasRule = (a: AreaId): a is RuleArea => a !== 'villa';

/**
 * What you do by hand in each place (sim/local.ts implements them). The six
 * old cities' rules live on in their country; Brasil keeps both of its
 * cities' (the towers in San Pablo, the beach in Río, now on every Brazilian
 * beach) plus Salvador's elevator, Perú has Lima's glide and beach and the
 * Plazas de Armas.
 */
export type RuleKind =
  | 'canil' | 'loop' | 'mate' | 'quiltros' | 'tower' | 'beach' | 'glide' | 'ciclovia' | 'hop' | 'storm'
  | 'tram' | 'cemetery' | 'dragon' | 'avenue' | 'tango' | 'bridge' | 'island'
  | 'tour' | 'terere' | 'cable' | 'mirador' | 'avila' | 'ferry' | 'plaza' | 'elevator';

export const RULES: Readonly<Record<RuleArea, readonly RuleKind[]>> = {
  palermo: ['canil'],
  belgrano: ['dragon'],
  caballito: ['tram'],
  recoleta: ['cemetery'],
  microcentro: ['avenue'],
  laboca: ['tango'],
  puertomadero: ['bridge'],
  tigre: ['island'],
  nordelta: ['loop'],
  argentina: ['tour'],
  uruguay: ['mate'],
  brasil: ['tower', 'beach', 'elevator'],
  chile: ['quiltros'],
  paraguay: ['terere'],
  bolivia: ['cable'],
  peru: ['glide', 'beach', 'plaza'],
  ecuador: ['mirador'],
  colombia: ['ciclovia', 'mirador'],
  venezuela: ['avila'],
  guianas: ['ferry'],
  luna: ['hop'],
  marte: ['storm'],
};

export const hasRuleKind = (a: AreaId, k: RuleKind): boolean => hasRule(a) && RULES[a].includes(k);

export interface InfraDef {
  area: RuleArea;
  /** i18n key of the infrastructure's name (`infra.<area>`). */
  key: `infra.${RuleArea}`;
  /** Stage at which the place can first be reached (its district's). */
  stage: number;
  /** Minute of play the plan expects it to be bought (its `infra:<area>` node in config/progression.ts). */
  plannedMinute: number;
  /** After the infrastructure: automated walks there pay this much more (the problem turned bonus). */
  autoBonus: number;
  /** A dog that did the local thing (canil, lake loop, mate, beach...) pays this much more. */
  ruleMul: number;
  /** ...and an automated walk that did it (robots after the infrastructure; Argentina, Paraguay, Bolivia: x1.25). */
  autoRuleMul: number;
}

const def = (area: RuleArea, autoBonus: number, ruleMul: number, autoRuleMul = ruleMul): InfraDef => ({
  area, key: `infra.${area}`, stage: DISTRICTS[area].stage, plannedMinute: node(`infra:${area}`).minute, autoBonus, ruleMul, autoRuleMul,
});

/**
 * One row per place. When and for how much is planned in config/progression.ts
 * (`infra:<area>`). Since M3 an inauguration multiplies nothing globally: the
 * company-wide lift is the place's capability (config/capabilities.ts `lift`),
 * earned at its pioneer goal, and its old ×inaugMul is folded into its own pay
 * (config/stages.ts DISTRICTS[*].payMul; docs/core/07-proposal.md M3, "the fold").
 */
export const INFRA: Readonly<Record<RuleArea, InfraDef>> = {
  // Buenos Aires, in the order they open. Before robots, "automation" means employees.
  // The abono: employees ride the tram. x1.5 before M3; with flat robot prices it made Caballito most of
  // the money at minute 46 (ECONOMY.md, M3), so it is a token x1.1 now and the tram is mostly the hand bonus.
  caballito: def('caballito', 1.1, 2),
  palermo: def('palermo', 1, 2),
  laboca: def('laboca', 1, 2),
  recoleta: def('recoleta', 1, 2),
  belgrano: def('belgrano', 1, 2),
  microcentro: def('microcentro', 1, 2),
  puertomadero: def('puertomadero', 1, 2),
  tigre: def('tigre', 1, 2),
  nordelta: def('nordelta', 1, 2),
  // Sudamérica: the old cities' rules on their countries.
  argentina: def('argentina', 1, 2, 1.25),
  uruguay: def('uruguay', 1.5, 2),
  chile: def('chile', 1, 1.5),
  paraguay: def('paraguay', 1, 2, 1.25),
  bolivia: def('bolivia', 1, 2, 1.25),
  brasil: def('brasil', 1.25, 3),
  peru: def('peru', 1.5, 2.5),
  ecuador: def('ecuador', 1, 2),
  colombia: def('colombia', 1, 1.5),
  venezuela: def('venezuela', 1, 2),
  guianas: def('guianas', 1, 2),
  luna: def('luna', 1.5, 1),
  marte: def('marte', 1.25, 1),
};

/** Price of a place's infrastructure: its `infra:<area>` node in config/progression.ts. */
export function infraCost(area: RuleArea): number {
  return price(`infra:${area}`);
}

/** Tunables of the rules themselves. */
export const LOCAL = {
  /** Employees and robots in a place without its infrastructure earn this fraction. Never zero. */
  preInfraAutoMul: 0.1,
  /**
   * Hands (docs/core/07-proposal.md §4.1, M3): a full pack walked by hand in a
   * place pays this many seconds of what the place still lacks,
   * `placeCeiling × (1 − atendida)` (each dog its share: / the leashes you
   * carry), never less than the walk's normal pay, double for a dog that did
   * the local thing. While you open a place its ceiling is its planned share of
   * what the ground earns elsewhere; at the inauguration it is frozen in
   * dollars, so an old place is never worth more by hand than on its day
   * (sim/local.ts handWorth). Replaced the old 15 s of automatic income, which
   * made hands half the income for six hours (ECONOMY.md, M1).
   */
  pioneerSeconds: 6,

  /** Palermo: the canil inside each park (tiles, centred in the park). */
  canil: { w: 7, h: 3 },
  /** Nordelta: how close (px) you must pass by each lakeside checkpoint. */
  loopRadius: 40,
  /** Uruguay: seconds standing at the door to share a mate before the dog comes out. */
  mateTime: 1.2,
  /** Chile: px at which a quiltro starts following you; seconds before it is back napping. */
  quiltroJoin: 22,
  quiltroBack: 75,
  /** ...and the door it is adopted at must be at least this far (px) from where it napped. */
  quiltroHome: 160,
  /** Brasil (Río): px a dog must walk on the sand to count as a beach walk (also Lima's beach). */
  beachDistance: 60,
  /** Robots on sand before the tracks, on the ciclovía after the chargers... */
  robotSandSpeed: 0.45,
  /** Colombia (Bogotá): the ciclovía speeds you up, and every px there counts double for the walk. */
  cicloviaSpeed: 1.6,
  cicloviaWalk: 2,
  /** Perú (Lima) / Luna: seconds pushing against the cliff / a crater before you glide / hop. */
  leapPush: 0.2,
  /** Luna: farthest hop over a crater, tiles. */
  hopTiles: 10,
  /** Marte: storm cycle (s): calm, warning, storm. Grace (s) to get to a dome door once it hits. */
  storm: { calm: 70, warn: 8, storm: 18, grace: 3, shelter: 30 },

  // --- the new places (px are world px; tiles are 16 px) ---
  /** Seconds standing still on a spot (tereré, La Biela, a pier, a station) before it counts. */
  stopTime: { terere: 1.2, biela: 3, pier: 0.5, station: 0.5 },
  /** px from a spot's centre that count as "at" it. */
  spotRadius: 20,
  /** Caballito: a tram leaves the depot every `period` s, stops `stop` s at each parada, at `speed` x walking pace. */
  tram: { period: 45, stop: 4, speed: 2.5 },
  /** Recoleta: a cat within `radius` px makes the dogs pull (your speed x`slow` for `time` s; each cat waits `cool` s). La Biela's tip. */
  cat: { radius: 24, slow: 0.5, time: 2, cool: 4 },
  bielaTip: 1.1,
  /** Belgrano: the dragon goes up and down Arribeños in `period` s; dogs within `radius` px are blessed. */
  dragon: { period: 40, radius: 24 },
  /** Microcentro: standing still this long on the 9 de Julio breaks the green wave (a short wait on the island is fine). */
  waveStill: 1.2,
  /** La Boca: a dog within `radius` px of a tango couple stops to watch for `time` s (once per `cool` s). Caminito px to count as walked through. */
  tango: { radius: 22, time: 2.5, cool: 6, walk: 12 * 16 },
  /**
   * Puerto Madero: the Puente de la Mujer's cycle (s): closed, a warning (lights
   * and bell), turning open, open while a boat goes through, turning back. Anyone
   * still on the deck when the warning ends slides back to their side in `slide` s.
   */
  bridge: { closed: 9, warn: 3, turn: 1.6, open: 6, slide: 0.35 },
  /** Bolivia / Venezuela / Tigre: seconds a ride takes (the cabin to the Ávila: there and back). */
  rideTime: { cable: 2.5, avila: 4, lancha: 1.6, elevator: 1 },
  /** Bolivia: robots on the zigzag before the pass. Ecuador / Venezuela: walking there counts double. */
  zigzagRobotSpeed: 0.5,
  stairsWalk: 2,
  /** Perú's Plazas de Armas, Colombia's Comuna 13 mirador: a smaller bonus on top. */
  plazaMul: 1.5,
  comunaMul: 1.5,
} as const;
