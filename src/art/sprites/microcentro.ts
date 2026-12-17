import { drawText } from '../font';
import { PALETTE } from '../palette';
import type { SheetDef } from './sheet';
import { rect, px, type Ctx, type Shade } from './paintKit';
import type { PaintedDef } from './porteno';

/**
 * Microcentro's small life: the Corrientes marquee signs (blinking bulbs)
 * and the pedestrian semáforos of the 9 de Julio (red / green little man).
 * The Obelisco and the Teatro Colón are landmarks (render/landmarks/microcentro.ts).
 */

export const SPRITES: SheetDef[] = [];

/** Vertical marquee signs hung off the facades: [text, board, letters, bulbs]. */
const NEON: readonly [string, Shade, Shade, Shade][] = [
  ['TEATRO', 'red', 'yellow', 'yellow'],
  ['TANGO', 'night', 'rose', 'lilac'],
  ['PIZZA', 'grassDk', 'paper', 'orange'],
  ['CAFE', 'brownDk', 'yellow', 'paper'],
];
export const NEON_KEY = 'mc-neon';
export const SEMAFORO_KEY = 'mc-semaforo';

function neon(ctx: Ctx, f: number, [text, boardC, ink, bulb]: (typeof NEON)[number]): void {
  const H = 8 + text.length * 7;
  const x = 2;
  const y = 2;
  // Bracket to the wall.
  rect(ctx, x + 3, y - 2, 1, 2, 'slate');
  rect(ctx, x + 8, y - 2, 1, 2, 'slate');
  rect(ctx, x, y, 12, H, 'ink');
  rect(ctx, x + 1, y + 1, 10, H - 2, boardC);
  // Chasing bulbs round the edge.
  let k = 0;
  const put = (bx: number, by: number) => {
    px(ctx, bx, by, (k + f) % 3 === 0 ? 'paper' : (k + f) % 3 === 1 ? bulb : 'slate');
    k++;
  };
  for (let i = 1; i < 11; i += 2) put(x + i, y + 1);
  for (let j = 3; j < H - 1; j += 2) put(x + 10, y + j);
  for (let i = 9; i > 0; i -= 2) put(x + i, y + H - 2);
  for (let j = H - 4; j > 1; j -= 2) put(x + 1, y + j);
  // Letters, stacked; the third frame flickers.
  const c = f === 2 ? 'slate' : ink;
  [...text].forEach((ch, i) => drawText(ctx, ch, x + 5 - (ch === 'M' || ch === 'N' ? 1 : 0), y + 3 + i * 7, PALETTE[c]));
}

function semaforo(ctx: Ctx, green: boolean): void {
  // Pole and the two-light box (red little man on top, green walking one below).
  rect(ctx, 4, 8, 2, 20, 'slate');
  rect(ctx, 4, 8, 1, 20, 'stone');
  rect(ctx, 2, 0, 7, 15, 'ink');
  rect(ctx, 3, 1, 5, 6, green ? 'night' : 'red');
  rect(ctx, 3, 8, 5, 6, green ? 'grass' : 'night');
  if (!green) {
    // Standing man.
    px(ctx, 5, 2, 'paper'), rect(ctx, 4, 3, 3, 2, 'paper'), px(ctx, 4, 5, 'paper'), px(ctx, 6, 5, 'paper');
  } else {
    px(ctx, 5, 9, 'paper'), rect(ctx, 5, 10, 2, 2, 'paper'), px(ctx, 4, 12, 'paper'), px(ctx, 7, 12, 'paper'), px(ctx, 4, 11, 'paper');
  }
  rect(ctx, 3, 27, 4, 1, 'ink');
}

export const PAINTED: PaintedDef[] = [
  ...NEON.map((n, i): PaintedDef => ({ key: `${NEON_KEY}-${i}`, w: 16, h: 96, frames: 3, paint: (ctx, f) => neon(ctx, f, n) })),
  { key: SEMAFORO_KEY, w: 11, h: 28, frames: 2, paint: (ctx, f) => semaforo(ctx, f === 1) },
];
