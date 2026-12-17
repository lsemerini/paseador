import { drawText, measureText } from '../art/font';
import { PALETTE, type PaletteName } from '../art/palette';
import { BA_LANDMARK_SIZE as S } from '../world/baLandmarks';
import { TILE } from '../world/types';
import { fillGroundTex } from './wangGround';

/**
 * Buenos Aires landmarks (world/baLandmarks.ts, places/nordelta.ts), painted
 * into the baked map like the cities' ones in cityBaker.ts: palette rects,
 * pixel by pixel. (X, Y) is the top-left pixel of the landmark's stencil;
 * tall things (towers, the monument) may rise a little above it.
 */

type Ctx = CanvasRenderingContext2D;

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, c: PaletteName): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function px(ctx: Ctx, x: number, y: number, c: PaletteName): void {
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function hash(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Filled ellipse, row by row; `color` may vary per pixel. */
function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: PaletteName | ((x: number, y: number) => PaletteName | null), half?: 'top' | 'bottom'): void {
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

function alpha(ctx: Ctx, a: number, f: () => void): void {
  ctx.save();
  ctx.globalAlpha = a;
  f();
  ctx.restore();
}

/** A thick straight line (legs, stems, leashes). */
function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, c: PaletteName): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) rect(ctx, x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, c);
}

/** Text centred on cx. */
function label(ctx: Ctx, text: string, cx: number, y: number, c: PaletteName): void {
  drawText(ctx, text, Math.round(cx - measureText(text) / 2), Math.round(y), PALETTE[c]);
}

/** A sign board with centred text: ink frame, fill, text. Returns its width. */
function board(ctx: Ctx, text: string, cx: number, y: number, fill: PaletteName, ink: PaletteName, frame: PaletteName = 'ink'): number {
  const w = measureText(text) + 6;
  const x = Math.round(cx - w / 2);
  rect(ctx, x, y, w, 10, frame);
  rect(ctx, x + 1, y + 1, w - 2, 8, fill);
  label(ctx, text, cx, y + 1, ink);
  return w;
}

/** Text drawn at 2x (big letters on a facade). */
function bigText(ctx: Ctx, text: string, cx: number, y: number, c: PaletteName): void {
  const w = measureText(text);
  const tmp = document.createElement('canvas');
  tmp.width = w + 2;
  tmp.height = 9;
  drawText(tmp.getContext('2d')!, text, 0, 0, PALETTE[c]);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tmp, Math.round(cx - w), Math.round(y), tmp.width * 2, tmp.height * 2);
  ctx.restore();
}

/** Still pond water with ripples; rounded corners left as lawn. */
function pond(ctx: Ctx, x: number, y: number, w: number, h: number, base: PaletteName = 'blue', light: PaletteName = 'celeste'): void {
  const r = 5;
  for (let j = 0; j < h; j++) {
    const dy = j < r ? r - j : j >= h - r ? j - (h - r - 1) : 0;
    const inset = dy ? Math.round(r - Math.sqrt(Math.max(0, r * r - dy * dy))) : 0;
    // Palermo's lagos are green-brown, not pool blue (PixelLab texture when loaded).
    if (!fillGroundTex(ctx, 'water-lake', x + inset, y + j, w - inset * 2, 1)) rect(ctx, x + inset, y + j, w - inset * 2, 1, base);
    // Bank: a muddy rim and the shade of the lawn edge.
    px(ctx, x + inset, y + j, 'tileLn');
    px(ctx, x + w - inset - 1, y + j, 'tileLn');
  }
  rect(ctx, x + r, y, w - r * 2, 1, 'tileLn');
  rect(ctx, x + r, y + 1, w - r * 2, 2, 'navy');
  rect(ctx, x + r, y + h - 1, w - r * 2, 1, 'tileLn');
  for (let k = 0; k < (w * h) / 90; k++) {
    const rx = x + 6 + Math.floor(hash(x + k, y) * (w - 16));
    const ry = y + 5 + Math.floor(hash(y + k * 3, x) * (h - 10));
    rect(ctx, rx, ry, 3 + Math.floor(hash(k, 9) * 3), 1, light);
  }
}

/** Rose bushes: dark green clumps dotted with blooms. */
function roses(ctx: Ctx, x: number, y: number, w: number, seed: number): void {
  const blooms: PaletteName[] = ['red', 'rose', 'paper', 'yellow', 'red', 'peach'];
  for (let i = 0; i < w; i += 7) {
    const cx = x + i + 3;
    ellipse(ctx, cx, y + 5, 4, 4, 'leaf');
    ellipse(ctx, cx - 1, y + 4, 3, 3, 'grassDk');
    for (let k = 0; k < 4; k++) px(ctx, cx - 3 + Math.floor(hash(i + k, seed) * 6), y + 2 + Math.floor(hash(seed, i * 3 + k) * 5), blooms[Math.floor(hash(i, k + seed) * blooms.length)]!);
  }
}

/** Brick wall with mortar courses. */
function brickWall(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  rect(ctx, x, y, w, h, 'brick');
  for (let j = 3; j < h; j += 4) rect(ctx, x, y + j, w, 1, 'brickDk');
  for (let j = 0; j < h; j += 4) for (let i = ((j / 4) % 2) * 4; i < w; i += 8) px(ctx, x + i, y + j + 1, 'brickDk');
}

/** Tall window with a white frame and a glint. */
function window(ctx: Ctx, x: number, y: number, w: number, h: number, arch = false): void {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, 'bone');
  rect(ctx, x, y, w, h, 'navy');
  if (arch) {
    px(ctx, x, y, 'bone');
    px(ctx, x + w - 1, y, 'bone');
  }
  rect(ctx, x + 1, y + 1, 1, Math.max(1, h - 3), 'blue');
  rect(ctx, x, y + Math.floor(h / 2), w, 1, 'bone');
}

function clock(ctx: Ctx, cx: number, cy: number, r: number): void {
  ellipse(ctx, cx, cy, r + 1, r + 1, 'ink');
  ellipse(ctx, cx, cy, r, r, 'paper');
  rect(ctx, cx, cy - r + 1, 1, r - 1, 'ink');
  rect(ctx, cx, cy, r - 1, 1, 'ink');
}

/** Contact shadow. */
function shadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, a = 0.25): void {
  alpha(ctx, a, () => ellipse(ctx, cx, cy, rx, ry, 'ink'));
}

// =============================================================================
// Villa del Parque
// =============================================================================

