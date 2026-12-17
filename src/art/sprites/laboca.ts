import type { SheetDef } from './sheet';
import { ellipse, line, px, rect, type Ctx, type Shade } from './paintKit';
import type { PaintedDef } from './porteno';

/**
 * La Boca's life: tango couples (embrace, ocho, boleo, the dip), a painter
 * at the easel and a bandoneonista, the old boats moored on the Riachuelo
 * and the tug that goes by. Facing RIGHT, feet on the bottom row.
 */

export const SPRITES: SheetDef[] = [];

export const TANGO_KEY = 'lb-tango';
export const PINTOR_KEY = 'lb-pintor';
export const BARCO_KEY = 'lb-barco';
export const REMOLCADOR_KEY = 'lb-remolcador';

/** A tango couple; `dress` and `suit` colours vary. Frames: walk, ocho, boleo, dip. */
function tango(ctx: Ctx, f: number, dress: Shade, suit: Shade): void {
  const H = 30;
  const g = H - 1;
  // Him (left): hat, suit, the embrace.
  const lean = f === 3 ? 2 : 0;
  const mx = 8;
  rect(ctx, mx - 1, g - 1, 3, 1, 'night');
  rect(ctx, mx + 2 + (f === 1 ? 1 : 0), g - 1, 3, 1, 'night');
  rect(ctx, mx, g - 9, 2, 8, suit);
  rect(ctx, mx + 2 + (f === 1 ? 1 : 0), g - 9, 2, 8, suit);
  rect(ctx, mx - 1, g - 18, 6, 10, suit);
  rect(ctx, mx + 1, g - 18, 2, 5, 'paper');
  px(ctx, mx + 2, g - 17, 'red');
  rect(ctx, mx + lean, g - 23, 4, 5, 'skin');
  rect(ctx, mx - 1 + lean, g - 24, 6, 1, 'night');
  rect(ctx, mx + lean, g - 27, 4, 3, 'night');
  px(ctx, mx + 3 + lean, g - 22, 'night');
  // Her (right): hair in a bun, red dress with a slit, heels.
  const wx = 15;
  const dip = f === 3;
  if (dip) {
    // La quebrada: she leans back over his arm, one leg out.
    rect(ctx, wx - 1, g - 16, 6, 8, dress);
    rect(ctx, wx + 3, g - 20, 5, 6, dress);
    rect(ctx, wx + 6, g - 22, 4, 4, 'skin');
    rect(ctx, wx + 8, g - 24, 3, 3, 'night');
    line(ctx, wx + 1, g - 8, wx - 1, g, 1.5, 'skin');
    line(ctx, wx + 3, g - 8, wx + 9, g - 2, 1.5, 'skin');
    px(ctx, wx + 9, g - 1, 'night');
    px(ctx, wx - 1, g, 'night');
    rect(ctx, mx + 4, g - 15, 6, 2, suit);
  } else {
    const kick = f === 2;
    rect(ctx, wx, g - 20, 5, 9, dress);
    for (let i = 0; i < 4; i++) rect(ctx, wx - 1 - (i > 1 ? 1 : 0), g - 11 + i * 2, 7 + (i > 1 ? 2 : 0), 2, dress);
    rect(ctx, wx + 1, g - 25, 4, 5, 'skin');
    rect(ctx, wx + 1, g - 26, 4, 2, 'night');
    rect(ctx, wx + 4, g - 27, 2, 2, 'night');
    px(ctx, wx + 1, g - 23, 'night');
    // Legs: the boleo flicks one up behind her.
    rect(ctx, wx + 1, g - 3, 1, 3, 'skin');
    if (kick) line(ctx, wx + 4, g - 4, wx + 9, g - 9, 1, 'skin'), px(ctx, wx + 9, g - 10, 'night');
    else rect(ctx, wx + 3 + (f === 1 ? -1 : 0), g - 3, 1, 3, 'skin'), px(ctx, wx + 3 + (f === 1 ? -1 : 0), g, 'night');
    px(ctx, wx + 1, g, 'night');
    // The embrace.
    rect(ctx, mx + 4, g - 17, wx - mx - 3, 2, suit);
    rect(ctx, wx - 1, g - 19, 2, 2, 'skin');
  }
  // His arm out, holding hers.
  rect(ctx, mx - 3, g - 18, 2, 2, suit);
  px(ctx, mx - 4, g - 19, 'skin');
}

