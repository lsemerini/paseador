/**
 * Contract between the map assembler (world/map.ts) and the per-place
 * generators (the barrios, Tigre, Nordelta, the countries, the Moon, Mars).
 *
 * A generator builds one area in its own coordinates: tiles 0..size.w-1 by
 * 0..size.h-1. map.ts offsets everything into the big shared map, at the
 * origin world/layout.ts gives it. Every place file exports:
 *
 *   export const size: AreaSize            // its size in tiles (CABA barrios: BARRIO_SIZE, fixed)
 *   export const generate: AreaGenerator    // (seed, size) => GeneratedArea
 *
 * Ground chars (see world/map.ts for the porteño ones):
 *   # - | z Z  streets    .  vereda    B  block (solid)    g f p  park
 *   r level crossing (walkable asphalt over the tracks)    R railway (solid)
 *   Reserved for places outside Buenos Aires (render/cityBaker.ts paints them):
 *   W water (solid)   s sand   C cliff (solid)   M mountain backdrop (solid)
 *   w Copacabana wavy pavement   k brick plaza   v bike lane (street)
 *   x moon/mars regolith   o crater (solid)
 *   Solid chars must be listed in SOLID_GROUND below.
 */
import type { DistrictId } from '../config/stages';
import type { BlockDef, PropDef, TileRect, TrafficLane, WaterDef } from './types';

/** One section: 3x3 cells of 23x13 plus the closing street, the size of a Buenos Aires barrio. */
export const AREA_W = 72;
export const AREA_H = 42;

export interface AreaSize {
  w: number;
  h: number;
}

/** CABA barrios are all this size: they sit in the city's grid and their edge streets meet the neighbours'. */
export const BARRIO_SIZE: AreaSize = { w: AREA_W, h: AREA_H };
/** Biggest area, either way: one area must fit in a 4096 px texture (256 tiles of 16 px). */
export const MAX_AREA_TILES = 256;

/** Ground chars nobody can walk on. */
export const SOLID_GROUND = 'BRWCMo';

/**
 * A district inside a generated area (area tile coords). Areas with no
 * `districts` are one district named after the area. Countries use it for the
 * old city maps they contain (Uruguay holds 'montevideo'...); tiles not covered
 * belong to the area's own district.
 */
export interface GeneratedDistrict {
  id: DistrictId;
  rects: TileRect[];
  /** Clients of the district are numbered outward from here (default: the area's spawn). */
  origin?: { x: number; y: number };
  /** Top-left of the part the district's local rule measures from (default: the first rect's corner). */
  anchor?: { x: number; y: number };
}

export interface GeneratedArea {
  /** size.h strings of size.w chars. */
  ground: string[];
  blocks: BlockDef[];
  props: PropDef[];
  /** Traffic lanes, in area tile coords. */
  lanes: TrafficLane[];
  plazas: TileRect[];
  /** Where you appear when you arrive, and the stop/airport you leave from. */
  spawn: { x: number; y: number };
  stop: { x: number; y: number };
  /** Sub-districts (countries with old city parts). */
  districts?: GeneratedDistrict[];
  /**
   * What its water is ('sea', 'lake', 'river', 'muddy', 'plata', 'pacific'),
   * by rect. Water not covered is guessed from its shore (render/cityBaker.ts):
   * a cliff above means the Pacific, a beach the sea, a closed basin a lake,
   * anything else a river. Declare it when the guess is wrong.
   */
  waters?: WaterDef[];
}

/** `size` is the place's declared size (its `size` export): build exactly that. */
export type AreaGenerator = (seed: number, size: AreaSize) => GeneratedArea;
