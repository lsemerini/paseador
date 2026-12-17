import { BELGRANO_LANDMARKS as S, generate as belgranoGround, size as BELGRANO_SIZE } from '../../world/barrios/belgrano';
import { TILE, type BuildingDef } from '../../world/types';
import { registerAmbient } from '../barrioProps';
import { alpha, board, ellipse, hash, label, line, px, rect, textWidth, type Ctx, type PaletteName } from './barrioPaint';
import { registerBuildingStyle, registerLandmark } from './registry';

/**
 * Belgrano art: the Arco del Barrio Chino (a y-sorted sprite you walk
 * under), the Barrancas with the Glorieta Malvagni, the Barrio Chino's
 * buildings ('chino', 'chinoTemplo') and its life (lanterns, the dragon, the
 * milonga). Footprints: world/barrios/belgrano.ts.
 */

// =============================================================================
// Shared bits
// =============================================================================

/** A pseudo-Chinese character, 5 x 5, from a handful of stroke recipes. */
function glyph(ctx: Ctx, x: number, y: number, seed: number, c: PaletteName): void {
  const k = Math.floor(hash(seed, 77) * 6);
  const h = (yy: number, x0 = 0, x1 = 4) => rect(ctx, x + x0, y + yy, x1 - x0 + 1, 1, c);
  const v = (xx: number, y0 = 0, y1 = 4) => rect(ctx, x + xx, y + y0, 1, y1 - y0 + 1, c);
  switch (k) {
    case 0: h(0); h(2); h(4); v(2); break; // 王
    case 1: h(1); v(2); px(ctx, x + 1, y + 3, c); px(ctx, x, y + 4, c); px(ctx, x + 3, y + 3, c); px(ctx, x + 4, y + 4, c); break; // 大
    case 2: v(0); v(4); h(0); h(4); h(2); break; // 日
    case 3: h(0); v(2, 0, 4); h(2, 1, 3); px(ctx, x, y + 4, c); px(ctx, x + 4, y + 4, c); break;
    case 4: v(0, 1, 4); v(4, 1, 4); h(1); v(2, 0, 4); h(4, 0, 1); break; // 中-ish
    default: h(0, 1, 3); v(1, 0, 4); v(3, 0, 4); h(2); h(4); break;
  }
}

/** A column of glyphs on a vertical banner (the hanging shop signs of Chinatown). */
function banner(ctx: Ctx, x: number, y: number, n: number, seed: number, fill: PaletteName = 'red', ink: PaletteName = 'yellow'): void {
  rect(ctx, x - 1, y - 1, 9, n * 7 + 3, 'brickDk');
  rect(ctx, x, y, 7, n * 7 + 1, fill);
  for (let i = 0; i < n; i++) glyph(ctx, x + 1, y + 1 + i * 7, seed + i, ink);
}

/** One small red paper lantern hanging at (cx, y). */
function lantern(ctx: Ctx, cx: number, y: number, big = false): void {
  const h = big ? 8 : 6;
  rect(ctx, cx, y - 2, 1, 2, 'brownDk');
  rect(ctx, cx - 1, y, 3, 1, 'yellow');
  rect(ctx, cx - 2, y + 1, 5, h - 2, 'red');
  rect(ctx, cx - 2, y + 1, 1, h - 2, 'brickDk');
  rect(ctx, cx + 2, y + 1, 1, h - 2, 'brickDk');
  rect(ctx, cx - 1, y + 1, 1, h - 4, 'orange');
  rect(ctx, cx - 1, y + h - 1, 3, 1, 'yellow');
  rect(ctx, cx, y + h, 1, 2, 'yellow');
}

/** Glazed green tile roof band (with upturned tips), from x0 to x1, eave line at y. */
function tileEave(ctx: Ctx, x0: number, x1: number, y: number, h: number, tips = 3): void {
  rect(ctx, x0, y - h, x1 - x0, h, 'grassDk');
  for (let x = x0 + 1; x < x1; x += 3) rect(ctx, x, y - h, 1, h, 'leaf');
  rect(ctx, x0, y - h, x1 - x0, 1, 'grass');
  // Round tile ends along the eave.
  rect(ctx, x0, y - 1, x1 - x0, 1, 'leaf');
  for (let x = x0 + 1; x < x1; x += 3) px(ctx, x, y - 1, 'yellow');
  // Upturned corners.
  for (let i = 0; i < tips; i++) {
    px(ctx, x0 - 1 - i, y - h + 1 - i, 'grassDk');
    px(ctx, x1 + i, y - h + 1 - i, 'grassDk');
  }
  px(ctx, x0 - tips, y - h - tips + 1, 'yellow');
  px(ctx, x1 + tips - 1, y - h - tips + 1, 'yellow');
}

