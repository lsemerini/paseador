import { RECOLETA_ART as A, CEMENTERIO_CRISTO, TOMBS, type TombKind } from '../../world/barrios/recoleta';
import { RESIDENTIAL, TILE, type BuildingDef } from '../../world/types';
import { registerAmbient } from '../barrioProps';
import { alpha, ellipse, hash, label, line, px, rect, textWidth, type Ctx, type PaletteName } from './barrioPaint';
import { registerBuildingStyle, registerLandmark } from './registry';

/**
 * Recoleta art: the 'frances' building style (stone facades, slate mansards
 * with dormers, wrought-iron balconies, La Biela), the Cementerio (walls,
 * mausoleums, cypresses, the Cristo), its Doric portico and the Basílica del
 * Pilar (both 'upright': you walk under / behind them), and the ambient props
 * (gomero, café tables, cats). Footprints: world/barrios/recoleta.ts.
 */

// =============================================================================
// Building style 'frances'
// =============================================================================

const STONE: Record<string, [PaletteName, PaletteName]> = {
  cream: ['cream', 'creamDk'],
  bone: ['bone', 'fog'],
  white: ['paper', 'bone'],
  gray: ['fog', 'stone'],
  sand: ['tile', 'tileDk'],
};

const SHOP_SIGN: Partial<Record<BuildingDef['kind'], { text: string; fill: PaletteName; ink: PaletteName; awning: [PaletteName, PaletteName] }>> = {
  cafe: { text: 'LA BIELA', fill: 'brownDk', ink: 'cream', awning: ['brownDk', 'cream'] },
  panaderia: { text: 'DULCES', fill: 'rose', ink: 'paper', awning: ['rose', 'paper'] },
  kiosco: { text: 'FLORES', fill: 'grassDk', ink: 'paper', awning: ['grassDk', 'paper'] },
  veterinaria: { text: 'VET', fill: 'navy', ink: 'paper', awning: ['navy', 'bone'] },
};

/** The mansard seen from above: slate courses, a zinc ridge, chimney stacks. */
function mansardRoof(ctx: Ctx, b: BuildingDef, X: number, Y: number, W: number, H: number): void {
  if (H <= 0) return;
  rect(ctx, X, Y, W, H, 'slate');
  for (let y = Y + 2; y < Y + H; y += 3) rect(ctx, X + 1, y, W - 2, 1, 'night');
  for (let y = Y + 3; y < Y + H; y += 6) for (let x = X + ((y >> 1) % 4); x < X + W; x += 7) px(ctx, x, y, 'asphaltLt');
  // Hips: lit on the left, shade on the right; zinc ridge along the top.
  rect(ctx, X, Y, 2, H, 'asphaltLt');
  rect(ctx, X + W - 2, Y, 2, H, 'night');
  rect(ctx, X, Y, W, 2, 'fog');
  rect(ctx, X, Y + 2, W, 1, 'stone');
  if (H >= 14) rect(ctx, X + 3, Y + Math.floor(H / 2), W - 6, 1, 'fog');
  // Zinc gutter where the roof meets the mansard floor.
  rect(ctx, X, Y + H - 2, W, 2, 'stone');
  // Chimney stacks in cream stone with terracotta pots.
  const n = b.w >= 3 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const cx = X + 4 + Math.floor(hash(b.x * 3 + i, Y) * (W - 14));
    const cy = Y + 3 + Math.floor(hash(b.x + i * 5, Y + 1) * Math.max(1, H - 14));
    rect(ctx, cx, cy, 8, 7, 'cream');
    rect(ctx, cx + 6, cy, 2, 7, 'creamDk');
    rect(ctx, cx, cy, 8, 1, 'bone');
    rect(ctx, cx + 1, cy - 2, 2, 2, 'brick');
    rect(ctx, cx + 5, cy - 2, 2, 2, 'brick');
    alpha(ctx, 0.3, () => rect(ctx, cx + 8, cy + 2, 2, 6, 'ink'));
  }
  // A round skylight (oeil-de-boeuf) on the wide ones.
  if (b.w >= 3 && H >= 14) {
    const sx = X + W - 12;
    const sy = Y + 5;
    ellipse(ctx, sx, sy + 3, 4, 3, 'fog');
    ellipse(ctx, sx, sy + 3, 3, 2, 'navy');
    px(ctx, sx - 1, sy + 2, 'celeste');
  }
}

/** A French window: stone frame, a little cornice, glass with a glint. */
function frenchWindow(ctx: Ctx, X: number, Y: number, frame: PaletteName): void {
  rect(ctx, X + 4, Y + 1, 9, 2, frame);
  rect(ctx, X + 4, Y + 3, 8, 11, frame);
  rect(ctx, X + 5, Y + 4, 6, 10, 'navy');
  rect(ctx, X + 8, Y + 4, 1, 10, 'slate');
  rect(ctx, X + 5, Y + 7, 6, 1, 'slate');
  rect(ctx, X + 6, Y + 5, 1, 2, 'celeste');
  // Shutters' shadow.
  rect(ctx, X + 12, Y + 3, 1, 11, 'night');
}

