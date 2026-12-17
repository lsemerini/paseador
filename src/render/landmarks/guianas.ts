import { CAYENNE } from '../../world/countries/guianas/cayenne';
import { GEORGETOWN } from '../../world/countries/guianas/georgetown';
import { PARAMARIBO } from '../../world/countries/guianas/paramaribo';
import type { BuildingDef, BuildingKind } from '../../world/types';
import { registerBuildingStyle, registerLandmark } from './registry';
import {
  TILE, alpha, backdropPalm, box, canopy, clayRoof, clouds, doorAt, ellipse, facadeEdges, hash, isShop, label, line,
  measureText, pickC, px, rect, ridge, foliage, shopFront, sky, tinRoof, wallOf, windowAt, type Ctx, type PaletteName,
} from './sudPaint';

/**
 * Las Guayanas: Georgetown (St. George's Cathedral, Stabroek Market, the
 * kokers, the sea wall), Paramaribo (the wooden cathedral, the synagogue and
 * the mosque of Keizerstraat, Fort Zeelandia, the Jules Wijdenbosch bridge),
 * Cayenne (Mont Cépérou and the far-off rocket, the market, Éboué's statue),
 * the ferries across the border rivers, and three building styles.
 */

const T = TILE;

/** A pointed (lancet) window. */
function lancet(ctx: Ctx, x: number, y: number, w: number, h: number, glass: PaletteName = 'navy', frame: PaletteName = 'bone'): void {
  rect(ctx, x - 1, y + 2, w + 2, h - 1, frame);
  rect(ctx, x, y + 3, w, h - 3, glass);
  for (let i = 0; i < Math.ceil(w / 2) + 1; i++) rect(ctx, x + i, y + 2 - i + Math.floor(w / 2), w - 2 * i, 1, glass);
  px(ctx, x + Math.floor(w / 2), y, frame);
  if (w >= 4) rect(ctx, x + Math.floor(w / 2), y + 3, 1, h - 3, frame);
}

/** Clapboard: horizontal board lines over a wall colour. */
function boards(ctx: Ctx, x: number, y: number, w: number, h: number, base: PaletteName, line_: PaletteName): void {
  rect(ctx, x, y, w, h, base);
  for (let j = y + 2; j < y + h; j += 3) rect(ctx, x, j, w, 1, line_);
}

function cross(ctx: Ctx, x: number, y: number, c: PaletteName = 'yellow'): void {
  rect(ctx, x - 1, y, 3, 9, c);
  rect(ctx, x - 3, y + 2, 7, 2, c);
}

// =============================================================================
// Georgetown
// =============================================================================

/** St. George's Anglican Cathedral: white timber Gothic, a steep grey roof and the tall spire at the front. */
function stGeorges(ctx: Ctx, X: number, Y: number): void {
  const W = GEORGETOWN.cathedral.w * T;
  const H = GEORGETOWN.cathedral.h * T;
  const fy = Y + H - 40; // facade top
  // Long steep roof seen from above, a ridge, shingles.
  rect(ctx, X + 4, Y + 4, W - 8, fy - Y - 4, 'stone');
  for (let y = Y + 6; y < fy; y += 3) rect(ctx, X + 4, y, W - 8, 1, 'slate');
  for (let y = Y + 4; y < Y + 4 + (fy - Y - 4) / 2; y += 3) for (let x = X + 6 + (y % 2) * 3; x < X + W - 6; x += 6) px(ctx, x, y, 'fog');
  rect(ctx, X + 4, Y + 4 + Math.floor((fy - Y - 4) / 2), W - 8, 2, 'night');
  rect(ctx, X + 4, Y + 4, W - 8, 2, 'fog');
  // Transept arms sticking out of the roof.
  for (const tx of [X + 34, X + W - 60]) {
    rect(ctx, tx, Y, 26, fy - Y, 'stone');
    for (let y = Y + 2; y < fy; y += 3) rect(ctx, tx, y, 26, 1, 'slate');
    rect(ctx, tx + 12, Y, 2, fy - Y, 'night');
    rect(ctx, tx, Y, 1, fy - Y, 'fog');
  }
  // Pinnacles along the eaves.
  for (let x = X + 8; x < X + W - 6; x += 16) {
    rect(ctx, x, fy - 8, 3, 8, 'paper');
    px(ctx, x + 1, fy - 10, 'paper');
  }
  // The white timber facade: boards, lancet windows between buttresses.
  boards(ctx, X + 2, fy, W - 4, 40, 'paper', 'bone');
  for (let x = X + 10; x < X + W - 12; x += 18) {
    if (Math.abs(x + 4 - (X + W / 2)) < 20) continue;
    lancet(ctx, x, fy + 8, 6, 22);
    rect(ctx, x + 11, fy + 2, 3, 38, 'bone');
    rect(ctx, x + 13, fy + 2, 1, 38, 'fog');
  }
  rect(ctx, X + 2, fy, W - 4, 2, 'fog');
  rect(ctx, X + 2, Y + H - 3, W - 4, 3, 'stone');
  // The tower and its spire, rising from the middle of the front.
  const cx = X + W / 2;
  const tTop = Y - 34;
  rect(ctx, cx - 15, tTop, 30, fy + 40 - tTop, 'paper');
  rect(ctx, cx + 9, tTop, 6, fy + 40 - tTop, 'bone');
  rect(ctx, cx - 15, tTop, 1, fy + 40 - tTop, 'fog');
  for (let y = tTop + 6; y < fy + 30; y += 3) rect(ctx, cx - 14, y, 23, 1, 'bone');
  // Belfry louvres, a clock, the west door.
  lancet(ctx, cx - 8, tTop + 6, 5, 20, 'slate');
  lancet(ctx, cx + 2, tTop + 6, 5, 20, 'slate');
  for (let y = tTop + 12; y < tTop + 26; y += 3) rect(ctx, cx - 8, y, 15, 1, 'stone');
  ellipse(ctx, cx, tTop + 40, 7, 7, 'bone');
  ellipse(ctx, cx, tTop + 40, 5, 5, 'paper');
  rect(ctx, cx, tTop + 36, 1, 4, 'ink');
  rect(ctx, cx, tTop + 40, 3, 1, 'ink');
  lancet(ctx, cx - 6, fy + 10, 12, 30, 'brownDk', 'bone');
  rect(ctx, cx, fy + 14, 1, 26, 'brown');
  // Corner pinnacles of the tower.
  for (const x of [cx - 17, cx + 13]) {
    rect(ctx, x, tTop - 12, 4, 14, 'paper');
    rect(ctx, x + 1, tTop - 16, 2, 4, 'paper');
    px(ctx, x + 1, tTop - 18, 'bone');
  }
  rect(ctx, cx - 16, tTop - 2, 32, 3, 'bone');
  // The spire: tall, grey shingles, lit on the left.
  const sTop = Y - 120;
  for (let y = sTop; y < tTop - 1; y++) {
    const half = Math.max(1, Math.round(((y - sTop) / (tTop - sTop)) * 13));
    rect(ctx, cx - half, y, half, 1, 'fog');
    rect(ctx, cx, y, half, 1, 'stone');
    if ((y - sTop) % 7 === 0) rect(ctx, cx - half, y, 2 * half, 1, 'slate');
  }
  for (const yy of [tTop - 30, tTop - 56]) rect(ctx, cx - 1, yy, 3, 4, 'navy');
  cross(ctx, cx, sTop - 10, 'paper');
}

