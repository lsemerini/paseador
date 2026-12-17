/**
 * Microcentro's art: the Obelisco (a y-sorted 'upright' sprite: taxis pass
 * behind it), Plaza de la República on the 9 de Julio's median, the Teatro
 * Colón, the luminous signs on the corner of Corrientes, the Corrientes
 * theatres (building style 'teatro') and a pizzería ('pizzeria').
 * Footprints come from world/barrios/microcentro.ts.
 */
import { NEON_KEY } from '../../art/sprites/microcentro';
import { alpha, ellipse, hash, label, line, measureText, px, rect, shadow, type Ctx, type Shade } from '../../art/sprites/paintKit';
import { COLON } from '../../world/barrios/microcentro';
import { TILE, type BuildingDef } from '../../world/types';
import { registerAmbient } from '../barrioProps';
import { registerBuildingStyle, registerLandmark } from './registry';

// --- the Obelisco ------------------------------------------------------------------

/** (X, Y): top-left of its 2 x 2 footprint; the base's centre is X + 16, its foot Y + 30. */
function obelisco(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 16;
  const foot = Y + 30;
  shadow(ctx, cx + 3, foot, 16, 4, 0.3);
  // Plinth: two stone steps.
  rect(ctx, cx - 11, foot - 5, 22, 5, 'stone');
  rect(ctx, cx - 11, foot - 5, 22, 1, 'fog');
  rect(ctx, cx - 9, foot - 9, 18, 4, 'fog');
  rect(ctx, cx - 9, foot - 9, 18, 1, 'bone');
  rect(ctx, cx + 4, foot - 9, 5, 4, 'stone');
  // The shaft tapers from 16 px to 10 px; light from the left, a dark edge so it reads on the asphalt.
  const base = foot - 9;
  const top = foot - 124;
  for (let y = top; y < base; y++) {
    const t = (y - top) / (base - top);
    const half = 5 + 3 * t;
    const x0 = Math.round(cx - half);
    const x1 = Math.round(cx + half);
    const w = x1 - x0;
    rect(ctx, x0 - 1, y, w + 2, 1, 'slate');
    rect(ctx, x0, y, w, 1, 'bone');
    rect(ctx, x0, y, Math.max(2, Math.round(w * 0.35)), 1, 'paper');
    rect(ctx, x1 - Math.max(2, Math.round(w * 0.3)), y, Math.max(2, Math.round(w * 0.3)), 1, 'fog');
    // Stone courses every few px.
    if ((y - top) % 9 === 0) rect(ctx, x0 + 1, y, w - 2, 1, 'fog');
  }
  // Pyramidion and the little window under it.
  for (let i = 0; i < 9; i++) {
    const w = Math.max(1, Math.round(10 - i * 1.1));
    rect(ctx, cx - w / 2 - 1, top - i, w + 2, 1, 'slate');
    rect(ctx, cx - w / 2, top - i, w, 1, i < 2 ? 'bone' : 'paper');
    px(ctx, cx + w / 2 - 1, top - i, 'fog');
  }
  rect(ctx, cx - 1, top + 6, 2, 3, 'night');
  // Door at the foot.
  rect(ctx, cx - 2, base - 7, 4, 7, 'slate');
  px(ctx, cx - 2, base - 7, 'stone');
}