// =============================================================================
// Arco del Barrio Chino (upright sprite)
// =============================================================================

function arco(ctx: Ctx, X: number, Y: number): void {
  const W = S.arcoChino.w * TILE; // 80
  const base = Y + S.arcoChino.h * TILE; // feet of the pillars
  const cx = X + W / 2;
  // Contact shadow on the paving.
  alpha(ctx, 0.25, () => rect(ctx, X - 2, base - 3, W + 4, 3, 'ink'));
  // Pillars: red lacquer, gold bands, stone plinths.
  const pillars = [X + 3, X + W - 13];
  const ptop = Y - 44;
  for (const pxl of pillars) {
    rect(ctx, pxl, ptop, 10, base - 8 - ptop, 'red');
    rect(ctx, pxl + 7, ptop, 3, base - 8 - ptop, 'brickDk');
    rect(ctx, pxl + 2, ptop, 1, base - 8 - ptop, 'peach');
    for (const by of [ptop + 4, base - 20]) {
      rect(ctx, pxl - 1, by, 12, 2, 'yellow');
      rect(ctx, pxl - 1, by + 2, 12, 1, 'orange');
    }
    // Plinth.
    rect(ctx, pxl - 3, base - 8, 16, 8, 'fog');
    rect(ctx, pxl - 3, base - 8, 16, 2, 'bone');
    rect(ctx, pxl - 3, base - 2, 16, 2, 'stone');
    // Couplet down the pillar.
    for (let i = 0; i < 4; i++) glyph(ctx, pxl + 2, ptop + 10 + i * 7, pxl + i, 'yellow');
  }
  // Guardian lions on the plinths' fronts (stone).
  for (const [lx, flip] of [[X - 4, 1], [X + W - 4, -1]] as const) {
    rect(ctx, lx, base - 7, 8, 6, 'fog');
    rect(ctx, lx + (flip > 0 ? 4 : 0), base - 11, 4, 5, 'fog');
    px(ctx, lx + (flip > 0 ? 6 : 1), base - 10, 'ink');
    rect(ctx, lx, base - 7, 8, 1, 'bone');
    rect(ctx, lx + (flip > 0 ? 4 : 0), base - 11, 4, 1, 'bone');
    rect(ctx, lx, base - 1, 8, 1, 'stone');
  }
  // Lower beam, frieze with the plaque, upper beam.
  const lb = Y - 40;
  rect(ctx, X - 6, lb, W + 12, 6, 'red');
  rect(ctx, X - 6, lb + 5, W + 12, 1, 'brickDk');
  rect(ctx, X - 6, lb, W + 12, 1, 'yellow');
  for (let x = X; x < X + W; x += 8) rect(ctx, x + 3, lb + 2, 2, 2, 'yellow');
  // Frieze: painted panels (blue and green, gold frames).
  const fy = lb - 16;
  rect(ctx, X - 2, fy, W + 4, 16, 'brickDk');
  for (const [px0, pw] of [[X, 14], [X + W - 14, 14]] as const) {
    rect(ctx, px0, fy + 2, pw, 12, 'blue');
    rect(ctx, px0 + 1, fy + 3, pw - 2, 10, 'navy');
    ellipse(ctx, px0 + pw / 2, fy + 8, 4, 3, 'orange');
    ellipse(ctx, px0 + pw / 2, fy + 8, 2, 2, 'yellow');
  }
  // The plaque: gold frame, red board, BARRIO CHINO.
  const pw = 50;
  rect(ctx, cx - pw / 2 - 1, fy, pw + 2, 16, 'yellow');
  rect(ctx, cx - pw / 2, fy + 1, pw, 14, 'red');
  rect(ctx, cx - pw / 2 + 1, fy + 2, pw - 2, 1, 'orange');
  label(ctx, 'BARRIO', cx, fy + 1, 'yellow');
  label(ctx, 'CHINO', cx, fy + 7, 'yellow');
  // Brackets (dougong) under the eaves.
  const ub = fy - 5;
  rect(ctx, X - 8, ub, W + 16, 5, 'red');
  for (let x = X - 6; x < X + W + 6; x += 5) {
    rect(ctx, x, ub + 1, 3, 3, 'yellow');
    px(ctx, x + 1, ub + 2, 'grassDk');
  }
  // Main roof: green glazed tiles, deep eaves, upturned corners, ridge.
  const eave = ub;
  const roofH = 14;
  for (let j = 0; j < roofH; j++) {
    const inset = Math.round(j * 0.9);
    const y = eave - 1 - j;
    rect(ctx, X - 16 + inset, y, W + 32 - inset * 2, 1, j < 2 ? 'leaf' : 'grassDk');
    for (let x = X - 16 + inset + 1; x < X + W + 16 - inset; x += 3) px(ctx, x, y, j % 2 ? 'leaf' : 'grass');
  }
  for (let x = X - 15; x < X + W + 15; x += 3) px(ctx, x, eave - 1, 'yellow');
  // Swept-up tips.
  for (let i = 0; i < 6; i++) {
    rect(ctx, X - 17 - i, eave - 2 - i, 2, 2, 'grassDk');
    rect(ctx, X + W + 15 + i, eave - 2 - i, 2, 2, 'grassDk');
  }
  px(ctx, X - 23, eave - 9, 'yellow');
  px(ctx, X + W + 22, eave - 9, 'yellow');
  // Ridge with the flaming pearl and two curling fish-dragons.
  const ry = eave - roofH - 4;
  rect(ctx, X - 2, ry, W + 4, 4, 'red');
  rect(ctx, X - 2, ry, W + 4, 1, 'yellow');
  rect(ctx, X - 2, ry + 3, W + 4, 1, 'brickDk');
  ellipse(ctx, cx, ry - 3, 4, 4, 'orange');
  ellipse(ctx, cx, ry - 3, 2, 2, 'yellow');
  rect(ctx, cx - 1, ry - 10, 2, 3, 'orange');
  for (const [ex, d] of [[X - 4, -1], [X + W + 2, 1]] as const) {
    rect(ctx, ex, ry - 6, 3, 9, 'yellow');
    rect(ctx, ex + d * 2, ry - 8, 3, 3, 'yellow');
    px(ctx, ex + 1, ry - 4, 'red');
  }
  // A string of small lanterns under the lower beam.
  for (let i = 0; i < 4; i++) lantern(ctx, X + 22 + i * 12, lb + 8, i === 1 || i === 2);
}

