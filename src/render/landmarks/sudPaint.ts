import { setShopLabel } from '../hdShopSign';
import { drawText, measureText } from '../../art/font';
import { PALETTE, type PaletteName } from '../../art/palette';
import { RESIDENTIAL, TILE, type BuildingDef, type BuildingKind } from '../../world/types';

/**
 * Canvas helpers shared by the art files of the northern countries (brasil,
 * brasilSul, peru, ecuador, colombia, venezuela, guianas): palette rects
 * pixel by pixel like render/cityBaker.ts, terrain (sky, ridges, foliage),
 * and the parts of a building (roofs, windows, doors, shop fronts) so a new
 * building style is a few lines.
 */

export type Ctx = CanvasRenderingContext2D;
export type { PaletteName };
export { TILE };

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

export const pickC = <T>(xs: readonly T[], h: number): T => xs[Math.floor(h * xs.length) % xs.length]!;

export function alpha(ctx: Ctx, a: number, f: () => void): void {
  ctx.save();
  ctx.globalAlpha = a;
  f();
  ctx.restore();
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

/** A thick straight line. */
export function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, c: PaletteName): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) rect(ctx, x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, c);
}

/** A sagging cable from (x0, y0) to (x1, y1). Returns the point at t (0..1) for cabins. */
export function cable(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number, c: PaletteName = 'night'): (t: number) => { x: number; y: number } {
  const at = (t: number) => ({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag });
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const p = at(i / n);
    px(ctx, p.x, p.y, c);
  }
  return at;
}

/** Pixel-art sky: colour bands with dithered seams. */
export function sky(ctx: Ctx, x: number, y: number, w: number, h: number, bands: PaletteName[]): void {
  const bh = Math.ceil(h / bands.length);
  bands.forEach((c, i) => rect(ctx, x, y + i * bh, w, Math.min(bh, h - i * bh), c));
  for (let i = 1; i < bands.length; i++) for (let xx = x; xx < x + w; xx += 2) px(ctx, xx + (i % 2), y + i * bh - 1, bands[i]!);
}

/** A few pixel clouds. */
export function clouds(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number, n = 4): void {
  for (let k = 0; k < n; k++) {
    const cx = x + Math.floor(hash(seed, k) * w);
    const cy = y + Math.floor(hash(k, seed) * h);
    const cw = 14 + Math.floor(hash(seed + k, 3) * 22);
    rect(ctx, cx, cy, cw, 3, 'paper');
    rect(ctx, cx + 3, cy - 2, cw - 8, 2, 'paper');
    rect(ctx, cx + 6, cy - 4, Math.max(4, cw - 16), 2, 'paper');
    rect(ctx, cx + 1, cy + 3, cw - 2, 1, 'bone');
  }
}

/** Fill under a function: for each column, from f(x) down to `bottom`. */
export function ridge(ctx: Ctx, x0: number, w: number, bottom: number, f: (x: number) => number, color: (x: number, y: number) => PaletteName): void {
  for (let x = Math.round(x0); x < x0 + w; x++) {
    const top = Math.round(f(x));
    for (let y = top; y < bottom; y++) px(ctx, x, y, color(x, y));
  }
}

/** Green hillside: lit where the slope faces left, a sparse texture of tree crowns. */
export function foliage(f: (x: number) => number, lit: PaletteName = 'grass', shade: PaletteName = 'grassDk', dark: PaletteName = 'leaf') {
  return (x: number, y: number): PaletteName => {
    const facing = f(x + 3) < f(x - 3);
    const h = hash(x >> 1, y >> 1);
    if (h < 0.1) return facing ? shade : dark;
    return facing ? lit : shade;
  };
}

/** A snowy volcano cone (El Misti, Cotopaxi, Chimborazo): peak at (cx, top), base half-width `r`, foot at `bottom`. */
export function volcano(ctx: Ctx, cx: number, top: number, r: number, bottom: number, snow = 0.32, rock: [PaletteName, PaletteName] = ['stone', 'slate']): void {
  const H = bottom - top;
  const f = (x: number) => {
    const d = Math.abs(x - cx) / r;
    return top + H * Math.min(1, Math.pow(d, 0.85)) + (d < 0.08 ? 2 : 0);
  };
  for (let x = Math.round(cx - r); x < cx + r; x++) {
    const t = Math.round(f(x));
    const lit = x < cx;
    const snowLine = top + H * snow + (hash(x, 7) - 0.5) * 6;
    for (let y = t; y < bottom; y++) {
      const gully = hash(x, 13) < 0.18 && y < snowLine + 8 + hash(x, 14) * 10;
      px(ctx, x, y, y < snowLine || gully ? (lit ? 'paper' : 'bone') : lit ? rock[0] : rock[1]);
    }
  }
}

