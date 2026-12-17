import { CARACAS } from '../../world/countries/venezuela/caracas';
import { MARACAIBO } from '../../world/countries/venezuela/maracaibo';
import type { BuildingDef } from '../../world/types';
import { registerBuildingStyle, registerLandmark } from './registry';
import {
  alpha, box, cable, clouds, doorAt, ellipse, clayRoof, facadeEdges, hash, isShop, line, pickC, px, rect, ridge,
  shopFront, sky, TILE, waterTank, wallOf, windowAt, type Ctx, type PaletteName,
} from './sudPaint';

/** Landmarks and building styles of Venezuela: the Ávila and its teleférico, Parque Central, Bolívar, the Chinita, the Urdaneta bridge. */

// =============================================================================
// Caracas
// =============================================================================

/** El Ávila: the green wall north of the valley, the teleférico climbing to the Humboldt. */
function avila(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y + 6, W, 20, 71, 6);
  const sx = X + CARACAS.summitPx.x;
  // Far, paler range (the Silla de Caracas twin peaks to the east).
  const far = (x: number) => Y + 34 + 10 * Math.sin((x - X) / 90) - Math.max(0, 26 - Math.abs(x - (X + 1000)) * 0.45) - Math.max(0, 22 - Math.abs(x - (X + 1060)) * 0.45);
  ridge(ctx, X, W, Y + H, far, (x, y) => (hash(x >> 1, y >> 1) < 0.12 ? 'grass' : 'grassDk'));
  alpha(ctx, 0.35, () => ridge(ctx, X, W, Y + H, far, () => 'celeste'));
  // The main massif: summit at the Humboldt, long slopes with quebradas.
  const top = (x: number) => {
    const d = (x - sx) / 520;
    return Y + 14 + 72 * Math.min(1, d * d) + 5 * Math.sin(x / 61) + 2 * Math.sin(x / 17 + 1);
  };
  ridge(ctx, X, W, Y + H, top, (x, y) => {
    // Quebradas: a few darker ravines winding down the slope; sunlit spurs between them.
    const q = Math.sin((x - X) / 53 + Math.sin(y / 23 + x / 200) * 1.1);
    const n = hash(x >> 1, y >> 1);
    if (q > 0.9) return n < 0.3 ? 'grassDk' : 'leaf';
    if (q > 0.7) return n < 0.2 ? 'leaf' : 'grassDk';
    if (q < -0.6 && y < top(x) + 30) return n < 0.15 ? 'grassDk' : 'grass';
    return n < 0.12 ? 'leaf' : n < 0.5 ? 'grassDk' : 'grass';
  });
  // Tree crowns dotting the slope.
  for (let k = 0; k < 260; k++) {
    const x = X + Math.floor(hash(k, 3) * W);
    const y = Math.round(top(x)) + 4 + Math.floor(hash(k, 4) * (Y + H - top(x) - 10));
    if (y > Y + H - 6) continue;
    // Mostly dark crowns; now and then an araguaney in yellow bloom (gold with an orange shade).
    const bloom = hash(k, 5) < 0.06;
    ellipse(ctx, x, y, 3, 2, bloom ? 'orange' : hash(k, 6) < 0.5 ? 'grassDk' : 'leaf');
    if (bloom) rect(ctx, x - 2, y - 2, 4, 2, 'yellow');
  }
  // A wisp of cloud caught on the summit.
  alpha(ctx, 0.7, () => {
    rect(ctx, sx - 90, Y + 26, 50, 3, 'paper');
    rect(ctx, sx - 84, Y + 24, 34, 2, 'paper');
    rect(ctx, sx + 40, Y + 30, 60, 3, 'paper');
  });
  // Hotel Humboldt: the round tower on the summit.
  const hx = sx + 18;
  const hy = Y + 8;
  rect(ctx, hx - 16, hy + 26, 32, 8, 'bone');
  rect(ctx, hx - 16, hy + 26, 32, 1, 'paper');
  for (let x = hx - 14; x < hx + 14; x += 4) rect(ctx, x, hy + 29, 2, 3, 'navy');
  rect(ctx, hx - 9, hy, 18, 28, 'paper');
  rect(ctx, hx + 3, hy, 6, 28, 'bone');
  rect(ctx, hx + 7, hy, 2, 28, 'fog');
  rect(ctx, hx - 9, hy, 1, 28, 'fog');
  for (let y = hy + 3; y < hy + 26; y += 3) rect(ctx, hx - 8, y, 16, 1, 'navy');
  rect(ctx, hx - 10, hy - 2, 20, 2, 'stone');
  rect(ctx, hx - 1, hy - 7, 2, 5, 'slate');
  px(ctx, hx, hy - 8, 'red');
  // Summit station.
  rect(ctx, sx - 8, Y + 10, 14, 7, 'bone');
  rect(ctx, sx - 9, Y + 9, 16, 2, 'red');
  // The teleférico: two cables from Maripérez to the summit, a pylon on the way.
  const bx = X + (CARACAS.station.x + 0.5) * TILE;
  const by = Y + (CARACAS.station.y - 0.5) * TILE;
  const at = cable(ctx, bx, by, sx, Y + CARACAS.summitPx.y, 4);
  cable(ctx, bx + 3, by + 1, sx + 3, Y + CARACAS.summitPx.y + 1, 4, 'slate');
  const p = at(0.45);
  line(ctx, p.x - 3, p.y + 2, p.x - 6, p.y + 30, 2, 'slate');
  line(ctx, p.x + 3, p.y + 2, p.x + 6, p.y + 30, 2, 'slate');
  rect(ctx, p.x - 5, p.y, 12, 2, 'night');
  rect(ctx, p.x - 3, p.y + 12, 7, 1, 'slate');
  // Maripérez station at the foot: concrete box, red roof band, the cable entering it.
  const stX = bx - 26;
  rect(ctx, stX, by - 2, 60, Y + H - by + 2, 'bone');
  rect(ctx, stX, by - 4, 60, 4, 'red');
  rect(ctx, stX, by, 60, 1, 'brickDk');
  rect(ctx, stX + 4, by + 6, 52, 8, 'navy');
  for (let x = stX + 6; x < stX + 56; x += 8) rect(ctx, x, by + 7, 4, 3, 'celeste');
  rect(ctx, bx - 6, Y + H - 12, 14, 12, 'night');
  rect(ctx, bx - 5, Y + H - 11, 12, 11, 'slate');
  // Waiting cabin in the station.
  rect(ctx, bx + 14, by + 4, 8, 6, 'red');
  rect(ctx, bx + 15, by + 5, 6, 2, 'celeste');
  // The city's edge at the foot: treeline and the odd rooftop.
  for (let x = X; x < X + W; x += 4) {
    if (x > stX - 6 && x < stX + 64) continue;
    const h = hash(x, 81);
    if (h < 0.35) rect(ctx, x, Y + H - 6 - Math.floor(h * 10), 4, 8, h < 0.15 ? 'yellow' : 'leaf');
    else if (h < 0.5) {
      rect(ctx, x, Y + H - 7, 8, 7, pickC(['peach', 'bone', 'cream', 'rose'] as const, hash(x, 3)));
      rect(ctx, x, Y + H - 8, 8, 1, 'brick');
    }
  }
}