registerLandmark('arcoChino', { w: S.arcoChino.w, h: S.arcoChino.h, paint: (ctx, X, Y) => arco(ctx, X, Y) });

// =============================================================================
// Barrancas de Belgrano and the Glorieta Malvagni (baked)
// =============================================================================

function flowerBed(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, seed: number): void {
  ellipse(ctx, cx, cy + 1, rx + 1, ry + 1, 'brownDk');
  ellipse(ctx, cx, cy, rx, ry, 'brown');
  const blooms: PaletteName[] = ['red', 'yellow', 'paper', 'rose', 'lilac', 'orange'];
  for (let k = 0; k < rx * ry * 1.3; k++) {
    const a = hash(seed, k) * Math.PI * 2;
    const d = Math.sqrt(hash(k, seed + 3));
    const x = cx + Math.cos(a) * d * (rx - 1);
    const y = cy + Math.sin(a) * d * (ry - 1);
    px(ctx, x, y, hash(k * 3, seed) < 0.2 ? 'leaf' : blooms[Math.floor(hash(seed + k, 9) * blooms.length)]!);
    px(ctx, x, y + 1, 'grassDk');
  }
}

/** The park's ground chars (area coords): where the paths cross a bank, it gets steps. */
let parkGround: string[] | null = null;
const groundAt = (x: number, y: number): string => {
  parkGround ??= belgranoGround(0, BELGRANO_SIZE).ground;
  return parkGround[y]?.[x] ?? '.';
};

/**
 * A grassy bank across the park, tile rows `row` and `row + 1`: the barranca's
 * slope seen from above. A lit lip, a darker face with tufts, a shadowed foot;
 * stone steps where a path goes down it.
 */
