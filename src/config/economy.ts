import type { BreedId } from '../art/sprites/dogs';

/**
 * Every economy number lives here. Distances are world pixels
 * (the walker covers ~70 px/s), times are seconds, money is $.
 */
export const ECONOMY = {
  startMoney: 0,
  startCapacity: 1,

  /** Payment for a standard walk before breed multipliers. */
  baseReward: 10,
  /** Distance a standard dog must walk. ~8 s of walking: first walk lands in 10–15 s. */
  baseWalkDistance: 560,
  /** Walking inside the plaza counts extra: an incentive to route through it. */
  plazaBonus: 1.35,
  /** Tips are this fraction of the reward, rounded up. */
  tipFraction: 0.5,

  /** How close the walker must be to a door to pick up or return a dog. */
  pickupRadius: 18,
  dropoffRadius: 20,

  /** After a walk, the client rests before wanting another one. */
  cooldownMin: 6,
  cooldownMax: 11,

  /**
   * Word of mouth: the k-th client of a district (ordered by distance) joins
   * once this many walks were done since the district opened. Volantes
   * lowers it.
   */
  unlockWalks: (k: number) => Math.floor(1.2 * k ** 1.55),

  /**
   * Premium tiers by building: casa 0, PH 1, edificio 2. Tier N needs
   * Reputación level N and pays tierPay[N] times more.
   */
  tierPay: [1, 2.5, 5],

  /**
   * Breeds by client order, per neighbourhood. Villa gets the everyday dogs
   * (the opening keeps easy, charming ones first), Palermo the fancy ones,
   * Nordelta the big ones. The cuadra reads the villa list with a stride of 4,
   * so keep its length odd.
   */
  villaBreeds: [
    'mestizo', 'salchicha', 'mestizo', 'labrador', 'salchicha', 'beagle', 'pug', 'labrador', 'border',
    'mestizo', 'caniche', 'schnauzer', 'yorkie', 'cocker', 'chihuahua', 'boxer', 'pila',
  ] satisfies BreedId[] as BreedId[],
  palermoBreeds: [
    'golden', 'bulldog', 'pomerania', 'shiba', 'caniche', 'corgi', 'samoyedo', 'golden', 'bullterrier', 'mestizo', 'pila',
  ] satisfies BreedId[] as BreedId[],

  /**
   * Every other district: the place's own breeds plus a mix, always some
   * Mestizo (keyed by district id; a district not listed uses the villa list).
   * Each country has its breed: Argentina the Dogo and the Perro pila, Uruguay
   * the Cimarrón, Chile and Brasil their terriers, Perú the Sin pelo.
   */
  cityBreeds: {
    // Buenos Aires barrios: everyday dogs in Caballito and La Boca, fancy ones
    // in Recoleta and Belgrano, big ones by the river.
    caballito: ['mestizo', 'beagle', 'salchicha', 'labrador', 'cocker', 'mestizo', 'schnauzer', 'pug', 'boxer'],
    recoleta: ['caniche', 'pomerania', 'bulldog', 'yorkie', 'golden', 'shiba', 'caniche', 'samoyedo', 'mestizo'],
    belgrano: ['golden', 'corgi', 'schnauzer', 'bulldog', 'cocker', 'shiba', 'labrador', 'bullterrier', 'mestizo'],
    microcentro: ['mestizo', 'pug', 'schnauzer', 'chihuahua', 'mestizo', 'bulldog', 'yorkie', 'salchicha', 'boxer'],
    laboca: ['mestizo', 'mestizo', 'pila', 'boxer', 'mestizo', 'salchicha', 'dogo', 'beagle', 'mestizo'],
    puertomadero: ['samoyedo', 'husky', 'golden', 'dalmata', 'bulldog', 'pomerania', 'boyero', 'shiba', 'mestizo'],
    tigre: ['labrador', 'golden', 'galgo', 'mestizo', 'pastor', 'boyero', 'border', 'labrador', 'dogo'],
    nordelta: ['boyero', 'golden', 'dogo', 'husky', 'dalmata', 'pastor', 'galgo', 'bobtail', 'dogo', 'labrador'],
    // Countries (franchises).
    argentina: ['dogo', 'mestizo', 'pila', 'border', 'dogo', 'galgo', 'mestizo', 'pila', 'labrador'],
    uruguay: ['cimarron', 'mestizo', 'cimarron', 'golden', 'cimarron', 'salchicha', 'border', 'cimarron', 'boxer'],
    chile: ['chileno', 'mestizo', 'chileno', 'mestizo', 'labrador', 'chileno', 'pug', 'mestizo', 'salchicha'],
    paraguay: ['mestizo', 'mestizo', 'labrador', 'boxer', 'mestizo', 'salchicha', 'pastor', 'mestizo', 'pug'],
    bolivia: ['mestizo', 'mestizo', 'husky', 'pastor', 'mestizo', 'chihuahua', 'labrador', 'mestizo', 'schnauzer'],
    brasil: ['brasileno', 'mestizo', 'brasileno', 'caniche', 'brasileno', 'golden', 'mestizo', 'bulldog', 'border'],
    peru: ['sinpelo', 'mestizo', 'sinpelo', 'pug', 'sinpelo', 'golden', 'mestizo', 'caniche', 'salchicha'],
    ecuador: ['mestizo', 'labrador', 'mestizo', 'schnauzer', 'mestizo', 'pug', 'golden', 'mestizo', 'beagle'],
    colombia: ['mestizo', 'labrador', 'mestizo', 'golden', 'mestizo', 'salchicha', 'border', 'mestizo', 'pastor'],
    venezuela: ['mestizo', 'golden', 'mestizo', 'pug', 'mestizo', 'yorkie', 'labrador', 'mestizo', 'boxer'],
    guianas: ['mestizo', 'mestizo', 'labrador', 'mestizo', 'boxer', 'mestizo', 'pastor', 'mestizo', 'beagle'],
    // The old city maps, now districts inside their country.
    montevideo: ['cimarron', 'mestizo', 'cimarron', 'golden', 'cimarron', 'salchicha', 'border', 'cimarron', 'boxer'],
    // Santiago's street dogs (the quiltros) are Mestizo.
    santiago: ['chileno', 'mestizo', 'chileno', 'mestizo', 'labrador', 'chileno', 'pug', 'mestizo', 'salchicha'],
    saopaulo: ['brasileno', 'mestizo', 'brasileno', 'caniche', 'brasileno', 'pug', 'brasileno', 'bulldog', 'border'],
    rio: ['brasileno', 'mestizo', 'golden', 'brasileno', 'mestizo', 'labrador', 'border', 'brasileno', 'mestizo'],
    lima: ['sinpelo', 'mestizo', 'sinpelo', 'pug', 'sinpelo', 'golden', 'sinpelo', 'caniche', 'salchicha'],
    bogota: ['mestizo', 'labrador', 'mestizo', 'golden', 'mestizo', 'salchicha', 'border', 'mestizo', 'pastor'],
  } satisfies Record<string, BreedId[]> as Record<string, BreedId[]>,

  /** Window used for the "income per minute" readout. */
  incomeWindow: 60,
} as const;