/** Stabroek Market: the silver cast-iron hall with its four-faced clock tower. */
function stabroek(ctx: Ctx, X: number, Y: number): void {
  const W = GEORGETOWN.stabroek.w * T;
  const H = GEORGETOWN.stabroek.h * T;
  // Corrugated roofs in bays.
  for (let i = 0; i < 4; i++) {
    const bx = X + i * (W / 4);
    rect(ctx, bx + 1, Y + 2, W / 4 - 2, 30, 'fog');
    for (let x = bx + 2; x < bx + W / 4 - 2; x += 3) rect(ctx, x, Y + 2, 1, 30, 'stone');
    rect(ctx, bx + 1, Y + 16, W / 4 - 2, 2, 'slate');
    rect(ctx, bx + 1, Y + 2, W / 4 - 2, 1, 'paper');
  }
  // Iron arcade facade: silver arches, stalls and colour inside.
  const fy = Y + 32;
  rect(ctx, X, fy, W, H - 32, 'fog');
  for (let x = X + 2; x < X + W - 14; x += 16) {
    rect(ctx, x + 2, fy + 6, 12, H - 38, 'night');
    rect(ctx, x + 3, fy + 5, 10, 1, 'night');
    rect(ctx, x + 4, fy + 4, 8, 1, 'night');
    for (let k = 0; k < 4; k++) rect(ctx, x + 3 + k * 3, fy + 18 + (k % 2) * 2, 2, 2, pickC(['red', 'yellow', 'grass', 'orange', 'celeste'] as const, hash(x, k)));
    rect(ctx, x + 2, fy + 22, 12, 2, 'brown');
    rect(ctx, x, fy + 2, 2, H - 34, 'stone');
  }
  rect(ctx, X, fy, W, 3, 'paper');
  rect(ctx, X, Y + H - 2, W, 2, 'slate');
  // Name board over the middle arches.
  const name = 'STABROEK MARKET';
  const nw = measureText(name) + 8;
  rect(ctx, X + W / 2 - nw / 2 + 24, fy - 13, nw, 12, 'navy');
  label(ctx, name, X + W / 2 - nw / 2 + 28, fy - 12, 'paper');
  // The clock tower: a square iron lattice shaft, four clock faces, a red pyramid cap.
  const cx = X + 44;
  const top = Y - 58;
  rect(ctx, cx - 11, top + 26, 22, fy - top - 26, 'fog');
  for (let y = top + 28; y < fy; y += 8) {
    line(ctx, cx - 10, y, cx + 9, y + 7, 1, 'stone');
    line(ctx, cx + 9, y, cx - 10, y + 7, 1, 'stone');
    rect(ctx, cx - 11, y, 22, 1, 'slate');
  }
  rect(ctx, cx - 11, top + 26, 2, fy - top - 26, 'slate');
  rect(ctx, cx + 9, top + 26, 2, fy - top - 26, 'slate');
  rect(ctx, cx - 15, top + 4, 30, 24, 'fog');
  rect(ctx, cx - 15, top + 4, 30, 2, 'paper');
  rect(ctx, cx + 12, top + 4, 3, 24, 'stone');
  rect(ctx, cx - 16, top + 27, 32, 2, 'slate');
  ellipse(ctx, cx, top + 16, 9, 9, 'ink');
  ellipse(ctx, cx, top + 16, 8, 8, 'paper');
  for (const [dx, dy] of [[0, -6], [6, 0], [0, 6], [-6, 0]] as const) px(ctx, cx + dx, top + 16 + dy, 'ink');
  rect(ctx, cx, top + 11, 1, 5, 'ink');
  rect(ctx, cx, top + 16, 4, 1, 'ink');
  for (let y = 0; y < 14; y++) {
    const half = Math.max(1, Math.round((y / 13) * 16));
    rect(ctx, cx - half, top - 10 + y, half * 2, 1, y % 3 ? 'red' : 'brickDk');
  }
  rect(ctx, cx, top - 18, 1, 8, 'slate');
}