/** Wrought-iron balcony rail with a stone slab. */
function ironBalcony(ctx: Ctx, X: number, Y: number, W: number): void {
  rect(ctx, X, Y + 14, W, 2, 'stone');
  rect(ctx, X, Y + 9, W, 1, 'night');
  for (let x = X + 1; x < X + W - 1; x += 2) rect(ctx, x, Y + 10, 1, 4, 'night');
  for (let x = X + 2; x < X + W - 2; x += 6) px(ctx, x + 1, Y + 11, 'night');
}

function frances(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const [w, shade] = STONE[b.wall] ?? STONE.cream!;
  const shop = !RESIDENTIAL.includes(b.kind);
  const mansardFloor = bottom - top >= 2;
  mansardRoof(ctx, b, X, roofY * TILE, W, (top - roofY) * TILE);
  const fy0 = top * TILE;
  const H = (bottom - top + 1) * TILE;
  rect(ctx, X, fy0, W, H, w);

  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    if (fy === top && mansardFloor) {
      // The mansard floor: steep slate with stone dormers, a cornice with dentils below.
      rect(ctx, X, Y, W, 14, 'slate');
      rect(ctx, X, Y, W, 2, 'asphaltLt');
      for (let y = Y + 4; y < Y + 13; y += 3) rect(ctx, X, y, W, 1, 'night');
      rect(ctx, X, Y + 13, W, 3, 'bone');
      for (let x = X + 1; x < X + W; x += 3) px(ctx, x, Y + 15, shade);
      for (let i = 0; i < b.w; i++) {
        const dx = X + i * TILE + 4;
        rect(ctx, dx, Y + 3, 8, 10, 'bone');
        px(ctx, dx, Y + 3, 'slate');
        px(ctx, dx + 7, Y + 3, 'slate');
        rect(ctx, dx + 3, Y + 1, 2, 2, 'bone');
        rect(ctx, dx + 2, Y + 5, 4, 7, 'navy');
        px(ctx, dx + 2, Y + 6, 'celeste');
        rect(ctx, dx + 7, Y + 5, 1, 8, 'fog');
      }
      continue;
    }
    if (fy === bottom) {
      if (shop) {
        shopFront(ctx, b, X, Y, W);
        continue;
      }
      // Rusticated ground floor: stone courses, arched windows with grilles, the porte-cochère.
      rect(ctx, X, Y, W, 16, w);
      for (let y = Y + 3; y < Y + 16; y += 4) rect(ctx, X, y, W, 1, shade);
      for (let y = Y; y < Y + 16; y += 4) for (let x = X + (((y - Y) / 4) % 2) * 4; x < X + W; x += 8) px(ctx, x, y + 1, shade);
      rect(ctx, X, Y + 14, W, 2, 'stone');
      for (let i = 0; i < b.w; i++) {
        const x = X + i * TILE;
        if (i === b.door) {
          rect(ctx, x + 2, Y, 12, 16, 'bone');
          ellipse(ctx, x + 8, Y + 4, 5, 3, 'navy', 'top');
          rect(ctx, x + 3, Y + 4, 10, 12, 'brownDk');
          rect(ctx, x + 4, Y + 5, 4, 10, 'brown');
          rect(ctx, x + 8, Y + 5, 4, 10, 'brown');
          rect(ctx, x + 7, Y + 4, 2, 12, 'night');
          for (let k = 0; k < 3; k++) px(ctx, x + 5 + k * 3, Y + 2, 'night');
          rect(ctx, x + 7, Y, 2, 2, 'paper');
          px(ctx, x + 6, Y + 10, 'yellow');
          px(ctx, x + 9, Y + 10, 'yellow');
          continue;
        }
        rect(ctx, x + 4, Y + 2, 8, 11, 'bone');
        ellipse(ctx, x + 8, Y + 4, 3, 2, 'navy', 'top');
        rect(ctx, x + 5, Y + 4, 6, 8, 'navy');
        for (let k = 5; k < 11; k += 2) rect(ctx, x + k, Y + 7, 1, 5, 'night');
        rect(ctx, x + 5, Y + 7, 6, 1, 'night');
        px(ctx, x + 6, Y + 5, 'celeste');
        rect(ctx, x + 7, Y + 1, 2, 2, 'paper');
      }
      continue;
    }
    // Étages: French windows; the piano nobile (first floor up) gets a balcony all along.
    const nobile = fy === bottom - 1;
    for (let i = 0; i < b.w; i++) {
      const x = X + i * TILE;
      frenchWindow(ctx, x, Y, nobile ? 'paper' : 'bone');
      if (!nobile) ironBalcony(ctx, x + 3, Y, 10);
      if (b.plants && (i + fy) % 2 === 0) {
        px(ctx, x + 4, Y + 8, 'red');
        px(ctx, x + 6, Y + 8, 'rose');
        px(ctx, x + 5, Y + 8, 'grassDk');
      }
    }
    if (nobile) ironBalcony(ctx, X + 1, Y, W - 2);
    rect(ctx, X, Y + 15, W, 1, shade);
  }
  // Pilasters: lit left edge, shaded right edge; a stone string course under the roof.
  rect(ctx, X, fy0, 1, H, 'paper');
  rect(ctx, X + W - 2, fy0, 2, H, shade);
  if (!mansardFloor) rect(ctx, X, fy0, W, 2, 'bone');
  // A soft shadow cast by the mansard's cornice.
  alpha(ctx, 0.18, () => rect(ctx, X, fy0 + (mansardFloor ? TILE : 2), W, 2, 'ink'));
}