function bank(ctx: Ctx, X: number, Y: number, x0: number, x1: number, row: number): void {
  const top = Y + (row - S.barrancas.y) * TILE + 6;
  const h = 22;
  for (let tx = x0; tx <= x1; tx++) {
    const x = X + (tx - S.barrancas.x) * TILE;
    const path = groundAt(tx, row) === 'p' || groundAt(tx, row + 1) === 'p';
    if (path) {
      // Steps: bone treads, fog risers, stone curbs.
      for (let j = 0; j < h; j += 4) {
        rect(ctx, x, top + j, TILE, 2, 'bone');
        rect(ctx, x, top + j + 2, TILE, 2, 'fog');
      }
      const left = groundAt(tx - 1, row) !== 'p';
      const right = groundAt(tx + 1, row) !== 'p';
      if (left) rect(ctx, x, top - 1, 2, h + 1, 'stone');
      if (right) rect(ctx, x + TILE - 2, top - 1, 2, h + 1, 'stone');
      continue;
    }
    rect(ctx, x, top, TILE, h, 'grassDk');
    rect(ctx, x, top, TILE, 2, 'grass');
    rect(ctx, x, top + 2, TILE, 1, 'paper');
    rect(ctx, x, top + h - 3, TILE, 3, 'leaf');
    for (let i = 0; i < 6; i++) {
      const hx = x + Math.floor(hash(tx * 7 + i, row) * 15);
      const hy = top + 4 + Math.floor(hash(row + i, tx * 3) * (h - 9));
      px(ctx, hx, hy, 'leaf');
      px(ctx, hx + 1, hy - 1, hash(hx, hy) < 0.2 ? 'yellow' : 'grass');
    }
  }
  alpha(ctx, 0.3, () => rect(ctx, X + (x0 - S.barrancas.x) * TILE, top + h, (x1 - x0 + 1) * TILE, 2, 'ink'));
}

function glorieta(ctx: Ctx, gx: number, gy: number): void {
  const W = S.glorieta.w * TILE; // 96
  const cx = gx + W / 2;
  const cy = gy + 58; // floor centre
  const rx = 40;
  const ry = 12;
  // Shadow on the lawn.
  alpha(ctx, 0.25, () => ellipse(ctx, cx + 3, cy + 8, rx + 6, ry + 5, 'ink'));
  // Plinth: a white octagon-ish drum with arched vents.
  ellipse(ctx, cx, cy + 9, rx + 2, ry + 1, 'stone');
  rect(ctx, cx - rx - 2, cy, (rx + 2) * 2, 9, 'fog');
  for (let a = -3; a <= 3; a++) {
    const vx = cx + a * 11;
    rect(ctx, vx - 2, cy + 3, 4, 5, 'slate');
    px(ctx, vx - 2, cy + 3, 'fog');
    px(ctx, vx + 1, cy + 3, 'fog');
  }
  ellipse(ctx, cx, cy, rx + 2, ry + 1, 'paper');
  ellipse(ctx, cx, cy, rx, ry, 'bone');
  // Floor boards.
  for (let j = -ry + 2; j < ry; j += 3) rect(ctx, cx - rx * 0.8, cy + j, rx * 1.6, 1, 'fog');
  // Steps down to the south.
  for (let s = 0; s < 3; s++) rect(ctx, cx - 9 - s * 2, cy + 9 + s * 3, 18 + s * 4, 3, s % 2 ? 'fog' : 'bone');
  rect(ctx, cx - 15, cy + 18, 30, 1, 'stone');
  // Columns: back ones, then the railing, then the front ones.
  const colTop = gy + 22;
  const cols = 10;
  const colAt = (i: number) => {
    const a = (i / cols) * Math.PI * 2;
    return { x: Math.round(cx + Math.cos(a) * (rx - 3)), y: Math.round(cy + Math.sin(a) * (ry - 2)), front: Math.sin(a) > 0.05 };
  };
  const column = (x: number, y: number) => {
    rect(ctx, x - 1, colTop, 3, y - colTop, 'paper');
    rect(ctx, x + 1, colTop, 1, y - colTop, 'fog');
    rect(ctx, x - 2, y - 2, 5, 2, 'bone');
    rect(ctx, x - 2, colTop, 5, 2, 'bone');
  };
  // Dark interior under the roof.
  alpha(ctx, 0.35, () => ellipse(ctx, cx, colTop + 4, rx - 2, 8, 'slate'));
  for (let i = 0; i < cols; i++) {
    const c = colAt(i);
    if (!c.front) column(c.x, c.y);
  }
  // Railing (balustrade) round the front.
  for (let x = cx - rx + 2; x < cx + rx - 2; x++) {
    const dx = (x - cx) / rx;
    const yb = Math.round(cy + Math.sqrt(Math.max(0, 1 - dx * dx)) * (ry - 2));
    px(ctx, x, yb - 9, 'paper');
    px(ctx, x, yb - 8, 'fog');
    if (x % 3 === 0) rect(ctx, x, yb - 7, 1, 6, 'paper');
  }
  for (let i = 0; i < cols; i++) {
    const c = colAt(i);
    if (c.front) column(c.x, c.y);
  }
  // Roof: a scalloped white eave and a green metal dome with ribs.
  const eave = colTop;
  ellipse(ctx, cx, eave, rx + 8, 9, 'fog');
  ellipse(ctx, cx, eave - 1, rx + 7, 8, 'paper');
  for (let x = cx - rx - 6; x < cx + rx + 6; x += 4) {
    const dx = (x - cx) / (rx + 7);
    const yb = Math.round(eave - 1 + Math.sqrt(Math.max(0, 1 - dx * dx)) * 8);
    px(ctx, x, yb, 'fog');
    px(ctx, x + 1, yb + 1, 'fog');
  }
  const domeH = 22;
  for (let j = 0; j < domeH; j++) {
    const t = j / domeH;
    const w = (rx + 4) * Math.sqrt(1 - t * t * 0.95) * (1 - t * 0.35);
    const y = eave - 3 - j;
    rect(ctx, cx - w, y, w * 2, 1, 'grassDk');
    rect(ctx, cx - w, y, Math.max(1, w * 0.5), 1, 'grass');
    rect(ctx, cx + w * 0.55, y, w * 0.45, 1, 'leaf');
  }
  for (let k = -3; k <= 3; k++) line(ctx, cx + k * 3, eave - 3 - domeH, cx + k * 12, eave - 4, 1, 'leaf');
  // Lantern cupola and finial.
  rect(ctx, cx - 5, eave - domeH - 10, 10, 8, 'paper');
  rect(ctx, cx - 3, eave - domeH - 8, 2, 5, 'slate');
  rect(ctx, cx + 1, eave - domeH - 8, 2, 5, 'slate');
  ellipse(ctx, cx, eave - domeH - 11, 6, 3, 'grassDk');
  rect(ctx, cx, eave - domeH - 18, 1, 6, 'night');
  px(ctx, cx, eave - domeH - 19, 'yellow');
}