/** A koker: the sluice gate that lets the canals drain into the river at low tide. */
function koker(ctx: Ctx, X: number, Y: number): void {
  const W = GEORGETOWN.koker.w * T;
  for (const x of [X + 2, X + W - 10]) {
    rect(ctx, x, Y - 18, 8, 48, 'fog');
    rect(ctx, x + 6, Y - 18, 2, 48, 'stone');
    rect(ctx, x, Y - 18, 8, 2, 'paper');
  }
  // The wooden gate hanging in its frame, half raised.
  rect(ctx, X + 10, Y - 4, W - 20, 20, 'brown');
  for (let y = Y - 2; y < Y + 16; y += 3) rect(ctx, X + 10, y, W - 20, 1, 'brownDk');
  rect(ctx, X + 10, Y + 16, W - 20, 2, 'brownDk');
  // Beam and winch wheel on top.
  rect(ctx, X, Y - 22, W, 5, 'slate');
  rect(ctx, X, Y - 22, W, 1, 'stone');
  ellipse(ctx, X + W / 2, Y - 28, 6, 6, 'night');
  ellipse(ctx, X + W / 2, Y - 28, 4, 4, 'red');
  rect(ctx, X + W / 2 - 1, Y - 34, 2, 12, 'night');
}

/** The sea wall: a concrete parapet along the Atlantic, murals on it, the white bandstand. */
function seawall(ctx: Ctx, X: number, Y: number): void {
  const W = GEORGETOWN.seawall.w * T;
  rect(ctx, X, Y - 2, W, 8, 'fog');
  rect(ctx, X, Y - 2, W, 2, 'paper');
  rect(ctx, X, Y + 6, W, 1, 'stone');
  // Murals and the sea wall's painted slogans, in patches.
  for (let x = X + 20; x < X + W - 30; x += 70 + Math.floor(hash(x, 3) * 50)) {
    const w = 20 + Math.floor(hash(x, 4) * 20);
    for (let i = 0; i < w; i += 4) rect(ctx, x + i, Y, 4, 5, pickC(['yellow', 'red', 'grass', 'celeste', 'orange', 'lilac'] as const, hash(x + i, 5)));
  }
  // The Kitty bandstand: white Victorian iron, red cap.
  const bx = X + 26 * T;
  const by = Y + 4;
  rect(ctx, bx - 14, by - 4, 28, 6, 'bone');
  for (const x of [-12, -4, 4, 12]) rect(ctx, bx + x - 1, by - 18, 2, 14, 'paper');
  rect(ctx, bx - 15, by - 20, 30, 3, 'paper');
  for (let y = 0; y < 8; y++) rect(ctx, bx - 14 + y * 2, by - 28 + y, 28 - y * 4 > 0 ? 28 - y * 4 : 1, 1, 'red');
  rect(ctx, bx - 15, by - 21, 30, 1, 'brickDk');
  px(ctx, bx, by - 30, 'paper');
}

/** The ferry docked across a border river: its steel deck is the walkable crossing. */
function ferry(ctx: Ctx, X: number, Y: number): void {
  const W = 6 * T;
  const H = 3 * T;
  // Shadow on the water and the hull's white flank.
  alpha(ctx, 0.25, () => rect(ctx, X + 2, Y + H, W - 4, 4, 'ink'));
  rect(ctx, X + 6, Y + H - 8, W - 12, 8, 'paper');
  rect(ctx, X + 6, Y + H - 5, W - 12, 2, 'blue');
  rect(ctx, X + 6, Y + H - 1, W - 12, 1, 'navy');
  // Deck with yellow lane marks, loading ramps at both ends.
  rect(ctx, X + 6, Y + 4, W - 12, H - 12, 'asphaltLt');
  for (let x = X + 12; x < X + W - 12; x += 10) rect(ctx, x, Y + 4 + (H - 12) / 2, 5, 1, 'yellow');
  for (const x of [X, X + W - 8]) {
    rect(ctx, x, Y + 6, 8, H - 14, 'stone');
    for (let y = Y + 8; y < Y + H - 8; y += 3) rect(ctx, x, y, 8, 1, 'slate');
  }
  // Railings, the wheelhouse on the upstream side and the flags of both shores.
  rect(ctx, X + 6, Y + 2, W - 12, 2, 'paper');
  for (let x = X + 8; x < X + W - 8; x += 4) rect(ctx, x, Y - 2, 1, 4, 'paper');
  rect(ctx, X + 6, Y - 3, W - 12, 1, 'paper');
  rect(ctx, X + W / 2 - 14, Y - 18, 28, 16, 'paper');
  rect(ctx, X + W / 2 - 14, Y - 18, 28, 2, 'blue');
  for (let x = X + W / 2 - 11; x < X + W / 2 + 10; x += 6) rect(ctx, x, Y - 13, 4, 4, 'navy');
  rect(ctx, X + W / 2 + 6, Y - 28, 1, 10, 'slate');
  rect(ctx, X + W / 2 + 7, Y - 28, 7, 5, 'grass');
  rect(ctx, X + W / 2 + 7, Y - 26, 7, 1, 'red');
}

// =============================================================================
// Paramaribo
// =============================================================================