/** A painter at his easel (frame 1: the brush moves), or a bandoneonista on a chair. */
function pintor(ctx: Ctx, f: number, kind: number): void {
  const g = 25;
  if (kind === 0) {
    // Easel with a canvas of Caminito's colours.
    line(ctx, 16, g, 19, g - 18, 1, 'brown');
    line(ctx, 24, g, 21, g - 18, 1, 'brown');
    line(ctx, 20, g, 20, g - 16, 1, 'brownDk');
    rect(ctx, 14, g - 19, 13, 10, 'paper');
    rect(ctx, 15, g - 18, 3, 8, 'yellow');
    rect(ctx, 18, g - 16, 3, 6, 'red');
    rect(ctx, 21, g - 17, 3, 7, 'celeste');
    rect(ctx, 24, g - 15, 2, 5, 'grass');
    // The painter: beret, smock.
    rect(ctx, 5, g - 8, 2, 8, 'navy');
    rect(ctx, 8, g - 8, 2, 8, 'navy');
    rect(ctx, 4, g - 17, 7, 9, 'bone');
    rect(ctx, 5, g - 22, 5, 5, 'skin');
    rect(ctx, 4, g - 24, 7, 2, 'red');
    px(ctx, 9, g - 20, 'night');
    line(ctx, 10, g - 15, 13, g - 15 - (f ? 3 : 0), 1, 'bone');
    px(ctx, 14, g - 16 - (f ? 3 : 0), 'red');
    rect(ctx, 1, g - 13, 3, 2, 'brown');
  } else {
    // Bandoneonista on a wooden chair, the bellows open and closing.
    rect(ctx, 7, g - 9, 10, 2, 'brown');
    rect(ctx, 7, g - 7, 1, 7, 'brownDk');
    rect(ctx, 16, g - 7, 1, 7, 'brownDk');
    rect(ctx, 7, g - 19, 1, 10, 'brownDk');
    rect(ctx, 9, g - 19, 7, 10, 'night');
    rect(ctx, 14, g - 9, 4, 2, 'night');
    rect(ctx, 17, g - 7, 2, 7, 'night');
    rect(ctx, 10, g - 24, 5, 5, 'skin');
    rect(ctx, 9, g - 26, 7, 2, 'stone');
    px(ctx, 14, g - 22, 'night');
    const open = f ? 7 : 4;
    rect(ctx, 16 - open / 2, g - 16, 3, 6, 'night');
    for (let i = 0; i < open; i++) rect(ctx, 19 - open / 2 + i, g - 16, 1, 6, i % 2 ? 'red' : 'night');
    rect(ctx, 19 + open / 2, g - 16, 3, 6, 'night');
    px(ctx, 17, g - 14, 'paper');
    px(ctx, 21 + open / 2, g - 13, 'paper');
  }
}