/** Brick texture. */
export function brickWall(ctx: Ctx, x: number, y: number, w: number, h: number, base: PaletteName, mortar: PaletteName): void {
  rect(ctx, x, y, w, h, base);
  for (let r = 0; r < h; r += 4) {
    rect(ctx, x, y + r + 3, w, 1, mortar);
    for (let i = ((r / 4) % 2) * 4; i < w; i += 8) rect(ctx, x + i, y + r, 1, 3, mortar);
  }
}

/** Inca masonry: big irregular fitted stones with dark joints. */
export function incaStone(ctx: Ctx, x: number, y: number, w: number, h: number, seed = 1): void {
  rect(ctx, x, y, w, h, 'stone');
  for (let r = 0, yy = y; yy < y + h; r++) {
    const sh = 4 + Math.floor(hash(seed + r, 3) * 4);
    for (let xx = x - Math.floor(hash(r, seed) * 6); xx < x + w; ) {
      const sw = 6 + Math.floor(hash(xx, yy + seed) * 9);
      const c: PaletteName = hash(xx + 1, yy) < 0.3 ? 'fog' : hash(xx, yy + 1) < 0.3 ? 'tileLn' : 'stone';
      const x0 = Math.max(x, xx);
      const x1 = Math.min(x + w, xx + sw);
      rect(ctx, x0, yy, x1 - x0, Math.min(sh, y + h - yy), c);
      rect(ctx, x0, yy, x1 - x0, 1, 'fog');
      rect(ctx, x1 - 1, yy, 1, Math.min(sh, y + h - yy), 'slate');
      xx += sw;
    }
    rect(ctx, x, Math.min(y + h - 1, yy + sh - 1), w, 1, 'slate');
    yy += sh;
  }
}

/** Short text in the pixel font, clipped to its box. */
export function label(ctx: Ctx, text: string, x: number, y: number, c: PaletteName = 'ink'): number {
  drawText(ctx, text, Math.round(x), Math.round(y), PALETTE[c]);
  return measureText(text);
}
export { measureText };

// =============================================================================
// Building parts. A building's tiles: roof rows block.y .. top-1, facade rows
// top .. bottom (one storey a row), door on the bottom row at column b.door.
// =============================================================================

export interface Box {
  /** Roof pixel rect (above the facade). */
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  /** Facade top and height in px. */
  fy: number;
  fh: number;
}

export function box(b: BuildingDef, roofY: number, top: number, bottom: number): Box {
  return { rx: b.x * TILE, ry: roofY * TILE, rw: b.w * TILE, rh: (top - roofY) * TILE, fy: top * TILE, fh: (bottom - top + 1) * TILE };
}

export const isShop = (b: BuildingDef) => !RESIDENTIAL.includes(b.kind);

/** Wall keys -> [wall, trim] (the same keys the city styles use, and a few more). */
export const WALLS: Record<string, [PaletteName, PaletteName]> = {
  cream: ['cream', 'creamDk'],
  rose: ['rose', 'brick'],
  peach: ['peach', 'brick'],
  bone: ['bone', 'fog'],
  celeste: ['celeste', 'blue'],
  sand: ['sand', 'brown'],
  ocre: ['orange', 'brown'],
  white: ['paper', 'fog'],
  gray: ['fog', 'stone'],
  stone: ['stone', 'slate'],
  slate: ['slate', 'night'],
  glass: ['celeste', 'blue'],
  yellow: ['yellow', 'orange'],
  orange: ['orange', 'brick'],
  green: ['grass', 'grassDk'],
  lilac: ['lilac', 'lilacDk'],
  red: ['red', 'brickDk'],
  blue: ['blue', 'navy'],
  navy: ['navy', 'night'],
  brickRaw: ['brick', 'brickDk'],
  brick: ['brick', 'brickDk'],
  brickDk: ['brickDk', 'brownDk'],
  brickLt: ['peach', 'brick'],
};
export const wallOf = (b: BuildingDef): [PaletteName, PaletteName] => WALLS[b.wall] ?? ['cream', 'creamDk'];

