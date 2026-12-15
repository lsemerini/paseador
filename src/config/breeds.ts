import type { BreedId } from '../art/sprites/dogs';

/**
 * Per-breed behaviour and (future) economy stats. Visuals live in art/sprites/dogs.ts.
 * Rates are chances per behaviour roll (~once a second).
 */
export interface BreedStats {
  speedMul: number;
  sniffRate: number;
  aheadRate: number;
  lookRate: number;
  /** Stubborn full stops (Rocco). */
  stopRate: number;
  /** Lowers neighbours' sniffing and tightens their formation (Messi). */
  herder: boolean;
  /** Economy — used from Phase 2. */
  payMul: number;
  walkMul: number;
  tipChance: number;
}

export const BREEDS: Record<BreedId, BreedStats> = {
  firulais: { speedMul: 1, sniffRate: 0.14, aheadRate: 0.06, lookRate: 0.06, stopRate: 0, herder: false, payMul: 1, walkMul: 1, tipChance: 0.08 },
  pancho: { speedMul: 0.92, sniffRate: 0.2, aheadRate: 0.03, lookRate: 0.05, stopRate: 0, herder: false, payMul: 0.9, walkMul: 0.6, tipChance: 0.08 },
  mora: { speedMul: 1.02, sniffRate: 0.1, aheadRate: 0.1, lookRate: 0.08, stopRate: 0, herder: false, payMul: 1.1, walkMul: 1.1, tipChance: 0.3 },
  rocco: { speedMul: 0.82, sniffRate: 0.08, aheadRate: 0, lookRate: 0.04, stopRate: 0.09, herder: false, payMul: 1.6, walkMul: 1, tipChance: 0.08 },
  messi: { speedMul: 1.22, sniffRate: 0.05, aheadRate: 0.14, lookRate: 0.1, stopRate: 0, herder: true, payMul: 1.3, walkMul: 1.3, tipChance: 0.1 },
};

export const BREED_NAMES: Record<BreedId, string> = {
  firulais: 'Firulais',
  pancho: 'Pancho',
  mora: 'Mora',
  rocco: 'Rocco',
  messi: 'Messi',
};

/** Pool for naming individual dogs beyond the breed's signature name. */
export const DOG_NAME_POOL = [
  'Toby', 'Lola', 'Negro', 'Coco', 'Luna', 'Chicha', 'Tango', 'Milanesa', 'Dulce', 'Bruno',
  'Kiara', 'Chispa', 'Pocho', 'Manchita', 'Ramona', 'Turrón', 'Canela', 'Fito', 'Yerba', 'Ñoqui',
];
