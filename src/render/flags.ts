import type { AreaId } from '../config/stages';
import type { FlagId } from '../art/sprites/flags';
import { AREA_W } from '../world/areaGen';
import { AREA_ORIGIN, areaOfTile } from '../world/layout';
import type { PropDef } from '../world/types';

/** Countries whose id is their flag's. */
const OWN: readonly AreaId[] = ['argentina', 'uruguay', 'chile', 'brasil', 'peru', 'ecuador', 'colombia', 'venezuela', 'paraguay', 'bolivia'];

/**
 * Which flag a flagpole flies: its own `flag`, else the country it stands in
 * (Buenos Aires: Argentina; the Guianas: Guyana | Suriname | Guyane by section,
 * west to east; the Moon and Mars: the PASEADOR® flag).
 */
export function flagOf(p: Pick<PropDef, 'x' | 'y' | 'flag'>): FlagId {
  if (p.flag) return p.flag;
  const area = areaOfTile(Math.floor(p.x), Math.floor(p.y));
  if (!area) return 'argentina';
  if ((OWN as readonly string[]).includes(area)) return area as FlagId;
  if (area === 'guianas') return (['guyana', 'suriname', 'guyane'] as const)[Math.min(2, Math.max(0, Math.floor((p.x - AREA_ORIGIN.guianas.x) / AREA_W)))]!;
  if (area === 'luna' || area === 'marte') return 'paseador';
  return 'argentina';
}
