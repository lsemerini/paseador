import { CRATER_BASES } from '../../world/places/luna';
import type { CraterId } from '../../config/craters';
import { registerLandmark } from './registry';
import { alpha, ellipse, hash, label, line, measureText, rect, TILE, type Ctx, type PaletteName } from './sudPaint';

/**
 * The Moon's crater bases (config/craters.ts, world/places/luna.ts): a big
 * crater each, painted over its solid 'o' tiles, with what makes the base
 * itself: Copérnico's dish antenna, Kepler's grass greenhouse (dogs need
 * grass), Tycho's bright rays, Shackleton's ice at the south pole. A sign
 * with the crater's name stands on the rim.
 */

const NAMES: Record<CraterId, string> = { copernico: 'COPERNICO', kepler: 'KEPLER', tycho: 'TYCHO', shackleton: 'SHACKLETON' };

/** The bowl: a lit rim (sun from the top left), a dark floor, a little central peak. */
function bowl(ctx: Ctx, X: number, Y: number, W: number, H: number, floor: PaletteName, seed: number): void {
  const cx = X + W / 2;
  const cy = Y + H / 2;
  ellipse(ctx, cx, cy, W / 2, H / 2, 'stone');
  ellipse(ctx, cx, cy - 1, W / 2 - 1, H / 2 - 1, 'bone', 'top');
  ellipse(ctx, cx, cy + 1, W / 2 - 3, H / 2 - 3, 'slate');
  ellipse(ctx, cx + 1, cy + 2, W / 2 - 6, H / 2 - 6, floor);
  // Boulders on the floor.
  for (let k = 0; k < 10; k++) {
    const a = hash(k, seed) * Math.PI * 2;
    const r = 0.2 + hash(seed, k) * 0.45;
    rect(ctx, cx + Math.cos(a) * (W / 2) * r, cy + Math.sin(a) * (H / 2) * r, 2, 2, 'stone');
  }
  // Central peak.
  ellipse(ctx, cx, cy + 3, 5, 3, 'stone');
  rect(ctx, cx - 2, cy, 3, 2, 'bone');
}

/** A signpost on the rim with the crater's name, in the base's colour. */
function sign(ctx: Ctx, X: number, Y: number, text: string, color: PaletteName): void {
  const w = measureText(text) + 6;
  rect(ctx, X + 2, Y + 8, 2, 8, 'slate');
  rect(ctx, X, Y, w, 9, 'ink');
  rect(ctx, X + 1, Y + 1, w - 2, 7, color);
  label(ctx, text, X + 3, Y + 2, 'ink');
}

function copernico(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  bowl(ctx, X, Y, W, H, 'asphalt', 11);
  // The dish antenna on the north rim, pointed at Buenos Aires.
  const ax = X + W - 22;
  const ay = Y + 2;
  rect(ctx, ax + 6, ay + 8, 2, 10, 'slate');
  ellipse(ctx, ax + 7, ay + 6, 7, 4, 'paper', 'top');
  ellipse(ctx, ax + 7, ay + 6, 5, 2, 'fog', 'top');
  line(ctx, ax + 7, ay + 6, ax + 10, ay, 1, 'slate');
  rect(ctx, ax + 10, ay - 1, 2, 2, 'red');
  sign(ctx, X + 2, Y + H - 12, NAMES.copernico, 'yellow');
}

function kepler(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  bowl(ctx, X, Y, W, H, 'asphalt', 23);
  // A glass greenhouse with real grass on the crater floor: the dogs' favourite spot.
  const gx = X + W / 2 - 18;
  const gy = Y + H / 2 - 6;
  rect(ctx, gx, gy + 6, 36, 10, 'grass');
  for (let i = 0; i < 36; i += 3) rect(ctx, gx + i, gy + 6 + ((i * 7) % 3), 1, 2, 'leaf');
  alpha(ctx, 0.55, () => ellipse(ctx, gx + 18, gy + 6, 18, 8, 'celeste', 'top'));
  for (let i = 4; i < 36; i += 8) rect(ctx, gx + i, gy, 1, 6, 'fog');
  rect(ctx, gx, gy + 15, 36, 2, 'bone');
  rect(ctx, gx + 16, gy + 10, 4, 6, 'yellow');
  sign(ctx, X + 2, Y + H - 12, NAMES.kepler, 'grass');
}

function tycho(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  // Tycho's bright rays, splashed across the regolith around it.
  alpha(ctx, 0.6, () => {
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + 0.3;
      line(ctx, X + W / 2, Y + H / 2, X + W / 2 + Math.cos(a) * W * 0.75, Y + H / 2 + Math.sin(a) * H * 0.75, 2, 'paper');
    }
  });
  bowl(ctx, X, Y, W, H, 'asphalt', 37);
  // The lunar sled parked on the rim.
  const sx = X + W - 26;
  const sy = Y + 4;
  rect(ctx, sx, sy + 6, 18, 4, 'red');
  rect(ctx, sx + 2, sy + 2, 8, 4, 'celeste');
  rect(ctx, sx - 2, sy + 10, 22, 1, 'slate');
  sign(ctx, X + 2, Y + H - 12, NAMES.tycho, 'orange');
}

function shackleton(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  bowl(ctx, X, Y, W, H, 'navy', 53);
  // Water ice in the crater's eternal shade, and the drinking trough that pumps it up.
  ellipse(ctx, X + W / 2 + 2, Y + H / 2 + 3, W / 2 - 10, H / 2 - 9, 'celeste');
  for (let k = 0; k < 12; k++) rect(ctx, X + W / 2 - 14 + ((k * 37) % 30), Y + H / 2 + ((k * 13) % 7), 2, 1, 'paper');
  const tx = X + 8;
  const ty = Y + 6;
  rect(ctx, tx, ty + 4, 14, 5, 'slate');
  rect(ctx, tx + 1, ty + 5, 12, 2, 'celeste');
  line(ctx, tx + 13, ty + 6, X + W / 2, Y + H / 2 + 2, 1, 'fog');
  sign(ctx, X + W - measureText(NAMES.shackleton) - 10, Y + H - 12, NAMES.shackleton, 'celeste');
}

const PAINT: Record<CraterId, (ctx: Ctx, X: number, Y: number, W: number, H: number) => void> = { copernico, kepler, tycho, shackleton };

for (const [id, cb] of Object.entries(CRATER_BASES) as [CraterId, (typeof CRATER_BASES)[CraterId]][]) {
  const { w, h } = cb.crater;
  registerLandmark(`crater-${id}`, { w, h, paint: (ctx, X, Y) => PAINT[id](ctx, X, Y, w * TILE, h * TILE) });
}