/** Flat roof (azotea) with a parapet. */
export function flatRoof(ctx: Ctx, k: Box, base: PaletteName = 'fog', speck: PaletteName = 'stone', lip: PaletteName = 'bone', lipDk: PaletteName = 'stone'): void {
  if (k.rh <= 0) return;
  rect(ctx, k.rx, k.ry, k.rw, k.rh, base);
  for (let i = 0; i < (k.rw * k.rh) / 40; i++) px(ctx, k.rx + Math.floor(hash(k.rx + i * 7, k.ry + i) * k.rw), k.ry + Math.floor(hash(k.rx + i, k.ry + i * 3) * k.rh), speck);
  rect(ctx, k.rx, k.ry, k.rw, 2, lip);
  rect(ctx, k.rx, k.ry, 2, k.rh, lip);
  rect(ctx, k.rx + k.rw - 2, k.ry, 2, k.rh, lipDk);
  rect(ctx, k.rx, k.ry + 2, k.rw, 1, lipDk);
}

/** Pitched clay-tile roof seen from above: rows of barrel tiles, a ridge, eaves over the facade. */
export function clayRoof(ctx: Ctx, k: Box, tile: PaletteName = 'brick', dark: PaletteName = 'brickDk', lit: PaletteName = 'peach'): void {
  if (k.rh <= 0) return;
  rect(ctx, k.rx, k.ry, k.rw, k.rh, tile);
  const ridgeY = k.ry + Math.floor(k.rh / 2);
  for (let y = k.ry; y < k.ry + k.rh; y += 3) {
    rect(ctx, k.rx, y + 2, k.rw, 1, dark);
    for (let x = k.rx + ((y / 3) % 2) * 2; x < k.rx + k.rw; x += 4) px(ctx, x, y, y < ridgeY ? lit : tile);
  }
  rect(ctx, k.rx, ridgeY - 1, k.rw, 2, dark);
  rect(ctx, k.rx, ridgeY - 2, k.rw, 1, lit);
  // Eaves shadow on the facade.
  rect(ctx, k.rx, k.ry + k.rh - 1, k.rw, 1, dark);
  rect(ctx, k.rx, k.ry, 1, k.rh, dark);
  rect(ctx, k.rx + k.rw - 1, k.ry, 1, k.rh, dark);
}

/** Corrugated metal roof (tin): stripes. */
export function tinRoof(ctx: Ctx, k: Box, base: PaletteName = 'fog', groove: PaletteName = 'stone'): void {
  if (k.rh <= 0) return;
  rect(ctx, k.rx, k.ry, k.rw, k.rh, base);
  for (let x = k.rx + 1; x < k.rx + k.rw; x += 3) rect(ctx, x, k.ry, 1, k.rh, groove);
  rect(ctx, k.rx, k.ry + k.rh - 2, k.rw, 2, groove);
}

export function waterTank(ctx: Ctx, x: number, y: number, blue = false): void {
  rect(ctx, x, y, 10, 9, blue ? 'blue' : 'slate');
  rect(ctx, x + 1, y, 8, 2, blue ? 'celeste' : 'stone');
}

/** A window in tile (X, Y): frame, glass, optional shutters and a flower box. */
export function windowAt(ctx: Ctx, X: number, Y: number, o: { frame?: PaletteName; glass?: PaletteName; shutters?: PaletteName; flowers?: boolean; arch?: boolean; bars?: boolean } = {}): void {
  const frame = o.frame ?? 'bone';
  const glass = o.glass ?? 'navy';
  rect(ctx, X + 4, Y + 2, 8, 10, frame);
  rect(ctx, X + 5, Y + 3, 6, 8, glass);
  if (o.arch) {
    px(ctx, X + 4, Y + 2, 'night');
    px(ctx, X + 11, Y + 2, 'night');
    rect(ctx, X + 5, Y + 1, 6, 1, frame);
  }
  rect(ctx, X + 6, Y + 4, 1, 3, 'celeste');
  if (o.bars) for (let j = 6; j < 11; j += 2) rect(ctx, X + j, Y + 3, 1, 8, 'night');
  if (o.shutters) {
    rect(ctx, X + 1, Y + 2, 3, 10, o.shutters);
    rect(ctx, X + 12, Y + 2, 3, 10, o.shutters);
  }
  if (o.flowers) {
    rect(ctx, X + 3, Y + 11, 10, 2, 'brown');
    for (let j = 0; j < 5; j++) px(ctx, X + 4 + j * 2, Y + 10, pickC(['red', 'rose', 'yellow', 'lilac', 'paper'] as const, hash(X + j, Y)));
    for (let j = 0; j < 5; j++) px(ctx, X + 3 + j * 2, Y + 11, 'grassDk');
  }
}