function barrancas(ctx: Ctx, X: number, Y: number): void {
  const t = (n: number) => n * TILE;
  // The slope: two grassy banks across the park (the barranca falls toward the river).
  const x0 = S.barrancas.x + 2;
  const x1 = S.barrancas.x + S.barrancas.w - 3;
  bank(ctx, X, Y, x0, x1, 7);
  bank(ctx, X, Y, x0, x1, 19);
  // Flower beds in the lawns around the ring, a bigger one on each terrace.
  const gx = X + t(S.glorieta.x - S.barrancas.x);
  const gy = Y + t(S.glorieta.y - S.barrancas.y);
  const at = (tx: number, ty: number): [number, number] => [X + (tx - S.barrancas.x) * TILE, Y + (ty - S.barrancas.y) * TILE];
  const beds: [number, number, number, number][] = [[53, 10.5, 9, 5], [53, 16.5, 9, 5], [65, 10.5, 9, 5], [65, 16.5, 9, 5], [55.5, 22, 14, 5], [62.5, 22, 14, 5], [55.5, 5.6, 12, 4], [62.5, 5.6, 12, 4]];
  beds.forEach(([tx, ty, rx, ry], i) => {
    const [bx, by] = at(tx, ty);
    flowerBed(ctx, bx, by, rx, ry, 3 + i * 4);
  });
  // Lawn under the glorieta (its tiles are solid, baked as block ground).
  rect(ctx, gx, gy, t(S.glorieta.w), t(S.glorieta.h), 'grass');
  for (let k = 0; k < 140; k++) px(ctx, gx + Math.floor(hash(k, 5) * t(S.glorieta.w)), gy + Math.floor(hash(9, k) * t(S.glorieta.h)), hash(k, k) < 0.5 ? 'grassDk' : 'leaf');
  // The glorieta itself is a y-sorted sprite ('glorieta'): its dome rises over the ring path behind it.
  // The park's sign at the corner.
  const sx = X + t(3) + 10;
  const sy = Y + t(20) + 2;
  rect(ctx, sx - 1, sy + 9, 2, 8, 'brownDk');
  board(ctx, 'BARRANCAS', sx, sy, 'grassDk', 'paper', 'brownDk');
}