/** Plaza de la República: the paved oval on the central median, lawn and flowers round the Obelisco. */
function obeliscoPlaza(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 120;
  const cy = Y + 16;
  ellipse(ctx, cx, cy, 124, 17, 'fog');
  ellipse(ctx, cx, cy, 122, 15.5, (x, y) => ((x >> 3) + (y >> 3)) % 2 ? 'tile' : hash(x >> 1, y >> 1) < 0.1 ? 'tileDk' : 'bone');
  // Lawn ellipse and a flower ring (celeste and white, the flag's colours).
  ellipse(ctx, cx, cy, 52, 13, 'grassDk');
  ellipse(ctx, cx, cy, 50, 12, (x, y) => (hash(x, y) < 0.08 ? 'grassDk' : 'grass'));
  for (let a = 0; a < Math.PI * 2; a += 0.09) {
    const x = cx + Math.cos(a) * 44;
    const y = cy + Math.sin(a) * 9;
    px(ctx, x, y, Math.floor(a / 0.09) % 2 ? 'celeste' : 'paper');
  }
  ellipse(ctx, cx, cy + 4, 15, 6, 'fog');
  ellipse(ctx, cx, cy + 4, 13, 5, 'bone');
  // Paths from the crossings.
  rect(ctx, cx - 14, cy - 1, 28, 2, 'tile');
}

// --- Teatro Colón -------------------------------------------------------------------

function window2(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, 'paper');
  rect(ctx, x, y, w, h, 'navy');
  rect(ctx, x + 1, y + 1, 1, h - 2, 'blue');
  for (let i = 0; i < Math.ceil(w / 2); i++) px(ctx, x + i, y + Math.max(0, 1 - i), 'paper'), px(ctx, x + w - 1 - i, y + Math.max(0, 1 - i), 'paper');
}

function teatroColon(ctx: Ctx, X: number, Y: number): void {
  const L = X + 14;
  const R = X + COLON.w * TILE - 14;
  const cx = (L + R) / 2;
  const roofTop = Y + 30;
  const cornice = Y + 76;
  const foot = Y + COLON.h * TILE;
  // Forecourt and steps.
  rect(ctx, L - 6, foot - 8, R - L + 12, 8, 'fog');
  for (let i = 0; i < 3; i++) rect(ctx, cx - 40 + i * 2, foot - 8 + i * 3, 80 - i * 4, 2, i % 2 ? 'stone' : 'bone');
  // Mansard roof, slate, with ribs.
  rect(ctx, L, roofTop, R - L, cornice - roofTop, 'slate');
  for (let x = L + 3; x < R; x += 6) rect(ctx, x, roofTop + 2, 1, cornice - roofTop - 2, 'night');
  rect(ctx, L, roofTop, R - L, 2, 'stone');
  for (let x = L + 8; x < R - 8; x += 14) {
    // Oeil-de-boeuf dormers.
    rect(ctx, x, cornice - 14, 7, 9, 'bone');
    ellipse(ctx, x + 3.5, cornice - 10, 2.5, 3, 'navy');
  }
  // The dome over the auditorium, behind the front.
  ellipse(ctx, cx, roofTop + 14, 34, 26, (x, y) => (x < cx - 12 ? 'stone' : x > cx + 14 ? 'night' : (x - cx + 40) % 8 === 0 ? 'night' : 'slate'), 'top');
  rect(ctx, cx - 34, roofTop + 13, 68, 3, 'bone');
  rect(ctx, cx - 4, roofTop - 18, 8, 7, 'bone');
  rect(ctx, cx - 2, roofTop - 24, 4, 6, 'fog');
  px(ctx, cx, roofTop - 26, 'yellow');
  // Corner pavilions: taller rounded mansards.
  for (const px0 of [L - 2, R - 38]) {
    ellipse(ctx, px0 + 20, roofTop + 4, 20, 18, (x) => (x < px0 + 12 ? 'stone' : x > px0 + 30 ? 'night' : 'slate'), 'top');
    rect(ctx, px0, roofTop + 4, 40, cornice - roofTop - 4, 'slate');
    rect(ctx, px0, roofTop + 4, 40, 2, 'fog');
    rect(ctx, px0 + 17, roofTop - 18, 6, 4, 'bone');
    rect(ctx, px0 + 19, roofTop - 22, 2, 4, 'fog');
  }
  // Cornice with balustrade.
  rect(ctx, L - 3, cornice, R - L + 6, 5, 'paper');
  rect(ctx, L - 3, cornice + 4, R - L + 6, 1, 'fog');
  for (let x = L - 2; x < R + 2; x += 3) px(ctx, x, cornice + 2, 'creamDk');
  // Facade: cream stone, pilasters, the name on the frieze.
  const f0 = cornice + 5;
  rect(ctx, L, f0, R - L, foot - 8 - f0, 'cream');
  rect(ctx, R - 6, f0, 6, foot - 8 - f0, 'creamDk');
  rect(ctx, L, f0, R - L, 9, 'bone');
  label(ctx, 'TEATRO COLÓN', cx, f0 + 1, 'brownDk');
  // Upper floor: tall arched windows between paired pilasters.
  for (let x = L + 6; x < R - 8; x += 15) {
    rect(ctx, x - 3, f0 + 9, 2, 32, 'bone');
    window2(ctx, x + 1, f0 + 14, 8, 15);
    rect(ctx, x, f0 + 31, 10, 1, 'paper');
    // Little balcony railings.
    for (let i = 0; i < 10; i += 2) px(ctx, x + i, f0 + 30, 'stone');
  }
  rect(ctx, L, f0 + 34, R - L, 2, 'bone');
  // Ground floor: the portico, seven arches.
  for (let i = 0; i < 7; i++) {
    const ax = cx - 63 + i * 18;
    rect(ctx, ax, f0 + 38, 12, foot - 8 - f0 - 38, 'night');
    ellipse(ctx, ax + 6, f0 + 39, 6, 3, 'night', 'top');
    rect(ctx, ax + 2, f0 + 42, 8, foot - 8 - f0 - 42, i === 3 ? 'brown' : 'slate');
    rect(ctx, ax - 3, f0 + 36, 3, foot - 8 - f0 - 36, 'paper');
  }
  rect(ctx, cx + 63, f0 + 36, 3, foot - 8 - f0 - 36, 'paper');
  // Shade of the cornice and the flags on the pavilions.
  alpha(ctx, 0.2, () => rect(ctx, L, f0, R - L, 3, 'ink'));
  for (const fx of [L + 18, R - 18]) {
    rect(ctx, fx, roofTop - 40, 1, 20, 'night');
    rect(ctx, fx + 1, roofTop - 40, 8, 2, 'celeste');
    rect(ctx, fx + 1, roofTop - 38, 8, 2, 'paper');
    rect(ctx, fx + 1, roofTop - 36, 8, 2, 'celeste');
    px(ctx, fx + 4, roofTop - 38, 'yellow');
  }
}

