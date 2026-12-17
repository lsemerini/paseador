import { KEYS } from '../../art/sprites/caballito';
import { CABALLITO_LANDMARKS as S } from '../../world/barrios/caballito';
import { TILE } from '../../world/types';
import { registerAmbient } from '../barrioProps';
import { alpha, board, ellipse, hash, label, px, rect, type Ctx, type PaletteName } from './barrioPaint';
import { registerLandmark } from './registry';

/**
 * Caballito art: the tram rails on their adoquines, La Cochera del Tranvía
 * Histórico, the fountain of Parque Rivadavia and its puestos de libros;
 * the plátanos, the calesita, the readers and the tram stops. Footprints:
 * world/barrios/caballito.ts.
 */

// =============================================================================
// Rails
// =============================================================================

/** A strip of granite setts (adoquines) from x to x + w, rows y..y+h. */
function adoquines(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  rect(ctx, x, y, w, h, 'asphaltLt');
  for (let j = 0; j < h; j += 3)
    for (let i = (j / 3) % 2 ? -2 : 0; i < w; i += 5) {
      const n = hash(x + i, y + j);
      const c: PaletteName = n < 0.35 ? 'stone' : n < 0.75 ? 'asphaltLt' : 'fog';
      rect(ctx, x + Math.max(0, i), y + j, Math.min(4, w - Math.max(0, i)), Math.min(2, h - j), c);
    }
}

/** Two steel rails along a row, from x0 to x1 (px), top rail at y. */
function railsH(ctx: Ctx, x0: number, x1: number, y: number): void {
  for (const ry of [y, y + 8]) {
    rect(ctx, x0, ry, x1 - x0, 1, 'fog');
    rect(ctx, x0, ry + 1, x1 - x0, 1, 'slate');
  }
}

function railsV(ctx: Ctx, x: number, y0: number, y1: number): void {
  for (const rx of [x, x + 9]) {
    rect(ctx, rx, y0, 1, y1 - y0, 'fog');
    rect(ctx, rx + 1, y0, 1, y1 - y0, 'slate');
  }
}

function vias(ctx: Ctx, X: number, Y: number): void {
  const W = S.vias.w * TILE;
  adoquines(ctx, X, Y + 1, W, 14);
  rect(ctx, X, Y, W, 1, 'slate');
  rect(ctx, X, Y + 15, W, 1, 'slate');
  railsH(ctx, X, X + W, Y + 3);
  // A catenary post on the north vereda every few tiles, with the wire's shadow on the street.
  alpha(ctx, 0.25, () => rect(ctx, X, Y - 7, W, 1, 'ink'));
}

// =============================================================================
// La Cochera del Tranvía Histórico
// =============================================================================

function brick(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  rect(ctx, x, y, w, h, 'brick');
  for (let j = 3; j < h; j += 4) rect(ctx, x, y + j, w, 1, 'brickDk');
  for (let j = 0; j < h; j += 4) for (let i = ((j / 4) % 2) * 4; i < w; i += 8) px(ctx, x + i, y + j + 1, 'brickDk');
  // Weathering.
  for (let k = 0; k < (w * h) / 60; k++) px(ctx, x + Math.floor(hash(k, x) * w), y + Math.floor(hash(y, k) * h), 'peach');
}