/** Parque Central: the twin concrete towers, a terraced podium between them. */
function parqueCentral(ctx: Ctx, X: number, Y: number): void {
  const W = CARACAS.parqueCentral.w * TILE;
  const H = CARACAS.parqueCentral.h * TILE;
  const base = Y + H;
  // Podium: terraces with planters, then the low blocks of the complex.
  rect(ctx, X, Y + 40, W, H - 40, 'fog');
  rect(ctx, X, Y + 40, W, 3, 'bone');
  for (let y = Y + 48; y < base - 18; y += 10) {
    rect(ctx, X + 2, y, W - 4, 5, 'navy');
    for (let x = X + 4; x < X + W - 4; x += 6) rect(ctx, x, y + 1, 3, 2, hash(x, y) < 0.3 ? 'yellow' : 'celeste');
    rect(ctx, X + 2, y + 6, W - 4, 2, 'grassDk');
    for (let x = X + 3; x < X + W - 3; x += 5) px(ctx, x, y + 6, hash(x, y) < 0.3 ? 'red' : 'grass');
  }
  // Ground floor arcade.
  rect(ctx, X, base - 16, W, 16, 'stone');
  for (let x = X + 6; x < X + W - 8; x += 14) rect(ctx, x, base - 13, 10, 13, 'night');
  rect(ctx, X, base - 2, W, 2, 'slate');
  // The towers.
  for (const tx of [X + 18, X + W - 18 - 58]) tower(ctx, tx, Y - 40, 58, base - 16 - (Y - 40));
}

