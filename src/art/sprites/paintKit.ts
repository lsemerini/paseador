import type Phaser from 'phaser';
import { drawText, measureText } from '../font';
import { PALETTE, type PaletteName } from '../palette';
import { HD, halveFrames } from '../hdArt';
import { scale2x } from '../scale2x';
import { noteSmoothTexture } from '../hdLeftovers';

/**
 * Tiny painting kit for the porteño places (Microcentro, La Boca, Puerto
 * Madero, Tigre, Nordelta's carpinchos): palette rects, pixel by pixel, for
 * both the baked landmarks (render/landmarks/*.ts) and the bigger sprites
 * that are easier painted than typed as matrices (the Obelisco, the Fragata,
 * the cranes...). `paintedSheet` turns a painter into a Phaser spritesheet,
 * bottom-centre anchored like every other sprite.
 */

export type Ctx = CanvasRenderingContext2D;
export type Shade = PaletteName;

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, c: Shade): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function px(ctx: Ctx, x: number, y: number, c: Shade): void {
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** Deterministic 0..1 noise. */
export function hash(x: number, y: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Filled ellipse, row by row; `color` may vary per pixel (null = skip). */
export function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: Shade | ((x: number, y: number) => Shade | null), half?: 'top' | 'bottom'): void {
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
export function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, c: Shade): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) rect(ctx, x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, c);
}

/** One-pixel line (cables, rigging). */
export function thin(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, c: Shade): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) px(ctx, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
}

/** Text centred on cx. */
export function label(ctx: Ctx, text: string, cx: number, y: number, c: Shade): void {
  drawText(ctx, text, Math.round(cx - measureText(text) / 2), Math.round(y), PALETTE[c]);
}

/** A sign board with centred text. Returns its width. */
export function board(ctx: Ctx, text: string, cx: number, y: number, fill: Shade, ink: Shade, frame: Shade = 'ink'): number {
  const w = measureText(text) + 6;
  const x = Math.round(cx - w / 2);
  rect(ctx, x, y, w, 10, frame);
  rect(ctx, x + 1, y + 1, w - 2, 8, fill);
  label(ctx, text, cx, y + 1, ink);
  return w;
}

export { measureText };

/** Contact shadow. */
export function shadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, a = 0.25): void {
  alpha(ctx, a, () => ellipse(ctx, cx, cy, rx, ry, 'ink'));
}

/** Brick wall with mortar courses. */
export function bricks(ctx: Ctx, x: number, y: number, w: number, h: number, base: Shade = 'brick', mortar: Shade = 'brickDk'): void {
  rect(ctx, x, y, w, h, base);
  for (let r = 0; r < h; r += 4) {
    rect(ctx, x, y + r + 3, w, 1, mortar);
    for (let i = ((r / 4) % 2) * 4; i < w; i += 8) rect(ctx, x + i, y + r, 1, 3, mortar);
  }
}

/** Corrugated metal (chapa): vertical ribs, light and shade. */
export function chapa(ctx: Ctx, x: number, y: number, w: number, h: number, base: Shade, rib: Shade, lit?: Shade): void {
  rect(ctx, x, y, w, h, base);
  for (let i = 0; i < w; i += 3) {
    rect(ctx, x + i, y, 1, h, rib);
    if (lit) rect(ctx, x + i + 1, y, 1, h, lit);
  }
}

/** Rotated copy of the ellipse-free world: run `f` with the context rotated by `a` around (cx, cy). */
export function rotated(ctx: Ctx, cx: number, cy: number, a: number, f: () => void): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(a);
  ctx.translate(-cx, -cy);
  f();
  ctx.restore();
}

function outline(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  const img = ctx.getImageData(x, y, w, h);
  const a = (px2: number, py: number) => (px2 < 0 || py < 0 || px2 >= w || py >= h ? 0 : img.data[(py * w + px2) * 4 + 3]!);
  ctx.fillStyle = color;
  for (let py = 0; py < h; py++)
    for (let px2 = 0; px2 < w; px2++) {
      if (a(px2, py) !== 0) continue;
      if (a(px2 - 1, py) || a(px2 + 1, py) || a(px2, py - 1) || a(px2, py + 1)) ctx.fillRect(x + px2, y + py, 1, 1);
    }
}

/**
 * Register a spritesheet painted frame by frame: `paint(ctx, frame)` draws in
 * frame-local coords (0..w-1, 0..h-1; the feet on the bottom row). With
 * `ink`, a 1 px outline is added around each frame (characters, vehicles).
 */
export function paintedSheet(scene: Phaser.Scene, key: string, w: number, h: number, frames: number, paint: (ctx: Ctx, frame: number) => void, ink?: Shade): void {
  if (scene.textures.exists(key)) return;
  const pad = ink ? 1 : 0;
  const fw = w + pad * 2;
  const fh = h + pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = fw * frames;
  canvas.height = fh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  for (let f = 0; f < frames; f++) {
    ctx.save();
    ctx.translate(f * fw + pad, pad);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    paint(ctx, f);
    ctx.restore();
    if (ink) outline(ctx, f * fw, 0, fw, fh, PALETTE[ink]);
  }
  if (HD) {
    // HD (art/hdArt.ts): Scale2x'd onto the 32px grid, frames halved (same world size).
    noteSmoothTexture(key, 'painted'); // dev audit (art/hdLeftovers.ts)
    const tex = scene.textures.addCanvas(key, scale2x(canvas))!;
    for (let f = 0; f < frames; f++) tex.add(f, 0, f * fw * 2, 0, fw * 2, fh * 2);
    halveFrames(tex);
    return;
  }
  const tex = scene.textures.addCanvas(key, canvas)!;
  for (let f = 0; f < frames; f++) tex.add(f, 0, f * fw, 0, fw, fh);
}
