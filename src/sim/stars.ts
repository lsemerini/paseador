import type { AreaId } from '../config/stages';
import { hasRule } from '../config/local';
import { infraBought } from './clients';
import type { SimWorld } from './world';

/**
 * Five stars per place (docs/core/07-proposal.md §4.7, M4):
 *
 * 1 Pionero      the pioneer goal (in person): the capability, the place is "conocido".
 * 2 Inaugurado   its infrastructure bought (anywhere).
 * 3 Completo     every standard circuit staffed once: a stamp never taken away (Business.completo).
 * 4 Las razas    every breed of the place walked once (hands or robots).
 * 5 Ruta de autor a recorded route that beat the standard circuit in its 60 s trial (Employee.author).
 *
 * Villa del Parque has no goal and no infrastructure: its first two stars are
 * there from the start. Every star earned for the first time ever is kept in
 * Legacy.stars (one bit per star and place): every 10 are a golden bone at
 * Jubilarse (M7).
 */
export const STAR_KEYS = ['pionero', 'inaugurado', 'completo', 'razas', 'autor'] as const;
export type StarKey = (typeof STAR_KEYS)[number];

/** Robots on a route in a place, and its standard circuits. */
export function crew(sim: SimWorld, area: AreaId): { staffed: number; circuits: number } {
  let staffed = 0;
  for (const e of sim.employees) if (e.area === area && e.route) staffed++;
  return { staffed, circuits: sim.circuitsIn(area) };
}

/** Robots that make a place Cubierto: half its circuits, rounded up. */
export const cubiertoAt = (circuits: number): number => Math.ceil(circuits / 2);

/** Half the circuits staffed, rounded up (and at least one circuit). Inaugurated places only. */
export function isCubierto(sim: SimWorld, area: AreaId): boolean {
  if (!sim.areaOpen(area) || !infraBought(sim.business, area)) return false;
  const c = crew(sim, area);
  return c.circuits > 0 && c.staffed >= cubiertoAt(c.circuits);
}

/** Every circuit staffed now (the stamp in Business.completo is kept once earned). */
export function isFull(sim: SimWorld, area: AreaId): boolean {
  if (!sim.areaOpen(area) || !infraBought(sim.business, area)) return false;
  const c = crew(sim, area);
  return c.circuits > 0 && c.staffed >= c.circuits;
}

/** The Completo stamp: earned once every circuit was staffed, never taken away. */
export function isCompleto(sim: SimWorld, area: AreaId): boolean {
  return sim.business.completo.includes(area) || isFull(sim, area);
}

/** Inaugurated places that are Cubiertos now (the Serie A card asks for five). */
export function cubiertos(sim: SimWorld): number {
  let n = 0;
  for (const a of sim.openAreas()) if (isCubierto(sim, a)) n++;
  return n;
}

/** Breeds of a place, and how many of them have been walked there at least once. */
export function breedsOf(sim: SimWorld, area: AreaId): { walked: number; total: number } {
  const all = new Set<string>();
  const done = new Set<string>();
  for (const c of sim.clients) {
    if (c.area !== area) continue;
    all.add(c.breed);
    if (c.walks > 0) done.add(c.breed);
  }
  return { walked: done.size, total: all.size };
}

/** Which of the five stars a place has now. */
export function starList(sim: SimWorld, area: AreaId): Record<StarKey, boolean> {
  const b = sim.business;
  const r = breedsOf(sim, area);
  return {
    pionero: area === 'villa' || (hasRule(area) && sim.local.goalDone(area)),
    inaugurado: area === 'villa' || (hasRule(area) && infraBought(b, area)),
    completo: isCompleto(sim, area),
    razas: r.total > 0 && r.walked >= r.total,
    autor: sim.employees.some((e) => e.area === area && e.author !== undefined),
  };
}

/** Stars of a place, 0..5. */
export function stars(sim: SimWorld, area: AreaId): number {
  const s = starList(sim, area);
  return STAR_KEYS.filter((k) => s[k]).length;
}

/** Bits of a place's stars (bit i: STAR_KEYS[i]). */
function starBits(sim: SimWorld, area: AreaId): number {
  const s = starList(sim, area);
  let m = 0;
  STAR_KEYS.forEach((k, i) => {
    if (s[k]) m |= 1 << i;
  });
  return m;
}

/**
 * Once a sim second: stamp Completo where every circuit is staffed, and keep
 * every star earned for the first time ever in the legacy. Returns the places
 * that got a new star (for a toast).
 */
export function recordStars(sim: SimWorld): { area: AreaId; star: StarKey }[] {
  const b = sim.business;
  const out: { area: AreaId; star: StarKey }[] = [];
  for (const a of sim.openAreas()) {
    if (!b.completo.includes(a) && isFull(sim, a)) b.completo.push(a);
    const bits = starBits(sim, a);
    const had = b.legacy.stars[a] ?? 0;
    const fresh = bits & ~had;
    if (fresh === 0) continue;
    b.legacy.stars[a] = had | bits;
    STAR_KEYS.forEach((k, i) => {
      if (fresh & (1 << i)) out.push({ area: a, star: k });
    });
  }
  return out;
}

/** Include stars earned since the last one-second stamp. Opening a paused
 * retirement preview must neither emit nor consume the ordinary star events. */
export function lifetimeStars(sim: SimWorld): SimWorld['business']['legacy']['stars'] {
  const all = { ...sim.business.legacy.stars };
  for (const a of sim.openAreas()) {
    const bits = starBits(sim, a);
    if (bits) all[a] = (all[a] ?? 0) | bits;
  }
  return all;
}

/** Stars ever earned, including those pending the next simulation second. */
export function starsEver(sim: SimWorld): number {
  let n = 0;
  for (const bits of Object.values(lifetimeStars(sim))) for (let i = 0; i < STAR_KEYS.length; i++) if ((bits ?? 0) & (1 << i)) n++;
  return n;
}