/** Facultad de Agronomía: English-style brick pavilion with a clock tower, lawn, fence and gate. */
function fauba(ctx: Ctx, X: number, Y: number): void {
  const L = X + 32;
  const R = X + 80;
  const cx = X + 56;
  // Low hedges flanking the pavilion.
  for (const hx of [X + 18, X + 82]) {
    rect(ctx, hx, Y + 22, 12, 56, 'leaf');
    for (let y = Y + 22; y < Y + 78; y += 4) rect(ctx, hx + 1, y, 9, 2, 'grassDk');
  }
  // Roof: slate, hipped, with a front gable on each side of the tower.
  for (let y = 18; y < 44; y++) {
    const t = (y - 18) / 26;
    const a = Math.round(L + 8 - 10 * t);
    const b = Math.round(R - 8 + 10 * t);
    rect(ctx, a, Y + y, b - a, 1, (y - 18) % 4 === 3 ? 'night' : 'slate');
    rect(ctx, a, Y + y, Math.round((b - a) * 0.4), 1, (y - 18) % 4 === 3 ? 'slate' : 'stone');
  }
  rect(ctx, L + 8, Y + 17, R - L - 16, 2, 'night');
  for (const gx of [L, R - 16]) {
    for (let j = 0; j < 16; j++) {
      const half = Math.round((j * 8) / 16);
      rect(ctx, gx + 8 - half, Y + 28 + j, half * 2 + 1, 1, 'brick');
      px(ctx, gx + 8 - half, Y + 28 + j, 'bone');
      px(ctx, gx + 8 + half, Y + 28 + j, 'bone');
    }
    window(ctx, gx + 6, Y + 36, 5, 6, true);
  }
  // Chimneys.
  rect(ctx, L + 4, Y + 10, 5, 12, 'brickDk');
  rect(ctx, L + 3, Y + 9, 7, 2, 'stone');
  rect(ctx, R - 9, Y + 12, 5, 10, 'brickDk');
  rect(ctx, R - 10, Y + 11, 7, 2, 'stone');
  // Facade: two storeys of brick with white stone bands.
  brickWall(ctx, L - 2, Y + 44, 52, 36);
  rect(ctx, L - 3, Y + 44, 54, 2, 'bone');
  rect(ctx, L - 2, Y + 61, 52, 2, 'bone');
  rect(ctx, R - 3, Y + 46, 3, 34, 'brickDk');
  for (const wx of [L + 2, L + 10, R - 15, R - 7]) {
    window(ctx, wx, Y + 49, 4, 9, true);
    window(ctx, wx, Y + 66, 4, 10, true);
  }
  // Clock tower in the middle.
  const tx = cx - 8;
  brickWall(ctx, tx, Y + 2, 16, 60);
  rect(ctx, tx, Y + 2, 2, 60, 'bone');
  rect(ctx, tx + 14, Y + 2, 2, 60, 'creamDk');
  rect(ctx, tx - 1, Y + 20, 18, 2, 'bone');
  clock(ctx, cx, Y + 11, 4);
  window(ctx, tx + 5, Y + 28, 6, 10, true);
  for (let j = 0; j < 12; j++) {
    const a = tx - 1 + Math.round((11 - j) * 0.75);
    const w = 18 - Math.round((11 - j) * 1.5);
    rect(ctx, a, Y - 9 + j, w, 1, j % 3 === 2 ? 'night' : 'slate');
    rect(ctx, a, Y - 9 + j, Math.ceil(w / 2), 1, j % 3 === 2 ? 'slate' : 'stone');
  }
  rect(ctx, cx - 1, Y - 15, 2, 7, 'night');
  rect(ctx, cx - 3, Y - 13, 6, 1, 'night');
  // Entrance: arched door and steps.
  rect(ctx, cx - 5, Y + 64, 10, 14, 'bone');
  rect(ctx, cx - 4, Y + 66, 8, 12, 'brownDk');
  rect(ctx, cx - 3, Y + 67, 2, 10, 'brown');
  rect(ctx, cx + 1, Y + 67, 2, 10, 'brown');
  rect(ctx, cx - 9, Y + 78, 18, 2, 'fog');
  rect(ctx, cx - 11, Y + 80, 22, 2, 'stone');
  shadow(ctx, cx, Y + 82, 28, 2, 0.2);
  // Iron fence on its brick base and the gate, along the street.
  const fy = Y + 144;
  for (const [a, b] of [[X + 32, X + 48], [X + 64, X + 80]] as const) {
    rect(ctx, a, fy + 2, b - a, 1, 'night');
    rect(ctx, a, fy + 9, b - a, 1, 'night');
    for (let x = a + 1; x < b; x += 3) {
      rect(ctx, x, fy + 1, 1, 10, 'night');
      px(ctx, x, fy, 'slate');
    }
    brickWall(ctx, a, fy + 11, b - a, 4);
    rect(ctx, a, fy + 11, b - a, 1, 'bone');
  }
  for (const p of [X + 32, X + 43, X + 64, X + 75]) {
    rect(ctx, p, fy - 6, 5, 21, 'brick');
    rect(ctx, p + 3, fy - 6, 2, 21, 'brickDk');
    rect(ctx, p - 1, fy - 8, 7, 2, 'bone');
  }
  // The gate's iron arch with the sign.
  for (let i = 0; i <= 17; i++) px(ctx, X + 47 + i, fy - 10 - Math.round(4 * Math.sin((i / 17) * Math.PI)), 'night');
  board(ctx, 'AGRONOMÍA', cx, fy - 26, 'leaf', 'paper', 'ink');
  rect(ctx, X + 45, fy - 16, 1, 8, 'night');
  rect(ctx, X + 66, fy - 16, 1, 8, 'night');
}

