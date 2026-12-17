import { drawText, measureText } from '../../art/font';
import { PALETTE, type PaletteName } from '../../art/palette';
import { fillGroundTex } from '../wangGround';
import { HD } from '../../art/hdArt';

/**
 * Canvas helpers shared by the Cono Sur art files (argentina, uruguay, chile,
 * paraguay, bolivia): palette rects pixel by pixel, plus a handful of extra
 * warm tones the 34-colour palette lacks (lapacho pink, wine, snow shadow...).
 * Nothing here registers anything.
 */

export type Ctx = CanvasRenderingContext2D;

/** Extra colours, only for baked scenery (sprites stay on the palette). */
export const EXTRA = {
  lapacho: '#e27bb0',
  lapachoDk: '#b8528c',
  lapachoLt: '#f4a9cf',
  wine: '#7a2f4a',
  vine: '#6f9a3a',
  snowSh: '#c9d6e6',
  ice: '#dfe9f3',
  teal: '#3f9c9a',
  tealDk: '#2b6f73',
  lake: '#2f7fb8',
  lakeDk: '#1f5f94',
  lakeLt: '#6fb5e0',
  sea: '#2f6fae',
  seaDk: '#21508a',
  rockDk: '#3d3a46',
  pine: '#2f5a3a',
  pineDk: '#20402c',
  ochre: '#c98b3a',
  terra: '#c2643c',
  gold: '#e9b949',
  magenta: '#c64b8c',
  violet: '#6e4fa3',
  lime: '#a6c34a',
  dusk: '#f1c7a3',
} as const;

export type Paint = PaletteName | keyof typeof EXTRA;

export const col = (c: Paint): string => (c in PALETTE ? PALETTE[c as PaletteName] : EXTRA[c as keyof typeof EXTRA]);

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, c: Paint): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = col(c);
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function px(ctx: Ctx, x: number, y: number, c: Paint): void {
  ctx.fillStyle = col(c);
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** Deterministic 0..1 noise. */
export function hash(x: number, y: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function alpha(ctx: Ctx, a: number, f: () => void): void {
  ctx.save();
  ctx.globalAlpha = a;
  f();
  ctx.restore();
}

/** A straight line w px thick. */
export function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, c: Paint, w = 1): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) rect(ctx, x0 + ((x1 - x0) * i) / n - (w - 1) / 2, y0 + ((y1 - y0) * i) / n - (w - 1) / 2, w, w, c);
}

/** Filled ellipse; `c` may vary per pixel (null: skip). */
export function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, c: Paint | ((x: number, y: number) => Paint | null)): void {
  for (let y = Math.round(cy - ry); y < Math.round(cy + ry); y++) {
    const dy = (y + 0.5 - cy) / ry;
    if (Math.abs(dy) > 1) continue;
    const w = rx * Math.sqrt(1 - dy * dy);
    const xa = Math.round(cx - w);
    const xb = Math.round(cx + w);
    if (typeof c === 'string') rect(ctx, xa, y, xb - xa, 1, c);
    else
      for (let x = xa; x < xb; x++) {
        const k = c(x, y);
        if (k) px(ctx, x, y, k);
      }
  }
}

/** Sky bands: a pixel-art gradient with dithered seams. */
export function sky(ctx: Ctx, x: number, y: number, w: number, h: number, bands: Paint[]): void {
  const bh = Math.ceil(h / bands.length);
  bands.forEach((c, i) => rect(ctx, x, y + i * bh, w, Math.min(bh, h - i * bh), c));
  for (let i = 1; i < bands.length; i++) for (let xx = x; xx < x + w; xx += 2) px(ctx, xx + (i % 2), y + i * bh - 1, bands[i]!);
}

/** A few puffy pixel clouds. */
export function clouds(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number, n = 4): void {
  for (let k = 0; k < n; k++) {
    const cx = x + Math.floor(hash(seed + k, 1) * (w - 40)) + 20;
    const cy = y + Math.floor(hash(seed + k, 2) * Math.max(1, h - 10)) + 5;
    const r = 6 + Math.floor(hash(seed + k, 3) * 6);
    ellipse(ctx, cx, cy, r * 1.8, r * 0.7, 'paper');
    ellipse(ctx, cx - r, cy + 1, r, r * 0.5, 'paper');
    ellipse(ctx, cx + r * 0.6, cy - r * 0.3, r, r * 0.6, 'paper');
    rect(ctx, cx - r * 2, cy + r * 0.5, r * 4, 1, 'bone');
  }
}