/** Sts. Peter and Paul: the great wooden basilica, cream walls, two grey spires. */
function peterPaul(ctx: Ctx, X: number, Y: number): void {
  const W = PARAMARIBO.cathedral.w * T;
  const H = PARAMARIBO.cathedral.h * T;
  const fy = Y + H - 44;
  rect(ctx, X + 6, Y + 2, W - 12, fy - Y - 2, 'slate');
  for (let y = Y + 4; y < fy; y += 3) rect(ctx, X + 6, y, W - 12, 1, 'night');
  rect(ctx, X + 6, Y + 2 + Math.floor((fy - Y) / 2), W - 12, 2, 'stone');
  // Cream clapboard front, white trim, round-arched windows.
  boards(ctx, X + 4, fy, W - 8, 44, 'cream', 'creamDk');
  for (let x = X + 40; x < X + W - 44; x += 14) {
    rect(ctx, x, fy + 12, 7, 20, 'paper');
    rect(ctx, x + 1, fy + 14, 5, 18, 'navy');
    rect(ctx, x + 2, fy + 13, 3, 1, 'paper');
  }
  // The rose window and the gable.
  const cx = X + W / 2;
  for (let y = 0; y < 22; y++) rect(ctx, cx - y * 2, fy - 22 + y, y * 4 + 1, 1, y === 0 ? 'paper' : 'cream');
  rect(ctx, cx - 46, fy - 1, 92, 2, 'paper');
  ellipse(ctx, cx, fy - 6, 7, 7, 'paper');
  ellipse(ctx, cx, fy - 6, 5, 5, (x, y) => ((x + y) % 3 ? 'blue' : 'yellow'));
  rect(ctx, cx - 7, fy + 18, 14, 26, 'paper');
  rect(ctx, cx - 5, fy + 20, 10, 24, 'brownDk');
  rect(ctx, cx, fy + 20, 1, 24, 'brown');
  rect(ctx, X + 4, Y + H - 3, W - 8, 3, 'stone');
  // Two towers with octagonal spires.
  for (const tx of [X + 6, X + W - 36]) {
    const top = Y - 36;
    boards(ctx, tx, top, 30, fy + 44 - top, 'cream', 'creamDk');
    rect(ctx, tx + 24, top, 6, fy + 44 - top, 'creamDk');
    rect(ctx, tx, top, 30, 3, 'paper');
    rect(ctx, tx, fy - 2, 30, 2, 'paper');
    rect(ctx, tx + 10, top + 10, 10, 16, 'paper');
    rect(ctx, tx + 11, top + 12, 8, 14, 'slate');
    for (let y = top + 14; y < top + 26; y += 3) rect(ctx, tx + 11, y, 8, 1, 'stone');
    rect(ctx, tx + 11, fy + 6, 8, 14, 'paper');
    rect(ctx, tx + 12, fy + 7, 6, 12, 'navy');
    const sTop = top - 50;
    for (let y = sTop; y < top; y++) {
      const half = Math.max(1, Math.round(((y - sTop) / (top - sTop)) * 13));
      rect(ctx, tx + 15 - half, y, half, 1, 'stone');
      rect(ctx, tx + 15, y, half, 1, 'slate');
    }
    cross(ctx, tx + 15, sTop - 10, 'paper');
  }
}

/** Keizerstraat: the Neve Shalom synagogue and the mosque, side by side, neighbours for a century. */
function keizerstraat(ctx: Ctx, X: number, Y: number): void {
  const W = PARAMARIBO.keizerstraat.w * T;
  const H = PARAMARIBO.keizerstraat.h * T;
  const fy = Y + 44;
  // A shared garden strip between them.
  rect(ctx, X, Y, W, H, 'grass');
  for (let i = 0; i < 40; i++) px(ctx, X + Math.floor(hash(i, 1) * W), Y + Math.floor(hash(1, i) * H), 'grassDk');
  // Synagogue (left): white timber, a pediment, tall arched windows, blue-grey roof.
  const sx = X + 6;
  const sw = 108;
  rect(ctx, sx, Y + 10, sw, fy - Y - 10, 'slate');
  for (let y = Y + 12; y < fy; y += 3) rect(ctx, sx, y, sw, 1, 'navy');
  boards(ctx, sx, fy, sw, H - 44, 'paper', 'bone');
  for (let y = 0; y < 16; y++) rect(ctx, sx + sw / 2 - y * 3, fy - 16 + y, y * 6 + 1, 1, y < 2 ? 'fog' : 'paper');
  // Star of David in the pediment.
  const st = { x: sx + sw / 2, y: fy - 7 };
  for (const [dx, dy] of [[0, -3], [-3, 2], [3, 2], [0, 3], [-3, -2], [3, -2]] as const) px(ctx, st.x + dx, st.y + dy, 'navy');
  line(ctx, st.x - 3, st.y + 2, st.x + 3, st.y + 2, 1, 'navy');
  line(ctx, st.x - 3, st.y - 2, st.x + 3, st.y - 2, 1, 'navy');
  for (let x = sx + 8; x < sx + sw - 8; x += 20) {
    rect(ctx, x, fy + 10, 9, 26, 'bone');
    rect(ctx, x + 1, fy + 12, 7, 24, 'navy');
    rect(ctx, x + 2, fy + 11, 5, 1, 'bone');
  }
  rect(ctx, sx + sw / 2 - 8, fy + 22, 16, 30, 'bone');
  rect(ctx, sx + sw / 2 - 6, fy + 24, 12, 28, 'brownDk');
  for (const x of [sx + 2, sx + sw - 5]) rect(ctx, x, fy, 3, H - 44, 'bone');
  rect(ctx, sx, Y + H - 3, sw, 3, 'stone');
  // Mosque (right): cream walls, a green-gold dome, two slim minarets.
  const mx = X + 134;
  const mw = 114;
  rect(ctx, mx, Y + 14, mw, fy - Y - 14, 'fog');
  rect(ctx, mx, Y + 14, mw, 2, 'paper');
  rect(ctx, mx, fy, mw, H - 44, 'cream');
  for (let x = mx + 8; x < mx + mw - 10; x += 18) {
    rect(ctx, x, fy + 12, 10, 24, 'paper');
    rect(ctx, x + 2, fy + 16, 6, 20, 'grassDk');
    ellipse(ctx, x + 5, fy + 16, 3, 3, 'grassDk', 'top');
  }
  rect(ctx, mx + mw / 2 - 9, fy + 20, 18, 32, 'paper');
  rect(ctx, mx + mw / 2 - 7, fy + 26, 14, 26, 'brownDk');
  ellipse(ctx, mx + mw / 2, fy + 26, 7, 5, 'brownDk', 'top');
  rect(ctx, mx, fy, mw, 3, 'paper');
  for (let x = mx + 2; x < mx + mw; x += 6) rect(ctx, x, fy - 3, 3, 3, 'paper');
  rect(ctx, mx, Y + H - 3, mw, 3, 'stone');
  const dc = mx + mw / 2;
  ellipse(ctx, dc, fy - 6, 26, 26, (x, y) => (x < dc - 8 ? 'grass' : x < dc + 10 ? 'grassDk' : 'leaf'), 'top');
  rect(ctx, dc - 26, fy - 6, 52, 6, 'paper');
  rect(ctx, dc, fy - 40, 1, 8, 'yellow');
  ellipse(ctx, dc + 2, fy - 42, 3, 3, 'yellow');
  ellipse(ctx, dc + 3, fy - 43, 2, 2, 'grassDk');
  for (const x of [mx + 6, mx + mw - 14]) {
    rect(ctx, x, Y - 40, 8, fy + H - 44 - Y + 40, 'paper');
    rect(ctx, x + 6, Y - 40, 2, fy + H - 44 - Y + 40, 'fog');
    rect(ctx, x - 2, Y - 8, 12, 3, 'cream');
    rect(ctx, x - 2, Y + 10, 12, 2, 'cream');
    for (let y = 0; y < 10; y++) rect(ctx, x + Math.floor(y / 3), Y - 50 + y, 8 - 2 * Math.floor(y / 3), 1, 'grassDk');
    rect(ctx, x + 3, Y - 56, 2, 6, 'yellow');
  }
}

