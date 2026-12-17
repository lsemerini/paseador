import type { AreaId } from './stages';

/** Transport unlocks with the origin's infrastructure. Alternative origins are OR.
 * Stage gates and additional economic requirements remain independent. */
const ORIGINS: Partial<Record<AreaId, readonly AreaId[]>> = {
  caballito: ['villa'], palermo: ['villa'], laboca: ['palermo'],
  recoleta: ['palermo'], belgrano: ['palermo'], microcentro: ['palermo', 'caballito'],
  puertomadero: ['microcentro'], tigre: ['microcentro'], nordelta: ['tigre'],
  argentina: ['microcentro'], uruguay: ['puertomadero'], chile: ['argentina'],
  paraguay: ['argentina'], bolivia: ['argentina'], brasil: ['uruguay'],
  peru: ['bolivia'], ecuador: ['peru'], colombia: ['ecuador'],
  venezuela: ['colombia'], guianas: ['brasil', 'venezuela'],
  luna: ['guianas'], marte: ['luna'],
};

export function originsFor(area: AreaId): readonly AreaId[] {
  return ORIGINS[area] ?? [];
}