function tower(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  // Roof seen from above, a mast.
  rect(ctx, x + 4, y - 6, w - 8, 6, 'fog');
  rect(ctx, x + 4, y - 6, w - 8, 1, 'paper');
  rect(ctx, x + w / 2 - 1, y - 18, 2, 12, 'slate');
  px(ctx, x + w / 2, y - 19, 'red');
  // Body: lit left face, shaded right face (the towers are prisms).
  rect(ctx, x, y, w, h, 'bone');
  rect(ctx, x + Math.round(w * 0.62), y, Math.round(w * 0.38), h, 'fog');
  rect(ctx, x, y, 1, h, 'paper');
  // Window bands, floor after floor.
  for (let j = y + 3; j < y + h - 2; j += 4) {
    rect(ctx, x + 2, j, w - 4, 2, 'navy');
    for (let i = x + 3; i < x + w - 3; i += 5) if (hash(i, j) < 0.14) rect(ctx, i, j, 3, 2, 'yellow');
  }
  // Vertical fins.
  for (const f of [0.2, 0.62, 0.85]) rect(ctx, x + Math.round(w * f), y, 2, h, 'stone');
  rect(ctx, x, y, w, 2, 'paper');
}

/** Bolívar on horseback, bronze on a granite plinth. */
function bolivar(ctx: Ctx, X: number, Y: number): void {
  const W = CARACAS.bolivar.w * TILE;
  const H = CARACAS.bolivar.h * TILE;
  const cx = X + W / 2;
  rect(ctx, X + 6, Y + H - 6, W - 12, 6, 'stone');
  rect(ctx, X + 6, Y + H - 6, W - 12, 1, 'fog');
  rect(ctx, X + 14, Y - 6, W - 28, H, 'fog');
  rect(ctx, X + 14, Y - 6, W - 28, 2, 'bone');
  rect(ctx, X + W - 18, Y - 6, 4, H, 'stone');
  rect(ctx, X + 18, Y + 6, W - 36, 6, 'slate');
  // The horse, rearing, facing left.
  const hy = Y - 8;
  rect(ctx, cx - 12, hy - 14, 22, 8, 'slate');
  rect(ctx, cx - 16, hy - 24, 6, 12, 'slate');
  rect(ctx, cx - 19, hy - 26, 6, 4, 'slate');
  rect(ctx, cx - 14, hy - 8, 3, 8, 'night');
  rect(ctx, cx - 10, hy - 6, 3, 6, 'slate');
  rect(ctx, cx + 4, hy - 6, 3, 6, 'night');
  rect(ctx, cx + 8, hy - 7, 3, 7, 'slate');
  rect(ctx, cx + 10, hy - 14, 4, 2, 'night');
  rect(ctx, cx + 13, hy - 13, 2, 8, 'night');
  // The rider, hat raised.
  rect(ctx, cx - 4, hy - 26, 6, 12, 'slate');
  rect(ctx, cx - 3, hy - 31, 4, 5, 'slate');
  rect(ctx, cx - 9, hy - 33, 6, 2, 'night');
  line(ctx, cx - 4, hy - 24, cx - 10, hy - 32, 2, 'slate');
  px(ctx, cx - 4, hy - 29, 'stone');
  px(ctx, cx - 12, hy - 14, 'stone');
}

// =============================================================================
// Maracaibo
// =============================================================================

