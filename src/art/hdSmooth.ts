import type Phaser from 'phaser';
import { halveFrames } from './hdArt';
import { scale2x } from './scale2x';
import { artLabel, AUDIT, noteLeftover, noteSmoothTexture } from './hdLeftovers';

/**
 * HD (art/hdArt.ts): every bit of 16px art that has no 32px version yet is laid on the HD pixel grid through
 * Scale2x (art/scale2x.ts), so it reads as rounded pixel art among the PixelLab sprites instead of 2x2 blocks.
 * Results are cached per source (the sources themselves are cached by their bakers).
 */

const SMOOTH = new WeakMap<object, HTMLCanvasElement>();

/** The Scale2x'd copy of a 16px canvas or image (cached). */
export function smoothed(src: HTMLCanvasElement | HTMLImageElement): HTMLCanvasElement {
  let s = SMOOTH.get(src);
  if (s) return s;
  let c: HTMLCanvasElement;
  if (src instanceof HTMLCanvasElement) c = src;
  else {
    c = document.createElement('canvas');
    c.width = src.naturalWidth;
    c.height = src.naturalHeight;
    c.getContext('2d')!.drawImage(src, 0, 0);
  }
  s = c.width && c.height ? scale2x(c) : c;
  SMOOTH.set(src, s);
  return s;
}

type Draw = CanvasRenderingContext2D['drawImage'];

/**
 * Make an HD bake context (scaled 2x) draw 16px canvases and images Scale2x'd: any source drawn at about one
 * source pixel per world pixel is swapped for its smoothed copy, drawn at the same place and size. HD art
 * (two or more source pixels per world pixel) passes through untouched.
 */
export function smoothDraws(ctx: CanvasRenderingContext2D): void {
  const raw = ctx.drawImage.bind(ctx) as (...a: unknown[]) => void;
  const lowRes = (s: unknown): s is HTMLCanvasElement | HTMLImageElement =>
    s instanceof HTMLCanvasElement || (s instanceof HTMLImageElement && s.complete && s.naturalWidth > 0);
  const size = (s: HTMLCanvasElement | HTMLImageElement) => (s instanceof HTMLImageElement ? [s.naturalWidth, s.naturalHeight] : [s.width, s.height]) as [number, number];
  (ctx as { drawImage: Draw }).drawImage = ((...a: unknown[]) => {
    const src = a[0];
    if (!lowRes(src)) return raw(...a);
    const [w, h] = size(src);
    if (!w || !h) return raw(...a);
    // Dev audit (art/hdLeftovers.ts): a 16px source about to be Scale2x'd, at its world tile (the bake draws in world px).
    const note = (dx: unknown, dy: unknown) => {
      if (AUDIT) noteLeftover('draw', artLabel(src), (dx as number) / 16, (dy as number) / 16);
    };
    if (a.length === 3) return note(a[1], a[2]), raw(smoothed(src), a[1], a[2], w, h);
    if (a.length === 5) {
      const [dw, dh] = [a[3] as number, a[4] as number];
      if (w / Math.abs(dw) >= 1.5 || h / Math.abs(dh) >= 1.5) return raw(...a);
      note(a[1], a[2]);
      return raw(smoothed(src), a[1], a[2], dw, dh);
    }
    if (a.length === 9) {
      const [sx, sy, sw, sh, dx, dy, dw, dh] = a.slice(1) as number[];
      if (sw! / Math.abs(dw!) >= 1.5 || sh! / Math.abs(dh!) >= 1.5) return raw(...a);
      note(dx, dy);
      return raw(smoothed(src), sx! * 2, sy! * 2, sw! * 2, sh! * 2, dx, dy, dw, dh);
    }
    return raw(...a);
  }) as Draw;
}

/**
 * Draw the part of a big 16px layer (painted once, at world px (lx, ly)) that falls in world rect (x, y, w, h),
 * Scale2x'd. Only that part is doubled (with a 1px border, so neighbouring rects meet without a seam).
 */
export function drawSmoothPart(ctx: CanvasRenderingContext2D, layer: HTMLCanvasElement, lx: number, ly: number, x: number, y: number, w: number, h: number): void {
  const ix0 = Math.max(lx, x), iy0 = Math.max(ly, y);
  const ix1 = Math.min(lx + layer.width, x + w), iy1 = Math.min(ly + layer.height, y + h);
  if (ix1 <= ix0 || iy1 <= iy0) return;
  const cx0 = Math.max(lx, ix0 - 1), cy0 = Math.max(ly, iy0 - 1);
  const cx1 = Math.min(lx + layer.width, ix1 + 1), cy1 = Math.min(ly + layer.height, iy1 + 1);
  const crop = document.createElement('canvas');
  crop.width = cx1 - cx0;
  crop.height = cy1 - cy0;
  crop.getContext('2d')!.drawImage(layer, cx0 - lx, cy0 - ly, crop.width, crop.height, 0, 0, crop.width, crop.height);
  const s = scale2x(crop);
  const w2 = ix1 - ix0, h2 = iy1 - iy0;
  const draw = (Object.getPrototypeOf(ctx) as CanvasRenderingContext2D).drawImage; // past smoothDraws: already HD
  draw.call(ctx, s, (ix0 - cx0) * 2, (iy0 - cy0) * 2, w2 * 2, h2 * 2, ix0, iy0, w2, h2);
}

/**
 * Paint something with 16px drawing code on its own canvas, trimmed to what was painted. (x, y, w, h): world
 * rect to paint in (generous); returns the layer and its world position, or null when nothing was painted.
 */
export function paintLayer(x: number, y: number, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): { c: HTMLCanvasElement; x: number; y: number } | null {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = false;
  g.translate(-x, -y);
  paint(g);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let j = 0; j < c.height; j++)
    for (let i = 0; i < c.width; i++)
      if (d[(j * c.width + i) * 4 + 3]! > 0) {
        if (i < x0) x0 = i;
        if (i > x1) x1 = i;
        if (j < y0) y0 = j;
        y1 = j;
      }
  if (x1 < 0) return null;
  const t = document.createElement('canvas');
  t.width = x1 - x0 + 1;
  t.height = y1 - y0 + 1;
  t.getContext('2d')!.drawImage(c, -x0, -y0);
  return { c: t, x: x + x0, y: y + y0 };
}

/**
 * Swap a loaded 16px texture (art/png) for its Scale2x'd copy, keeping its frames (halved: same world size).
 */
export function smoothTexture(textures: Phaser.Textures.TextureManager, key: string): void {
  if (!textures.exists(key)) return;
  const tex = textures.get(key);
  const src = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const frames = tex
    .getFrameNames(false)
    .map((n) => tex.get(n))
    .map((f) => ({ name: f.name, x: f.cutX, y: f.cutY, w: f.cutWidth, h: f.cutHeight }));
  const big = smoothed(src);
  noteSmoothTexture(key, key.startsWith('upright-') ? 'upright' : 'png');
  textures.remove(key);
  const t = textures.addCanvas(key, big)!;
  for (const f of frames) t.add(f.name, 0, f.x * 2, f.y * 2, f.w * 2, f.h * 2);
  halveFrames(t);
}