/** A door in tile (X, Y) on the bottom row. */
export function doorAt(ctx: Ctx, X: number, Y: number, wood: PaletteName = 'brown', frame: PaletteName = 'bone', arch = false): void {
  rect(ctx, X + 3, Y + 1, 10, 15, frame);
  rect(ctx, X + 4, Y + 3, 8, 13, wood === 'brown' ? 'brownDk' : wood);
  rect(ctx, X + 5, Y + 4, 3, 11, wood);
  rect(ctx, X + 8, Y + 4, 3, 11, wood);
  if (arch) {
    rect(ctx, X + 4, Y + 2, 8, 1, frame);
    rect(ctx, X + 5, Y + 1, 6, 1, frame);
    px(ctx, X + 3, Y + 1, 'night');
    px(ctx, X + 12, Y + 1, 'night');
  }
  px(ctx, X + 9, Y + 10, 'yellow');
}

const AWNINGS: Partial<Record<BuildingKind, [PaletteName, PaletteName]>> = {
  kiosco: ['red', 'paper'],
  panaderia: ['orange', 'paper'],
  carniceria: ['red', 'paper'],
  verduleria: ['grassDk', 'paper'],
  cafe: ['brownDk', 'cream'],
  veterinaria: ['celeste', 'paper'],
};

/** Shop front on the bottom row: shelves, striped awning, and a sign with a local name on the floor above. */
export function shopFront(ctx: Ctx, b: BuildingDef, bottom: number, top: number, signs: Partial<Record<BuildingKind, string>>): void {
  const X = b.x * TILE;
  const Y = bottom * TILE;
  const W = b.w * TILE;
  const [a1, a2] = AWNINGS[b.kind] ?? ['red', 'paper'];
  rect(ctx, X + 1, Y + 4, W - 2, 10, 'navy');
  for (let i = 3; i < W - 3; i += 5) rect(ctx, X + i, Y + 9, 3, 3, (i / 5) % 2 ? a1 : 'yellow');
  rect(ctx, X + 1, Y + 8, W - 2, 1, 'celeste');
  rect(ctx, X, Y + 14, W, 2, 'stone');
  for (let i = 0; i < W; i += 4) rect(ctx, X + i, Y, 2, 4, a1), rect(ctx, X + i + 2, Y, 2, 4, a2);
  const text = signs[b.kind];
  if (!text || bottom - 1 < top) return;
  setShopLabel(b, text);
  const tw = measureText(text);
  const bw = Math.min(W - 2, tw + 6);
  const bx = X + Math.floor((W - bw) / 2);
  const by = (bottom - 1) * TILE + 5;
  rect(ctx, bx, by, bw, 11, 'ink');
  rect(ctx, bx + 1, by + 1, bw - 2, 9, 'paper');
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx + 1, by + 1, bw - 2, 9);
  ctx.clip();
  drawText(ctx, text, bx + Math.max(2, Math.floor((bw - tw) / 2)), by + 1, PALETTE[a1 === 'paper' ? 'red' : a1]);
  ctx.restore();
}

/** Plinth along the bottom of a facade and its side edges. */
export function facadeEdges(ctx: Ctx, k: Box, edge: PaletteName, plinth: PaletteName = 'stone'): void {
  rect(ctx, k.rx, k.fy + k.fh - 2, k.rw, 2, plinth);
  rect(ctx, k.rx, k.fy, 1, k.fh, edge);
  rect(ctx, k.rx + k.rw - 1, k.fy, 1, k.fh, edge);
}

/** Palm-like tropical tree drawn straight into a backdrop (for crowds of trees, use the 'palm' prop). */
export function backdropPalm(ctx: Ctx, x: number, foot: number, h: number, lean = 0): void {
  for (let y = 0; y < h; y++) px(ctx, x + Math.round((lean * y) / h), foot - y, y % 3 ? 'brown' : 'brownDk');
  const tx = x + lean;
  const ty = foot - h;
  for (const [dx, dy] of [[-6, 2], [6, 2], [-4, -2], [4, -2], [-7, 4], [7, 4], [0, -3]] as const) line(ctx, tx, ty, tx + dx, ty + dy, 1, 'grassDk');
  rect(ctx, tx - 1, ty - 1, 3, 2, 'leaf');
}

/** A clump of jungle canopy (round crowns). */
export function canopy(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  for (let k = 0; k < (w * h) / 60; k++) {
    const cx = x + hash(seed, k) * w;
    const cy = y + hash(k, seed) * h;
    const r = 4 + hash(k + seed, 9) * 6;
    ellipse(ctx, cx, cy, r, r * 0.8, (xx, yy) => (yy < cy - r * 0.3 ? (hash(xx, yy) < 0.2 ? 'grass' : 'grassDk') : hash(xx >> 1, yy >> 1) < 0.15 ? 'grassDk' : 'leaf'));
  }
}
