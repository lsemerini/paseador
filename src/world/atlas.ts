import { AREA_IDS, BARRIO_IDS, type AreaId, type BarrioId } from '../config/stages';

/**
 * The atlas: which WORLD each area belongs to, which ZONE (a set of areas you
 * can walk between: the CABA barrios are one zone, every other place is a
 * zone of its own), and the vehicle that takes you there.
 *
 *   World        Areas                                          Zone
 *   buenosaires  villa palermo belgrano caballito recoleta       'caba' (contiguous: walk across)
 *   (Argentina)  microcentro laboca puertomadero
 *                tigre (tren), nordelta (remís)                  their own
 *                argentina: the interior (avión)                 its own
 *   sudamerica   one area per foreign country (avión)            their own
 *   espacio      luna, marte (cohete)                            their own
 *
 * Pure data: no generators, no layout (world/layout.ts places the zones).
 */

export type WorldId = 'buenosaires' | 'sudamerica' | 'espacio';
export const WORLD_IDS: readonly WorldId[] = ['buenosaires', 'sudamerica', 'espacio'];

/** How you get somewhere. Walking needs no menu: you just cross the avenue. */
export type Vehicle = 'colectivo' | 'tren' | 'remis' | 'plane' | 'rocket';

export type ZoneId = 'caba' | Exclude<AreaId, BarrioId>;

export interface AreaInfo {
  world: WorldId;
  zone: ZoneId;
  /** What takes you there from another zone (inside CABA: the colectivo, or your feet). */
  vehicle: Vehicle;
}

const info = (a: AreaId): AreaInfo => {
  if ((BARRIO_IDS as readonly string[]).includes(a)) return { world: 'buenosaires', zone: 'caba', vehicle: 'colectivo' };
  const zone = a as ZoneId;
  if (a === 'tigre') return { world: 'buenosaires', zone, vehicle: 'tren' };
  if (a === 'nordelta') return { world: 'buenosaires', zone, vehicle: 'remis' };
  // The interior is home too: on the map it hangs off Buenos Aires, not off the continent.
  if (a === 'argentina') return { world: 'buenosaires', zone, vehicle: 'plane' };
  if (a === 'luna' || a === 'marte') return { world: 'espacio', zone, vehicle: 'rocket' };
  return { world: 'sudamerica', zone, vehicle: 'plane' };
};

export const ATLAS: Readonly<Record<AreaId, AreaInfo>> = Object.fromEntries(AREA_IDS.map((a) => [a, info(a)])) as Record<AreaId, AreaInfo>;

export const worldOf = (a: AreaId): WorldId => ATLAS[a].world;
export const zoneOf = (a: AreaId): ZoneId => ATLAS[a].zone;
export const areasOfWorld = (w: WorldId): AreaId[] => AREA_IDS.filter((a) => ATLAS[a].world === w);
/** Greater Buenos Aires (the barrios, Tigre, Nordelta): home world minus the interior. */
export const isPorteno = (a: AreaId): boolean => ATLAS[a].world === 'buenosaires' && a !== 'argentina';

/** The vehicle for a trip: the farther of the two ends decides (a rocket beats a plane beats a train...). */
export function vehicleFor(from: AreaId, to: AreaId): Vehicle {
  const rank: Vehicle[] = ['colectivo', 'remis', 'tren', 'plane', 'rocket'];
  const a = ATLAS[from].vehicle;
  const b = ATLAS[to].vehicle;
  // Leaving Buenos Aires for another world: the place's own vehicle wins.
  if (ATLAS[from].world !== ATLAS[to].world) return rank.indexOf(a) > rank.indexOf(b) ? a : b;
  return ATLAS[to].zone === 'caba' ? (ATLAS[from].zone === 'caba' ? 'colectivo' : a) : b;
}
