import type { PropKind } from '../world/types';

/**
 * How the barrios' own props look and move (render/Props.ts spawns them).
 * Their sprites live in art/sprites/<barrio>.ts under these texture keys.
 *
 *   tex      texture key; with `vary`, one of `${tex}-0` .. `${tex}-(vary-1)`, picked by position
 *   shadow   contact shadow [w, h, alpha?]: only sizes in art/textures.ts SHADOW_SIZES exist
 *   tree     a canopy: see-through when the walker is behind it
 *   amp, speed, frames, fps, bob   as Props' drifters: sway amp px at speed rad/s, animate
 *            `frames` at `fps` (fps 0 and 2 frames: the second one now and then), bob px
 */
export interface AmbientSpec {
  tex: string;
  vary?: number;
  shadow?: readonly [number, number, number?];
  tree?: boolean;
  amp?: number;
  speed?: number;
  frames?: number;
  fps?: number;
  bob?: number;
}

export const BARRIO_PROPS: Partial<Record<PropKind, AmbientSpec>> = {};

/** Each barrio's art file adds its kinds here (called at import time; a hot reload just replaces the spec). */
export function registerAmbient(kind: PropKind, spec: AmbientSpec): void {
  BARRIO_PROPS[kind] = spec;
}