/** Waterkant: a wooden railing along the river, the brick promenade's edge. */
function waterkant(ctx: Ctx, X: number, Y: number): void {
  const W = PARAMARIBO.waterkant.w * T;
  const yy = Y + PARAMARIBO.waterkant.h * T - 6;
  rect(ctx, X, yy, W, 2, 'brown');
  rect(ctx, X, yy + 4, W, 2, 'brownDk');
  for (let x = X + 2; x < X + W; x += 12) rect(ctx, x, yy - 4, 2, 10, 'brownDk');
}

/** Fort Zeelandia: low brick bastions, the white museum houses inside, Suriname's flag. */
function zeelandia(ctx: Ctx, X: number, Y: number): void {
  const W = PARAMARIBO.zeelandia.w * T;
  const H = PARAMARIBO.zeelandia.h * T;
  rect(ctx, X + 4, Y + 4, W - 8, H - 8, 'grassDk');
  // Bastion walls: a five-pointed outline approximated with angled corners.
  const wall = (x: number, y: number, w: number, h: number) => {
    rect(ctx, x, y, w, h, 'brick');
    for (let j = y + 2; j < y + h; j += 3) rect(ctx, x, j, w, 1, 'brickDk');
  };
  wall(X + 8, Y, W - 16, 8);
  wall(X, Y + 6, 10, H - 12);
  wall(X + W - 10, Y + 6, 10, H - 12);
  wall(X + 8, Y + H - 18, W - 16, 18);
  for (const [x, y] of [[X - 2, Y - 2], [X + W - 12, Y - 2], [X - 2, Y + H - 16], [X + W - 12, Y + H - 16]] as const) wall(x, y, 14, 14);
  // White houses with red roofs inside the walls.
  for (const [x, w] of [[X + 22, 44], [X + 78, 54]] as const) {
    clayRoof(ctx, { rx: x, ry: Y + 10, rw: w, rh: 14, fy: Y + 24, fh: 16 }, 'red', 'brickDk', 'peach');
    rect(ctx, x, Y + 24, w, 16, 'paper');
    for (let i = x + 4; i < x + w - 4; i += 9) rect(ctx, i, Y + 28, 4, 7, 'grassDk');
  }
  // The gate.
  rect(ctx, X + W / 2 - 6, Y + H - 14, 12, 14, 'night');
  rect(ctx, X + W / 2 - 6, Y + H - 15, 12, 1, 'bone');
  // Suriname's flag: green, white, red, a yellow star.
  const fx = X + W - 20;
  rect(ctx, fx, Y - 40, 1, 42, 'slate');
  const flag: PaletteName[] = ['grassDk', 'paper', 'red', 'red', 'red', 'paper', 'grassDk'];
  flag.forEach((c, i) => rect(ctx, fx + 1, Y - 40 + i * 2, 18, 2, c));
  px(ctx, fx + 9, Y - 34, 'yellow');
  rect(ctx, fx + 8, Y - 33, 3, 1, 'yellow');
}

/** The Jules Wijdenbosch bridge downstream: a long humped concrete span on tall piers. */
function wijdenbosch(ctx: Ctx, X: number, Y: number): void {
  const W = PARAMARIBO.bridge.w * T;
  const H = PARAMARIBO.bridge.h * T;
  const deck = (x: number) => Y + 66 - 52 * Math.sin(((x - X) / W) * Math.PI);
  // Piers first (behind), with their reflections.
  for (let x = X + 24; x < X + W - 10; x += 48) {
    const d = Math.round(deck(x));
    rect(ctx, x, d + 8, 7, Y + H - d - 8, 'fog');
    rect(ctx, x + 5, d + 8, 2, Y + H - d - 8, 'stone');
    alpha(ctx, 0.3, () => rect(ctx, x - 2, Y + H - 10, 11, 10, 'ink'));
  }
  // Deck: a thick white beam, a dark underside, the railing.
  for (let x = X; x < X + W; x++) {
    const d = Math.round(deck(x));
    rect(ctx, x, d, 1, 9, 'paper');
    px(ctx, x, d + 6, 'fog');
    rect(ctx, x, d + 9, 1, 2, 'stone');
    if (x % 6 === 0) rect(ctx, x, d - 4, 1, 4, 'paper');
    px(ctx, x, d - 4, 'bone');
  }
  // A few cars crossing.
  for (const [t, c] of [[0.3, 'red'], [0.55, 'yellow'], [0.72, 'celeste']] as const) {
    const x = X + W * t;
    rect(ctx, x, Math.round(deck(x)) - 4, 8, 4, c);
  }
}

// =============================================================================
// Cayenne
// =============================================================================