/** Shop ground floor in Recoleta: dark wood frame, warm interior, striped awning, a sign above. */
function shopFront(ctx: Ctx, b: BuildingDef, X: number, Y: number, W: number): void {
  const s = SHOP_SIGN[b.kind] ?? SHOP_SIGN.cafe!;
  const biela = b.kind === 'cafe';
  rect(ctx, X, Y, W, 16, biela ? 'leaf' : 'brownDk');
  rect(ctx, X + 2, Y + 5, W - 4, 9, 'yellow');
  rect(ctx, X + 2, Y + 5, W - 4, 2, 'orange');
  // Silhouettes inside (a café: people at the bar; others: goods).
  for (let x = X + 4; x < X + W - 4; x += 6) {
    if (biela) {
      rect(ctx, x, Y + 9, 2, 5, 'brownDk');
      rect(ctx, x, Y + 8, 2, 1, 'skinDk');
    } else rect(ctx, x, Y + 10, 3, 4, b.kind === 'kiosco' ? (x % 4 ? 'red' : 'lilac') : 'rose');
  }
  for (let x = X + 2; x < X + W - 2; x += 8) rect(ctx, x, Y + 5, 1, 9, biela ? 'leaf' : 'brownDk');
  const door = X + b.door * TILE;
  rect(ctx, door + 4, Y + 4, 8, 12, biela ? 'leaf' : 'brownDk');
  rect(ctx, door + 5, Y + 5, 6, 10, 'navy');
  rect(ctx, door + 6, Y + 6, 1, 4, 'celeste');
  rect(ctx, X, Y + 14, W, 2, 'stone');
  // Awning.
  const [a1, a2] = s.awning;
  for (let x = 0; x < W; x += 4) rect(ctx, X + x, Y, 2, 4, a1), rect(ctx, X + x + 2, Y, 2, 4, a2);
  for (let x = 1; x < W; x += 4) rect(ctx, X + x, Y + 4, 2, 1, a1);
  // The sign on the floor above (over the windows' sill).
  const tw = textWidth(s.text);
  const bw = Math.min(W - 2, tw + 6);
  const bx = X + Math.floor((W - bw) / 2);
  const by = Y - 9;
  rect(ctx, bx, by, bw, 9, 'ink');
  rect(ctx, bx + 1, by + 1, bw - 2, 7, s.fill);
  if (biela) rect(ctx, bx + 1, by + 1, bw - 2, 1, 'yellow');
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx + 1, by, bw - 2, 9);
  ctx.clip();
  label(ctx, s.text, bx + bw / 2, by, s.ink);
  ctx.restore();
}

registerBuildingStyle('frances', frances);

// =============================================================================
// Cementerio de la Recoleta
// =============================================================================

/** Grey marble slabs for the alleys. */
function paving(ctx: Ctx, X: number, Y: number, W: number, H: number, base: PaletteName, joint: PaletteName): void {
  rect(ctx, X, Y, W, H, base);
  for (let y = Y; y < Y + H; y += 8) rect(ctx, X, y, W, 1, joint);
  for (let y = Y; y < Y + H; y += 8) for (let x = X + ((y / 8) % 2) * 6; x < X + W; x += 12) rect(ctx, x, y, 1, 8, joint);
  for (let k = 0; k < (W * H) / 60; k++) px(ctx, X + Math.floor(hash(X + k, Y) * W), Y + Math.floor(hash(Y + k * 3, X) * H), 'bone');
}

/** A cypress, tall and dark, foot at (x, y). */
function cypress(ctx: Ctx, x: number, y: number, h: number): void {
  for (let j = 0; j < h; j++) {
    const t = j / h;
    const half = Math.max(1, Math.round(4.5 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05)) ** 0.7));
    rect(ctx, x - half, y - j, half * 2, 1, 'leaf');
    rect(ctx, x - half, y - j, Math.max(1, half - 1), 1, j % 3 ? 'grassDk' : 'leaf');
  }
  alpha(ctx, 0.25, () => ellipse(ctx, x + 3, y + 1, 5, 2, 'ink'));
}

