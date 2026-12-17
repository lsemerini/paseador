import type { SheetDef } from './sheet';
import { ellipse, line, px, rect, type Ctx, type Shade } from './paintKit';
import type { PaintedDef } from './porteno';

/**
 * Tigre's life: the lancha colectiva (varnished wood, white cabin, the
 * Delta's bus), the rowing clubs' shells, and the wicker stalls of the
 * Puerto de Frutos. Facing RIGHT, waterline / feet on the bottom row.
 */

export const SPRITES: SheetDef[] = [];

export const LANCHA_KEY = 'tg-lancha';
export const REMO_KEY = 'tg-remo';
export const MIMBRE_KEY = 'tg-mimbre';

/** 60 x 24, two frames (the wake). */
function lancha(ctx: Ctx, f: number): void {
  const g = 22;
  // Hull: long, low, varnished wood, a white rubbing strake, the bow rising to the right.
  for (let y = 0; y < 6; y++) {
    const inset = y * 2;
    rect(ctx, 2 + inset, g - 6 + y, 52 - inset - y, 1, y === 0 ? 'paper' : y < 3 ? 'brown' : 'brownDk');
  }
  rect(ctx, 50, g - 8, 6, 2, 'brown');
  rect(ctx, 54, g - 9, 3, 1, 'sand');
  for (let x = 6; x < 50; x += 5) px(ctx, x, g - 4, 'sand');
  // The cabin: white, a band of windows, people inside.
  rect(ctx, 8, g - 15, 38, 9, 'paper');
  rect(ctx, 8, g - 7, 38, 1, 'fog');
  for (let x = 10; x < 44; x += 5) {
    rect(ctx, x, g - 13, 4, 4, 'navy');
    px(ctx, x + 1, g - 13, 'celeste');
    if ((x + f) % 3 !== 0) rect(ctx, x + 1, g - 11, 2, 2, (x % 2 ? 'skin' : 'skinDk') as Shade);
  }
  rect(ctx, 8, g - 8, 38, 1, 'red');
  // Flat roof with luggage, a red-white life ring and the flag.
  rect(ctx, 6, g - 17, 42, 2, 'fog');
  rect(ctx, 6, g - 17, 42, 1, 'bone');
  rect(ctx, 14, g - 20, 5, 3, 'brown');
  rect(ctx, 21, g - 19, 4, 2, 'blue');
  rect(ctx, 33, g - 20, 6, 3, 'sand');
  ellipse(ctx, 47, g - 11, 2, 2, 'red');
  px(ctx, 47, g - 11, 'paper');
  line(ctx, 44, g - 17, 44, g - 24, 1, 'slate');
  rect(ctx, 45, g - 24, 4, 1, 'celeste');
  rect(ctx, 45, g - 23, 4, 1, 'paper');
  rect(ctx, 45, g - 22, 4, 1, 'celeste');
  // Wake and bow wave.
  for (let x = 0; x < 50; x += 4) px(ctx, x + (f ? 2 : 0), g + 1, 'paper');
  rect(ctx, 55, g - 2, 3, 1, 'paper');
  rect(ctx, 0, g - 1, 4 + f * 2, 1, 'celeste');
}

/** 44 x 12, two frames (the stroke): a double scull, two rowers. */
function remo(ctx: Ctx, f: number): void {
  const g = 10;
  rect(ctx, 2, g - 1, 40, 2, 'paper');
  rect(ctx, 4, g, 36, 1, 'stone');
  px(ctx, 41, g - 1, 'red');
  for (const rx of [14, 26]) {
    const lean = f ? 1 : -1;
    rect(ctx, rx + lean, g - 6, 3, 5, 'red');
    rect(ctx, rx + lean, g - 9, 3, 3, 'skin');
    rect(ctx, rx + lean, g - 9, 3, 1, 'night');
    // Oars: forward or swept back.
    if (f) line(ctx, rx + 2, g - 3, rx - 8, g + 1, 1, 'brownDk');
    else line(ctx, rx + 1, g - 3, rx + 9, g + 1, 1, 'brownDk');
  }
  for (let x = 4; x < 40; x += 6) px(ctx, x + f * 3, g + 1, 'celeste');
}

/** 36 x 30, three looks: wicker baskets, chairs, hanging lamps, under a little canopy. */
function mimbre(ctx: Ctx, k: number): void {
  const g = 29;
  const cloth: Shade = (['red', 'grass', 'blue'] as const)[k]!;
  // Canopy on two poles.
  rect(ctx, 3, 4, 2, g - 4, 'brownDk');
  rect(ctx, 31, 4, 2, g - 4, 'brownDk');
  rect(ctx, 1, 2, 34, 4, cloth);
  for (let x = 1; x < 35; x += 4) rect(ctx, x, 6, 2, 2, cloth), px(ctx, x + 2, 6, 'paper');
  rect(ctx, 1, 2, 34, 1, 'paper');
  // Hanging lamps / baskets from the canopy.
  for (const x of [9, 18, 26]) {
    line(ctx, x, 8, x, 11, 1, 'brown');
    ellipse(ctx, x, 13, 3, 2, k === 1 ? 'sand' : 'cream');
    rect(ctx, x - 2, 13, 5, 1, 'brown');
  }
  // A wicker armchair.
  const cx = k === 2 ? 22 : 6;
  rect(ctx, cx, g - 13, 9, 7, 'sand');
  rect(ctx, cx + 1, g - 12, 7, 5, 'cream');
  for (let y = g - 12; y < g - 7; y += 2) rect(ctx, cx + 1, y, 7, 1, 'sand');
  rect(ctx, cx - 1, g - 7, 11, 3, 'sand');
  rect(ctx, cx, g - 4, 1, 4, 'brown');
  rect(ctx, cx + 8, g - 4, 1, 4, 'brown');
  // Baskets stacked.
  const bx = k === 2 ? 6 : 18;
  for (let i = 0; i < 3; i++) {
    const w = 12 - i * 3;
    const y = g - 4 - i * 4;
    rect(ctx, bx + Math.floor(i * 1.5), y, w, 4, i % 2 ? 'sand' : 'brown');
    for (let x = bx + Math.floor(i * 1.5) + 1; x < bx + Math.floor(i * 1.5) + w; x += 2) px(ctx, x, y + 1, i % 2 ? 'brown' : 'sand');
    rect(ctx, bx + Math.floor(i * 1.5), y, w, 1, 'cream');
  }
  // Plants in pots for the variant with green cloth.
  if (k === 1) {
    rect(ctx, 30, g - 4, 4, 4, 'teja');
    ellipse(ctx, 32, g - 7, 3, 3, 'leaf');
    px(ctx, 31, g - 8, 'lime');
  }
}

export const PAINTED: PaintedDef[] = [
  { key: LANCHA_KEY, w: 60, h: 24, frames: 2, paint: lancha, ink: 'ink' },
  { key: REMO_KEY, w: 44, h: 12, frames: 2, paint: remo },
  ...[0, 1, 2].map((k): PaintedDef => ({ key: `${MIMBRE_KEY}-${k}`, w: 36, h: 30, frames: 1, paint: (ctx) => mimbre(ctx, k), ink: 'ink' })),
];
