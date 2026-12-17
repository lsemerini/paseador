import type { BuildingDef, PropDef } from '../../world/types';

/**
 * Plug-in point for landmarks and building styles of the barrios and countries.
 * Each place keeps its art in its own file (src/render/landmarks/<area>.ts) and
 * registers it here, so several people can work on different places without
 * touching cityBaker.ts. src/render/landmarks/index.ts imports every place file.
 */

type Ctx = CanvasRenderingContext2D;

export interface LandmarkArt {
  /** Footprint in tiles (the generator uses it to make room and set collision). */
  w: number;
  h: number;
  /** Paint at the prop's top-left corner, in world pixels. */
  paint: (ctx: Ctx, X: number, Y: number, p: PropDef) => void;
}

export type BuildingPainter = (ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number) => void;

const LANDMARKS = new Map<string, LandmarkArt>();
const BUILDINGS = new Map<string, BuildingPainter>();

export function registerLandmark(name: string, art: LandmarkArt): void {
  // Re-registering replaces (hot reload re-runs a place's file).
  LANDMARKS.set(name, art);
}

export function registerBuildingStyle(style: string, paint: BuildingPainter): void {
  BUILDINGS.set(style, paint);
}

export function landmarkArt(name: string | undefined): LandmarkArt | undefined {
  return name ? LANDMARKS.get(name) : undefined;
}

export function buildingPainter(style: string | undefined): BuildingPainter | undefined {
  return style ? BUILDINGS.get(style) : undefined;
}
