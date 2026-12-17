import type { BreedId } from '../art/sprites/dogs';
import { t, type StringKey } from '../i18n/strings';
import type { Personality } from '../sim/personality';

/**
 * Per-breed movement, temperament and economy stats. Visuals live in
 * art/sprites/dogs.ts; names and descriptions in i18n (breed.*, col.*).
 * Dogs have no personal names: every dog is called by its breed.
 * The temperament is a starting point: every individual dog rolls its own
 * variation around it (see sim/personality.ts).
 */
export interface BreedStats {
  speedMul: number;
  /** Tightens the formation of dogs walking near it (Border Collie, Pastor, Corgi). */
  herder: boolean;
  temperament: Personality;
  /** Economy (see config/economy.ts for the base values). */
  payMul: number;
  walkMul: number;
  tipChance: number;
  /** Bark pitch multiplier (big dogs bark low). */
  barkPitch: number;
}

type T = [curiosity: number, eagerness: number, loyalty: number, prey: number, laziness: number, sociability: number];

function breed(speedMul: number, payMul: number, walkMul: number, tipChance: number, barkPitch: number, t: T, herder = false): BreedStats {
  const [curiosity, eagerness, loyalty, prey, laziness, sociability] = t;
  return { speedMul, herder, payMul, walkMul, tipChance, barkPitch, temperament: { curiosity, eagerness, loyalty, prey, laziness, sociability } };
}

