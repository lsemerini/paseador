import { CAP_RULES } from '../../config/capRules';
import type { AreaId } from '../../config/stages';
import type { Caps, Tower } from './index';
import type { CapRule } from './types';

/**
 * CONTRATOS (Puerto Madero, circuit; flat +0.4 where bought). Bought in a
 * place, its four tallest towers (edificios of 5 floors or more) sign an
 * abono, paid at the end of each mediodía: 20 s of the place's walk income per
 * tower whose block took its express order that mediodía (HORA PICO), nothing
 * otherwise. A contract is kept by having a line past the tower. A place with
 * no tower signs nothing (not offered).
 */
const K = CAP_RULES.contratos;

/** The towers a place signs (the tallest, up to four). */
export function signedTowers(caps: Caps, area: AreaId): Tower[] {
  return (caps.towers.get(area) ?? []).slice(0, K.max);
}

/** End of a mediodía: pay every signed tower whose block took its order. */
export function payAbonos(caps: Caps): void {
  const sim = caps.sim;
  if (!caps.earned('contratos')) return;
  caps.abonos.clear();
  for (const [area, list] of Object.entries(sim.business.capCircuits) as [AreaId, string[]][]) {
    if (!list.includes('contratos') || !caps.live(area)) continue;
    const towers = signedTowers(caps, area);
    const orders = caps.orders.get(area);
    const each = (K.abonoSeconds / 60) * caps.walkIncome(area);
    let paid = 0;
    let amount = 0;
    for (const t of towers) {
      if (!orders?.get(t.block)) continue;
      paid++;
      amount += each;
      caps.pay('contratos', area, each, t.at);
    }
    caps.abonos.set(area, { paid, of: towers.length, amount });
  }
}

export const CONTRATOS: CapRule = {
  id: 'contratos',
  placeGain(caps, _sim, area) {
    const n = signedTowers(caps, area).length;
    if (n === 0) return null;
    const cap = caps.captured.get(area);
    const rate = cap && cap.of > 0 ? cap.taken / cap.of : 0.8;
    return (n * K.abonoSeconds * rate) / CAP_RULES.horaPico.cycle;
  },
  estimate(caps) {
    return caps.recentFactor('contratos');
  },
};