/** Mont Cépérou and the green hills behind the town; far off on the coast, the rocket on its pad. */
function cayenneBackdrop(ctx: Ctx, X: number, Y: number): void {
  const W = CAYENNE.backdrop.w * T;
  const H = CAYENNE.backdrop.h * T;
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y + 6, W, 20, 31, 6);
  // Far, flat coast with the Kourou launch pad: gantry, rocket, a puff.
  const rx = X + W - 140;
  rect(ctx, X + W - 260, Y + H - 26, 260, 6, 'grassDk');
  rect(ctx, rx - 6, Y + H - 52, 4, 26, 'slate');
  for (let y = Y + H - 50; y < Y + H - 26; y += 4) rect(ctx, rx - 7, y, 6, 1, 'stone');
  rect(ctx, rx, Y + H - 54, 5, 28, 'paper');
  rect(ctx, rx + 1, Y + H - 58, 3, 4, 'paper');
  px(ctx, rx + 2, Y + H - 59, 'paper');
  rect(ctx, rx - 3, Y + H - 44, 3, 18, 'bone');
  rect(ctx, rx + 5, Y + H - 44, 3, 18, 'bone');
  alpha(ctx, 0.5, () => {
    ellipse(ctx, rx + 2, Y + H - 24, 14, 4, 'paper');
    ellipse(ctx, rx + 14, Y + H - 28, 8, 3, 'paper');
  });
  // Rolling green hills (Montabo, Mont Bourda).
  const hills = (x: number) => Y + 40 - 14 * Math.sin(x / 90) - 8 * Math.sin(x / 37 + 1);
  ridge(ctx, X, W - 280, Y + H, (x) => Math.min(hills(x), Y + H - 20), foliage(hills, 'grass', 'grassDk', 'leaf'));
  // Mont Cépérou on the left, with the old fort's walls and its flagpole.
  const cx = X + 150;
  const cep = (x: number) => Y + 26 + Math.pow(Math.abs(x - cx) / 90, 2) * 50;
  ridge(ctx, cx - 120, 240, Y + H, cep, foliage(cep));
  rect(ctx, cx - 26, Y + 22, 52, 7, 'tileLn');
  for (let x = cx - 26; x < cx + 26; x += 6) rect(ctx, x, Y + 20, 3, 2, 'tileLn');
  rect(ctx, cx + 10, Y + 4, 1, 18, 'slate');
  rect(ctx, cx + 11, Y + 4, 9, 2, 'blue');
  rect(ctx, cx + 11, Y + 6, 9, 2, 'paper');
  rect(ctx, cx + 11, Y + 8, 9, 2, 'red');
  // Red tin roofs of the town at the foot, palms between them.
  for (let x = X; x < X + W; x += 11) {
    const h = hash(x, 21);
    if (h < 0.25) backdropPalm(ctx, x + 5, Y + H, 18 + Math.floor(h * 30), h < 0.12 ? 2 : -2);
    else {
      const rh = 6 + Math.floor(h * 6);
      rect(ctx, x, Y + H - rh, 10, rh, pickC(['yellow', 'celeste', 'rose', 'paper', 'grass', 'peach'] as const, hash(x, 22)));
      rect(ctx, x - 1, Y + H - rh - 3, 12, 3, h < 0.6 ? 'red' : 'brickDk');
      px(ctx, x + 3, Y + H - rh + 2, 'navy');
      px(ctx, x + 7, Y + H - rh + 2, 'navy');
    }
  }
  canopy(ctx, X + W - 300, Y + H - 30, 40, 18, 5);
}

/** The covered market: a long roof with a raised clerestory, stalls of fruit, spices and soup. */
function marche(ctx: Ctx, X: number, Y: number): void {
  const W = CAYENNE.marche.w * T;
  const H = CAYENNE.marche.h * T;
  const fy = Y + 48;
  tinRoof(ctx, { rx: X, ry: Y + 4, rw: W, rh: fy - Y - 4, fy, fh: 0 }, 'red', 'brickDk');
  rect(ctx, X + 20, Y, W - 40, 20, 'orange');
  for (let x = X + 21; x < X + W - 20; x += 3) rect(ctx, x, Y, 1, 20, 'brick');
  rect(ctx, X + 20, Y + 20, W - 40, 4, 'paper');
  for (let x = X + 24; x < X + W - 24; x += 10) rect(ctx, x, Y + 20, 6, 4, 'slate');
  rect(ctx, X, fy - 2, W, 3, 'brickDk');
  // Open front: green iron posts, stalls behind.
  rect(ctx, X, fy, W, H - 48, 'night');
  for (let x = X + 4; x < X + W - 4; x += 4)
    for (let y = fy + 18; y < fy + 34; y += 4) rect(ctx, x, y, 3, 3, pickC(['red', 'yellow', 'orange', 'grass', 'rose', 'paper', 'brown'] as const, hash(x, y)));
  for (let x = X + 2; x < X + W; x += 32) rect(ctx, x, fy + 30, 28, 4, 'brown');
  for (let x = X; x < X + W; x += 32) {
    rect(ctx, x, fy, 4, H - 48, 'grassDk');
    rect(ctx, x + 1, fy, 1, H - 48, 'grass');
  }
  rect(ctx, X, fy, W, 3, 'grassDk');
  // Sign.
  const text = 'MARCHÉ DE CAYENNE';
  const tw = measureText(text);
  rect(ctx, X + W / 2 - tw / 2 - 4, fy + 4, tw + 8, 11, 'paper');
  label(ctx, text, X + W / 2 - tw / 2, fy + 5, 'red');
  rect(ctx, X, Y + H - 2, W, 2, 'stone');
}