/** Parroquia Santa Ana: cream Italianate facade, a central bell tower, the nave's tiled roof behind. */
function santaAna(ctx: Ctx, X0: number, Y: number): void {
  // The church stands on columns 0-4 (beside the plaza); its drawing is laid out from column 1.
  const X = X0 - 16;
  const L = X + 16;
  const R = X + 96;
  const cx = X + 56;
  // Nave roof (ridge running away from us).
  for (let y = 30; y < 66; y++) {
    rect(ctx, L + 4, Y + y, 36, 1, (y % 3 === 0 ? 'brick' : 'peach'));
    rect(ctx, cx, Y + y, 36, 1, (y % 3 === 0 ? 'brickDk' : 'brick'));
  }
  rect(ctx, cx - 1, Y + 30, 2, 36, 'brickDk');
  rect(ctx, L + 4, Y + 30, 72, 1, 'creamDk');
  // A small dome over the crossing.
  ellipse(ctx, cx, Y + 40, 11, 9, (x) => (x < cx - 3 ? 'fog' : x < cx + 4 ? 'stone' : 'slate'), 'top');
  rect(ctx, cx - 12, Y + 40, 24, 3, 'cream');
  rect(ctx, cx - 1, Y + 26, 2, 6, 'yellow');
  rect(ctx, cx - 3, Y + 28, 6, 1, 'yellow');
  // Facade.
  rect(ctx, L, Y + 66, 80, 46, 'cream');
  rect(ctx, R - 8, Y + 66, 8, 46, 'creamDk');
  for (const p of [L, L + 14, R - 22, R - 8]) {
    rect(ctx, p + 1, Y + 66, 4, 46, 'bone');
    rect(ctx, p + 4, Y + 66, 1, 46, 'creamDk');
  }
  // Side volutes stepping up to the tower.
  for (const [a, dir] of [[L, 1], [R, -1]] as const)
    for (let i = 0; i < 26; i++) {
      const h = Math.round(4 + i * 0.35);
      rect(ctx, a + dir * i - (dir < 0 ? 1 : 0), Y + 66 - h, 1, h, 'cream');
      px(ctx, a + dir * i - (dir < 0 ? 1 : 0), Y + 66 - h, 'bone');
    }
  rect(ctx, L - 1, Y + 66, 82, 2, 'bone');
  // Side portals and stained-glass windows.
  for (const wx of [L + 7, R - 15]) {
    rect(ctx, wx - 1, Y + 76, 10, 16, 'bone');
    rect(ctx, wx, Y + 77, 8, 15, 'navy');
    for (let k = 0; k < 7; k++) px(ctx, wx + 1 + Math.floor(hash(wx, k) * 6), Y + 79 + Math.floor(hash(k, wx) * 11), (['red', 'yellow', 'celeste', 'lilac'] as const)[k % 4]!);
    rect(ctx, wx + 1, Y + 100, 6, 12, 'brownDk');
    rect(ctx, wx, Y + 98, 8, 2, 'bone');
  }
  // The bell tower.
  const tx = cx - 10;
  rect(ctx, tx, Y + 2, 20, 110, 'cream');
  rect(ctx, tx + 15, Y + 2, 5, 110, 'creamDk');
  rect(ctx, tx, Y + 2, 2, 110, 'bone');
  rect(ctx, tx - 2, Y + 18, 24, 2, 'bone');
  rect(ctx, tx - 2, Y + 38, 24, 2, 'bone');
  // Belfry with the bell.
  rect(ctx, tx + 4, Y + 22, 12, 15, 'night');
  ellipse(ctx, tx + 10, Y + 22, 6, 3, 'night', 'top');
  rect(ctx, tx + 7, Y + 26, 6, 6, 'yellow');
  rect(ctx, tx + 6, Y + 31, 8, 2, 'orange');
  px(ctx, tx + 8, Y + 27, 'paper');
  // Clock.
  clock(ctx, cx, Y + 48, 5);
  // Spire.
  for (let j = 0; j < 18; j++) {
    const half = Math.round(10 - j * 0.55);
    rect(ctx, cx - half, Y + 18 - j, half * 2, 1, 'slate');
    rect(ctx, cx - half, Y + 18 - j, Math.max(1, half - 2), 1, 'stone');
  }
  rect(ctx, cx - 1, Y - 8, 2, 9, 'yellow');
  rect(ctx, cx - 3, Y - 5, 6, 2, 'yellow');
  // Frieze with the name.
  rect(ctx, L + 2, Y + 66, 76, 10, 'bone');
  rect(ctx, L + 2, Y + 75, 76, 1, 'creamDk');
  label(ctx, 'SANTA ANA', cx, Y + 67, 'brownDk');
  // Rose window and main door.
  ellipse(ctx, cx, Y + 83, 6, 6, 'bone');
  ellipse(ctx, cx, Y + 83, 5, 5, 'navy');
  for (const [dx, dy, c] of [[0, -3, 'red'], [3, 0, 'yellow'], [0, 3, 'celeste'], [-3, 0, 'lilac'], [0, 0, 'paper']] as const) px(ctx, cx + dx, Y + 83 + dy, c);
  ellipse(ctx, cx, Y + 94, 8, 6, 'bone', 'top');
  rect(ctx, cx - 8, Y + 94, 16, 18, 'bone');
  ellipse(ctx, cx, Y + 95, 6, 5, 'brownDk', 'top');
  rect(ctx, cx - 6, Y + 95, 12, 17, 'brownDk');
  rect(ctx, cx - 5, Y + 97, 4, 14, 'brown');
  rect(ctx, cx + 1, Y + 97, 4, 14, 'brown');
  // Steps of the atrio.
  rect(ctx, cx - 22, Y + 112, 44, 2, 'paper');
  rect(ctx, cx - 26, Y + 114, 52, 2, 'bone');
  rect(ctx, cx - 30, Y + 116, 60, 2, 'fog');
  rect(ctx, cx - 30, Y + 118, 60, 1, 'stone');
}

