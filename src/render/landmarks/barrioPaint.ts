import { drawText, measureText } from '../../art/font';
import { PALETTE, type PaletteName } from '../../art/palette';

/**
 * Small canvas helpers shared by the barrio art files (caballito, recoleta,
 * belgrano): palette rects, pixel by pixel, like render/baLandmarks.ts.
 */

export type Ctx = CanvasRenderingContext2D;
export type { PaletteName };

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, c: PaletteName): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function px(ctx: Ctx, x: number, y: number, c: PaletteName): void {
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** Deterministic 0..1 noise. */
export function hash(x: number, y: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Filled ellipse, row by row; `color` may vary per pixel (null: skip). */
export function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: PaletteName | ((x: number, y: number) => PaletteName | null), half?: 'top' | 'bottom'): void {
  const y0 = half === 'bottom' ? Math.round(cy) : Math.round(cy - ry);
  const y1 = half === 'top' ? Math.round(cy) : Math.round(cy + ry);
  for (let y = y0; y < y1; y++) {
    const dy = (y + 0.5 - cy) / ry;
    if (Math.abs(dy) > 1) continue;
    const w = rx * Math.sqrt(1 - dy * dy);
    const xa = Math.round(cx - w);
    const xb = Math.round(cx + w);
    if (typeof color === 'string') rect(ctx, xa, y, xb - xa, 1, color);
    else
      for (let x = xa; x < xb; x++) {
        const c = color(x, y);
        if (c) px(ctx, x, y, c);
      }
  }
}

export function alpha(ctx: Ctx, a: number, f: () => void): void {
  ctx.save();
  ctx.globalAlpha = a;
  f();
  ctx.restore();
}

/** A thick straight line. */
export function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, c: PaletteName): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) rect(ctx, x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, c);
}

/** Text centred on cx (the pixel font: 5 px caps). */
export function label(ctx: Ctx, text: string, cx: number, y: number, c: PaletteName): void {
  drawText(ctx, text, Math.round(cx - measureText(text) / 2), Math.round(y), PALETTE[c]);
}

export const textWidth = measureText;

/** A sign board with centred text: frame, fill, text. Returns its width. */
export function board(ctx: Ctx, text: string, cx: number, y: number, fill: PaletteName, ink: PaletteName, frame: PaletteName = 'ink'): number {
  const w = measureText(text) + 6;
  const x = Math.round(cx - w / 2);
  rect(ctx, x, y, w, 10, frame);
  rect(ctx, x + 1, y + 1, w - 2, 8, fill);
  label(ctx, text, cx, y + 1, ink);
  return w;
}

/** A leafy canopy blob (dark under, lit on top), for trees painted into landmarks. */
export function canopy(ctx: Ctx, cx: number, cy: number, r: number, lit: PaletteName = 'grass', mid: PaletteName = 'grassDk', dark: PaletteName = 'leaf', seed = 0): void {
  ellipse(ctx, cx, cy + 2, r, r * 0.8, dark);
  ellipse(ctx, cx, cy, r - 1, r * 0.75, (x, y) => {
    const n = hash(x + seed, y * 3);
    const top = y < cy - r * 0.2;
    return n < 0.12 ? dark : top || n > 0.7 ? lit : mid;
  });
  ellipse(ctx, cx - r * 0.3, cy - r * 0.35, r * 0.45, r * 0.3, (x, y) => (hash(x * 5 + seed, y) < 0.25 ? mid : lit));
}
