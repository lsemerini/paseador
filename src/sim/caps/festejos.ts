import { INBOX } from '../inbox';
import type { CapRule } from './types';

/**
 * FESTEJOS (Belgrano, rate; flat x1.15). The fiesta calendar (§4.6): every
 * 12 min an inaugurated place celebrates for 3 min, announced 2 min ahead on
 * GuauSap. It pays by itself 105 s of company income x the host's atendida,
 * x1.25 while every inaugurated place is Completo; the first fiesta you attend
 * in each place adds 45 s and its figurita. The clock and the payouts live in
 * the inbox (sim/inbox.ts stepFiesta); this is its estimate.
 */
export const FESTEJOS: CapRule = {
  id: 'festejos',
  estimate(caps, sim) {
    // Paid every 12 minutes: measured over the run, not the last five.
    const s = caps.stats.festejos;
    if (s && s.extra > 0 && s.base > 0) return 1 + s.extra / s.base;
    // Before the first payout: 105 s every 12 min at the next host's atendida.
    const host = sim.inbox.nextHosts(1)[0];
    const att = host ? sim.local.atendida(host) : 0.85;
    return 1 + (INBOX.fiestaSeconds * att) / INBOX.fiestaEvery;
  },
};