/** Estación Villa del Parque: brick station house, platform and green canopy on the tracks, a San Martín train. */
function estacion(ctx: Ctx, X: number, Y: number): void {
  // Platform (andén) on the near track (tile 72), long beyond the house.
  const pa = X + 80;
  const pb = X + 96;
  for (let y = Y - 56; y < Y + 216; y++) rect(ctx, pa, y, pb - pa, 1, (y - Y) % 8 === 0 ? 'stone' : 'fog');
  rect(ctx, pa, Y - 56, 1, 272, 'stone');
  rect(ctx, pb - 4, Y - 56, 2, 272, 'yellow');
  rect(ctx, pb - 2, Y - 56, 2, 272, 'bone');
  rect(ctx, pb, Y - 56, 1, 272, 'slate');
  for (const [y0, dir] of [[Y - 56, -1], [Y + 216, 1]] as const)
    for (let i = 0; i < 5; i++) rect(ctx, pa + i, y0 + (dir < 0 ? -i - 1 : i), pb - pa - i * 2, 1, 'stone');
  // The San Martín train, stopped at the platform on its own track (tile 73).
  const tx = X + 98;
  // Its track runs the whole length of the railway band (map rows 0-41).
  const t0 = 0;
  const t1 = 42 * TILE;
  for (let y = t0; y < t1; y += 4) rect(ctx, tx - 1, y, 14, 2, 'brownDk');
  for (const [dx, c] of [[2, 'fog'], [3, 'slate'], [9, 'fog'], [10, 'slate']] as const) rect(ctx, tx + dx, t0, 1, t1 - t0, c);
  // San Martín livery: white roofs, light-blue bands, the windows showing along the sides.
  const coach = (y: number, len: number) => {
    rect(ctx, tx, y, 12, len, 'bone');
    rect(ctx, tx, y, 2, len, 'paper');
    rect(ctx, tx + 10, y, 2, len, 'fog');
    rect(ctx, tx + 2, y + 1, 1, len - 2, 'celeste');
    rect(ctx, tx + 9, y + 1, 1, len - 2, 'celeste');
    rect(ctx, tx - 1, y + 2, 1, len - 4, 'celeste');
    rect(ctx, tx + 12, y + 2, 1, len - 4, 'blue');
    for (let j = y + 5; j < y + len - 5; j += 5) {
      rect(ctx, tx - 1, j, 1, 3, 'navy');
      rect(ctx, tx + 12, j, 1, 3, 'navy');
    }
    for (const k of [0.25, 0.7]) {
      rect(ctx, tx + 3, y + len * k, 6, 9, 'fog');
      rect(ctx, tx + 4, y + len * k + 1, 4, 3, 'stone');
    }
    rect(ctx, tx, y, 12, 1, 'stone');
    rect(ctx, tx, y + len - 1, 12, 1, 'stone');
  };
  // Stopped south of the paso a nivel (map rows 13-15), so the crossing stays clear: two coaches and the locomotive.
  // (art/hd/landmark-estacion.png has the same layout.)
  shadow(ctx, tx + 8, Y + 98, 9, 96, 0.18);
  for (let i = 0; i < 2; i++) coach(Y + 4 + i * 66, 62);
  // Locomotive in front (Trenes Argentinos blue, high-vis nose).
  const ly = Y + 136;
  rect(ctx, tx, ly, 12, 52, 'navy');
  rect(ctx, tx, ly, 2, 52, 'blue');
  rect(ctx, tx + 5, ly, 2, 46, 'celeste');
  rect(ctx, tx + 3, ly + 8, 6, 14, 'slate');
  rect(ctx, tx + 3, ly + 30, 6, 10, 'slate');
  rect(ctx, tx, ly + 46, 12, 6, 'yellow');
  rect(ctx, tx + 2, ly + 48, 8, 2, 'red');
  rect(ctx, tx + 1, ly + 52, 10, 2, 'night');
  px(ctx, tx + 2, ly + 52, 'yellow');
  px(ctx, tx + 9, ly + 52, 'yellow');
  // Canopy: green-painted iron, a white fretwork valance, cast-iron columns.
  const ca = X + 77;
  const cb = X + 93;
  rect(ctx, ca, Y - 6, cb - ca, 140, 'grassDk');
  for (let x = ca + 1; x < cb; x += 3) rect(ctx, x, Y - 6, 1, 140, 'leaf');
  rect(ctx, ca, Y - 6, cb - ca, 2, 'grass');
  for (let y = Y - 4; y < Y + 134; y += 4) {
    px(ctx, cb, y, 'bone');
    px(ctx, cb, y + 1, 'bone');
    px(ctx, cb + 1, y + 1, 'bone');
  }
  rect(ctx, ca, Y + 134, cb - ca, 2, 'leaf');
  for (const cx of [ca + 3, cb - 4]) {
    rect(ctx, cx, Y + 136, 2, 12, 'night');
    rect(ctx, cx - 1, Y + 146, 4, 2, 'night');
  }
  alpha(ctx, 0.25, () => rect(ctx, ca, Y + 136, cb - ca + 2, 6, 'ink'));
  // Station house, long along the tracks: hipped slate roof, chimneys, the south end wall in brick.
  const L = X + 32;
  const R = X + 80;
  const cx = X + 56;
  // Hipped roof seen from above: four faces meeting at a ridge, lit from the left.
  const ra = L - 2;
  const rb = R + 2;
  for (let y = 14; y < 74; y++)
    for (let x = ra; x < rb; x++) {
      const d = [x - ra, rb - 1 - x, y - 14, 73 - y];
      const m = Math.min(...d);
      const face = d.indexOf(m);
      const course = (face < 2 ? (y - 14) % 4 : (x - ra) % 4) === 3;
      const c: PaletteName = face === 0 ? (course ? 'slate' : 'stone') : face === 2 ? (course ? 'stone' : 'fog') : course ? 'night' : 'slate';
      px(ctx, x, Y + y, c);
    }
  rect(ctx, cx - 1, Y + 40, 2, 20, 'night');
  for (const cy of [Y + 26, Y + 56]) {
    rect(ctx, cx - 3, cy, 6, 10, 'brickDk');
    rect(ctx, cx - 4, cy - 1, 8, 2, 'stone');
  }
  rect(ctx, L - 2, Y + 72, R - L + 4, 2, 'bone');
  brickWall(ctx, L, Y + 74, R - L, 38);
  rect(ctx, R - 4, Y + 74, 4, 38, 'brickDk');
  // Name board in Trenes Argentinos blue.
  rect(ctx, L + 1, Y + 76, R - L - 2, 18, 'paper');
  rect(ctx, L + 2, Y + 77, R - L - 4, 16, 'navy');
  label(ctx, 'VILLA DEL', cx, Y + 77, 'paper');
  label(ctx, 'PARQUE', cx, Y + 85, 'paper');
  // Door, windows, the clock in the roof's end.
  window(ctx, L + 5, Y + 99, 5, 10, true);
  window(ctx, R - 10, Y + 99, 5, 10, true);
  rect(ctx, cx - 7, Y + 96, 14, 16, 'bone');
  rect(ctx, cx - 5, Y + 99, 10, 13, 'brownDk');
  rect(ctx, cx - 4, Y + 100, 3, 12, 'brown');
  rect(ctx, cx + 1, Y + 100, 3, 12, 'brown');
  clock(ctx, cx, Y + 64, 4);
  rect(ctx, L - 1, Y + 112, R - L + 2, 2, 'stone');
  shadow(ctx, cx, Y + 114, 26, 2, 0.2);
}

