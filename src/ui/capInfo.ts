import { CAP_RULES } from '../config/capRules';
import type { AreaId } from '../config/stages';
import { getLang, t } from '../i18n/strings';
import { canilCapacity, canilServed } from '../sim/caps/caniles';
import { standardCircuits } from '../sim/circuits';
import { signedTowers } from '../sim/caps/contratos';
import { hasPier } from '../sim/caps/lanchas';
import { visitorsIn } from '../sim/caps/postal';
import { especialidad } from '../sim/caps/premium';
import type { SimWorld } from '../sim/world';

/**
 * The capability rules of a place as the player reads them (M5a; 03 §6 "What
 * the player sees"): one line per rule that applies there, long for La Guía
 * and short for La compu. Canil counts reflect actual dogs served plus current slot rate.
 * Read from the sim's public state only.
 */
export interface RuleLine {
  id: 'canil' | 'postal' | 'mediodia' | 'contratos' | 'muelles' | 'placas';
  long: string;
  short: string;
}

/** 1,5 in Spanish, 1.5 in English. */
const dec = (n: number): string => (getLang() === 'es' ? String(n).replace('.', ',') : String(n));

/** Lines (with a robot on a route) of a place that pass by water: they have a pier (LANCHAS). */
export function pierLines(sim: SimWorld, area: AreaId): number {
  let n = 0;
  for (const e of sim.employees) if (e.area === area && e.route && hasPier(sim, e.route)) n++;
  return n;
}

/** This mediodía's orders in a place (taken, of), or null when there is none now. */
export function ordersNow(sim: SimWorld, area: AreaId): { taken: number; of: number } | null {
  const m = sim.caps.orders.get(area);
  if (!m || sim.caps.mediodia().phase !== 'on') return null;
  let taken = 0;
  for (const v of m.values()) if (v) taken++;
  return { taken, of: m.size };
}

/** Express orders taken so far in this mediodía, every place (the HUD strip). */
export function expressTaken(sim: SimWorld): { taken: number; of: number } {
  let taken = 0;
  let of = 0;
  for (const m of sim.caps.orders.values()) {
    of += m.size;
    for (const v of m.values()) if (v) taken++;
  }
  return { taken, of };
}

export function ruleLines(sim: SimWorld, area: AreaId): RuleLine[] {
  const caps = sim.caps;
  const live = caps.live(area);
  const out: RuleLine[] = [];
  if (caps.earned('caniles') && caps.bought('caniles', area)) {
    const m = canilCapacity(caps, area);
    const n = canilServed(caps, area);
    out.push({ id: 'canil', long: t('rule.canil', { n, m }), short: t('rule.s.canil', { n, m }) });
  }
  const marks = caps.landmarks.get(area)?.length ?? 0;
  if (caps.earned('postal') && live && marks > 0) {
    const m = visitorsIn(caps, area);
    out.push({ id: 'postal', long: t('rule.postal', { n: marks, m }), short: t('rule.s.postal', { m }) });
  }
  if (caps.earned('horaPico') && live) {
    const now = ordersNow(sim, area);
    const last = caps.captured.get(area);
    const blocks = (caps.blocks.get(area) ?? []).filter((b) => b.orders).length;
    if (now) out.push({ id: 'mediodia', long: t('rule.mediodia.on', { n: now.taken, m: now.of }), short: t('rule.s.express', { n: now.taken, m: now.of }) });
    else if (last && last.of > 0) out.push({ id: 'mediodia', long: t('rule.mediodia.last', { n: last.taken, m: last.of }), short: t('rule.s.express', { n: last.taken, m: last.of }) });
    else if (blocks > 0) out.push({ id: 'mediodia', long: t('rule.mediodia.blocks', { m: blocks }), short: t('rule.s.express', { n: 0, m: blocks }) });
  }
  if (caps.earned('contratos') && caps.bought('contratos', area)) {
    const n = signedTowers(caps, area).length;
    const m = caps.abonos.get(area)?.paid ?? 0;
    out.push({ id: 'contratos', long: t('rule.contratos', { n, m }), short: t('rule.s.contratos', { n, m }) });
  }
  if (caps.earned('lanchas') && live) {
    const n = pierLines(sim, area);
    // Numbering matches La Guía. Preview the eligible routes even before a hire.
    const eligible = standardCircuits(sim, area).flatMap((c, i) => hasPier(sim, c.points) ? [i + 1] : []);
    const lines = eligible.slice(0, 5).join(',') + (eligible.length > 5 ? '+' : '');
    if (lines || n > 0) out.push({
      id: 'muelles',
      long: lines ? t('rule.muelles.lines', { n, lines }) : t('rule.muelles', { n }),
      short: t('rule.s.muelles', { n }),
    });
  }
  if (caps.earned('premium') && caps.bought('premium', area)) {
    const mode = especialidad(sim, area);
    const mul = dec(mode === 'boutique' ? CAP_RULES.premium.boutiqueMul : CAP_RULES.premium.mul);
    out.push({ id: 'placas', long: t('rule.placas', { mode: t(`compu.esp.${mode}`), mul }), short: t('rule.s.placas', { mul }) });
  }
  return out;
}