/** Fill under a function: for each column x0..x0+w-1, from f(x) down to `bottom`. */
export function ridge(ctx: Ctx, x0: number, w: number, bottom: number, f: (x: number) => number, color: (x: number, y: number) => Paint): void {
  for (let x = x0; x < x0 + w; x++) {
    const top = Math.round(f(x));
    for (let y = top; y < bottom; y++) px(ctx, x, y, color(x, y));
  }
}

export interface RangeOpts {
  seed: number;
  /** Peak spacing and height (px). */
  spacing?: number;
  minH?: number;
  maxH?: number;
  /** Fraction of the peak covered in snow (0 = none). */
  snow?: number;
  rock?: Paint;
  rockSh?: Paint;
  snowLit?: Paint;
  snowSh?: Paint;
}

/** A jagged range of peaks, lit from the left, snow on top. Height measured up from `base`. */
export function range(ctx: Ctx, X: number, base: number, W: number, o: RangeOpts): void {
  const sp = o.spacing ?? 70;
  const minH = o.minH ?? 50;
  const maxH = o.maxH ?? 90;
  const peaks: { x: number; h: number; s: number }[] = [];
  for (let i = -1; i < W / sp + 1; i++) {
    peaks.push({ x: X + i * sp + Math.floor(hash(i + o.seed, 77) * sp * 0.6), h: minH + Math.floor(hash(i, 5 + o.seed) * (maxH - minH)), s: 0.8 + hash(i, 9 + o.seed) * 0.6 });
  }
  for (let x = X; x < X + W; x++) {
    let best = peaks[0]!;
    let hBest = -1;
    for (const p of peaks) {
      const h = p.h - Math.abs(x - p.x) * p.s;
      if (h > hBest) {
        hBest = h;
        best = p;
      }
    }
    const top = base - Math.max(6, Math.round(hBest));
    const lit = x < best.x;
    const snowLine = top + Math.round(best.h * (o.snow ?? 0.4) + (hash(x, 3 + o.seed) - 0.5) * 6);
    for (let y = top; y < base; y++) {
      const snow = y < snowLine;
      px(ctx, x, y, snow ? (lit ? (o.snowLit ?? 'paper') : (o.snowSh ?? 'snowSh')) : lit ? (o.rock ?? 'fog') : (o.rockSh ?? 'stone'));
    }
    if ((o.snow ?? 0.4) > 0 && hash(x, 11 + o.seed) < 0.15)
      for (let y = snowLine; y < Math.min(base, snowLine + 5 + Math.floor(hash(x, 12) * 8)); y++) px(ctx, x, y, lit ? 'bone' : 'snowSh');
  }
}

/** Water surface with ripples (overlays a 'W' area). */
export function water(ctx: Ctx, X: number, Y: number, W: number, H: number, deep: Paint, base: Paint, light: Paint, seed = 0): void {
  // PixelLab water when loaded: the Paraguay and other silty rivers are brown; Patagonian lakes, the
  // Beagle and the Pacific are cold deep blue. Fewer painted ripples over the texture.
  const kind = base === 'tileDk' || base === 'brown' ? 'water-plata' : 'water-pacific';
  if (typeof base === 'string' && fillGroundTex(ctx, kind, X, Y, W, H)) {
    // HD: the 32px water has its own wavelets (tools/pixellab/terrain_hd.py).
    for (let k = 0; k < (HD ? 0 : (W * H) / 260); k++) {
      const h = hash(k + seed, 31);
      rect(ctx, X + Math.floor(h * W), Y + Math.floor(hash(k, 32 + seed) * H), 2 + Math.floor(h * 4), 1, light);
    }
    return;
  }
  rect(ctx, X, Y, W, H, base);
  for (let y = Y + 10; y < Y + H; y += 2) for (let x = X; x < X + W; x += 2) if (hash(x + seed, y) < Math.min(0.6, (y - Y) / 120)) px(ctx, x + (y % 4 ? 1 : 0), y, deep);
  for (let k = 0; k < (W * H) / 90; k++) {
    const h = hash(k + seed, 31);
    rect(ctx, X + Math.floor(h * W), Y + Math.floor(hash(k, 32 + seed) * H), 2 + Math.floor(h * 5), 1, light);
  }
}