// =============================================================================
// Palermo
// =============================================================================

/** El Rosedal and the lakes: roses, the lake, and the white Puente Griego. */
function rosedal(ctx: Ctx, X: number, Y: number): void {
  pond(ctx, X + 32, Y + 30, 80, 100);
  roses(ctx, X + 2, Y + 18, 108, 1);
  roses(ctx, X + 2, Y + 131, 108, 2);
  for (const y of [Y + 36, Y + 52, Y + 98, Y + 114]) roses(ctx, X + 2, y, 26, y);
  // Reflection of the bridge.
  alpha(ctx, 0.35, () => rect(ctx, X + 50, Y + 108, 48, 2, 'paper'));
  // Puente Griego: far balustrade, deck, near balustrade, the arch over the water.
  const by = Y + 78;
  rect(ctx, X, by, 112, 1, 'paper');
  for (let x = X + 1; x < X + 112; x += 3) rect(ctx, x, by + 1, 1, 4, 'bone');
  rect(ctx, X, by + 5, 112, 1, 'fog');
  rect(ctx, X, by + 6, 112, 6, 'bone');
  for (let x = X + 4; x < X + 112; x += 8) rect(ctx, x, by + 6, 1, 6, 'fog');
  rect(ctx, X, by + 12, 112, 2, 'paper');
  for (let x = X + 1; x < X + 112; x += 3) {
    rect(ctx, x, by + 14, 2, 5, 'paper');
    px(ctx, x + 1, by + 16, 'fog');
  }
  rect(ctx, X, by + 19, 112, 2, 'bone');
  rect(ctx, X + 30, by + 21, 82, 6, 'bone');
  ellipse(ctx, X + 72, by + 28, 26, 7, 'navy', 'top');
  rect(ctx, X + 30, by + 26, 82, 1, 'fog');
  // End piers with urns.
  for (const p of [X + 24, X + 104]) {
    rect(ctx, p, by - 6, 6, 27, 'paper');
    rect(ctx, p + 4, by - 6, 2, 27, 'fog');
    rect(ctx, p - 1, by - 7, 8, 2, 'bone');
    ellipse(ctx, p + 3, by - 10, 3, 3, 'bone');
    px(ctx, p + 3, by - 14, 'bone');
  }
  // Sign on the lawn.
  rect(ctx, X + 27, Y + 150, 1, 7, 'brownDk');
  board(ctx, 'ROSEDAL', X + 28, Y + 141, 'leaf', 'paper');
}

/** Planetario Galileo Galilei: the grey sphere with its saucer ring, on three legs. */
function planetario(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 56;
  // Paved plaza around it.
  ellipse(ctx, cx, Y + 98, 54, 26, 'bone');
  ellipse(ctx, cx, Y + 98, 52, 24, (x, y) => (hash(x >> 2, y >> 2) < 0.12 ? 'fog' : 'paper'));
  shadow(ctx, cx, Y + 94, 46, 8, 0.28);
  // Legs: two in front, one behind.
  line(ctx, cx, Y + 70, cx, Y + 92, 5, 'slate');
  line(ctx, cx - 24, Y + 64, cx - 21, Y + 95, 6, 'stone');
  line(ctx, cx - 25, Y + 64, cx - 22, Y + 95, 2, 'fog');
  line(ctx, cx + 24, Y + 64, cx + 21, Y + 95, 6, 'slate');
  rect(ctx, cx - 26, Y + 94, 10, 3, 'stone');
  rect(ctx, cx + 16, Y + 94, 10, 3, 'slate');
  // Stairs up into the belly.
  for (let i = 0; i < 6; i++) rect(ctx, cx - 5, Y + 80 + i * 3, 10, 2, i % 2 ? 'fog' : 'bone');
  rect(ctx, cx - 6, Y + 80, 1, 18, 'slate');
  rect(ctx, cx + 5, Y + 80, 1, 18, 'slate');
  // Lower bowl.
  ellipse(ctx, cx, Y + 60, 34, 26, (x, y) => (y > Y + 78 ? 'slate' : x > cx + 14 ? 'slate' : x < cx - 18 ? 'fog' : 'stone'), 'bottom');
  // The saucer ring.
  ellipse(ctx, cx, Y + 61, 55, 8, 'slate');
  ellipse(ctx, cx, Y + 59, 55, 8, (x) => (x < cx - 20 ? 'paper' : x < cx + 25 ? 'bone' : 'fog'));
  for (let x = cx - 50; x < cx + 50; x += 6) px(ctx, x, Y + 59 + Math.round(7 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 55) ** 2))), 'stone');
  // The dome.
  ellipse(ctx, cx, Y + 56, 34, 34, (x, y) => {
    const dx = (x - cx + 10) / 34;
    const dy = (y - Y - 40) / 34;
    const lit = dx * dx + dy * dy;
    if (y - Y === 40 || y - Y === 50) return 'fog';
    return lit < 0.18 ? 'paper' : lit < 0.6 ? 'bone' : x > cx + 16 ? 'stone' : 'fog';
  }, 'top');
  for (let y = Y + 30; y < Y + 56; y += 2) px(ctx, cx - 24 + Math.round((y - Y - 30) * 0.2), y, 'paper');
  rect(ctx, cx - 1, Y + 19, 2, 4, 'slate');
  // Name in front.
  board(ctx, 'PLANETARIO', cx, Y + 112, 'night', 'paper', 'stone');
}