// --- luminous signs on the corner of Corrientes ----------------------------------------

function screen(ctx: Ctx, x: number, y: number, w: number, h: number, kind: number): void {
  // Steel frame on legs over the rooftop.
  rect(ctx, x + 4, y + h, 2, 12, 'slate');
  rect(ctx, x + w - 6, y + h, 2, 12, 'slate');
  line(ctx, x + 5, y + h + 2, x + w - 5, y + h + 10, 1, 'night');
  rect(ctx, x - 2, y - 2, w + 4, h + 4, 'ink');
  rect(ctx, x - 1, y - 1, w + 2, h + 2, 'slate');
  if (kind === 0) {
    // Celeste-and-white stripes and BUENOS AIRES.
    const bands: Shade[] = ['celeste', 'paper', 'celeste'];
    bands.forEach((c, i) => rect(ctx, x, y + (i * h) / 3, w, h / 3 + 1, c));
    ellipse(ctx, x + w / 2, y + h / 2, 4, 4, 'yellow');
    label(ctx, 'BUENOS', x + 14, y + 2, 'navy');
    label(ctx, 'AIRES', x + w - 14, y + h - 9, 'navy');
  } else if (kind === 1) {
    rect(ctx, x, y, w, h, 'night');
    for (let i = 0; i < 14; i++) px(ctx, x + Math.floor(hash(i, 3) * w), y + Math.floor(hash(3, i) * h), 'lilac');
    const t = 'TANGO';
    label(ctx, t, x + w / 2 + 1, y + h / 2 - 3, 'red');
    label(ctx, t, x + w / 2, y + h / 2 - 4, 'rose');
    // A dancing couple silhouette.
    rect(ctx, x + 6, y + 6, 2, 10, 'rose');
    rect(ctx, x + 9, y + 7, 3, 9, 'lilac');
    line(ctx, x + 12, y + 16, x + 16, y + 20, 1, 'lilac');
  } else {
    rect(ctx, x, y, w, h, 'red');
    rect(ctx, x, y + h - 6, w, 6, 'yellow');
    label(ctx, 'GRAN', x + w / 2, y + 2, 'paper');
    label(ctx, 'FUNCIÓN', x + w / 2, y + 9, 'yellow');
  }
  // Glow.
  alpha(ctx, 0.25, () => rect(ctx, x - 3, y - 3, w + 6, 1, 'yellow'));
}