/** An arched shed door: dark inside, a tram nose peeking out when `tram`. */
function shedDoor(ctx: Ctx, cx: number, bottom: number, open: boolean, tram: false | 'green' | 'red'): void {
  const w = 44;
  const h = 40;
  const x = cx - w / 2;
  const top = bottom - h;
  // Stone arch surround.
  rect(ctx, x - 3, top + 6, w + 6, h - 6, 'cream');
  ellipse(ctx, cx, top + 8, w / 2 + 3, 9, 'cream', 'top');
  for (let i = -2; i <= 2; i++) rect(ctx, cx + i * 9 - 1, top - 2 + Math.abs(i) * 1.5, 3, 3, 'creamDk');
  if (!open) {
    // Wooden doors, green, planked, with a wicket.
    rect(ctx, x, top + 6, w, h - 6, 'grassDk');
    ellipse(ctx, cx, top + 8, w / 2, 8, 'grassDk', 'top');
    for (let i = 3; i < w; i += 4) rect(ctx, x + i, top + 4, 1, h - 4, 'leaf');
    rect(ctx, cx, top + 2, 1, h - 2, 'night');
    rect(ctx, x, top + 18, w, 2, 'leaf');
    rect(ctx, x + 6, bottom - 18, 10, 18, 'leaf');
    px(ctx, x + 14, bottom - 9, 'yellow');
    return;
  }
  rect(ctx, x, top + 6, w, h - 6, 'night');
  ellipse(ctx, cx, top + 8, w / 2, 8, 'night', 'top');
  // Folded-back door leaves.
  rect(ctx, x - 1, top + 8, 4, h - 8, 'grassDk');
  rect(ctx, x + w - 3, top + 8, 4, h - 8, 'grassDk');
  // Lamps hanging inside the shed.
  for (const lx of [cx - 13, cx + 13]) {
    rect(ctx, lx, top + 2, 1, 4, 'slate');
    rect(ctx, lx - 1, top + 6, 3, 1, 'yellow');
  }
  if (!tram) return;
  // The tram's front, seen head-on: green dash, cream windscreen band, destination box, headlamp.
  const tx = cx - 15;
  const tw = 30;
  rect(ctx, tx, top + 12, tw, 2, 'stone');
  rect(ctx, tx + 2, top + 10, tw - 4, 2, 'fog');
  rect(ctx, tx + 8, top + 8, tw - 16, 3, 'yellow');
  rect(ctx, tx + 9, top + 9, tw - 18, 1, 'night');
  rect(ctx, tx, top + 14, tw, 11, 'cream');
  for (const wx of [tx + 2, tx + 11, tx + 20]) {
    rect(ctx, wx, top + 15, 8, 8, 'navy');
    rect(ctx, wx + 1, top + 16, 2, 3, 'celeste');
  }
  rect(ctx, tx + 13, top + 17, 3, 3, 'skin');
  rect(ctx, tx, top + 25, tw, 1, 'yellow');
  const [body, line] = tram === 'red' ? (['red', 'brickDk'] as const) : (['leaf', 'grassDk'] as const);
  rect(ctx, tx, top + 26, tw, 10, body);
  rect(ctx, tx + 2, top + 27, tw - 4, 1, line);
  rect(ctx, tx + 13, top + 28, 4, 3, 'paper');
  px(ctx, tx + 14, top + 29, 'yellow');
  rect(ctx, tx - 1, bottom - 4, tw + 2, 2, 'brown');
  rect(ctx, tx + 2, bottom - 2, 4, 2, 'night');
  rect(ctx, tx + tw - 6, bottom - 2, 4, 2, 'night');
}

function cochera(ctx: Ctx, X: number, Y: number): void {
  const W = S.cochera.w * TILE; // 272
  const shedH = 7 * TILE; // rows 4-10 solid
  const base = Y + shedH; // facade foot (top of the vereda)
  const facadeTop = base - 66;
  const bays = 3;
  const bw = W / bays;
  // Roof seen from above: three long gabled bays of corrugated iron, ridges running north-south.
  for (let b = 0; b < bays; b++) {
    const x0 = X + b * bw;
    const mid = x0 + bw / 2;
    for (let x = Math.round(x0); x < Math.round(x0 + bw); x++) {
      const lit = x < mid;
      const groove = (x - Math.round(x0)) % 4 === 0;
      rect(ctx, x, Y, 1, facadeTop - Y + 4, groove ? (lit ? 'brick' : 'brickDk') : lit ? 'peach' : 'brick');
    }
    rect(ctx, mid - 1, Y, 2, facadeTop - Y + 4, 'brickDk');
    // Skylights along the ridge, and a ventilator.
    for (let y = Y + 6; y < facadeTop - 8; y += 14) rect(ctx, mid + 4, y, 8, 6, 'celeste');
    for (let y = Y + 6; y < facadeTop - 8; y += 14) rect(ctx, mid + 4, y, 8, 1, 'paper');
    rect(ctx, x0, Y, 1, facadeTop - Y + 4, 'brownDk');
  }
  rect(ctx, X, Y, W, 2, 'brownDk');
  // Facade: brick, three stepped gables with an oculus, a cornice, the big doors.
  brick(ctx, X, facadeTop, W, base - facadeTop);
  for (let b = 0; b < bays; b++) {
    const cx = X + b * bw + bw / 2;
    // Stepped gable rising over the roof edge.
    for (let s = 0; s < 4; s++) {
      const gw = bw - 8 - s * 18;
      brick(ctx, cx - gw / 2, facadeTop - 6 - s * 4, gw, 6);
      rect(ctx, cx - gw / 2 - 1, facadeTop - 6 - s * 4, gw + 2, 1, 'cream');
    }
    ellipse(ctx, cx, facadeTop - 4, 5, 5, 'cream');
    ellipse(ctx, cx, facadeTop - 4, 3, 3, 'navy');
    px(ctx, cx - 1, facadeTop - 6, 'celeste');
    // Pilasters between bays.
    rect(ctx, X + b * bw, facadeTop, 4, base - facadeTop, 'cream');
    shedDoor(ctx, cx, base, b !== 2, b === 1 ? 'green' : b === 0 ? 'red' : false);
  }
  rect(ctx, X + W - 4, facadeTop, 4, base - facadeTop, 'cream');
  rect(ctx, X, facadeTop + 2, W, 2, 'cream');
  rect(ctx, X, facadeTop + 4, W, 1, 'creamDk');
  // The sign over the doors, and a clock on the middle gable.
  board(ctx, 'TRANVÍA HISTÓRICO', X + W / 2, facadeTop + 7, 'leaf', 'paper', 'yellow');
  label(ctx, 'COCHERA', X + bw / 2, facadeTop + 9, 'paper');
  label(ctx, '1897', X + W - bw / 2, facadeTop + 9, 'paper');
  // Ivy on the left pilaster, a bench and a potted plant by the door.
  for (let k = 0; k < 40; k++) px(ctx, X + Math.floor(hash(k, 3) * 7), base - Math.floor(hash(5, k) * 50), hash(k, k) < 0.5 ? 'leaf' : 'grassDk');
  // Plinth.
  rect(ctx, X, base - 3, W, 3, 'stone');
  rect(ctx, X, base - 3, W, 1, 'fog');
  // Spur rails from the open doors across the vereda to the line (row 14).
  for (const b of [0, 1]) {
    const cx = Math.round(X + b * bw + bw / 2);
    const lineY = (S.vias.y - S.cochera.y) * TILE + Y + 3;
    adoquines(ctx, cx - 7, base, 18, lineY - base + 1);
    railsV(ctx, cx - 5, base - 4, lineY + 2);
  }
}

