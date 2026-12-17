import { BREED_IDS, type BreedId } from '../art/sprites/dogs';

/** Per-run decisions. The archive and sign survive retirement, the company does not. */
export const CALLS = [
  'home', 'first', 'block', 'staff', 'caballito', 'palermo', 'agency', 'towers',
  'robots', 'air', 'drones', 'franchise', 'clones', 'lab', 'space', 'launch',
  'moon', 'red', 'domes', 'colony', 'homecoming', 'again',
] as const;
export type CallId = (typeof CALLS)[number];
export const DOMES = 15;
export const WALK_INTERVAL = 48;
export const packDistance = (breeds: number) => Math.max(1, breeds - 1) * WALK_INTERVAL;

export interface Story {
  read: CallId[];
  sign?: 'round' | 'home';
  lab: boolean;
  landed: boolean;
  autoOrders: boolean;
  domes: BreedId[];
  // The untimed encore only starts when the player accepts it.
  walk: 'ready' | 'walking' | 'done';
  distance: number;
}

export function storyState(data?: Partial<Story> | null): Story {
  const read = Array.isArray(data?.read) ? CALLS.filter(id => data.read!.includes(id)) : [];
  return {
    read, sign: data?.sign === 'round' || data?.sign === 'home' ? data.sign : undefined,
    lab: data?.lab === true, autoOrders: data?.autoOrders === true,
    landed: data?.landed === true,
    domes: Array.isArray(data?.domes) ? data.domes.slice(0, DOMES).filter(b => BREED_IDS.includes(b)) : [],
    walk: data?.walk === 'done' || data?.walk === 'walking' ? data.walk : 'ready',
    distance: Number.isFinite(data?.distance) ? Math.max(0, Math.min(WALK_INTERVAL * BREED_IDS.length, data!.distance!)) : 0,
  };
}