/** (X, Y): top-left of the block west of Corrientes (x 22, y 31). Screens over the corner rooftops. */
function carteles(ctx: Ctx, X: number, Y: number): void {
  screen(ctx, X + 6 * TILE + 6, Y - 10, 52, 22, 0);
  screen(ctx, X + 17 * TILE + 2, Y - 8, 44, 22, 1);
  screen(ctx, X + 23 * TILE, Y - 4, 34, 18, 2);
}

// --- building styles -----------------------------------------------------------------

const THEATRES = ['GRAN REX', 'OPERA', 'MAIPO', 'LOLA', 'ASTRAL', 'METRO'];

function flatRoof(ctx: Ctx, x: number, y: number, w: number, h: number, base: Shade, lip: Shade): void {
  if (h <= 0) return;
  rect(ctx, x, y, w, h, base);
  for (let i = 0; i < (w * h) / 50; i++) px(ctx, x + Math.floor(hash(x + i, y) * w), y + Math.floor(hash(y + i, x) * h), 'stone');
  rect(ctx, x, y, w, 2, lip);
  rect(ctx, x, y, 2, h, lip);
  rect(ctx, x + w - 2, y, 2, h, 'slate');
  rect(ctx, x, y + 2, w, 1, 'slate');
}

/** A Corrientes theatre: ornate front, a marquee of bulbs, posters and the name in lights. */
function teatro(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const ry = roofY * TILE;
  const fy = top * TILE;
  const by = (bottom + 1) * TILE;
  flatRoof(ctx, X, ry, W, fy - ry, 'fog', 'bone');
  if (fy - ry >= 16) rect(ctx, X + 6, ry + 6, W - 12, Math.min(8, fy - ry - 10), 'celeste');
  // Facade.
  rect(ctx, X, fy, W, by - fy, 'cream');
  rect(ctx, X, fy, W, 3, 'bone');
  rect(ctx, X + W - 3, fy, 3, by - fy, 'creamDk');
  for (let x = X + 2; x < X + W - 2; x += 8) rect(ctx, x, fy + 4, 2, by - fy - 22, 'bone');
  for (let y = fy + 6; y < by - 30; y += 14)
    for (let x = X + 5; x < X + W - 4; x += 8) {
      rect(ctx, x, y, 3, 8, 'navy');
      px(ctx, x, y, 'bone');
    }
  // The name in lights, above the marquee.
  const name = THEATRES[Math.floor(hash(b.x, roofY) * THEATRES.length)]!;
  const nw = Math.min(W - 2, measureText(name) + 8);
  const nx = X + (W - nw) / 2;
  const ny = by - 34;
  rect(ctx, nx, ny, nw, 12, 'ink');
  rect(ctx, nx + 1, ny + 1, nw - 2, 10, 'red');
  for (let x = nx + 1; x < nx + nw - 1; x += 2) px(ctx, x, ny + 1, 'yellow'), px(ctx, x + 1, ny + 10, 'yellow');
  ctx.save();
  ctx.beginPath();
  ctx.rect(nx + 1, ny + 1, nw - 2, 10);
  ctx.clip();
  label(ctx, name, X + W / 2, ny + 2, 'paper');
  ctx.restore();
  // The marquee: a canopy edged with bulbs over the doors.
  rect(ctx, X - 1, by - 21, W + 2, 6, 'night');
  for (let x = X; x < X + W; x += 2) px(ctx, x, by - 21, 'yellow'), px(ctx, x + 1, by - 16, 'yellow');
  rect(ctx, X + 1, by - 20, W - 2, 3, 'paper');
  for (let x = X + 3; x < X + W - 3; x += 5) rect(ctx, x, by - 19, 3, 1, 'night');
  // Lobby: glass doors and the posters either side.
  rect(ctx, X + 2, by - 15, W - 4, 13, 'yellow');
  rect(ctx, X + 3, by - 14, W - 6, 12, 'orange');
  for (let x = X + 5; x < X + W - 6; x += 6) rect(ctx, x, by - 13, 4, 11, 'night');
  rect(ctx, X + 2, by - 13, 3, 8, 'red');
  rect(ctx, X + W - 5, by - 13, 3, 8, 'lilac');
  rect(ctx, X, by - 2, W, 2, 'stone');
}