// =============================================================================
// Parque Rivadavia: the fountain and the puestos de libros
// =============================================================================

function fuente(ctx: Ctx, X: number, Y: number): void {
  const W = S.fuente.w * TILE; // 80
  const H = S.fuente.h * TILE;
  const cx = X + W / 2;
  const cy = Y + H / 2 + 4;
  // Paved round plaza, the stone basin, the water.
  ellipse(ctx, cx, cy, 39, 33, 'tileDk');
  ellipse(ctx, cx, cy, 37, 31, 'tile');
  for (let a = 0; a < 16; a++) {
    const r = 34;
    px(ctx, cx + Math.cos((a / 16) * Math.PI * 2) * r, cy + Math.sin((a / 16) * Math.PI * 2) * r * 0.85, 'tileLn');
  }
  ellipse(ctx, cx, cy + 3, 27, 19, 'stone');
  ellipse(ctx, cx, cy + 1, 27, 19, 'fog');
  ellipse(ctx, cx, cy + 2, 24, 16, 'blue');
  ellipse(ctx, cx, cy + 1, 23, 14, (x, y) => (hash(x, y) < 0.08 ? 'paper' : (x + y) % 9 === 0 ? 'celeste' : 'blue'));
  // Rim highlight.
  ellipse(ctx, cx, cy - 15, 18, 2, 'bone');
  // Tiered fountain: column, lower bowl, upper bowl, spray.
  rect(ctx, cx - 3, cy - 16, 6, 18, 'fog');
  rect(ctx, cx + 1, cy - 16, 2, 18, 'stone');
  ellipse(ctx, cx, cy - 6, 12, 3, 'bone');
  ellipse(ctx, cx, cy - 5, 11, 2, 'stone');
  ellipse(ctx, cx, cy - 18, 7, 2, 'bone');
  ellipse(ctx, cx, cy - 17, 6, 1, 'stone');
  rect(ctx, cx - 1, cy - 26, 2, 8, 'fog');
  alpha(ctx, 0.85, () => {
    for (let i = -1; i <= 1; i += 2) {
      for (let k = 0; k < 8; k++) px(ctx, cx + i * (2 + k), cy - 27 + k * k * 0.25 + 1, 'paper');
      for (let k = 0; k < 10; k++) px(ctx, cx + i * (6 + k * 0.7), cy - 18 + k * 1.3, 'celeste');
    }
    rect(ctx, cx - 1, cy - 30, 2, 4, 'paper');
  });
  // Splash rings.
  for (const [dx, dy] of [[-12, 4], [11, 6], [0, 10]] as const) ellipse(ctx, cx + dx, cy + dy, 3, 1, 'celeste');
}

const BOOKS: PaletteName[] = ['red', 'navy', 'yellow', 'grassDk', 'brick', 'paper', 'celeste', 'orange', 'brownDk', 'lilacDk', 'rose'];