/** A tomb's cast shadow on the alley to the east (baked with the paving; the tomb itself is an upright). */
function tombShadow(ctx: Ctx, X: number, Y: number): void {
  alpha(ctx, 0.22, () => {
    rect(ctx, X + 32, Y + 6, 3, 26, 'ink');
  });
}

function tomb(ctx: Ctx, X: number, Y: number, kind: TombKind, seed: number): void {
  const r = hash(seed, 1);
  const marble: PaletteName = r < 0.35 ? 'paper' : r < 0.65 ? 'bone' : 'cream';
  const marbleDk: PaletteName = marble === 'paper' ? 'bone' : marble === 'bone' ? 'fog' : 'creamDk';
  const roofY = Y;
  const fy = Y + 13;
  switch (kind) {
    case 'granite': {
      rect(ctx, X + 1, roofY + 2, 30, 11, 'stone');
      rect(ctx, X + 1, roofY + 2, 30, 2, 'fog');
      rect(ctx, X + 1, fy, 30, 19, 'slate');
      rect(ctx, X + 1, fy, 2, 19, 'stone');
      rect(ctx, X + 1, fy, 30, 2, 'stone');
      rect(ctx, X + 11, fy + 6, 10, 13, 'night');
      for (let x = X + 12; x < X + 21; x += 2) rect(ctx, x, fy + 7, 1, 12, 'asphalt');
      rect(ctx, X + 10, fy + 3, 12, 1, 'yellow');
      // Cross on the roof.
      rect(ctx, X + 15, roofY - 6, 2, 10, 'fog');
      rect(ctx, X + 12, roofY - 3, 8, 2, 'fog');
      break;
    }
    case 'dome': {
      rect(ctx, X + 2, roofY + 4, 28, 10, marbleDk);
      // Verdigris copper dome on a drum, a lantern and a cross.
      rect(ctx, X + 6, roofY + 4, 20, 6, marble);
      ellipse(ctx, X + 16, roofY + 5, 10, 9, (x, y) => (x < X + 13 ? (y < roofY + 1 ? 'celeste' : 'grass') : x > X + 21 ? 'leaf' : 'grassDk'), 'top');
      for (let x = X + 9; x < X + 24; x += 4) rect(ctx, x, roofY - 2, 1, 7, 'leaf');
      rect(ctx, X + 14, roofY - 7, 4, 4, marble);
      rect(ctx, X + 15, roofY - 12, 2, 6, 'stone');
      rect(ctx, X + 13, roofY - 10, 6, 1, 'stone');
      rect(ctx, X + 1, fy, 30, 19, marble);
      rect(ctx, X + 1, fy, 30, 2, marbleDk);
      rect(ctx, X + 3, fy + 3, 3, 16, marbleDk);
      rect(ctx, X + 26, fy + 3, 3, 16, marbleDk);
      ellipse(ctx, X + 16, fy + 8, 5, 4, 'night', 'top');
      rect(ctx, X + 11, fy + 8, 10, 11, 'night');
      for (let x = X + 12; x < X + 21; x += 2) rect(ctx, x, fy + 6, 1, 13, 'slate');
      break;
    }
    case 'angel': {
      rect(ctx, X + 1, roofY + 4, 30, 9, marbleDk);
      rect(ctx, X + 1, roofY + 4, 30, 2, marble);
      // The angel: wings spread, head bowed, on a plinth.
      rect(ctx, X + 12, roofY + 4, 8, 4, 'fog');
      rect(ctx, X + 14, roofY - 8, 4, 12, 'paper');
      rect(ctx, X + 13, roofY - 2, 6, 6, 'paper');
      rect(ctx, X + 15, roofY - 11, 3, 3, 'paper');
      line(ctx, X + 13, roofY - 6, X + 7, roofY - 12, 2, 'bone');
      line(ctx, X + 19, roofY - 6, X + 25, roofY - 12, 2, 'bone');
      line(ctx, X + 12, roofY - 4, X + 8, roofY - 8, 2, 'fog');
      line(ctx, X + 20, roofY - 4, X + 24, roofY - 8, 2, 'fog');
      rect(ctx, X + 17, roofY - 8, 1, 12, 'fog');
      rect(ctx, X + 1, fy, 30, 19, marble);
      rect(ctx, X + 1, fy, 30, 2, marbleDk);
      rect(ctx, X + 11, fy + 5, 10, 14, 'night');
      rect(ctx, X + 12, fy + 6, 8, 6, 'slate');
      rect(ctx, X + 15, fy + 6, 2, 13, 'night');
      break;
    }
    case 'evita': {
      // Familia Duarte: polished black granite, bronze plaques, flowers at the door.
      rect(ctx, X + 1, roofY + 3, 30, 10, 'slate');
      rect(ctx, X + 1, roofY + 3, 30, 1, 'stone');
      rect(ctx, X + 1, fy, 30, 19, 'night');
      rect(ctx, X + 1, fy, 30, 2, 'slate');
      rect(ctx, X + 2, fy + 2, 1, 16, 'slate');
      rect(ctx, X + 12, fy + 7, 8, 12, 'ink');
      for (let x = X + 13; x < X + 20; x += 2) rect(ctx, x, fy + 8, 1, 11, 'brown');
      rect(ctx, X + 4, fy + 6, 6, 7, 'brown');
      rect(ctx, X + 5, fy + 7, 4, 5, 'yellow');
      rect(ctx, X + 22, fy + 6, 6, 7, 'brown');
      rect(ctx, X + 23, fy + 7, 4, 5, 'yellow');
      label(ctx, 'DUARTE', X + 16, roofY + 4, 'yellow');
      // Flowers left by visitors, spilling on the alley.
      const blooms: PaletteName[] = ['red', 'rose', 'paper', 'yellow', 'red', 'lilac'];
      for (let k = 0; k < 26; k++) {
        const fx = X + 3 + Math.floor(hash(k, 77) * 26);
        const fyy = Y + 30 + Math.floor(hash(77, k) * 5);
        px(ctx, fx, fyy, k % 3 ? blooms[k % blooms.length]! : 'grassDk');
      }
      break;
    }
    default: {
      // A little Greek temple: pitched roof, pediment, two columns, bronze door.
      rect(ctx, X + 1, roofY + 3, 15, 11, marble);
      rect(ctx, X + 16, roofY + 3, 15, 11, marbleDk);
      rect(ctx, X + 15, roofY + 3, 2, 11, 'paper');
      rect(ctx, X + 1, fy, 30, 19, marble);
      for (let i = 0; i < 6; i++) rect(ctx, X + 1 + i * 2.5, fy - i, 30 - i * 5, 1, marbleDk);
      rect(ctx, X + 2, fy + 5, 28, 2, marbleDk);
      rect(ctx, X + 4, fy + 7, 3, 11, 'paper');
      rect(ctx, X + 25, fy + 7, 3, 11, 'paper');
      rect(ctx, X + 6, fy + 7, 1, 11, 'fog');
      rect(ctx, X + 27, fy + 7, 1, 11, 'fog');
      rect(ctx, X + 11, fy + 8, 10, 11, 'brownDk');
      rect(ctx, X + 12, fy + 9, 8, 4, 'brown');
      rect(ctx, X + 15, fy + 8, 2, 11, 'ink');
      rect(ctx, X + 15, fy - 9, 2, 5, 'stone');
      rect(ctx, X + 13, fy - 8, 6, 1, 'stone');
    }
  }
  // Steps.
  rect(ctx, X + 9, Y + 30, 14, 2, 'fog');
  rect(ctx, X + 1, Y + 31, 30, 1, 'stone');
}

