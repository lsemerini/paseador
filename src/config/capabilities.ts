/**
 * Capabilities (docs/core/07-proposal.md §4.2, §5): every place past Villa
 * del Parque has one thing only it has, and doing it with dogs on the leash
 * earns the place's capability, which the whole company keeps and a later
 * node asks for by name.
 *
 * A capability is earned at the place's **pioneer goal, in person**: `goal`
 * dog-points delivered by hand there (sim/local.ts). A dog is 1 point, 3 if it
 * did the local thing (the place's rule tagged it, or it was in your pack for
 * a rule that sets no tag: Colombia's ciclovía, a crater hop on the Moon, a
 * storm sat out at a dome door on Mars). In Chile each quiltro adopted is 3.
 * Its infrastructure (`infra:<area>`, the inauguration) is locked until then.
 *
 * In M2 a capability's money is still its place's `inaugMul` at the
 * inauguration: `lift`, `weight` and `share` are read from M3 on, `flat`
 * until its rule ships (M5). Names live in i18n (`cap.<id>`, `capKind.<kind>`).
 */
import type { CraterId } from './craters';
import type { RuleArea } from './local';

export type CapKind = 'key' | 'circuit' | 'ticket' | 'rate' | 'final';

export type CapId =
  | 'linea' | 'caniles' | 'postal' | 'premium' | 'festejos' | 'horaPico' | 'contratos' | 'lanchas' | 'inversores'
  | 'giras' | 'tratoHumano' | 'adopciones' | 'energia' | 'altura' | 'hubs' | 'linaje' | 'doble' | 'urbanismo'
  | 'pararrayos' | 'puertoEspacial' | 'paseoLunar' | 'colonia';

export interface CapDef {
  area: RuleArea;
  id: CapId;
  kind: CapKind;
  /** Dog-points to earn it: 80 (40 on the Moon and on Mars). A dog delivered by hand is 1, 3 if it did the local thing. */
  goal: number;
  /** Planned share of ground income when mature (from M3). */
  share?: number;
  /** key, ticket, rate: company-wide pay multiplier (from M3). */
  lift?: number;
  /** circuit: extra demand in every place, as a share of its standard demand (from M3). */
  weight?: number;
  /** true until its rule ships (M5). */
  flat: boolean;
}

const cap = (area: RuleArea, id: CapId, kind: CapKind, goal: number, more: Partial<CapDef> = {}): CapDef => ({
  area, id, kind, goal, share: 0.4, flat: true, ...more,
});

/** One row per place (§5 master table). Villa has none: no goal, no share, no ceiling. */
export const CAPS: Readonly<Record<RuleArea, CapDef>> = {
  caballito: cap('caballito', 'linea', 'key', 80, { lift: 1.2 }),
  // M5a: the eight of Buenos Aires have their rule (sim/caps/); their numbers are what the rule must average.
  palermo: cap('palermo', 'caniles', 'circuit', 80, { weight: 0.3, share: 0.45, flat: false }),
  laboca: cap('laboca', 'postal', 'key', 80, { lift: 1.25, flat: false }),
  recoleta: cap('recoleta', 'premium', 'circuit', 80, { weight: 0.4, flat: false }),
  belgrano: cap('belgrano', 'festejos', 'rate', 80, { lift: 1.15, flat: false }),
  microcentro: cap('microcentro', 'horaPico', 'key', 80, { lift: 1.3, flat: false }),
  puertomadero: cap('puertomadero', 'contratos', 'circuit', 80, { weight: 0.4, flat: false }),
  tigre: cap('tigre', 'lanchas', 'key', 80, { lift: 1.2, flat: false }),
  nordelta: cap('nordelta', 'inversores', 'key', 80, { flat: false }),
  argentina: cap('argentina', 'giras', 'circuit', 80, { weight: 0.3, share: 0.5 }),
  uruguay: cap('uruguay', 'tratoHumano', 'ticket', 80, { lift: 1.5 }),
  chile: cap('chile', 'adopciones', 'circuit', 80, { weight: 0.3 }),
  paraguay: cap('paraguay', 'energia', 'rate', 80, { lift: 1.5 }),
  bolivia: cap('bolivia', 'altura', 'key', 80, { lift: 1.2 }),
  brasil: cap('brasil', 'hubs', 'key', 80, { lift: 1.4, share: 0.5 }),
  peru: cap('peru', 'linaje', 'ticket', 80, { lift: 1.5 }),
  ecuador: cap('ecuador', 'doble', 'key', 80, { lift: 1.2 }),
  colombia: cap('colombia', 'urbanismo', 'rate', 80, { lift: 1.5 }),
  venezuela: cap('venezuela', 'pararrayos', 'circuit', 80, { weight: 0.4 }),
  guianas: cap('guianas', 'puertoEspacial', 'key', 80, { lift: 1.2 }),
  luna: cap('luna', 'paseoLunar', 'rate', 40, { lift: 2, share: 0.45 }),
  marte: cap('marte', 'colonia', 'final', 40, { share: 0.45 }),
};

/** A crater base's goal: it has two or three doors (Copérnico 2, Kepler 2, Tycho 3, Shackleton 3). */
export const CRATER_GOAL = 12;

/** Dog-points a place (or a crater base) needs for its capability. */
export function goalOf(area: RuleArea | CraterId): number {
  return area in CAPS ? CAPS[area as RuleArea].goal : CRATER_GOAL;
}

/** Points a dog delivered by hand is worth: 3 if it did the local thing. */
export const GOAL_POINTS = { plain: 1, local: 3, adoption: 3 } as const;
