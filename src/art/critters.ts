import type { Legend, Matrix } from './pixelMatrix';

/**
 * Plug-in point for the little animated life of the countries abroad: river
 * boats, cable cars, iguanas, macaws, horse carriages, surfers...
 *
 * A place's sprite file (src/art/sprites/<place>.ts) calls registerCritter();
 * src/art/sprites/countries.ts imports every such file, art/textures.ts
 * registers the sheets, and render/Props.ts spawns a sprite for every prop
 * { kind: 'critter', critter: '<name>' } and moves it with `motion`.
 *
 * Sprites are bottom-centre anchored at the prop's (x, y) and drawn facing RIGHT.
 */

export interface CritterMotion {
  /** Path: 'sine' eases back and forth, 'linear' goes at constant speed (cable cars), 'circle' loops (birds). */
  path?: 'sine' | 'linear' | 'circle';
  /** Half the travel, in px, along x and y (a cable car rides a diagonal). */
  ax?: number;
  ay?: number;
  /** Radians per second of the path's phase (0.1 is slow). */
  speed?: number;
  /** Frame rate of the animation (0: frame 0, or the second frame now and then for `blink`). */
  fps?: number;
  /** Vertical bob in px (boats on water). */
  bob?: number;
  /** Flip the sprite to face where it goes (default true; false for cable cars). */
  flip?: boolean;
  /** Flies over everything (birds, cable cabins high above): drawn above characters. */
  air?: boolean;
}

export interface CritterArt {
  frames: readonly Matrix[];
  legend: Legend;
  /** Ink outline around the sprite (characters and animals: yes; boats, scenery: no). */
  outline?: boolean;
  motion?: CritterMotion;
  /** Contact shadow [w, h] at home (one of art/textures.ts SHADOW_SIZES), none if absent. */
  shadow?: readonly [number, number];
}

const CRITTERS = new Map<string, CritterArt>();

export function registerCritter(name: string, art: CritterArt): void {
  if (CRITTERS.has(name)) throw new Error(`critter '${name}' registered twice`);
  CRITTERS.set(name, art);
}

export function critterArt(name: string | undefined): CritterArt | undefined {
  return name ? CRITTERS.get(name) : undefined;
}

export const critterKey = (name: string) => `critter-${name}`;

export function allCritters(): [string, CritterArt][] {
  return [...CRITTERS];
}
