import type Phaser from 'phaser';
import { PALETTE, type PaletteName } from './palette';
import { drawMatrix, matrixSize, type Legend, type Matrix } from './pixelMatrix';
import { HD, halveFrames } from './hdArt';
import { scale2x } from './scale2x';
import { noteSmoothTexture } from './hdLeftovers';

export interface SheetOptions {
  /** Draw a 1px outline around opaque pixels (great for readability at tiny sizes). */
  outline?: PaletteName | null;
}

export interface SheetInfo {
  frameWidth: number;
  frameHeight: number;
  frames: number;
}

/**
 * Render frames side by side into one canvas. Every frame is padded to the
 * largest frame size (anchored bottom-centre) so animations don't jitter.
 */
export function framesToCanvas(frames: readonly Matrix[], legend: Legend, opts: SheetOptions = {}): {
  canvas: HTMLCanvasElement;
  info: SheetInfo;
} {
  const pad = opts.outline ? 1 : 0;
  const sizes = frames.map(matrixSize);
  const mw = Math.max(...sizes.map((s) => s.w));
  const mh = Math.max(...sizes.map((s) => s.h));
  const fw = mw + pad * 2;
  const fh = mh + pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = fw * frames.length;
  canvas.height = fh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  frames.forEach((m, i) => {
    const s = sizes[i]!;
    const ox = i * fw + pad + Math.floor((mw - s.w) / 2);
    const oy = pad + (mh - s.h);
    drawMatrix(ctx, m, legend, ox, oy);
    if (opts.outline) outlineRegion(ctx, i * fw, 0, fw, fh, PALETTE[opts.outline]);
  });
  return { canvas, info: { frameWidth: fw, frameHeight: fh, frames: frames.length } };
}

function outlineRegion(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  const img = ctx.getImageData(x, y, w, h);
  const a = (px: number, py: number) =>
    px < 0 || py < 0 || px >= w || py >= h ? 0 : img.data[(py * w + px) * 4 + 3]!;
  ctx.fillStyle = color;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      if (a(px, py) !== 0) continue;
      if (a(px - 1, py) || a(px + 1, py) || a(px, py - 1) || a(px, py + 1)) ctx.fillRect(x + px, y + py, 1, 1);
    }
  }
}

/**
 * Register a spritesheet texture generated from matrices. If a texture with
 * this key already exists (e.g. a PNG loaded in BootScene.preload), the PNG
 * wins and nothing is generated: art can be swapped without code changes.
 */
export function registerSheet(
  scene: Phaser.Scene,
  key: string,
  frames: readonly Matrix[],
  legend: Legend,
  opts: SheetOptions = {},
): SheetInfo {
  if (scene.textures.exists(key)) {
    const t = scene.textures.get(key);
    const f = t.get(0) ?? t.get();
    return { frameWidth: f.width, frameHeight: f.height, frames: t.frameTotal - 1 };
  }
  const { canvas, info } = framesToCanvas(frames, legend, opts);
  if (HD) {
    // HD (art/hdArt.ts): a 16px sprite with no 32px art yet is Scale2x'd onto the HD pixel grid (same world size).
    noteSmoothTexture(key, 'sheet'); // dev audit (art/hdLeftovers.ts)
    const tex = scene.textures.addCanvas(key, scale2x(canvas))!;
    for (let i = 0; i < info.frames; i++) tex.add(i, 0, i * info.frameWidth * 2, 0, info.frameWidth * 2, info.frameHeight * 2);
    halveFrames(tex);
    return info;
  }
  const tex = scene.textures.addCanvas(key, canvas)!;
  for (let i = 0; i < info.frames; i++) tex.add(i, 0, i * info.frameWidth, 0, info.frameWidth, info.frameHeight);
  return info;
}

/** Single-image canvas for a matrix (used by the map baker). */
export function matrixToCanvas(m: Matrix, legend: Legend): HTMLCanvasElement {
  return framesToCanvas([m], legend).canvas;
}
