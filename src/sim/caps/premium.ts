import { CAP_RULES } from '../../config/capRules';
import { ECONOMY } from '../../config/economy';
import type { AreaId } from '../../config/stages';
import type { Client } from '../clients';
import type { SimWorld } from '../world';
import type { Caps } from './index';
import type { CapRule } from './types';

/**
 * CLIENTELA PREMIUM (Recoleta, circuit; flat +0.4 where bought). Bought in a
 * place, its PH and edificio doors get a brass plate and pay x1.5 (by hand
 * too). From La oficina a place can switch its especialidad to **Boutique**:
 * its robots skip the casas and the plates pay x1.6. It reads the door mix:
 * worth most in Palermo and Puerto Madero, least in Tigre (no edificios).
 */
const P = CAP_RULES.premium;

export type Especialidad = 'volumen' | 'boutique';

/** A place's especialidad now (a reforma in progress still runs the old one). */
export function especialidad(sim: SimWorld, area: AreaId): Especialidad {
  const e = sim.business.especialidad[area];
  if (!e) return 'volumen';
  return sim.time >= e.ready ? e.mode : e.mode === 'boutique' ? 'volumen' : 'boutique';
}

/** Robots in Boutique skip this client (a casa). */
export function boutiqueSkips(sim: SimWorld, c: Client): boolean {
  return c.tier === 0 && sim.caps.bought('premium', c.area) && especialidad(sim, c.area) === 'boutique';
}

/** Share of a place's walk pay that comes from PH and edificio doors (by the door mix, at tier pay). */
export function plateShare(sim: SimWorld, area: AreaId): number {
  let all = 0;
  let plate = 0;
  for (const c of sim.clients) {
    if (c.area !== area) continue;
    const w = ECONOMY.tierPay[c.tier] ?? 1;
    all += w;
    if (c.tier >= 1) plate += w;
  }
  return all > 0 ? plate / all : 0;
}

/** What each especialidad adds to a place's walk pay (Boutique loses its casas). */
export function modeGain(sim: SimWorld, area: AreaId, mode: Especialidad): number {
  const s = plateShare(sim, area);
  return mode === 'boutique' ? s * P.boutiqueMul - 1 : s * (P.mul - 1);
}

/** The especialidad that pays more in a place. */
export function bestMode(sim: SimWorld, area: AreaId): Especialidad {
  return modeGain(sim, area, 'boutique') > modeGain(sim, area, 'volumen') ? 'boutique' : 'volumen';
}

export const PREMIUM: CapRule = {
  id: 'premium',
  walkMul(caps, sim, c) {
    if (c.tier < 1 || !caps.bought('premium', c.area) || !caps.live(c.area)) return 1;
    return especialidad(sim, c.area) === 'boutique' ? P.boutiqueMul : P.mul;
  },
  placeGain(_caps, sim, area) {
    const s = plateShare(sim, area);
    return s > 0 ? s * (P.mul - 1) : null;
  },
  estimate(caps: Caps, sim) {
    let base = 0;
    let extra = 0;
    for (const [a, list] of Object.entries(sim.business.capCircuits) as [AreaId, string[]][]) {
      if (!list.includes('premium') || !caps.live(a)) continue;
      const g = Math.max(modeGain(sim, a, especialidad(sim, a)), 0);
      const inc = caps.walkIncome(a) / (1 + g);
      base += inc;
      extra += inc * g;
    }
    return base > 0 ? 1 + extra / base : 1 + plateShare(sim, 'recoleta') * (P.mul - 1);
  },
};