function cementerio(ctx: Ctx, X: number, Y: number): void {
  const C = A.cementerio;
  const W = C.w * TILE;
  const H = C.h * TILE;
  const T = TILE;
  // Paving inside the walls; the avenue from the gate in paler marble.
  paving(ctx, X + T, Y + T, W - 2 * T, H - 2 * T, 'bone', 'fog');
  const ax = X + (57 - C.x) * T;
  paving(ctx, ax, Y + T, 4 * T, H - 2 * T, 'paper', 'bone');
  paving(ctx, X + T, Y + (14 - C.y) * T, W - 2 * T, 2 * T, 'paper', 'bone');
  // Moss and age in the joints of the side alleys.
  for (let k = 0; k < 120; k++) px(ctx, X + T + Math.floor(hash(k, 5) * (W - 2 * T)), Y + T + Math.floor(hash(5, k) * (H - 2 * T)), k % 3 ? 'stone' : 'grassDk');
  // North wall: its inner face, cream with a coping, cypresses peeking over.
  for (const cx of [X + 40, X + 120, X + 200, X + 248]) cypress(ctx, cx, Y + 10, 30);
  rect(ctx, X, Y, W, T, 'cream');
  rect(ctx, X, Y, W, 3, 'bone');
  rect(ctx, X, Y + T - 3, W, 3, 'creamDk');
  for (let x = X + 8; x < X + W; x += 24) rect(ctx, x, Y + 4, 2, 9, 'creamDk');
  // East and west walls from above.
  for (const wx of [X + 4, X + W - T + 2]) {
    rect(ctx, wx, Y, 10, H - T, 'cream');
    rect(ctx, wx, Y, 3, H - T, 'bone');
    rect(ctx, wx + 8, Y, 2, H - T, 'creamDk');
  }
  // The ring of flowers round the Cristo where the avenues cross (the Cristo: 'recoletaCristo').
  const cr = CEMENTERIO_CRISTO;
  const sx = X + (cr.x - C.x) * T;
  const sy = Y + (cr.y - C.y) * T;
  ellipse(ctx, sx + 16, sy + 8, 26, 14, 'stone');
  ellipse(ctx, sx + 16, sy + 8, 24, 12, (x, y) => (hash(x, y) < 0.3 ? (hash(y, x) < 0.5 ? 'red' : 'paper') : 'grassDk'));
  // The tombs and the corner cypresses are y-sorted sprites ('recoletaTumba-N', 'recoletaCipres'): their shadows here.
  for (const t of TOMBS) tombShadow(ctx, X + (t.x - C.x) * T, Y + (t.y - C.y) * T);
  // South wall: the street face, pilasters and a cornice (the portico sprite stands on it).
  const wy = Y + H - T;
  rect(ctx, X, wy - 4, W, 4, 'bone');
  rect(ctx, X, wy, W, T, 'cream');
  rect(ctx, X, wy, W, 2, 'paper');
  rect(ctx, X, wy + T - 3, W, 3, 'stone');
  for (let x = X + 6; x < X + W; x += 20) {
    rect(ctx, x, wy + 2, 4, T - 5, 'bone');
    rect(ctx, x + 3, wy + 2, 1, T - 5, 'creamDk');
  }
}

