import type { AreaBuilder, BlockStyle } from '../cities/kit';
import type { PropDef } from '../types';

/**
 * Shared bits of the Cono Sur countries (argentina, uruguay, chile, paraguay,
 * bolivia): block mixes for the building styles drawn by
 * render/landmarks/conoSur.ts, and helpers to place landmarks and critters.
 *
 * Sections are 72 x 42 (see compose.ts). Every section here keeps the
 * links its neighbours expect (each country file says which edges are open).
 */

/** Bariloche: log and stone chalets under snowy roofs. */
export const CHALET: BlockStyle = {
  style: 'chalet',
  walls: ['wood', 'woodLt', 'wood', 'stone', 'cream', 'wood'],
  mix: { casa: 0.55, ph: 0.25, edificio: 0.2, shop: 0.2 },
  floors: { casa: [2, 2], ph: [2, 3], edificio: [3, 3] },
  edificioW: [3, 4],
  shops: ['kiosco', 'cafe', 'panaderia'],
};

/** Mar del Plata: the stone-faced chalet marplatense. */
export const MARPLATENSE: BlockStyle = { ...CHALET, style: 'marplatense', walls: ['white'] };

/** Valparaíso: corrugated tin in every colour. */
export const CHAPA: BlockStyle = {
  style: 'chapa',
  walls: ['yellow', 'magenta', 'teal', 'orange', 'celeste', 'lime', 'red', 'violet', 'blue', 'rose'],
  mix: { casa: 0.6, ph: 0.3, edificio: 0.1, shop: 0.1 },
  floors: { casa: [2, 3], ph: [3, 3], edificio: [3, 4] },
  edificioW: [3, 3],
};

/** Ushuaia: the same tin houses, more muted, snow on top. */
export const FUEGUINA: BlockStyle = { ...CHAPA, style: 'fueguina', walls: ['red', 'celeste', 'yellow', 'teal', 'cream', 'blue', 'green'], floors: { casa: [2, 2], ph: [2, 3], edificio: [3, 3] } };

/** Salta: whitewashed colonial with wooden balconies. */
export const SALTENO: BlockStyle = {
  style: 'salteno',
  walls: ['white', 'white', 'bone', 'ochre', 'cream', 'terra'],
  mix: { casa: 0.55, ph: 0.25, edificio: 0.15, shop: 0.15 },
  floors: { casa: [2, 2], ph: [2, 3], edificio: [3, 3] },
  edificioW: [3, 4],
};

/** Sucre: la Ciudad Blanca, all white. */
export const BLANCO: BlockStyle = { ...SALTENO, walls: ['white', 'white', 'white', 'bone'] };

/** Santa Cruz / Asunción: houses with a shady front gallery. */
export const GALERIA: BlockStyle = {
  style: 'galeria',
  walls: ['cream', 'ochre', 'white', 'rose', 'yellow', 'celeste', 'terra'],
  mix: { casa: 0.6, ph: 0.25, edificio: 0.15, shop: 0.15 },
  floors: { casa: [1, 2], ph: [2, 2], edificio: [2, 3] },
  edificioW: [3, 4],
};

/** A landmark with a solid footprint (`ground` under it: 'B' building, 'M' backdrop). */
export function solidLandmark(a: AreaBuilder, name: string, x: number, y: number, w: number, h: number, ground = 'B'): void {
  a.fill(x, y, w, h, ground);
  a.props.push({ kind: 'landmark', landmark: name, x, y });
}

/**
 * A tall landmark (a tower, a cathedral, a statue): solid footprint like
 * solidLandmark, but drawn as a y-sorted sprite (render/Props.ts 'upright'),
 * so you pass behind what rises above the footprint instead of walking over it.
 */
export function solidUpright(a: AreaBuilder, name: string, x: number, y: number, w: number, h: number, ground = 'B'): void {
  a.fill(x, y, w, h, ground);
  a.props.push({ kind: 'upright', landmark: name, x, y, base: h });
}

/** An upright on walkable ground (a road sign): you pass in front of it below row y + base, behind it above. */
export function walkUpright(a: AreaBuilder, name: string, x: number, y: number, base: number): void {
  a.props.push({ kind: 'upright', landmark: name, x, y, base });
}

/** A landmark painted over walkable ground (an overlay: water colour, cobbles, a monument's plaza). */
export function overlay(a: AreaBuilder, name: string, x: number, y: number): void {
  a.props.push({ kind: 'landmark', landmark: name, x, y });
}

/** A critter (art/critters.ts): the animated life registered by art/sprites/<country>.ts. */
export function critter(a: AreaBuilder, name: string, x: number, y: number): void {
  a.props.push({ kind: 'critter', critter: name, x, y } as unknown as PropDef);
}