/** Jardín Japonés: koi pond, the red taiko bridge, stone lanterns, pines and a torii. */
function jardinJapones(ctx: Ctx, X: number, Y: number): void {
  pond(ctx, X + 32, Y + 30, 48, 84, 'blue', 'celeste');
  // Koi and lily pads.
  const koi: PaletteName[] = ['orange', 'paper', 'red', 'orange', 'yellow'];
  for (let k = 0; k < 9; k++) {
    const x = X + 37 + Math.floor(hash(k, 41) * 36);
    const y = Y + 38 + (k % 2 ? 46 : 0) + Math.floor(hash(41, k) * 20);
    rect(ctx, x, y, 3, 1, koi[k % koi.length]!);
    px(ctx, x + (k % 2 ? 3 : -1), y, 'orange');
  }
  for (let k = 0; k < 6; k++) {
    const x = X + 38 + Math.floor(hash(k, 77) * 36);
    const y = Y + 40 + (k % 2 ? 48 : 0) + Math.floor(hash(77, k) * 14);
    ellipse(ctx, x, y, 3, 2, 'grass');
    px(ctx, x + 1, y - 1, 'grassDk');
  }
  // Taiko bridge: arched red deck with railings and brass caps.
  const B0 = X + 10;
  const B1 = X + 102;
  const deck = (x: number) => Y + 70 - Math.round(10 * Math.sin(((x - B0) / (B1 - B0)) * Math.PI));
  ellipse(ctx, X + 56, Y + 82, 22, 8, 'navy', 'top');
  for (let x = B0; x < B1; x++) {
    const d = deck(x);
    rect(ctx, x, d, 1, 7, 'red');
    px(ctx, x, d + 7, 'brickDk');
    px(ctx, x, d + 8, 'brickDk');
    px(ctx, x, d - 8, 'red');
    px(ctx, x, d - 7, 'brickDk');
    px(ctx, x, d + 1, 'brick');
  }
  for (let x = B0 + 2; x < B1; x += 9) {
    const d = deck(x);
    rect(ctx, x, d - 8, 2, 9, 'red');
    px(ctx, x + 1, d - 8, 'brickDk');
  }
  for (const x of [B0 + 1, B1 - 4]) {
    rect(ctx, x, deck(x) - 12, 3, 4, 'yellow');
    px(ctx, x + 1, deck(x) - 13, 'orange');
  }
  // Stone lanterns (tōrō).
  const toro = (x: number, y: number) => {
    shadow(ctx, x, y, 6, 2, 0.25);
    rect(ctx, x - 4, y - 3, 8, 3, 'stone');
    rect(ctx, x - 1, y - 10, 3, 7, 'fog');
    rect(ctx, x - 4, y - 15, 8, 5, 'fog');
    rect(ctx, x - 2, y - 14, 4, 3, 'yellow');
    rect(ctx, x - 6, y - 18, 12, 3, 'stone');
    rect(ctx, x - 5, y - 18, 10, 1, 'fog');
    rect(ctx, x - 1, y - 21, 2, 3, 'stone');
  };
  toro(X + 8, Y + 30);
  toro(X + 104, Y + 108);
  // Cloud-pruned pines.
  const pine = (x: number, y: number, flip: number) => {
    line(ctx, x, y, x + 4 * flip, y - 10, 2, 'brownDk');
    line(ctx, x + 4 * flip, y - 10, x - 2 * flip, y - 18, 2, 'brownDk');
    for (const [dx, dy, r] of [[-6, -10, 5], [7, -14, 5], [0, -21, 6]] as const) {
      ellipse(ctx, x + dx * flip, y + dy, r + 2, r - 1, 'leaf');
      ellipse(ctx, x + dx * flip - 1, y + dy - 1, r, r - 2, 'grassDk');
    }
  };
  pine(X + 106, Y + 30, -1);
  pine(X + 9, Y + 112, 1);
  // Torii at the garden's south gate, with the name on the tie beam.
  const ty = Y + 118;
  for (const p of [X + 28, X + 81]) {
    rect(ctx, p, ty, 4, 24, 'red');
    rect(ctx, p + 3, ty, 1, 24, 'brickDk');
    rect(ctx, p - 1, ty + 22, 6, 2, 'night');
  }
  for (let i = 0; i < 70; i++) {
    const x = X + 21 + i;
    const lift = Math.round(2.5 * ((i - 35) / 35) ** 2);
    rect(ctx, x, ty - 6 - lift, 1, 4, 'night');
    px(ctx, x, ty - 2 - lift, 'red');
  }
  rect(ctx, X + 22, ty + 3, 68, 9, 'red');
  rect(ctx, X + 22, ty + 11, 68, 1, 'brickDk');
  label(ctx, 'JARDÍN JAPONÉS', X + 56, ty + 3, 'paper');
}

/** Monumento de los Españoles: white marble on a stepped base, in the middle of its roundabout. */
function espanoles(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 56;
  const cy = Y + 76;
  // Lawn corners, the asphalt ring, the island.
  rect(ctx, X, Y, 112, 160, 'grass');
  for (let k = 0; k < 60; k++) px(ctx, X + Math.floor(hash(k, 5) * 112), Y + Math.floor(hash(5, k) * 160), 'grassDk');
  rect(ctx, X + 32, Y, 48, 24, 'asphalt');
  rect(ctx, X + 32, Y + 130, 48, 30, 'asphalt');
  ellipse(ctx, cx, cy, 57, 60, 'fog');
  ellipse(ctx, cx, cy, 55, 58, (x, y) => (hash(x, y) < 0.04 ? 'asphaltLt' : 'asphalt'));
  for (let a = 0; a < Math.PI * 2; a += 0.11) if (Math.floor(a / 0.11) % 3 !== 0) px(ctx, cx + Math.cos(a) * 42, cy + Math.sin(a) * 44, 'bone');
  ellipse(ctx, cx, cy, 30, 30, 'fog');
  ellipse(ctx, cx, cy, 28, 28, 'stone');
  ellipse(ctx, cx, cy, 27, 27, 'grass');
  ellipse(ctx, cx, cy, 22, 22, (x, y) => (hash(x >> 1, y >> 1) < 0.35 ? ((x + y) % 4 ? 'red' : 'yellow') : 'grassDk'));
  ellipse(ctx, cx, cy, 18, 18, 'grass');
  shadow(ctx, cx + 4, cy + 18, 24, 6, 0.25);
}

