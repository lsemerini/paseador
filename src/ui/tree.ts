import { CAPS } from '../config/capabilities';
import type { CraterId } from '../config/craters';
import type { RuleArea } from '../config/local';
import { consumers } from '../config/progression';
import { hasString, t } from '../i18n/strings';
import type { AreaId } from '../config/stages';
import type { SimWorld } from '../sim/world';

/**
 * Names for the tree (docs/core/07-proposal.md §6, M2): a capability, its
 * kind, a gate's part, and any progression node a lock waits for, so every
 * lock can say what it needs ("Falta: LA LÍNEA (Caballito)").
 */

const name = (key: string, fallback: string): string => (hasString(key) ? t(key) : fallback);

/** The Serie A card's part id (the Robots gate, INVERSORES). */
export const SERIE_A = 'robots:serieA';

/** 'clones:pabellon' -> 'pabellon'. */
export const partKey = (part: string): string => part.slice(part.lastIndexOf(':') + 1);

export const partName = (part: string): string => name(`part.${partKey(part)}`, part);
export const partDesc = (part: string): string => name(`part.${partKey(part)}.desc`, '');
/** The part's icon (art/sprites/props.ts ICONS). */
export const partIcon = (part: string): string => `part_${partKey(part)}`;

const hasCap = (area: string): area is RuleArea => area in CAPS;

/** "LA LÍNEA" (a place's capability), or null for Villa and the crater bases. */
export function capName(area: string): string | null {
  return hasCap(area) ? t(`cap.${CAPS[area].id}`) : null;
}

/** "Llave", "Circuito"... */
export function capKind(area: string): string | null {
  return hasCap(area) ? t(`capKind.${CAPS[area].kind}`) : null;
}

export function capDesc(area: string): string | null {
  return hasCap(area) ? t(`cap.${CAPS[area].id}.desc`) : null;
}

/** What to do there by hand (the pioneer goal's local thing). */
export function capMove(area: string): string {
  if (hasCap(area)) return t(`cap.${CAPS[area].id}.move`);
  return t('tree.crater.move');
}

const areaName = (a: string): string => name(`area.${a}`, a);

/** A progression node as the player reads it: 'infra:caballito' -> "LA LÍNEA (Caballito)". */
export function nodeName(id: string): string {
  const [kind, rest = ''] = id.split(/:(.*)/s) as [string, string?];
  switch (kind) {
    case 'infra': {
      const cap = capName(rest);
      return cap ? `${cap} (${areaName(rest)})` : areaName(rest);
    }
    case 'part':
      return partName(rest);
    case 'stage':
      return name(`stage.${rest}`, rest);
    case 'city':
      return areaName(rest);
    case 'up':
      return name(`up.${rest}`, rest);
    case 'dev':
      // El celu keeps celu.title; the later steps are dev.<id> ("La Guía").
      return hasString(`dev.${rest}`) ? name(`dev.${rest}`, rest) : name(`${rest}.title`, rest);
    case 'unit':
      return name(`unit.${rest}`, rest);
    case 'hire':
      return t('auto.title');
    default:
      return id;
  }
}

/**
 * What the player has to do next for a requirement, so a lock never dead-ends:
 * 'infra:caballito' reads "abrir Caballito en el mapa", then "pasear en
 * Caballito 12/80", then "inaugurar Caballito". Anything else: its name.
 */
export function stepName(sim: SimWorld, id: string): string {
  // The Serie A card (M4): signed once five inaugurated places are Cubiertos; say how many are.
  if (id === `part:${SERIE_A}` && !sim.nodeDone(id)) {
    if (sim.canBuyPart(SERIE_A) === 'ok') return t('compu.serieASign');
    const { have, need } = sim.serieA();
    return t('tree.serieA', { n: have, m: need });
  }
  if (!id.startsWith('infra:') || sim.nodeDone(id)) return nodeName(id);
  const area = id.slice('infra:'.length) as AreaId;
  const place = areaName(area);
  if (!sim.areaOpen(area)) return t('tree.step.open', { place });
  if (area !== 'villa' && !sim.local.goalDone(area)) {
    const g = sim.local.goalProgress(area as Exclude<AreaId, 'villa'>);
    return t('tree.step.goal', { place, n: g.points, m: g.need });
  }
  return t('tree.step.inaug', { place });
}

/** "Lo pide": who asks for a place's capability. */
export function askedBy(area: string): string[] {
  return consumers(area).map(nodeName);
}

/** Pioneer goal of a place or crater base: points, need, done. */
export function goalOf(sim: SimWorld, area: RuleArea | CraterId): { points: number; need: number; done: boolean } {
  const { points, need } = sim.local.goalProgress(area);
  return { points, need, done: sim.local.goalDone(area) };
}