/** Old boats moored on the Riachuelo: a fishing boat, a rowboat, a rusty barge. */
function barco(ctx: Ctx, kind: number): void {
  const W = 48;
  const g = 21;
  if (kind === 0) {
    const hull: Shade = 'blue';
    for (let y = 0; y < 7; y++) rect(ctx, 2 + Math.round(y * 0.6), g - 9 + y, W - 4 - Math.round(y * 1.6), 1, y < 2 ? 'paper' : y === 2 ? 'red' : hull);
    rect(ctx, 14, g - 17, 14, 8, 'bone');
    rect(ctx, 14, g - 18, 15, 2, 'red');
    for (let x = 16; x < 27; x += 4) rect(ctx, x, g - 15, 2, 3, 'navy');
    rect(ctx, 34, g - 26, 1, 17, 'brownDk');
    line(ctx, 34, g - 26, 45, g - 10, 1, 'stone');
    rect(ctx, 35, g - 26, 5, 3, 'celeste'), rect(ctx, 35, g - 24, 5, 1, 'paper');
    for (let x = 4; x < W - 6; x += 7) px(ctx, x, g - 6, 'yellow');
  } else if (kind === 1) {
    for (let y = 0; y < 5; y++) rect(ctx, 10 + y, g - 7 + y, 26 - y * 2, 1, y === 0 ? 'yellow' : y < 3 ? 'red' : 'brickDk');
    rect(ctx, 14, g - 7, 18, 1, 'brown');
    rect(ctx, 20, g - 8, 2, 1, 'brownDk');
    line(ctx, 12, g - 9, 6, g - 4, 1, 'brown');
  } else {
    for (let y = 0; y < 6; y++) rect(ctx, 1 + (y > 3 ? y - 3 : 0), g - 9 + y, W - 2 - (y > 3 ? (y - 3) * 2 : 0), 1, y === 0 ? 'brickDk' : y % 2 ? 'brick' : 'brown');
    for (let x = 4; x < W - 4; x += 3) px(ctx, x, g - 7, 'brownDk');
    rect(ctx, 32, g - 16, 10, 7, 'grassDk');
    rect(ctx, 33, g - 15, 3, 2, 'celeste');
    rect(ctx, 38, g - 22, 2, 7, 'night');
    rect(ctx, 6, g - 12, 14, 3, 'stone');
  }
  // Waterline ripples.
  for (let x = 2; x < W - 2; x += 4) px(ctx, x, g, 'celeste');
}

/** The tug: black hull, red funnel, puffing smoke. */
function remolcador(ctx: Ctx, f: number): void {
  const g = 16;
  for (let y = 0; y < 5; y++) rect(ctx, 1 + y, g - 6 + y, 40 - y * 2 - (y > 2 ? 2 : 0), 1, y === 0 ? 'red' : 'night');
  rect(ctx, 14, g - 12, 16, 6, 'paper');
  rect(ctx, 14, g - 13, 17, 2, 'stone');
  for (let x = 16; x < 29; x += 4) rect(ctx, x, g - 10, 2, 2, 'navy');
  rect(ctx, 22, g - 18, 4, 6, 'red');
  rect(ctx, 22, g - 18, 4, 1, 'night');
  ellipse(ctx, 23 - f * 2, g - 21 - f, 3, 2, 'fog');
  ellipse(ctx, 19 - f * 3, g - 23 - f, 2, 2, 'bone');
  rect(ctx, 2, g - 7, 6, 1, 'stone');
  for (let x = 3; x < 38; x += 3) px(ctx, x + f, g, 'paper');
}

const COUPLES: [Shade, Shade][] = [['red', 'night'], ['night', 'slate']];

export const PAINTED: PaintedDef[] = [
  ...COUPLES.map(([dress, suit], i): PaintedDef => ({ key: `${TANGO_KEY}-${i}`, w: 30, h: 30, frames: 4, paint: (ctx, f) => tango(ctx, f, dress, suit), ink: 'ink' })),
  ...[0, 1].map((k): PaintedDef => ({ key: `${PINTOR_KEY}-${k}`, w: 28, h: 26, frames: 2, paint: (ctx, f) => pintor(ctx, f, k), ink: 'ink' })),
  ...[0, 1, 2].map((k): PaintedDef => ({ key: `${BARCO_KEY}-${k}`, w: 48, h: 22, frames: 1, paint: (ctx) => barco(ctx, k) })),
  { key: REMOLCADOR_KEY, w: 42, h: 17, frames: 2, paint: remolcador, ink: 'ink' },
];
