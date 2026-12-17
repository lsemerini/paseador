import type { Legend, Matrix } from '../pixelMatrix';

/**
 * A spritesheet a place's sprite file declares (src/art/sprites/<place>.ts
 * exports SPRITES: SheetDef[]); art/textures.ts registers every one of them.
 * Frames are anchored bottom-centre and drawn facing RIGHT.
 */
export interface SheetDef {
  key: string;
  frames: Matrix[];
  legend: Legend;
  /** Ink outline around the sprite (characters, vehicles). */
  outline?: boolean;
}