/** The Monumento itself (a y-sorted sprite: its column rises over the roundabout and the avenue behind). */
function espanolesMonumento(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 56;
  const cy = Y + 76;
  // Stepped base.
  rect(ctx, cx - 22, cy + 6, 44, 18, 'fog');
  rect(ctx, cx - 22, cy + 6, 44, 3, 'bone');
  rect(ctx, cx - 18, cy - 2, 36, 10, 'bone');
  rect(ctx, cx - 18, cy - 2, 36, 2, 'paper');
  // Bronze groups at the corners: the four regions.
  for (const gx of [cx - 20, cx + 13]) {
    rect(ctx, gx, cy - 2, 7, 10, 'brown');
    rect(ctx, gx + 1, cy - 6, 5, 4, 'brown');
    rect(ctx, gx + 2, cy - 9, 3, 3, 'brownDk');
    rect(ctx, gx + 5, cy - 2, 2, 10, 'brownDk');
  }
  rect(ctx, cx - 4, cy + 8, 8, 10, 'brown');
  rect(ctx, cx - 2, cy + 4, 4, 4, 'brownDk');
  // Pedestal and shaft.
  rect(ctx, cx - 11, cy - 26, 22, 26, 'paper');
  rect(ctx, cx + 5, cy - 26, 6, 26, 'fog');
  rect(ctx, cx - 12, cy - 28, 24, 3, 'bone');
  for (let y = cy - 70; y < cy - 28; y++) {
    const t = (y - (cy - 70)) / 42;
    const half = Math.round(5 + 2 * t);
    rect(ctx, cx - half, y, half * 2, 1, 'bone');
    rect(ctx, cx - half, y, 2, 1, 'paper');
    rect(ctx, cx + half - 3, y, 3, 1, 'fog');
  }
  for (const y of [cy - 56, cy - 42]) rect(ctx, cx - 7, y, 14, 2, 'creamDk');
  rect(ctx, cx - 9, cy - 74, 18, 4, 'paper');
  rect(ctx, cx - 9, cy - 71, 18, 1, 'fog');
  // La Argentina on top, arms raised.
  rect(ctx, cx - 3, cy - 90, 6, 16, 'bone');
  rect(ctx, cx - 4, cy - 80, 8, 6, 'paper');
  rect(ctx, cx + 1, cy - 90, 2, 16, 'fog');
  rect(ctx, cx - 2, cy - 95, 4, 4, 'paper');
  line(ctx, cx - 3, cy - 88, cx - 8, cy - 97, 2, 'bone');
  line(ctx, cx + 3, cy - 88, cx + 8, cy - 97, 2, 'fog');
}

function floralisPetal(ctx: Ctx, X: number, Y: number, ang: number, len: number, c: PaletteName, edge: PaletteName, refl = false): void {
  const cx = X + 56;
  const fy = Y + 28;
  const sy = refl ? -0.4 : 0.6;
  const oy = refl ? Y + 100 : fy;
  for (let t = 0; t < len; t += 0.5) {
    const w = Math.round(7 * Math.sin(Math.min(1, (t / len) * 1.15) * Math.PI) + 1);
    const x = cx + Math.cos(ang) * t;
    const y = oy + Math.sin(ang) * t * sy - (refl ? 0 : Math.sin((t / len) * Math.PI) * 4);
    const nx = -Math.sin(ang) * sy;
    const ny = Math.cos(ang);
    const n = Math.hypot(nx, ny) || 1;
    for (let s2 = -w; s2 <= w; s2++) px(ctx, x + (nx / n) * s2 * 0.8, y + (ny / n) * s2 * 0.5, Math.abs(s2) >= w - 0.5 ? edge : s2 < 0 ? c : edge === 'slate' ? c : c);
  }
}

const FLORALIS_ANGLES = [0, 1, 2, 3, 4, 5].map((i) => -Math.PI / 2 + (i * Math.PI) / 3 + 0.3);

/** Floralis Genérica: the steel flower over its pool (the flower: floralisFlor). */
function floralis(ctx: Ctx, X: number, Y: number): void {
  rect(ctx, X + 30, Y + 30, 52, 84, 'fog');
  rect(ctx, X + 32, Y + 32, 48, 80, 'navy');
  for (let k = 0; k < 10; k++) rect(ctx, X + 35 + Math.floor(hash(k, 3) * 40), Y + 36 + Math.floor(hash(3, k) * 72), 4, 1, 'blue');
  // Reflection in the pool.
  ctx.save();
  ctx.beginPath();
  ctx.rect(X + 32, Y + 32, 48, 80);
  ctx.clip();
  alpha(ctx, 0.35, () => {
    for (const a of FLORALIS_ANGLES) floralisPetal(ctx, X, Y, a, 34, 'celeste', 'celeste', true);
  });
  ctx.restore();
}

/** The flower itself, stem and petals (a y-sorted sprite: it rises over the lawn and the vereda behind). */
function floralisFlor(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 56;
  const fy = Y + 28;
  // Stem.
  line(ctx, cx, Y + 78, cx, fy + 4, 4, 'stone');
  line(ctx, cx - 1, Y + 78, cx - 1, fy + 4, 1, 'paper');
  rect(ctx, cx - 5, Y + 76, 10, 4, 'slate');
  // Six petals, the back ones first and darker.
  for (const a of [...FLORALIS_ANGLES].sort((p, q) => Math.sin(p) - Math.sin(q))) {
    const back = Math.sin(a) < -0.2;
    floralisPetal(ctx, X, Y, a, 38, back ? 'fog' : Math.cos(a) < 0 ? 'paper' : 'bone', back ? 'stone' : 'fog');
  }
  // The centre and its pistils.
  ellipse(ctx, cx, fy, 6, 4, 'stone');
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.35;
    line(ctx, cx, fy, cx + Math.cos(a) * 10, fy + Math.sin(a) * 10, 1, 'slate');
    px(ctx, cx + Math.cos(a) * 11, fy + Math.sin(a) * 11, 'paper');
  }
}

// =============================================================================
// Nordelta
// =============================================================================