/** A pizzería de Corrientes: neon name, a window full of pizzas, the counter. */
function pizzeria(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const ry = roofY * TILE;
  const fy = top * TILE;
  const by = (bottom + 1) * TILE;
  flatRoof(ctx, X, ry, W, fy - ry, 'peach', 'bone');
  rect(ctx, X, fy, W, by - fy, 'peach');
  rect(ctx, X, fy, W, 2, 'bone');
  rect(ctx, X + W - 3, fy, 3, by - fy, 'brick');
  for (let y = fy + 4; y < by - 28; y += 14)
    for (let x = X + 4; x < X + W - 4; x += 9) {
      rect(ctx, x, y, 5, 9, 'night');
      rect(ctx, x - 1, y + 9, 7, 1, 'bone');
    }
  // Neon sign.
  rect(ctx, X + 2, by - 27, W - 4, 9, 'night');
  label(ctx, 'PIZZA', X + W / 2, by - 26, 'yellow');
  px(ctx, X + 3, by - 26, 'red');
  // Window with pizzas on the counter.
  rect(ctx, X + 1, by - 17, W - 2, 15, 'night');
  rect(ctx, X + 2, by - 16, W - 4, 9, 'blue');
  for (const pxx of [X + 6, X + 16, X + 25]) {
    ellipse(ctx, pxx, by - 10, 4, 2, 'yellow');
    px(ctx, pxx - 1, by - 11, 'red');
    px(ctx, pxx + 2, by - 10, 'red');
  }
  rect(ctx, X + 2, by - 7, W - 4, 5, 'brownDk');
  rect(ctx, X + 2, by - 7, W - 4, 1, 'brown');
  // Door (on the building's door column).
  const dx = X + b.door * TILE + 4;
  rect(ctx, dx, by - 16, 8, 14, 'brownDk');
  rect(ctx, dx + 1, by - 15, 6, 6, 'celeste');
  rect(ctx, X, by - 2, W, 2, 'stone');
}

registerLandmark('obelisco', { w: 2, h: 2, paint: obelisco });
registerLandmark('obeliscoPlaza', { w: 16, h: 2, paint: obeliscoPlaza });
registerLandmark('teatroColon', { w: COLON.w, h: COLON.h, paint: teatroColon });
registerLandmark('carteles', { w: 27, h: 2, paint: carteles });
registerBuildingStyle('mc-teatro', teatro);
registerBuildingStyle('mc-pizzeria', pizzeria);
registerAmbient('neon', { tex: NEON_KEY, vary: 4, frames: 3, fps: 3 });