registerLandmark('barrancas', { w: S.barrancas.w, h: S.barrancas.h, paint: (ctx, X, Y) => barrancas(ctx, X, Y) });
registerLandmark('glorieta', { w: S.glorieta.w, h: S.glorieta.h, paint: (ctx, X, Y) => glorieta(ctx, X, Y) });

// =============================================================================
// Barrio Chino buildings
// =============================================================================

const CHINO_WALLS: Record<string, [PaletteName, PaletteName, PaletteName]> = {
  red: ['red', 'brickDk', 'yellow'],
  jade: ['grassDk', 'leaf', 'yellow'],
  cream: ['cream', 'creamDk', 'red'],
  bone: ['bone', 'fog', 'red'],
};

const SHOP_WORDS: Partial<Record<BuildingDef['kind'], string[]>> = {
  kiosco: ['SUPERMERCADO', 'BAZAR', 'DUMPLINGS', 'TÉ'],
  verduleria: ['VERDURAS', 'FRUTAS'],
};

function flatRoof(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  rect(ctx, x, y, w, h, 'tileDk');
  for (let j = 4; j < h; j += 5) rect(ctx, x, y + j, w, 1, 'tileLn');
  for (let i = 0; i < (w * h) / 50; i++) px(ctx, x + Math.floor(hash(seed, i) * w), y + Math.floor(hash(i, seed) * h), 'tile');
  // Potted plants and an air conditioner along the back.
  for (let k = x + 6; k < x + w - 6; k += 9) {
    if (hash(k, seed) < 0.45) {
      rect(ctx, k, y + 6, 4, 3, 'brick');
      ellipse(ctx, k + 2, y + 5, 3, 2, hash(seed, k) < 0.5 ? 'grassDk' : 'grass');
    } else if (hash(k, seed) > 0.8) {
      rect(ctx, k, y + 4, 7, 5, 'bone');
      rect(ctx, k + 1, y + 5, 3, 3, 'stone');
    }
  }
  rect(ctx, x, y, w, 2, 'bone');
  rect(ctx, x, y, 2, h, 'bone');
  rect(ctx, x + w - 2, y, 2, h, 'stone');
}