/** Nordelta Centro Comercial: a big glass-and-white mall by the bay. */
function nordeltaMall(ctx: Ctx, X: number, Y: number): void {
  const L = X + 16;
  const W = 128;
  // Flat roof with a skylight spine and HVAC units.
  rect(ctx, L, Y + 16, W, 66, 'fog');
  for (let k = 0; k < 80; k++) px(ctx, L + Math.floor(hash(k, 8) * W), Y + 16 + Math.floor(hash(8, k) * 66), 'stone');
  rect(ctx, L, Y + 16, W, 3, 'paper');
  rect(ctx, L, Y + 16, 3, 66, 'paper');
  rect(ctx, L + W - 3, Y + 16, 3, 66, 'bone');
  rect(ctx, L + 18, Y + 34, W - 36, 14, 'blue');
  for (let x = L + 18; x < L + W - 18; x += 6) rect(ctx, x, Y + 34, 1, 14, 'navy');
  rect(ctx, L + 18, Y + 36, W - 36, 2, 'celeste');
  rect(ctx, L + 18, Y + 48, W - 36, 2, 'stone');
  for (const [hx, hy] of [[L + 10, Y + 58], [L + 30, Y + 60], [L + 96, Y + 58], [L + 112, Y + 24]] as const) {
    rect(ctx, hx, hy, 12, 9, 'stone');
    rect(ctx, hx + 1, hy + 1, 10, 3, 'bone');
    ellipse(ctx, hx + 6, hy + 6, 3, 2, 'slate');
  }
  // White band with the big name.
  rect(ctx, L, Y + 82, W, 22, 'paper');
  rect(ctx, L, Y + 102, W, 2, 'bone');
  bigText(ctx, 'NORDELTA', L + W / 2, Y + 85, 'navy');
  // Glass curtain wall.
  rect(ctx, L, Y + 104, W, 32, 'celeste');
  for (let x = L; x < L + W; x += 8) rect(ctx, x, Y + 104, 1, 32, 'blue');
  rect(ctx, L, Y + 119, W, 1, 'blue');
  for (let k = 0; k < 6; k++) {
    const x0 = L + 6 + k * 22;
    for (let i = 0; i < 10; i++) px(ctx, x0 + i, Y + 106 + i, 'paper');
  }
  // Entrance: canopy slab, doors, the "Centro Comercial" fascia.
  rect(ctx, L + 38, Y + 120, 52, 16, 'navy');
  for (let x = L + 40; x < L + 88; x += 6) rect(ctx, x, Y + 121, 1, 15, 'slate');
  rect(ctx, L + 28, Y + 109, 72, 11, 'paper');
  rect(ctx, L + 28, Y + 119, 72, 1, 'fog');
  label(ctx, 'CENTRO COMERCIAL', L + W / 2, Y + 110, 'navy');
  rect(ctx, L, Y + 136, W, 8, 'stone');
  rect(ctx, L, Y + 136, W, 1, 'fog');
  shadow(ctx, L + W / 2, Y + 146, W / 2, 3, 0.22);
}

/** Golf clubhouse: white walls, big glass, a dark roof, the terrace with umbrellas. */
function clubhouse(ctx: Ctx, X: number, Y: number): void {
  const W = 112;
  for (let y = 0; y < 40; y++) {
    const t = y / 40;
    const a = Math.round(X + 14 - 16 * t);
    const b = Math.round(X + W - 14 + 16 * t);
    rect(ctx, a, Y + y, b - a, 1, y % 5 === 4 ? 'night' : 'slate');
    rect(ctx, a, Y + y, Math.round((b - a) * 0.35), 1, y % 5 === 4 ? 'slate' : 'stone');
  }
  rect(ctx, X + 14, Y, W - 28, 2, 'night');
  rect(ctx, X - 2, Y + 40, W + 4, 3, 'night');
  rect(ctx, X, Y + 43, W, 37, 'paper');
  rect(ctx, X + W - 6, Y + 43, 6, 37, 'bone');
  for (let x = X + 6; x < X + W - 10; x += 14) {
    rect(ctx, x, Y + 48, 10, 22, 'navy');
    rect(ctx, x + 1, Y + 49, 3, 20, 'celeste');
    rect(ctx, x, Y + 58, 10, 1, 'paper');
  }
  board(ctx, 'GOLF CLUB', X + W / 2, Y + 44, 'paper', 'leaf', 'leaf');
  // Wooden deck and umbrellas.
  rect(ctx, X - 2, Y + 72, W + 4, 8, 'brown');
  for (let x = X; x < X + W; x += 4) rect(ctx, x, Y + 72, 1, 8, 'brownDk');
  for (const ux of [X + 18, X + 56, X + 94]) {
    rect(ctx, ux, Y + 64, 1, 12, 'night');
    for (let i = 0; i < 9; i++) rect(ctx, ux - 8 + i * 2, Y + 62 - Math.round(3 * Math.sin((i / 8) * Math.PI)), 2, 4, i % 2 ? 'paper' : 'grassDk');
  }
}

/** Wooden pier into Bahía Grande. Its tiles are walkable path; this draws water under the planks. */
function muelle(ctx: Ctx, X: number, Y: number): void {
  const W = S.muelle.w * TILE;
  const H = S.muelle.h * TILE;
  // The last three tiles stand over the water.
  rect(ctx, X - 2, Y + 48, W + 4, H - 48, 'blue');
  for (let y = Y + 50; y < Y + H; y += 5) px(ctx, X - 2, y, 'celeste'), px(ctx, X + W + 1, y + 2, 'celeste');
  for (let y = Y; y < Y + H; y += 3) {
    rect(ctx, X, y, W, 2, (y / 3) % 2 ? 'sand' : 'brown');
    rect(ctx, X, y + 2, W, 1, 'brownDk');
  }
  rect(ctx, X, Y, 1, H, 'brownDk');
  rect(ctx, X + W - 1, Y, 1, H, 'brownDk');
  for (let y = Y + 8; y < Y + H; y += 18) {
    rect(ctx, X, y, 3, 5, 'brownDk');
    rect(ctx, X + W - 3, y, 3, 5, 'brownDk');
  }
  rect(ctx, X + 2, Y + H - 2, W - 4, 2, 'brownDk');
  // Life ring and the kayak rental sign.
  ellipse(ctx, X + 5, Y + H - 14, 3, 3, 'red');
  px(ctx, X + 5, Y + H - 14, 'paper');
  board(ctx, 'KAYAKS', X + W / 2, Y + 2, 'yellow', 'navy');
}

/** Draw a Buenos Aires landmark. Returns false for names it doesn't know. */
export function paintBaLandmark(ctx: Ctx, name: string | undefined, X: number, Y: number): boolean {
  switch (name) {
    case 'fauba':
      fauba(ctx, X, Y);
      return true;
    case 'santaAna':
      santaAna(ctx, X, Y);
      return true;
    case 'estacion':
      estacion(ctx, X, Y);
      return true;
    case 'rosedal':
      rosedal(ctx, X, Y);
      return true;
    case 'planetario':
      planetario(ctx, X, Y);
      return true;
    case 'jardinJapones':
      jardinJapones(ctx, X, Y);
      return true;
    case 'espanoles':
      espanoles(ctx, X, Y);
      return true;
    case 'floralis':
      floralis(ctx, X, Y);
      return true;
    case 'floralisFlor':
      floralisFlor(ctx, X, Y);
      return true;
    case 'espanolesMonumento':
      espanolesMonumento(ctx, X, Y);
      return true;
    case 'nordeltaMall':
      nordeltaMall(ctx, X, Y);
      return true;
    case 'clubhouse':
      clubhouse(ctx, X, Y);
      return true;
    case 'muelle':
      muelle(ctx, X, Y);
      return true;
    default:
      return false;
  }
}