/** Basílica de la Chinita: mustard facade, two domed bell towers, a dome behind. */
function chinita(ctx: Ctx, X: number, Y: number): void {
  const W = MARACAIBO.chinita.w * TILE;
  const H = MARACAIBO.chinita.h * TILE;
  const base = Y + H;
  const cx = X + W / 2;
  // Atrium paving in front of the church (the block's roof rows).
  rect(ctx, X, Y, W, H, 'tile');
  for (let y = Y + 4; y < base; y += 8) rect(ctx, X, y, W, 1, 'tileDk');
  // Dome behind the nave, with its lantern.
  ellipse(ctx, cx, Y + 6, 30, 26, (x, y) => (x < cx - 6 ? (y % 6 === 0 ? 'orange' : 'yellow') : y % 6 === 0 ? 'brown' : 'orange'), 'top');
  rect(ctx, cx - 30, Y + 6, 60, 6, 'paper');
  for (let x = cx - 26; x < cx + 26; x += 8) rect(ctx, x, Y + 7, 3, 4, 'navy');
  for (let k = -24; k <= 24; k += 8) line(ctx, cx + k * 0.4, Y - 18, cx + k, Y + 4, 1, 'paper');
  rect(ctx, cx - 5, Y - 30, 10, 10, 'paper');
  ellipse(ctx, cx, Y - 30, 5, 5, 'orange', 'top');
  rect(ctx, cx - 1, Y - 42, 2, 9, 'night');
  rect(ctx, cx - 4, Y - 39, 8, 2, 'night');
  // Nave facade.
  const fy = Y + 14;
  rect(ctx, X + 46, fy, W - 92, base - fy, 'yellow');
  rect(ctx, X + W - 70, fy, 24, base - fy, 'orange');
  // Gable with a scroll pediment.
  for (let i = 0; i < 18; i++) rect(ctx, cx - 40 + i * 2, fy - i, 80 - i * 4, 1, i % 6 === 0 ? 'paper' : 'yellow');
  rect(ctx, cx - 1, fy - 26, 2, 8, 'paper');
  rect(ctx, cx - 4, fy - 23, 8, 2, 'paper');
  // Rose window, the Virgin's niche.
  ellipse(ctx, cx, fy + 14, 9, 9, (x, y) => ((x + y) % 3 === 0 ? 'celeste' : (x * y) % 5 === 0 ? 'red' : 'blue'));
  ellipse(ctx, cx, fy + 14, 3, 3, 'yellow');
  // Cornices and pilasters in white.
  for (const y of [fy + 1, fy + 30, fy + 54]) rect(ctx, X + 46, y, W - 92, 3, 'paper');
  for (const x of [X + 46, cx - 30, cx + 27, X + W - 49]) rect(ctx, x, fy, 3, base - fy, 'paper');
  // Big arched portal and two side doors.
  doorArch(ctx, cx - 11, base - 34, 22, 34, 'brownDk');
  doorArch(ctx, cx - 48, base - 24, 13, 24, 'brown');
  doorArch(ctx, cx + 35, base - 24, 13, 24, 'brown');
  for (const x of [cx - 46, cx + 37]) {
    rect(ctx, x, fy + 34, 9, 12, 'paper');
    rect(ctx, x + 1, fy + 35, 7, 11, 'navy');
  }
  // Bell towers, each with a tiled dome and a cross.
  for (const tx of [X + 14, X + W - 46]) {
    const ty = Y - 52;
    rect(ctx, tx, ty, 32, base - ty, 'yellow');
    rect(ctx, tx + 22, ty, 10, base - ty, 'orange');
    for (const y of [ty + 22, ty + 54, ty + 90]) rect(ctx, tx - 2, y, 36, 3, 'paper');
    // Belfry.
    doorArch(ctx, tx + 9, ty + 4, 14, 16, 'night');
    rect(ctx, tx + 13, ty + 10, 6, 5, 'orange');
    // Clock and windows below.
    ellipse(ctx, tx + 16, ty + 36, 6, 6, 'paper');
    rect(ctx, tx + 16, ty + 32, 1, 4, 'ink');
    rect(ctx, tx + 16, ty + 36, 3, 1, 'ink');
    rect(ctx, tx + 11, ty + 62, 10, 16, 'paper');
    rect(ctx, tx + 12, ty + 63, 8, 15, 'navy');
    // Dome.
    ellipse(ctx, tx + 16, ty, 16, 14, (x, y) => ((x + y) % 4 === 0 ? 'celeste' : x < tx + 14 ? 'blue' : 'navy'), 'top');
    rect(ctx, tx - 2, ty - 1, 36, 2, 'paper');
    rect(ctx, tx + 15, ty - 24, 2, 10, 'night');
    rect(ctx, tx + 12, ty - 21, 8, 2, 'night');
  }
  // Steps.
  rect(ctx, X + 40, base - 3, W - 80, 3, 'fog');
  rect(ctx, X + 40, base - 3, W - 80, 1, 'paper');
}