function chino(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const RY = roofY * TILE;
  const FY = top * TILE;
  const BY = bottom * TILE;
  const seed = b.x * 31 + roofY;
  const [wall, dark, trim] = CHINO_WALLS[b.wall] ?? CHINO_WALLS.red!;
  // Azotea: flat, with a water tank or a little pavilion, then the glazed eave.
  flatRoof(ctx, X, RY, W, FY - RY, seed);
  if (FY - RY >= 24) {
    if (hash(seed, 1) < 0.5) {
      rect(ctx, X + 4, RY + 5, 10, 9, 'slate');
      rect(ctx, X + 5, RY + 5, 8, 2, 'stone');
    } else if (W >= 32) {
      // Laundry line with red and white cloths.
      line(ctx, X + 4, RY + 8, X + W - 6, RY + 8, 1, 'stone');
      for (let x = X + 7; x < X + W - 8; x += 6) rect(ctx, x, RY + 9, 4, 5, hash(x, seed) < 0.5 ? 'red' : 'paper');
    }
  }
  tileEave(ctx, X + 1, X + W - 1, FY, 5, 2);
  // Facade.
  const H = BY + TILE - FY;
  rect(ctx, X, FY, W, H, wall);
  rect(ctx, X + W - 2, FY, 2, H, dark);
  rect(ctx, X, FY, 1, H, dark);
  for (let fy = top; fy < bottom; fy++) {
    const y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const wx = (b.x + i) * TILE;
      // Lattice window with a red frame.
      rect(ctx, wx + 3, y + 3, 10, 10, trim === 'red' ? 'red' : 'brickDk');
      rect(ctx, wx + 4, y + 4, 8, 8, 'navy');
      rect(ctx, wx + 4, y + 4, 3, 5, 'blue');
      rect(ctx, wx + 7, y + 4, 1, 8, trim);
      rect(ctx, wx + 4, y + 8, 8, 1, trim);
      if (hash(wx, y) < 0.35) {
        // A balcony with a red railing and plants.
        rect(ctx, wx + 1, y + 12, 14, 1, 'brickDk');
        for (let k = 2; k < 15; k += 2) rect(ctx, wx + k, y + 12, 1, 3, 'red');
        rect(ctx, wx + 1, y + 15, 14, 1, 'brickDk');
        px(ctx, wx + 3, y + 11, 'grass');
        px(ctx, wx + 4, y + 11, 'leaf');
      }
    }
    rect(ctx, X, y + 15, W, 1, dark);
  }
  // A vertical banner sign on taller buildings.
  if (bottom - top >= 2) banner(ctx, X + W - 10, FY + 4, Math.min(4, bottom - top), seed, hash(seed, 5) < 0.5 ? 'red' : 'yellow', hash(seed, 5) < 0.5 ? 'yellow' : 'red');
  // Ground floor: a shop front or the home's red door, under a sign board.
  const shop = b.kind !== 'casa' && b.kind !== 'ph' && b.kind !== 'edificio';
  if (shop) {
    rect(ctx, X + 1, BY + 4, W - 2, 12, 'night');
    // Goods: crates of fruit, sacks, shelves of tins.
    for (let x = X + 3; x < X + W - 4; x += 6) {
      rect(ctx, x, BY + 10, 5, 5, 'brown');
      const goods: PaletteName[] = b.kind === 'verduleria' ? ['orange', 'grass', 'red', 'yellow'] : ['yellow', 'red', 'celeste', 'paper'];
      rect(ctx, x, BY + 9, 5, 2, goods[Math.floor(hash(x, seed) * goods.length)]!);
      rect(ctx, x + 1, BY + 5, 3, 3, goods[Math.floor(hash(seed, x) * goods.length)]!);
    }
    // Striped awning.
    for (let i = 0; i < W; i += 4) {
      rect(ctx, X + i, BY + 1, 2, 3, 'red');
      rect(ctx, X + i + 2, BY + 1, 2, 3, 'yellow');
    }
  } else {
    const dx = X + b.door * TILE;
    rect(ctx, dx + 3, BY + 2, 10, 14, 'brickDk');
    rect(ctx, dx + 4, BY + 3, 8, 13, 'red');
    rect(ctx, dx + 7, BY + 3, 1, 13, 'brickDk');
    for (let y = BY + 5; y < BY + 15; y += 3) {
      px(ctx, dx + 5, y, 'yellow');
      px(ctx, dx + 10, y, 'yellow');
    }
    // Fu (福) diamond on the door.
    rect(ctx, dx + 6, BY + 6, 4, 4, 'yellow');
    px(ctx, dx + 7, BY + 7, 'red');
    lantern(ctx, dx + 1, BY + 2);
    lantern(ctx, dx + 15, BY + 2);
    for (let i = 0; i < b.w; i++) {
      if (i === b.door) continue;
      const wx = (b.x + i) * TILE;
      rect(ctx, wx + 3, BY + 4, 10, 9, 'brickDk');
      rect(ctx, wx + 4, BY + 5, 8, 7, 'navy');
      rect(ctx, wx + 4, BY + 5, 3, 4, 'blue');
      rect(ctx, wx + 7, BY + 5, 1, 7, trim);
    }
  }
  // Sign board across the top of the ground floor (Spanish word, or glyphs on narrow ones).
  const words = SHOP_WORDS[b.kind] ?? (b.kind === 'edificio' ? ['RESTAURANTE', 'COMIDA', 'TÉ'] : []);
  const word = words.length ? words[Math.floor(hash(seed, 3) * words.length)]! : '';
  if (bottom > top) {
    const sy = BY - 9;
    const fits = word && textWidth(word) + 4 <= W - 2;
    const bw = fits ? textWidth(word) + 18 > W - 2 ? textWidth(word) + 4 : textWidth(word) + 18 : Math.min(W - 4, 30);
    const bx = X + Math.floor((W - bw) / 2);
    rect(ctx, bx - 1, sy - 1, bw + 2, 9, 'yellow');
    rect(ctx, bx, sy, bw, 7, 'red');
    if (fits) {
      const tw = textWidth(word);
      const tx = bx + Math.floor((bw - tw) / 2);
      if (bw >= tw + 14) {
        glyph(ctx, bx + 2, sy + 1, seed, 'yellow');
        glyph(ctx, bx + bw - 7, sy + 1, seed + 1, 'yellow');
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, sy, bw, 7);
      ctx.clip();
      label(ctx, word, tx + tw / 2, sy, 'yellow');
      ctx.restore();
    } else for (let k = 0; k + 6 <= bw - 2; k += 7) glyph(ctx, bx + 2 + k, sy + 1, seed + k, 'yellow');
  }
  rect(ctx, X, BY + 15, W, 1, 'stone');
}

