import { CAP_RULES } from '../../config/capRules';
import { companyIncome } from '../inbox';
import type { SimWorld } from '../world';
import type { CapRule } from './types';

/**
 * INVERSORES (Nordelta, key; no flat number). Growth by rounds: the
 * **Semilla**, paid once when the pioneer goal is done (3 minutes of company
 * income), and the Serie A card that opens Robots (M4, config/progression.ts).
 */
export const INVERSORES: CapRule & { semilla(sim: SimWorld): number } = {
  id: 'inversores',
  semilla(sim) {
    const amount = CAP_RULES.inversores.semillaMinutes * companyIncome(sim.business, sim.time);
    if (amount > 0) {
      sim.earn(amount, false, 'engine', 'nordelta');
      sim.events.push({ type: 'semilla', amount });
    }
    return amount;
  },
  estimate() {
    return 1;
  },
};