/** Félix Éboué on his pedestal, in the middle of the Place des Palmistes. */
function eboue(ctx: Ctx, X: number, Y: number): void {
  rect(ctx, X + 4, Y + 14, 24, 18, 'fog');
  rect(ctx, X + 4, Y + 14, 24, 2, 'paper');
  rect(ctx, X + 4, Y + 30, 24, 2, 'stone');
  rect(ctx, X + 8, Y + 8, 16, 7, 'bone');
  rect(ctx, X + 13, Y - 8, 6, 16, 'slate');
  rect(ctx, X + 12, Y - 2, 8, 8, 'slate');
  rect(ctx, X + 14, Y - 13, 4, 5, 'slate');
  px(ctx, X + 14, Y - 12, 'stone');
  rect(ctx, X + 19, Y - 3, 2, 6, 'night');
}

// =============================================================================
// Building styles
// =============================================================================

const SIGNS: Record<string, Partial<Record<BuildingKind, string>>> = {
  'guianas-stilt': { kiosco: 'SHOP', panaderia: 'BAKERY', verduleria: 'GREENS', cafe: 'COOK-UP', carniceria: 'MEAT', veterinaria: 'VET' },
  'guianas-houten': { kiosco: 'WINKEL', panaderia: 'BAKKERIJ', verduleria: 'GROENTE', cafe: 'ROTI', carniceria: 'SLAGER', veterinaria: 'DIERENARTS' },
  'guianas-creole': { kiosco: 'ÉPICERIE', panaderia: 'BOULANGERIE', verduleria: 'PRIMEUR', cafe: 'CAFÉ', carniceria: 'BOUCHERIE', veterinaria: 'VÉTO' },
};

/** A Demerara window: sash glass under a projecting slatted hood that tilts out. */
function demerara(ctx: Ctx, X: number, Y: number, trim: PaletteName): void {
  rect(ctx, X + 3, Y + 5, 10, 8, 'paper');
  rect(ctx, X + 4, Y + 6, 8, 7, 'navy');
  rect(ctx, X + 7, Y + 6, 1, 7, 'paper');
  rect(ctx, X + 4, Y + 9, 8, 1, 'paper');
  // The hood: slats slanting out, darker underside.
  rect(ctx, X + 2, Y + 1, 12, 5, trim);
  for (let y = Y + 2; y < Y + 6; y += 2) rect(ctx, X + 2, y, 12, 1, 'paper');
  rect(ctx, X + 2, Y + 6, 12, 1, 'slate');
}

/** Georgetown: white timber houses up on stilts, Demerara windows, tin roofs; a hammock underneath. */
function stilt(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  const roof = pickC(['red', 'grassDk', 'red', 'celeste', 'fog'] as const, hash(b.x, 7));
  tinRoof(ctx, k, roof, roof === 'red' ? 'brickDk' : roof === 'grassDk' ? 'leaf' : roof === 'celeste' ? 'blue' : 'stone');
  if (k.rh >= 16) rect(ctx, k.rx, k.ry + Math.floor(k.rh / 2), k.rw, 1, 'night');
  // Upper storeys: white boards, Demerara windows.
  boards(ctx, k.rx, k.fy, k.rw, k.fh - T, w, W);
  for (let fy = top; fy < bottom; fy++) for (let i = 0; i < b.w; i++) demerara(ctx, (b.x + i) * T, fy * T + 1, W === 'fog' ? 'grassDk' : W);
  rect(ctx, k.rx, k.fy, k.rw, 2, 'paper');
  // Ground floor: open, on posts, in shade; stairs up at the door.
  const Y = bottom * T;
  if (isShop(b)) {
    rect(ctx, k.rx, Y, k.rw, T, w);
    shopFront(ctx, b, bottom, top, SIGNS['guianas-stilt']!);
    return;
  }
  rect(ctx, k.rx, Y, k.rw, T, 'night');
  rect(ctx, k.rx, Y + 13, k.rw, 3, 'tileLn');
  for (let x = k.rx + 1; x < k.rx + k.rw; x += 7) rect(ctx, x, Y, 2, 16, 'brownDk');
  if (hash(b.x, 3) < 0.45 && b.w >= 2) {
    const hx = k.rx + (b.door === 0 ? T + 2 : 3);
    for (let i = 0; i < 12; i++) px(ctx, hx + i, Y + 5 + Math.round(Math.sin((i / 11) * Math.PI) * 3), pickC(['red', 'yellow', 'grass'] as const, hash(b.x, i >> 2)));
  }
  const X = (b.x + b.door) * T;
  rect(ctx, X + 3, Y - 1, 10, 3, 'brown');
  for (let s = 0; s < 4; s++) rect(ctx, X + 3 + s, Y + 2 + s * 3, 10 - s, 2, s % 2 ? 'brownDk' : 'brown');
  rect(ctx, X + 4, Y - 12, 8, 11, 'brownDk');
  rect(ctx, X + 5, Y - 11, 6, 10, 'brown');
  px(ctx, X + 9, Y - 6, 'yellow');
  facadeEdges(ctx, k, 'fog', 'tileLn');
}