/** The little temple: red columns, a sweeping green roof, a gold plaque, incense smoke. */
function templo(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const RY = roofY * TILE;
  const FY = top * TILE;
  const BY = bottom * TILE + TILE;
  const cx = X + W / 2;
  // Courtyard paving on the roof rows, behind the hall.
  rect(ctx, X, RY, W, FY - RY, 'tile');
  for (let y = RY; y < FY; y += 4) rect(ctx, X, y, W, 1, 'tileDk');
  rect(ctx, X, RY, W, 2, 'red');
  rect(ctx, X, RY, 2, FY - RY, 'red');
  rect(ctx, X + W - 2, RY, 2, FY - RY, 'brickDk');
  // A stone path to the hall and two little pines in the courtyard.
  rect(ctx, cx - 3, RY + 2, 6, FY - RY - 2, 'fog');
  for (let y = RY + 4; y < FY; y += 4) rect(ctx, cx - 3, y, 6, 1, 'stone');
  for (const tx of [X + 8, X + W - 8]) {
    if (FY - RY < 20) break;
    rect(ctx, tx, RY + 14, 1, 4, 'brownDk');
    ellipse(ctx, tx, RY + 11, 5, 3, 'leaf');
    ellipse(ctx, tx - 1, RY + 10, 3, 2, 'grassDk');
    ellipse(ctx, tx + 1, RY + 7, 3, 2, 'leaf');
  }
  // Hall walls.
  rect(ctx, X + 2, FY + 6, W - 4, BY - FY - 6, 'red');
  rect(ctx, X + 2, BY - 4, W - 4, 4, 'fog');
  rect(ctx, X + 2, BY - 4, W - 4, 1, 'bone');
  // Columns.
  for (const x of [X + 5, X + W - 9, ...(W >= 48 ? [cx - 14, cx + 11] : [])]) {
    rect(ctx, x, FY + 6, 4, BY - FY - 10, 'brickDk');
    rect(ctx, x, FY + 6, 1, BY - FY - 10, 'peach');
  }
  // Door: open, dark, with a gold frame and a glow inside.
  rect(ctx, cx - 7, BY - 20, 14, 16, 'yellow');
  rect(ctx, cx - 6, BY - 19, 12, 15, 'night');
  rect(ctx, cx - 2, BY - 12, 4, 5, 'orange');
  px(ctx, cx - 1, BY - 13, 'yellow');
  // Plaque.
  rect(ctx, cx - 9, FY + 8, 18, 8, 'yellow');
  rect(ctx, cx - 8, FY + 9, 16, 6, 'navy');
  glyph(ctx, cx - 7, FY + 10 - 1, 11, 'yellow');
  glyph(ctx, cx + 2, FY + 10 - 1, 12, 'yellow');
  // Sweeping roof over the hall.
  tileEave(ctx, X - 2, X + W + 2, FY + 8, 10, 5);
  for (let j = 0; j < 8; j++) rect(ctx, X + 4 + j, FY - 2 - j, W - 8 - j * 2, 1, j % 2 ? 'grassDk' : 'leaf');
  rect(ctx, X + 10, FY - 11, W - 20, 3, 'red');
  rect(ctx, X + 10, FY - 11, W - 20, 1, 'yellow');
  ellipse(ctx, cx, FY - 13, 3, 3, 'orange');
  // Incense burner and its smoke.
  rect(ctx, cx - 4, BY + 1, 8, 3, 'yellow');
  rect(ctx, cx - 3, BY - 1, 6, 2, 'brown');
  alpha(ctx, 0.5, () => {
    for (let k = 0; k < 6; k++) px(ctx, cx + Math.round(Math.sin(k) * 2), BY - 3 - k * 2, 'fog');
  });
  lantern(ctx, X + 4, FY + 16, true);
  lantern(ctx, X + W - 4, FY + 16, true);
}

registerBuildingStyle('chino', chino);
registerBuildingStyle('chinoTemplo', templo);

// =============================================================================
// Life
// =============================================================================

registerAmbient('lanterns', { tex: 'belgrano-lanterns', frames: 4, fps: 1.5 });
registerAmbient('dragon', { tex: 'belgrano-dragon', shadow: [40, 6, 0.25], amp: 10, speed: 0.4, frames: 4, fps: 7, bob: 1 });
registerAmbient('milonga', { tex: 'belgrano-milonga', vary: 3, shadow: [14, 4, 0.22], frames: 4, fps: 1.6 });