//                                 speed  pay   walk  tip   bark    cur  eag  loy  prey lazy soc
export const BREEDS: Record<BreedId, BreedStats> = {
  // --- Villa del Parque ---
  // A bit of everything, easy going.
  mestizo: breed(1, 1, 1, 0.1, 1, [0.55, 0.4, 0.5, 0.45, 0.2, 0.6]),
  // Nose first, short legs: short walks.
  salchicha: breed(0.9, 0.9, 0.6, 0.08, 1.3, [0.95, 0.2, 0.35, 0.3, 0.25, 0.3]),
  // Friends with everyone, follows the food.
  labrador: breed(1.05, 1.1, 1.1, 0.18, 0.85, [0.5, 0.5, 0.8, 0.25, 0.2, 0.95]),
  // Every smell on the block must be checked.
  beagle: breed(1, 1, 0.8, 0.1, 1.2, [1, 0.45, 0.25, 0.55, 0.15, 0.6]),
  // Refuses puddles, tips generously.
  caniche: breed(0.95, 1.4, 0.8, 0.35, 1.6, [0.4, 0.3, 0.75, 0.1, 0.45, 0.5]),
  // Slow, friendly, stops to breathe.
  pug: breed(0.85, 1.2, 0.7, 0.15, 1.25, [0.7, 0.45, 0.6, 0.2, 0.65, 0.95]),
  // Sweet and sniffy.
  cocker: breed(0.98, 1.1, 0.9, 0.2, 1.15, [0.75, 0.35, 0.65, 0.4, 0.3, 0.8]),
  // Alert, keeps an eye on every pigeon.
  schnauzer: breed(1.05, 1.2, 1, 0.12, 1.2, [0.6, 0.6, 0.5, 0.7, 0.15, 0.4]),
  // Tiny and brave, short walks.
  yorkie: breed(1, 1.1, 0.7, 0.25, 1.7, [0.5, 0.7, 0.6, 0.5, 0.3, 0.35]),
  // Shortest walks of all, glued to you, wary of other dogs.
  chihuahua: breed(0.9, 1, 0.6, 0.2, 1.8, [0.4, 0.6, 0.85, 0.3, 0.4, 0.15]),
  // Bouncy and playful, needs a long walk.
  boxer: breed(1.12, 1.3, 1.2, 0.12, 0.8, [0.4, 0.8, 0.6, 0.45, 0.1, 0.85]),
  // Always in front and keeps the pack in line. Pigeons are the enemy.
  border: breed(1.22, 1.3, 1.3, 0.1, 1.1, [0.2, 0.95, 0.35, 0.95, 0, 0.2], true),
  // Perro pila: calm, attentive, likes the sun.
  pila: breed(1.05, 1.1, 1, 0.18, 1.2, [0.45, 0.5, 0.7, 0.55, 0.3, 0.4]),
  // --- Palermo ---
  // Glued to your side, friends with everyone, tips well.
  golden: breed(1.02, 1.2, 1.1, 0.35, 0.85, [0.35, 0.35, 0.9, 0.15, 0.2, 0.95]),
  // Plants its feet whenever it feels like it, but pays.
  bulldog: breed(0.8, 1.6, 1, 0.1, 0.9, [0.35, 0.05, 0.5, 0.1, 0.95, 0.35]),
  // A little cloud with a big voice.
  pomerania: breed(0.9, 1.4, 0.6, 0.3, 1.8, [0.5, 0.55, 0.6, 0.3, 0.35, 0.6]),
  // Independent, goes its own way.
  shiba: breed(1.05, 1.5, 1, 0.1, 1.1, [0.55, 0.5, 0.25, 0.65, 0.3, 0.15]),
  // Short legs, herder at heart.
  corgi: breed(0.92, 1.4, 0.9, 0.2, 1.2, [0.5, 0.6, 0.6, 0.4, 0.25, 0.8], true),
  // Loves everyone, smiles at everything.
  samoyedo: breed(1, 1.6, 1.2, 0.25, 1, [0.45, 0.6, 0.55, 0.35, 0.2, 1]),
  // Clown with muscles, wants to play.
  bullterrier: breed(1.05, 1.4, 1.1, 0.12, 0.9, [0.55, 0.8, 0.45, 0.5, 0.15, 0.6]),
  // --- Nordelta: the big ones, long walks ---
  // Endless energy.
  dalmata: breed(1.15, 1.7, 1.4, 0.12, 0.95, [0.4, 0.85, 0.45, 0.6, 0.05, 0.6]),
  // Loyal, keeps the pack together.
  pastor: breed(1.1, 1.9, 1.3, 0.12, 0.75, [0.3, 0.6, 0.95, 0.5, 0.05, 0.4], true),
  // Pulls like a sled, the fastest after the Galgo.
  husky: breed(1.25, 1.8, 1.5, 0.1, 0.9, [0.4, 1, 0.2, 0.75, 0.05, 0.7]),
  // Big, calm and gentle, tips well.
  boyero: breed(0.9, 2, 1.1, 0.25, 0.7, [0.3, 0.25, 0.85, 0.15, 0.5, 0.9]),
  // Strong and faithful.
  dogo: breed(1.1, 2, 1.3, 0.1, 0.65, [0.35, 0.55, 0.85, 0.7, 0.2, 0.35]),
  // The fastest: sprints, then wants the couch.
  galgo: breed(1.4, 1.6, 1.6, 0.15, 1, [0.25, 0.3, 0.6, 1, 0.6, 0.4]),
  // Shaggy and easy going.
  bobtail: breed(0.9, 1.7, 1.1, 0.25, 0.8, [0.45, 0.35, 0.65, 0.2, 0.5, 0.9]),
  // --- One breed per country ---
  // Uruguay: the loyal guardian.
  cimarron: breed(1.05, 1.5, 1.2, 0.12, 0.75, [0.3, 0.55, 0.9, 0.5, 0.1, 0.35]),
  // Perú: elegant and a bit aloof.
  sinpelo: breed(1.08, 1.6, 0.9, 0.2, 1.2, [0.45, 0.5, 0.7, 0.6, 0.3, 0.3]),
  // Brasil: quick, curious, hunts anything that moves.
  brasileno: breed(1.15, 1.3, 1, 0.18, 1.3, [0.65, 0.8, 0.45, 0.9, 0.1, 0.6]),
  // Chile: lively and friendly.
  chileno: breed(1.12, 1.2, 1, 0.2, 1.3, [0.6, 0.75, 0.55, 0.85, 0.15, 0.75]),
};

/** A breed's name in the current language: dogs are called by their breed. */
export function breedName(b: BreedId): string {
  return t(`breed.${b}` as StringKey);
}

/** Breed ids from before the roster rework (personal names, mutts per city, the carpincho) mapped to today's. */
export const OLD_BREED_IDS: Readonly<Record<string, BreedId | null>> = {
  firulais: 'mestizo',
  pancho: 'salchicha',
  mora: 'golden',
  rocco: 'bulldog',
  messi: 'border',
  duquesa: 'caniche',
  chiqui: 'pug',
  quiltro: 'mestizo',
  fila: 'brasileno',
  caramelo: 'mestizo',
  criollo: 'mestizo',
  carpincho: null,
};