/** A tiny person seen from the front (feet at y). */
export function person(ctx: Ctx, x: number, y: number, seed: number, shirt?: Paint): void {
  const shirts: Paint[] = ['red', 'celeste', 'yellow', 'grassDk', 'paper', 'orange', 'lilac', 'blue'];
  const hairs: Paint[] = ['brownDk', 'night', 'sand', 'fog', 'brown'];
  const s = shirt ?? shirts[Math.floor(hash(seed, 2) * shirts.length)]!;
  rect(ctx, x, y - 12, 4, 2, hairs[Math.floor(hash(seed, 3) * hairs.length)]!);
  rect(ctx, x, y - 10, 4, 3, hash(seed, 4) < 0.5 ? 'skin' : 'skinDk');
  rect(ctx, x - 1, y - 7, 6, 4, s);
  rect(ctx, x, y - 3, 4, 3, hash(seed, 5) < 0.5 ? 'navy' : 'slate');
  rect(ctx, x + 1, y - 1, 1, 1, 'ink');
}

/** Text on a little board. */
export function sign(ctx: Ctx, text: string, cx: number, y: number, fg: Paint = 'ink', bg: Paint = 'paper', frame: Paint = 'ink'): void {
  const tw = measureText(text);
  const x = Math.round(cx - tw / 2) - 3;
  rect(ctx, x, y, tw + 6, 11, frame);
  rect(ctx, x + 1, y + 1, tw + 4, 9, bg);
  drawText(ctx, text, x + 3, y + 1, col(fg));
}

/** Bare text. */
export function text(ctx: Ctx, t: string, cx: number, y: number, c: Paint): void {
  drawText(ctx, t, Math.round(cx - measureText(t) / 2), y, col(c));
}

/** A round leafy crown on a trunk (baked trees inside landmarks). */
export function roundTree(ctx: Ctx, x: number, y: number, r: number, lit: Paint = 'grass', shade: Paint = 'grassDk', dark: Paint = 'leaf'): void {
  rect(ctx, x - 1, y - r, 3, r, 'brown');
  ellipse(ctx, x, y - r - r * 0.6, r, r * 0.85, (xx, yy) => {
    const h = hash(xx >> 1, yy >> 1);
    const left = xx < x - r * 0.2 && yy < y - r - r * 0.5;
    return h < 0.12 ? dark : left ? lit : h < 0.55 ? shade : lit;
  });
}

/** A conifer, optionally with snow on its tiers. */
export function pineTree(ctx: Ctx, x: number, y: number, h: number, snow = false): void {
  rect(ctx, x - 1, y - 3, 2, 3, 'brownDk');
  for (let j = 0; j < h; j++) {
    const yy = y - 3 - j;
    const w = Math.max(1, Math.round(((h - j) / h) * (h * 0.38) + ((j % 4) === 0 ? 1 : 0)));
    rect(ctx, x - w, yy, w * 2, 1, j % 4 === 3 ? 'pineDk' : 'pine');
    if (snow && j % 4 === 0) rect(ctx, x - w, yy, Math.max(1, w), 1, 'paper');
    px(ctx, x + w - 1, yy, 'pineDk');
  }
  if (snow) px(ctx, x, y - 3 - h, 'paper');
}

/** A canvas-wide rectangle of cobbles (Colonia, Sucre, Salta). */
export function cobbles(ctx: Ctx, X: number, Y: number, W: number, H: number, base: Paint = 'stone', dark: Paint = 'slate', lit: Paint = 'fog'): void {
  rect(ctx, X, Y, W, H, base);
  for (let y = Y; y < Y + H; y += 4)
    for (let x = X + ((y / 4) % 2 ? 2 : 0); x < X + W; x += 5) {
      px(ctx, x, y, dark);
      px(ctx, x + 1, y + 1, lit);
      if (hash(x, y) < 0.3) px(ctx, x + 2, y + 2, dark);
    }
}