function puestos(ctx: Ctx, X: number, Y: number): void {
  const W = S.puestos.w * TILE; // 240
  const n = 6;
  const sw = W / n;
  for (let k = 0; k < n; k++) {
    const x = Math.round(X + k * sw) + 1;
    const w = Math.round(sw) - 2;
    // Green metal roof seen from above, with a ridge and a little peak.
    rect(ctx, x - 1, Y + 1, w + 2, 12, 'leaf');
    rect(ctx, x, Y + 2, w, 4, 'grass');
    rect(ctx, x, Y + 6, w, 6, 'grassDk');
    rect(ctx, x - 1, Y + 12, w + 2, 2, 'leaf');
    for (let i = 4; i < w; i += 6) rect(ctx, x + i, Y + 2, 1, 10, 'leaf');
    // Front: open shutter as an awning, shelves packed with spines, a sign plate.
    const fy = Y + 14;
    rect(ctx, x, fy, w, 18, 'night');
    rect(ctx, x - 1, fy, w + 2, 2, 'grassDk');
    for (let row = 0; row < 3; row++) {
      let bx = x + 2;
      while (bx < x + w - 2) {
        const bw = 1 + Math.floor(hash(bx, row + k * 7) * 2);
        const bh = 4 + Math.floor(hash(row, bx) * 2);
        rect(ctx, bx, fy + 3 + row * 5 + (5 - bh), bw, bh, BOOKS[Math.floor(hash(bx * 3, row + k) * BOOKS.length)]!);
        bx += bw + (hash(bx, 9) < 0.15 ? 1 : 0);
      }
      rect(ctx, x + 1, fy + 3 + row * 5 + 5, w - 2, 0.6, 'brownDk');
    }
    rect(ctx, x, fy, 2, 18, 'leaf');
    rect(ctx, x + w - 2, fy, 2, 18, 'leaf');
    // The counter in front: books lying flat, a box of bargains.
    rect(ctx, x - 1, fy + 17, w + 2, 4, 'brown');
    rect(ctx, x - 1, fy + 17, w + 2, 1, 'sand');
    for (let i = 1; i < w - 3; i += 4) rect(ctx, x + i, fy + 15, 3, 2, BOOKS[Math.floor(hash(i, k * 5) * BOOKS.length)]!);
    const sign = k % 2 ? 'USADOS' : 'LIBROS';
    rect(ctx, x + w / 2 - 15, Y + 2, 30, 8, 'paper');
    rect(ctx, x + w / 2 - 15, Y + 9, 30, 1, 'fog');
    label(ctx, sign, x + w / 2, Y + 2, 'leaf');
  }
}

function calesitaPad(ctx: Ctx, X: number, Y: number): void {
  const cx = X + (S.calesitaPad.w * TILE) / 2;
  const cy = Y + (S.calesitaPad.h * TILE) / 2 + 4;
  ellipse(ctx, cx, cy, 38, 22, 'tileDk');
  ellipse(ctx, cx, cy, 36, 20, (x, y) => ((x >> 2) + (y >> 2)) % 2 ? 'tile' : 'bone');
  // The little ticket booth's chalk sign.
  rect(ctx, cx + 26, cy - 4, 10, 8, 'night');
  label(ctx, '$', cx + 31, cy - 3, 'paper');
}

registerLandmark('calesitaPad', { w: S.calesitaPad.w, h: S.calesitaPad.h, paint: (ctx, X, Y) => calesitaPad(ctx, X, Y) });
registerLandmark('tranviaVias', { w: S.vias.w, h: S.vias.h, paint: (ctx, X, Y) => vias(ctx, X, Y) });
registerLandmark('cocheraTranvia', { w: S.cochera.w, h: S.cochera.h, paint: (ctx, X, Y) => cochera(ctx, X, Y) });
registerLandmark('rivadaviaFuente', { w: S.fuente.w, h: S.fuente.h, paint: (ctx, X, Y) => fuente(ctx, X, Y) });
registerLandmark('puestosLibros', { w: S.puestos.w, h: S.puestos.h, paint: (ctx, X, Y) => puestos(ctx, X, Y) });

registerAmbient('platano', { tex: KEYS.platano, tree: true, shadow: [22, 5, 0.22] });
registerAmbient('bookStall', { tex: KEYS.reader, vary: 3, shadow: [12, 4, 0.25], frames: 2, fps: 0 });
registerAmbient('calesita', { tex: KEYS.calesita, shadow: [40, 6, 0.25], frames: 4, fps: 5 });
registerAmbient('tramStop', { tex: KEYS.tramStop, shadow: [8, 3, 0.25] });