/** Paramaribo: white clapboard over a brick ground floor, dark green shutters, a steep grey roof. */
function houten(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  clayRoof(ctx, k, 'slate', 'night', 'stone');
  if (k.rh >= 16 && b.w >= 2) {
    // A white dormer.
    const dx = k.rx + Math.floor(k.rw / 2) - 6;
    rect(ctx, dx, k.ry + k.rh - 14, 12, 10, 'paper');
    rect(ctx, dx + 3, k.ry + k.rh - 11, 6, 6, 'navy');
  }
  boards(ctx, k.rx, k.fy, k.rw, k.fh - T, w, W === 'fog' ? 'bone' : W);
  for (let fy = top; fy < bottom; fy++)
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * T;
      const Y = fy * T;
      rect(ctx, X + 5, Y + 2, 6, 11, 'paper');
      rect(ctx, X + 6, Y + 3, 4, 9, 'navy');
      rect(ctx, X + 6, Y + 7, 4, 1, 'paper');
      rect(ctx, X + 2, Y + 2, 3, 11, 'leaf');
      rect(ctx, X + 11, Y + 2, 3, 11, 'leaf');
      for (let j = Y + 3; j < Y + 13; j += 2) (rect(ctx, X + 2, j, 3, 1, 'grassDk'), rect(ctx, X + 11, j, 3, 1, 'grassDk'));
    }
  rect(ctx, k.rx, k.fy, k.rw, 2, 'paper');
  // Brick ground floor (the old fire rule), the door up a few steps.
  const Y = bottom * T;
  for (let r = 0; r < 4; r++) {
    rect(ctx, k.rx, Y + r * 4, k.rw, 4, 'brick');
    rect(ctx, k.rx, Y + r * 4 + 3, k.rw, 1, 'brickDk');
    for (let i = (r % 2) * 4; i < k.rw; i += 8) rect(ctx, k.rx + i, Y + r * 4, 1, 3, 'brickDk');
  }
  if (isShop(b)) {
    shopFront(ctx, b, bottom, top, SIGNS['guianas-houten']!);
    return;
  }
  for (let i = 0; i < b.w; i++) {
    const X = (b.x + i) * T;
    if (i === b.door) {
      doorAt(ctx, X, Y, 'leaf', 'paper');
      rect(ctx, X + 2, Y + 14, 12, 2, 'stone');
    } else windowAt(ctx, X, Y, { frame: 'paper', glass: 'navy', bars: true });
  }
  facadeEdges(ctx, k, 'leaf');
}

/** Cayenne: bright creole houses, a wooden balcony upstairs, louvred shutters, red tin roofs. */
function creole(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  tinRoof(ctx, k, hash(b.x, 5) < 0.7 ? 'red' : 'grassDk', hash(b.x, 5) < 0.7 ? 'brickDk' : 'leaf');
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  const shutter: PaletteName = pickC(['leaf', 'blue', 'brownDk', 'paper', 'red'] as const, hash(b.x, 9));
  const louvres = (X: number, Y: number, h: number) => {
    rect(ctx, X + 3, Y + 1, 10, h, shutter);
    for (let j = Y + 2; j < Y + h; j += 2) rect(ctx, X + 3, j, 10, 1, shutter === 'paper' ? 'fog' : 'night');
    rect(ctx, X + 8, Y + 1, 1, h, W);
  };
  for (let fy = top; fy < bottom; fy++) {
    const Y = fy * T;
    for (let i = 0; i < b.w; i++) louvres((b.x + i) * T, Y, 12);
    // The balcony running the width: posts, a railing, its little roof.
    if (fy === bottom - 1) {
      rect(ctx, k.rx, Y + 9, k.rw, 1, 'brownDk');
      for (let x = k.rx + 1; x < k.rx + k.rw; x += 3) rect(ctx, x, Y + 10, 1, 5, 'brown');
      rect(ctx, k.rx, Y + 14, k.rw, 2, 'brownDk');
      if (hash(b.x, fy) < 0.5) for (let x = k.rx + 4; x < k.rx + k.rw - 4; x += 9) rect(ctx, x, Y + 8, 4, 2, pickC(['red', 'rose', 'grass'] as const, hash(x, Y)));
    } else rect(ctx, k.rx, Y + 15, k.rw, 1, W);
  }
  rect(ctx, k.rx, k.fy, k.rw, 2, 'paper');
  rect(ctx, k.rx, k.fy + 2, k.rw, 1, W);
  const Y = bottom * T;
  if (isShop(b)) {
    shopFront(ctx, b, bottom, top, SIGNS['guianas-creole']!);
    return;
  }
  for (let i = 0; i < b.w; i++) {
    const X = (b.x + i) * T;
    if (i === b.door) doorAt(ctx, X, Y, shutter === 'paper' ? 'brown' : shutter, 'paper');
    else louvres(X, Y + 1, 12);
  }
  facadeEdges(ctx, k, W);
}

// =============================================================================

registerLandmark('georgetown-cathedral', { ...GEORGETOWN.cathedral, paint: (ctx, X, Y) => stGeorges(ctx, X, Y) });
registerLandmark('georgetown-stabroek', { ...GEORGETOWN.stabroek, paint: (ctx, X, Y) => stabroek(ctx, X, Y) });
registerLandmark('georgetown-koker', { ...GEORGETOWN.koker, paint: (ctx, X, Y) => koker(ctx, X, Y) });
registerLandmark('georgetown-seawall', { ...GEORGETOWN.seawall, paint: (ctx, X, Y) => seawall(ctx, X, Y) });
registerLandmark('guianas-ferry', { ...GEORGETOWN.ferry, paint: (ctx, X, Y) => ferry(ctx, X, Y) });
registerLandmark('paramaribo-cathedral', { ...PARAMARIBO.cathedral, paint: (ctx, X, Y) => peterPaul(ctx, X, Y) });
registerLandmark('paramaribo-keizerstraat', { ...PARAMARIBO.keizerstraat, paint: (ctx, X, Y) => keizerstraat(ctx, X, Y) });
registerLandmark('paramaribo-waterkant', { ...PARAMARIBO.waterkant, paint: (ctx, X, Y) => waterkant(ctx, X, Y) });
registerLandmark('paramaribo-zeelandia', { ...PARAMARIBO.zeelandia, paint: (ctx, X, Y) => zeelandia(ctx, X, Y) });
registerLandmark('paramaribo-bridge', { ...PARAMARIBO.bridge, paint: (ctx, X, Y) => wijdenbosch(ctx, X, Y) });
registerLandmark('cayenne-backdrop', { ...CAYENNE.backdrop, paint: (ctx, X, Y) => cayenneBackdrop(ctx, X, Y) });
registerLandmark('cayenne-marche', { ...CAYENNE.marche, paint: (ctx, X, Y) => marche(ctx, X, Y) });
registerLandmark('cayenne-eboue', { ...CAYENNE.eboue, paint: (ctx, X, Y) => eboue(ctx, X, Y) });
registerBuildingStyle('guianas-stilt', stilt);
registerBuildingStyle('guianas-houten', houten);
registerBuildingStyle('guianas-creole', creole);