function doorArch(ctx: Ctx, x: number, y: number, w: number, h: number, c: PaletteName): void {
  ellipse(ctx, x + w / 2, y + w / 2, w / 2 + 2, w / 2 + 2, 'paper', 'top');
  rect(ctx, x - 2, y + w / 2, w + 4, h - w / 2, 'paper');
  ellipse(ctx, x + w / 2, y + w / 2, w / 2, w / 2, c, 'top');
  rect(ctx, x, y + w / 2, w, h - w / 2, c);
}

/** Puente General Rafael Urdaneta: the long concrete deck on its piers, five A-shaped pylons with their stays. */
function puente(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const deck = (x: number) => Math.round(Y + 112 - 18 * Math.sin((Math.PI * (x - X)) / W));
  // The lake itself (the ground would paint it as a brown river): wide, calm, blue-green.
  rect(ctx, X, Y, W, H, 'blue');
  for (let y = Y; y < Y + H; y += 3)
    for (let x = X + ((y / 3) % 2) * 9; x < X + W; x += 18) {
      const h = hash(x, y);
      if (h < 0.22) rect(ctx, x + Math.floor(h * 20), y, 3 + Math.floor(h * 20), 1, h < 0.05 ? 'paper' : 'celeste');
      else if (h > 0.93) rect(ctx, x, y + 1, 5, 1, 'navy');
    }
  // Lapping against the promenade.
  rect(ctx, X, Y, W, 2, 'navy');
  for (let x = X; x < X + W; x += 6) rect(ctx, x + Math.floor(hash(x, 1) * 3), Y + 2, 3, 1, 'paper');
  // The far shore on the horizon, hazy (the bridge lands on it).
  alpha(ctx, 0.45, () => rect(ctx, X, Y + H - 6, W, 6, 'grassDk'));
  // Reflections first (soft, on the water).
  alpha(ctx, 0.18, () => {
    for (let x = X; x < X + W; x += 2) rect(ctx, x, deck(x) + 14, 2, 10, 'fog');
  });
  // Piers.
  for (let x = X + 10; x < X + W; x += 36) {
    const d = deck(x);
    rect(ctx, x - 3, d + 6, 6, Y + H - 12 - d, 'fog');
    rect(ctx, x + 1, d + 6, 2, Y + H - 12 - d, 'stone');
    rect(ctx, x - 5, Y + H - 13, 10, 2, 'paper');
    alpha(ctx, 0.5, () => rect(ctx, x - 6, Y + H - 11, 12, 1, 'paper'));
  }
  // Pylons: A-frames whose stays fan down to the deck.
  const spans = [0.3, 0.42, 0.54, 0.66, 0.78];
  for (const t of spans) {
    const px0 = X + Math.round(W * t);
    const d = deck(px0);
    const top = d - 92;
    // Stays.
    for (let k = 1; k <= 6; k++) {
      line(ctx, px0, top + 6, px0 - k * 11, deck(px0 - k * 11) + 1, 1, 'bone');
      line(ctx, px0, top + 6, px0 + k * 11, deck(px0 + k * 11) + 1, 1, 'bone');
    }
    // A-legs and crossbar.
    line(ctx, px0 - 12, d + 4, px0 - 1, top, 3, 'fog');
    line(ctx, px0 + 12, d + 4, px0 + 1, top, 3, 'stone');
    rect(ctx, px0 - 8, d - 34, 16, 3, 'fog');
    rect(ctx, px0 - 2, top - 3, 4, 4, 'bone');
    px(ctx, px0, top - 4, 'red');
    // Pier under the pylon: a heavier base.
    rect(ctx, px0 - 10, d + 6, 20, Y + H - 12 - d, 'fog');
    rect(ctx, px0 + 4, d + 6, 6, Y + H - 12 - d, 'stone');
    rect(ctx, px0 - 12, Y + H - 13, 24, 2, 'paper');
  }
  // The deck: slab, parapet, the traffic on it.
  for (let x = X; x < X + W; x++) {
    const d = deck(x);
    rect(ctx, x, d, 1, 2, 'paper');
    rect(ctx, x, d + 2, 1, 4, 'fog');
    rect(ctx, x, d + 6, 1, 2, 'stone');
    if (x % 6 === 0) px(ctx, x, d - 1, 'bone');
  }
  for (let k = 0; k < 14; k++) {
    const x = X + 20 + Math.floor(hash(k, 9) * (W - 40));
    rect(ctx, x, deck(x) - 2, 5, 3, pickC(['red', 'yellow', 'paper', 'blue', 'grass'] as const, hash(k, 10)));
  }
  // Lamp posts.
  for (let x = X + 24; x < X + W; x += 48) {
    const d = deck(x);
    rect(ctx, x, d - 8, 1, 8, 'slate');
    rect(ctx, x, d - 9, 3, 1, 'yellow');
  }
}