registerLandmark('recoletaCementerio', { w: A.cementerio.w, h: A.cementerio.h, paint: (ctx, X, Y) => cementerio(ctx, X, Y) });

// The vaults rise over the alley behind them: each one a y-sorted sprite (you walk behind it).
TOMBS.forEach((t, i) => registerLandmark(`recoletaTumba-${i}`, { w: 2, h: 2, paint: (ctx, X, Y) => tomb(ctx, X, Y, t.kind, t.x * 31 + t.y) }));

/** The Cristo on its pedestal where the avenues cross. */
registerLandmark('recoletaCristo', {
  w: CEMENTERIO_CRISTO.w,
  h: CEMENTERIO_CRISTO.h,
  paint: (ctx, sx, sy) => {
    rect(ctx, sx + 4, sy, 24, 16, 'fog');
    rect(ctx, sx + 4, sy, 24, 3, 'bone');
    rect(ctx, sx + 8, sy - 10, 16, 12, 'bone');
    rect(ctx, sx + 20, sy - 10, 4, 12, 'fog');
    rect(ctx, sx + 13, sy - 34, 6, 25, 'paper');
    rect(ctx, sx + 17, sy - 34, 2, 25, 'bone');
    rect(ctx, sx + 6, sy - 30, 20, 3, 'paper');
    rect(ctx, sx + 14, sy - 39, 4, 5, 'paper');
  },
});

/** A cypress in an alley corner (foot near the bottom of its tile). */
registerLandmark('recoletaCipres', { w: 1, h: 1, paint: (ctx, X, Y) => cypress(ctx, X + 8, Y + 12, 26) });

/** The Doric portico of the cemetery (an upright sprite on the south wall: you walk under it). */
function portico(ctx: Ctx, X: number, Y: number): void {
  const W = A.portico.w * TILE;
  const base = Y + TILE;
  // Steps.
  rect(ctx, X - 4, base - 4, W + 8, 4, 'fog');
  rect(ctx, X - 2, base - 7, W + 4, 3, 'bone');
  rect(ctx, X - 4, base - 1, W + 8, 1, 'stone');
  // Back walls beside the gate (with a dark niche), then the open iron gates.
  for (const x of [X + 8, X + W - 24]) {
    rect(ctx, x, base - 52, 16, 45, 'cream');
    rect(ctx, x + 4, base - 40, 8, 26, 'creamDk');
    ellipse(ctx, x + 8, base - 40, 4, 3, 'creamDk', 'top');
  }
  for (const x of [X + 32, X + W - 35]) {
    for (let k = 0; k < 4; k++) rect(ctx, x + k, base - 34, 1, 27, 'night');
    rect(ctx, x, base - 34, 4, 1, 'night');
    px(ctx, x + 1, base - 36, 'yellow');
  }
  // Four Doric columns.
  const colH = 50;
  for (const cx of [X + 1, X + 22, X + W - 30, X + W - 9]) {
    const top = base - 7 - colH;
    rect(ctx, cx, top, 8, colH, 'bone');
    rect(ctx, cx, top, 3, colH, 'paper');
    rect(ctx, cx + 6, top, 2, colH, 'fog');
    for (let x = cx + 1; x < cx + 8; x += 2) rect(ctx, x, top + 3, 1, colH - 6, x < cx + 4 ? 'bone' : 'fog');
    rect(ctx, cx - 1, top, 10, 3, 'paper');
    rect(ctx, cx - 1, top + 3, 10, 1, 'fog');
    rect(ctx, cx - 1, base - 9, 10, 2, 'fog');
  }
  // Entablature: architrave, frieze with the inscription, cornice.
  const et = base - 7 - colH - 14;
  rect(ctx, X - 3, et + 9, W + 6, 5, 'bone');
  rect(ctx, X - 3, et + 13, W + 6, 1, 'fog');
  rect(ctx, X - 3, et + 1, W + 6, 8, 'cream');
  label(ctx, 'REQUIESCANT IN PACE', X + W / 2, et + 1, 'slate');
  rect(ctx, X - 6, et - 2, W + 12, 3, 'paper');
  rect(ctx, X - 6, et + 1, W + 12, 1, 'fog');
  for (let x = X - 4; x < X + W + 4; x += 4) px(ctx, x, et + 1, 'creamDk');
  // Pediment with the winged hourglass in the tympanum.
  const ph = 18;
  for (let j = 0; j < ph; j++) {
    const half = (W / 2 + 6) * (1 - j / ph);
    rect(ctx, X + W / 2 - half, et - 3 - j, half * 2, 1, j < 2 ? 'paper' : 'bone');
    if (j > 2 && half > 6) rect(ctx, X + W / 2 - half + 4, et - 3 - j, half * 2 - 8, 1, 'cream');
  }
  const hx = X + W / 2;
  const hy = et - 11;
  rect(ctx, hx - 2, hy - 3, 4, 2, 'stone');
  rect(ctx, hx - 1, hy - 1, 2, 2, 'stone');
  rect(ctx, hx - 2, hy + 1, 4, 2, 'stone');
  line(ctx, hx - 3, hy, hx - 12, hy - 3, 2, 'fog');
  line(ctx, hx + 3, hy, hx + 12, hy - 3, 2, 'fog');
  // Shade under the portico roof.
  alpha(ctx, 0.25, () => rect(ctx, X + 9, et + 14, W - 18, 4, 'ink'));
}

