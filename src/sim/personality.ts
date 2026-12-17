import type { Rng } from './rng';

/**
 * A handful of 0..1 traits per dog. Behaviour rates, formation slot and leash
 * tension all read from these, so personalities emerge from movement rather
 * than from scripts.
 */
export interface Personality {
  /** Sniffs trees, lamps and benches. */
  curiosity: number;
  /** Wants to walk at the front, even ahead of the walker. */
  eagerness: number;
  /** Stays close and ignores distractions. */
  loyalty: number;
  /** Chases pigeons. */
  prey: number;
  /** Stops, sits, refuses to move. */
  laziness: number;
  /** Greets the other dogs in the pack. */
  sociability: number;
}

export type Trait = keyof Personality;
export const TRAITS: readonly Trait[] = ['curiosity', 'eagerness', 'loyalty', 'prey', 'laziness', 'sociability'];

/** Individual variation around a breed's temperament. */
export function rollPersonality(base: Personality, rng: Rng, spread = 0.22): Personality {
  const out = {} as Personality;
  for (const t of TRAITS) out[t] = Math.min(1, Math.max(0, base[t] + rng.range(-spread, spread)));
  return out;
}

/** The trait that stands out most, used for nicknames in the UI. */
export function dominantTrait(p: Personality): Trait {
  let best: Trait = 'curiosity';
  for (const t of TRAITS) if (p[t] > p[best]) best = t;
  return best;
}
