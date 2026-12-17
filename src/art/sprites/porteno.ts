import type Phaser from 'phaser';
import { registerSheet } from '../textureFactory';
import * as LABOCA from './laboca';
import * as MICROCENTRO from './microcentro';
import * as NORDELTA from './nordelta';
import * as PUERTOMADERO from './puertomadero';
import * as TIGRE from './tigre';
import { paintedSheet, type Ctx, type Shade } from './paintKit';
import type { SheetDef } from './sheet';

/**
 * Sprites of the porteño places drawn by hand: Microcentro, La Boca, Puerto
 * Madero, Tigre and Nordelta's carpinchos. Each file exports SPRITES (pixel
 * matrices) and PAINTED (sheets painted with paintKit, for the bigger ones);
 * art/textures.ts calls registerPorteno() once.
 */
export interface PaintedDef {
  key: string;
  /** Frame size in px (feet on the bottom row). */
  w: number;
  h: number;
  frames: number;
  paint: (ctx: Ctx, frame: number) => void;
  ink?: Shade;
}

const MODULES: { SPRITES: SheetDef[]; PAINTED: PaintedDef[] }[] = [MICROCENTRO, LABOCA, PUERTOMADERO, TIGRE, NORDELTA];

export function registerPorteno(scene: Phaser.Scene): void {
  for (const m of MODULES) {
    for (const s of m.SPRITES) registerSheet(scene, s.key, s.frames, s.legend, s.outline ? { outline: 'ink' } : {});
    for (const p of m.PAINTED) paintedSheet(scene, p.key, p.w, p.h, p.frames, p.paint, p.ink);
  }
}