// =============================================================================
// Calle Carabobo: bright colonial houses
// =============================================================================

/** Contrasting trim for each wall colour. */
const TRIM: Record<string, PaletteName> = {
  yellow: 'blue', celeste: 'yellow', rose: 'paper', green: 'yellow', orange: 'paper', lilac: 'paper', red: 'yellow', blue: 'yellow', peach: 'celeste',
};
const SIGNS = { kiosco: 'BODEGA', panaderia: 'PANADERÍA', verduleria: 'FRUTERÍA', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'VETE' };

function carabobo(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  const trim = TRIM[b.wall] ?? 'paper';
  // Flat roofs with a red-tiled eave along the street.
  clayRoof(ctx, k);
  if (k.rh >= 16 && b.tank) waterTank(ctx, k.rx + 3, k.ry + 3);
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  // A shaped parapet (pretil) along the top, in the trim colour.
  rect(ctx, k.rx, k.fy, k.rw, 3, trim);
  if (b.w >= 2) {
    const cx = k.rx + k.rw / 2;
    rect(ctx, cx - 8, k.fy - 4, 16, 4, w);
    rect(ctx, cx - 8, k.fy - 5, 16, 1, trim);
    rect(ctx, cx - 3, k.fy - 7, 6, 3, w);
    rect(ctx, cx - 3, k.fy - 8, 6, 1, trim);
  }
  for (let fy = top; fy <= bottom; fy++) {
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      const Y = fy * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          doorAt(ctx, X, Y, hash(b.x, 7) < 0.5 ? 'brown' : 'grassDk', trim, true);
          continue;
        }
        // Tall window with wooden romanilla shutters.
        rect(ctx, X + 3, Y + 1, 10, 13, trim);
        rect(ctx, X + 4, Y + 2, 8, 11, 'brownDk');
        for (let j = Y + 3; j < Y + 12; j += 2) rect(ctx, X + 4, j, 8, 1, 'brown');
        rect(ctx, X + 7, Y + 2, 2, 11, 'brownDk');
      } else if (fy > top || bottom - top < 1) {
        windowAt(ctx, X, Y, { frame: trim, shutters: hash(X, Y) < 0.5 ? 'grassDk' : 'brown', flowers: hash(Y, X) < 0.35 });
      } else {
        // Top storey: a little balcony of turned balusters.
        windowAt(ctx, X, Y + 2, { frame: trim, glass: 'navy' });
        rect(ctx, X + 2, Y + 12, 12, 1, 'paper');
        for (let j = 3; j < 14; j += 2) rect(ctx, X + j, Y + 12, 1, 3, 'paper');
      }
    }
  }
  // Corner pilasters in the trim colour.
  rect(ctx, k.rx, k.fy, 2, k.fh, trim);
  rect(ctx, k.rx + k.rw - 2, k.fy, 2, k.fh, trim);
  facadeEdges(ctx, k, W);
  if (isShop(b)) shopFront(ctx, b, bottom, top, SIGNS);
}

registerLandmark('caracas-avila', { ...CARACAS.avila, paint: (ctx, X, Y) => avila(ctx, X, Y, CARACAS.avila.w * TILE, CARACAS.avila.h * TILE) });
registerLandmark('caracas-parqueCentral', { ...CARACAS.parqueCentral, paint: (ctx, X, Y) => parqueCentral(ctx, X, Y) });
registerLandmark('caracas-bolivar', { ...CARACAS.bolivar, paint: (ctx, X, Y) => bolivar(ctx, X, Y) });
registerLandmark('maracaibo-chinita', { ...MARACAIBO.chinita, paint: (ctx, X, Y) => chinita(ctx, X, Y) });
registerLandmark('maracaibo-puente', { ...MARACAIBO.puente, paint: (ctx, X, Y) => puente(ctx, X, Y, MARACAIBO.puente.w * TILE, MARACAIBO.puente.h * TILE) });
registerBuildingStyle('maracaibo-carabobo', carabobo);