registerLandmark('recoletaPortico', { w: A.portico.w, h: A.portico.h, paint: (ctx, X, Y) => portico(ctx, X, Y) });

/** Basílica Nuestra Señora del Pilar: white colonial church, one bell tower with a tiled cupola. */
function basilica(ctx: Ctx, X: number, Y: number): void {
  const W = A.basilica.w * TILE;
  const base = Y + A.basilica.h * TILE;
  // The convent wing to the right: low white wall, clay roof, arched windows.
  const cx0 = X + 96;
  rect(ctx, cx0, Y + 22, W - 96, 18, 'brick');
  for (let y = Y + 24; y < Y + 40; y += 3) rect(ctx, cx0, y, W - 96, 1, 'brickDk');
  rect(ctx, cx0, Y + 22, W - 96, 2, 'peach');
  rect(ctx, cx0, Y + 40, W - 96, base - Y - 40, 'paper');
  rect(ctx, cx0, Y + 40, W - 96, 2, 'bone');
  for (let x = cx0 + 5; x < X + W - 6; x += 10) {
    ellipse(ctx, x + 3, Y + 52, 3, 3, 'navy', 'top');
    rect(ctx, x, Y + 52, 6, 10, 'navy');
    px(ctx, x + 1, Y + 53, 'celeste');
  }
  rect(ctx, cx0, base - 4, W - 96, 4, 'fog');
  // Nave roof behind the facade: clay tiles.
  rect(ctx, X + 36, Y, 62, 30, 'brick');
  for (let y = Y + 2; y < Y + 30; y += 3) rect(ctx, X + 36, y, 62, 1, 'brickDk');
  rect(ctx, X + 36, Y, 62, 2, 'peach');
  rect(ctx, X + 66, Y, 2, 30, 'peach');
  // Facade: white, pilasters, a curved baroque gable with a cross.
  const fx = X + 34;
  const fw = 64;
  const ft = Y + 30;
  rect(ctx, fx, ft, fw, base - ft, 'paper');
  rect(ctx, fx + fw - 6, ft, 6, base - ft, 'bone');
  for (const px0 of [fx + 2, fx + 18, fx + 42, fx + 58]) {
    rect(ctx, px0, ft + 4, 4, base - ft - 8, 'bone');
    rect(ctx, px0 + 3, ft + 4, 1, base - ft - 8, 'fog');
  }
  rect(ctx, fx - 2, ft, fw + 4, 3, 'bone');
  rect(ctx, fx - 2, ft + 3, fw + 4, 1, 'fog');
  rect(ctx, fx - 2, base - 26, fw + 4, 2, 'bone');
  for (let j = 0; j < 22; j++) {
    const t = j / 22;
    const half = (fw / 2 - 2) * (1 - t) ** 0.6 - (j > 8 && j < 14 ? 3 : 0);
    if (half < 3) break;
    rect(ctx, fx + fw / 2 - half, ft - 1 - j, half * 2, 1, j % 7 === 0 ? 'bone' : 'paper');
  }
  for (const s of [-1, 1]) {
    ellipse(ctx, fx + fw / 2 + s * 20, ft - 3, 4, 4, 'bone');
    ellipse(ctx, fx + fw / 2 + s * 20, ft - 3, 2, 2, 'paper');
  }
  rect(ctx, fx + fw / 2 - 1, ft - 31, 2, 10, 'night');
  rect(ctx, fx + fw / 2 - 4, ft - 28, 8, 2, 'night');
  // Round window and the great arched door.
  ellipse(ctx, fx + fw / 2, ft - 8, 5, 5, 'bone');
  ellipse(ctx, fx + fw / 2, ft - 8, 3, 3, 'navy');
  px(ctx, fx + fw / 2 - 1, ft - 9, 'celeste');
  ellipse(ctx, fx + fw / 2, base - 24, 9, 6, 'bone', 'top');
  rect(ctx, fx + fw / 2 - 9, base - 24, 18, 24, 'bone');
  ellipse(ctx, fx + fw / 2, base - 22, 7, 5, 'brownDk', 'top');
  rect(ctx, fx + fw / 2 - 7, base - 22, 14, 22, 'brownDk');
  rect(ctx, fx + fw / 2 - 6, base - 20, 5, 18, 'brown');
  rect(ctx, fx + fw / 2 + 1, base - 20, 5, 18, 'brown');
  for (const wx of [fx + 9, fx + 50]) {
    ellipse(ctx, wx + 3, ft + 14, 3, 3, 'navy', 'top');
    rect(ctx, wx, ft + 14, 6, 10, 'navy');
    rect(ctx, wx - 1, ft + 24, 8, 1, 'bone');
  }
  // Steps of the atrium.
  rect(ctx, fx - 4, base - 4, fw + 8, 4, 'fog');
  rect(ctx, fx - 2, base - 6, fw + 4, 2, 'bone');
  // The bell tower on the left, its cupola covered in blue and white tiles.
  const tx = X + 2;
  const tw = 32;
  const tt = Y - 18;
  rect(ctx, tx, tt, tw, base - tt, 'paper');
  rect(ctx, tx + tw - 6, tt, 6, base - tt, 'bone');
  rect(ctx, tx, tt, 2, base - tt, 'bone');
  for (const y of [Y + 18, Y + 46]) {
    rect(ctx, tx - 2, y, tw + 4, 3, 'bone');
    rect(ctx, tx - 2, y + 3, tw + 4, 1, 'fog');
  }
  for (const y of [Y + 28, Y + 58]) {
    ellipse(ctx, tx + tw / 2, y, 3, 3, 'navy', 'top');
    rect(ctx, tx + tw / 2 - 3, y, 6, 9, 'navy');
  }
  // Belfry: two arches with bells, a balustrade.
  const by = tt + 4;
  for (const bx of [tx + 5, tx + 18]) {
    ellipse(ctx, bx + 4.5, by + 4, 4.5, 4, 'night', 'top');
    rect(ctx, bx, by + 4, 9, 12, 'night');
    ellipse(ctx, bx + 4.5, by + 9, 3, 3, 'sand', 'top');
    rect(ctx, bx + 1.5, by + 9, 6, 2, 'sand');
    px(ctx, bx + 4, by + 12, 'brown');
  }
  rect(ctx, tx - 2, tt - 3, tw + 4, 4, 'bone');
  for (let x = tx; x < tx + tw; x += 3) rect(ctx, x, tt - 7, 2, 4, 'paper');
  rect(ctx, tx - 2, tt - 9, tw + 4, 2, 'bone');
  // Drum and the tiled cupola.
  const cy = tt - 10;
  rect(ctx, tx + 4, cy - 6, tw - 8, 6, 'paper');
  rect(ctx, tx + tw - 8, cy - 6, 4, 6, 'bone');
  ellipse(ctx, tx + tw / 2, cy - 6, 13, 16, (x, y) => {
    const u = Math.floor((x - tx) / 3) + Math.floor((y - cy) / 3);
    const lit = x < tx + tw / 2 - 3;
    const ring = (y - cy + 64) % 6 === 0;
    if (ring) return 'yellow';
    return u % 2 ? (lit ? 'celeste' : 'blue') : lit ? 'paper' : 'bone';
  }, 'top');
  rect(ctx, tx + tw / 2 - 3, cy - 27, 6, 6, 'paper');
  rect(ctx, tx + tw / 2 - 3, cy - 29, 6, 2, 'blue');
  rect(ctx, tx + tw / 2 - 1, cy - 38, 2, 9, 'night');
  rect(ctx, tx + tw / 2 - 4, cy - 35, 8, 2, 'night');
  // Ground line shadow.
  alpha(ctx, 0.2, () => rect(ctx, X, base - 2, W, 2, 'ink'));
}

registerLandmark('recoletaBasilica', { w: A.basilica.w, h: A.basilica.h, paint: (ctx, X, Y) => basilica(ctx, X, Y) });

// =============================================================================
// Ambient props
// =============================================================================

registerAmbient('gomero', { tex: 'recoleta-gomero', tree: true, shadow: [66, 6, 0.28] });
registerAmbient('cafeTable', { tex: 'recoleta-cafe', vary: 3, shadow: [26, 5, 0.2], frames: 2, fps: 0 });
registerAmbient('cat', { tex: 'recoleta-cat', vary: 3, shadow: [12, 4, 0.25], frames: 2, fps: 0 });
