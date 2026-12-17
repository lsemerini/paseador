import { TILE } from '../../world/types';
import { AR_CARTELES, AR_NORTE as S } from '../../world/countries/argentinaNorte';
import { registerLandmark } from './registry';
import {
  alpha, clouds, cobbles, ellipse, hash, line, person, pineTree, px, range, rect, ridge, roundTree, sign, sky, text,
  type Ctx, type Paint,
} from './conoSurPaint';

/**
 * Landmarks of Argentina's north and centre (world/countries/argentinaNorte.ts
 * places them): Salta's Cerro San Bernardo, Cabildo and Catedral; Córdoba's
 * Cañada and Catedral; Mendoza's cordillera, Portones, acequias and vineyards;
 * Rosario's Paraná, Monumento a la Bandera and painted silos; the road signs.
 */

const T = TILE;

/** Foliage that reads as a forested slope: lit where it faces left. */
const forest = (f: (x: number) => number, lit: Paint, shade: Paint, dark: Paint) => (x: number, y: number): Paint => {
  const facing = f(x + 3) < f(x - 3);
  const h = hash(x >> 1, y >> 1);
  if (h < 0.06) return dark;
  const blob = hash(x >> 3, y >> 3);
  if (blob < 0.25) return facing ? shade : dark;
  return facing ? lit : shade;
};

/** A row of crowns (trees seen over the roofs at the foot of a backdrop). */
function treeLine(ctx: Ctx, X: number, base: number, W: number, seed: number, cols: [Paint, Paint, Paint] = ['grass', 'grassDk', 'leaf']): void {
  for (let x = X - 6; x < X + W + 6; x += 9) {
    const r = 7 + Math.floor(hash(x, seed) * 5);
    ellipse(ctx, x + hash(x, seed + 1) * 4, base - r * 0.5, r, r * 0.8, (xx, yy) => (hash(xx >> 1, yy >> 1) < 0.15 ? cols[2] : xx < x - 1 ? cols[0] : cols[1]));
  }
}

/** Arcade of round arches between `x0` and `x1`, springing at `y`, `h` tall openings. */
function arcade(ctx: Ctx, x0: number, x1: number, y: number, h: number, bay: number, inside: Paint, pier: Paint): void {
  for (let x = x0; x + bay <= x1 + 1; x += bay) {
    const ow = bay - 4;
    rect(ctx, x + 2, y + 3, ow, h - 3, inside);
    rect(ctx, x + 3, y + 1, ow - 2, 2, inside);
    rect(ctx, x + 4, y, ow - 4, 1, inside);
    rect(ctx, x, y, 2, h, pier);
    rect(ctx, x + bay - 2, y, 2, h, pier);
  }
}

/** Clay-tile roof band (seen from the front-above). */
function tiles(ctx: Ctx, X: number, Y: number, W: number, H: number, lit: Paint = 'terra', dark: Paint = 'brickDk'): void {
  rect(ctx, X, Y, W, H, lit);
  for (let y = Y + 2; y < Y + H; y += 3) {
    rect(ctx, X, y, W, 1, dark);
    for (let x = X + ((y - Y) % 2 ? 2 : 0); x < X + W; x += 4) px(ctx, x, y - 1, dark);
  }
  rect(ctx, X, Y + H - 1, W, 1, 'night');
}

/** A small bell tower with a cupola, centred at cx, base at y. */
function belfry(ctx: Ctx, cx: number, base: number, w: number, h: number, wall: Paint, shade: Paint, trim: Paint, cupola: Paint): void {
  const x = cx - w / 2;
  rect(ctx, x, base - h, w, h, wall);
  rect(ctx, x + w - 4, base - h, 4, h, shade);
  rect(ctx, x - 1, base - h, w + 2, 2, trim);
  rect(ctx, x - 1, base - Math.floor(h * 0.5), w + 2, 2, trim);
  // Bell openings.
  const bw = Math.max(3, Math.floor(w / 3));
  rect(ctx, cx - bw / 2, base - h + 5, bw, 9, 'night');
  rect(ctx, cx - bw / 2 + 1, base - h + 4, bw - 2, 1, 'night');
  rect(ctx, cx - 1, base - h + 8, 3, 3, 'gold');
  // Cupola and cross.
  ellipse(ctx, cx, base - h, w / 2 + 1, w / 2.2, (xx) => (xx < cx ? cupola : shade));
  rect(ctx, x - 1, base - h, w + 2, 1, trim);
  rect(ctx, cx, base - h - w / 2.2 - 6, 1, 6, 'night');
  rect(ctx, cx - 2, base - h - w / 2.2 - 4, 5, 1, 'night');
}

// =============================================================================
// Salta
// =============================================================================

function saltaCerro(ctx: Ctx, X: number, Y: number): void {
  const W = S.saltaCerro.w * T;
  const H = S.saltaCerro.h * T;
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'lakeLt', 'bone']);
  clouds(ctx, X, Y + 4, W, 30, 41, 5);
  // The far ranges of the Lerma valley, hazy.
  range(ctx, X, Y + H - 30, W, { seed: 5, spacing: 110, minH: 30, maxH: 60, snow: 0, rock: 'lilac', rockSh: 'lilacDk' });
  alpha(ctx, 0.35, () => rect(ctx, X, Y + 20, W, H - 40, 'bone'));
  // Lower green hills.
  const low = (x: number) => Y + H - 34 - 10 * Math.sin((x - X) / 90) - 5 * Math.sin((x - X) / 31 + 2);
  ridge(ctx, X, W, Y + H, low, forest(low, 'grassDk', 'leaf', 'pineDk'));
  // Cerro San Bernardo: the forested hill over the city.
  const cx = X + Math.round(W * 0.66);
  const top = (x: number) => {
    const d = (x - cx) / (W * 0.24);
    return Y + 10 + (H - 24) * Math.min(1, d * d);
  };
  ridge(ctx, cx - W * 0.25, W * 0.5, Y + H, top, forest(top, 'grass', 'grassDk', 'leaf'));
  // The teleférico: base station in the park, cabins on the cable, the summit station.
  const bx = cx - 190;
  const by = Y + H - 16;
  const sx = cx - 6;
  const sy = Y + 16;
  line(ctx, bx, by - 8, sx, sy - 4, 'night');
  line(ctx, bx, by - 5, sx, sy - 1, 'slate');
  for (let k = 1; k < 4; k++) {
    const t = k / 4;
    const tx = Math.round(bx + (sx - bx) * t);
    const ty = Math.round(by - 8 + (sy - 4 - (by - 8)) * t);
    rect(ctx, tx - 1, ty - 18 + 6, 2, 22, 'fog'); // pylon
    rect(ctx, tx - 3, ty - 14 + 6, 6, 1, 'slate');
  }
  const cabin: Paint[] = ['red', 'yellow', 'celeste', 'grass', 'orange'];
  for (let k = 0; k < 5; k++) {
    const t = 0.1 + k * 0.19;
    const tx = Math.round(bx + (sx - bx) * t);
    const ty = Math.round(by - 8 + (sy - 4 - (by - 8)) * t);
    rect(ctx, tx, ty, 1, 3, 'night');
    rect(ctx, tx - 3, ty + 3, 7, 6, cabin[k]!);
    rect(ctx, tx - 2, ty + 4, 5, 2, 'celeste');
    rect(ctx, tx - 3, ty + 8, 7, 1, 'night');
  }
  rect(ctx, bx - 10, by - 10, 22, 12, 'paper');
  rect(ctx, bx - 12, by - 12, 26, 3, 'terra');
  rect(ctx, bx - 4, by - 6, 8, 8, 'navy');
  rect(ctx, sx - 8, sy - 6, 18, 10, 'paper');
  rect(ctx, sx - 9, sy - 8, 20, 3, 'terra');
  // The cross on the summit.
  rect(ctx, cx + 18, Y + 1, 3, 13, 'paper');
  rect(ctx, cx + 14, Y + 4, 11, 3, 'paper');
  // The city's edge: trees and the first roofs.
  treeLine(ctx, X, Y + H + 2, W, 7);
  for (let x = X + 4; x < X + W; x += 23) {
    if (hash(x, 3) < 0.5) continue;
    rect(ctx, x, Y + H - 9, 18, 9, 'paper');
    tiles(ctx, x - 1, Y + H - 13, 20, 5);
  }
}

function saltaCabildo(ctx: Ctx, X: number, Y: number): void {
  const W = S.saltaCabildo.w * T;
  const H = S.saltaCabildo.h * T;
  const base = Y + H;
  // Roof over the whole length.
  tiles(ctx, X, Y + 2, W, 14);
  // Upper gallery and ground-floor arcade, whitewashed.
  rect(ctx, X, Y + 16, W, H - 16, 'paper');
  rect(ctx, X, Y + 16, W, 2, 'bone');
  const bay = 20;
  arcade(ctx, X + 4, X + W - 4, Y + 22, 24, bay, 'navy', 'paper');
  for (let x = X + 4; x < X + W - 4; x += bay) {
    // Balcony rail of the upper gallery.
    rect(ctx, x + 2, Y + 38, bay - 4, 1, 'brownDk');
    for (let j = 3; j < bay - 2; j += 3) rect(ctx, x + j, Y + 39, 1, 6, 'brownDk');
    rect(ctx, x + 6, Y + 26, bay - 12, 10, 'brown'); // wooden doors at the back of the gallery
  }
  rect(ctx, X, Y + 46, W, 3, 'bone');
  rect(ctx, X, Y + 49, W, 1, 'fog');
  arcade(ctx, X + 4, X + W - 4, Y + 52, H - 52, bay, 'slate', 'paper');
  for (let x = X + 4; x < X + W - 4; x += bay) {
    rect(ctx, x + 6, base - 18, bay - 12, 18, 'brownDk');
    px(ctx, x + bay / 2, base - 9, 'yellow');
  }
  rect(ctx, X, base - 2, W, 2, 'fog');
  rect(ctx, X, Y + 16, 2, H - 16, 'bone');
  rect(ctx, X + W - 2, Y + 16, 2, H - 16, 'fog');
  // The tower in the middle: three storeys over the roof, bells, little cupola.
  const cx = X + W / 2;
  rect(ctx, cx - 14, Y - 26, 28, 44, 'paper');
  rect(ctx, cx + 8, Y - 26, 6, 44, 'bone');
  rect(ctx, cx - 16, Y - 2, 32, 3, 'bone');
  rect(ctx, cx - 16, Y - 28, 32, 3, 'bone');
  rect(ctx, cx - 5, Y - 20, 10, 14, 'night');
  rect(ctx, cx - 4, Y - 21, 8, 1, 'night');
  rect(ctx, cx - 2, Y - 15, 4, 4, 'gold');
  rect(ctx, cx - 4, Y + 4, 8, 9, 'navy');
  belfry(ctx, cx, Y - 28, 16, 16, 'paper', 'bone', 'bone', 'terra');
  // Clock.
  ellipse(ctx, cx, Y + 8, 5, 5, 'paper');
  rect(ctx, cx, Y + 5, 1, 4, 'ink');
  rect(ctx, cx, Y + 8, 3, 1, 'ink');
  // Flags on the balcony.
  for (const fx of [cx - 40, cx + 38]) {
    rect(ctx, fx, Y + 20, 1, 14, 'slate');
    rect(ctx, fx + 1, Y + 20, 10, 3, 'celeste');
    rect(ctx, fx + 1, Y + 23, 10, 3, 'paper');
    rect(ctx, fx + 1, Y + 26, 10, 3, 'celeste');
    px(ctx, fx + 6, Y + 24, 'gold');
  }
  sign(ctx, 'CABILDO', cx, base - 30, 'brownDk', 'paper', 'brownDk');
}

function saltaCatedral(ctx: Ctx, X: number, Y: number): void {
  const W = S.saltaCatedral.w * T;
  const H = S.saltaCatedral.h * T;
  const base = Y + H;
  const pink: Paint = 'rose';
  const pinkDk: Paint = 'peach';
  const trim: Paint = 'cream';
  // Dome behind.
  const cx = X + W / 2;
  rect(ctx, cx - 26, Y - 6, 52, 30, pinkDk);
  ellipse(ctx, cx, Y - 6, 30, 26, (x, y) => (x < cx - 6 ? 'bone' : (x + y) % 7 === 0 ? 'stone' : 'fog'));
  for (let i = -3; i <= 3; i++) line(ctx, cx + i * 8, Y - 6, cx + i * 3, Y - 30, 'stone');
  rect(ctx, cx - 5, Y - 42, 10, 12, 'bone');
  rect(ctx, cx - 1, Y - 50, 2, 8, 'night');
  rect(ctx, cx - 3, Y - 47, 6, 1, 'night');
  // Main facade: pink with cream pilasters and cornices.
  rect(ctx, X + 30, Y + 18, W - 60, H - 18, pink);
  rect(ctx, X + 30, Y + 18, W - 60, 3, trim);
  rect(ctx, X + 30, Y + 56, W - 60, 3, trim);
  for (const x of [X + 34, X + 62, X + W - 66, X + W - 38]) rect(ctx, x, Y + 21, 4, H - 21, trim);
  // Pediment.
  for (let i = 0; i < 24; i++) rect(ctx, cx - 50 + i * 2, Y + 18 - i, 100 - i * 4, 1, i === 0 || i % 6 === 0 ? trim : pink);
  ellipse(ctx, cx, Y + 6, 6, 6, 'paper');
  rect(ctx, cx - 1, Y + 2, 2, 8, 'gold');
  // Great door, windows.
  rect(ctx, cx - 14, base - 40, 28, 40, trim);
  rect(ctx, cx - 11, base - 36, 22, 36, 'brownDk');
  ellipse(ctx, cx, base - 36, 11, 8, 'brownDk');
  rect(ctx, cx - 1, base - 36, 2, 36, 'brown');
  for (const wx of [X + 44, X + W - 52]) {
    rect(ctx, wx, Y + 30, 8, 16, 'navy');
    ellipse(ctx, wx + 4, Y + 30, 4, 4, 'navy');
    rect(ctx, wx, base - 30, 8, 18, 'navy');
  }
  ellipse(ctx, cx, Y + 36, 9, 9, trim);
  ellipse(ctx, cx, Y + 36, 6, 6, 'navy');
  // The two towers.
  for (const tx of [X + 15, X + W - 15]) {
    rect(ctx, tx - 15, Y + 8, 30, H - 8, pink);
    rect(ctx, tx + 8, Y + 8, 7, H - 8, pinkDk);
    rect(ctx, tx - 16, Y + 8, 32, 3, trim);
    rect(ctx, tx - 16, Y + 48, 32, 3, trim);
    rect(ctx, tx - 4, Y + 22, 8, 16, 'navy');
    rect(ctx, tx - 4, base - 28, 8, 16, 'navy');
    belfry(ctx, tx, Y + 8, 24, 28, pink, pinkDk, trim, 'bone');
  }
  // Steps.
  for (let i = 0; i < 3; i++) rect(ctx, X + 26 - i * 4, base - 3 + i, W - 52 + i * 8, 1, i % 2 ? 'fog' : 'bone');
}

function saltaPlaza(ctx: Ctx, X: number, Y: number): void {
  // Flower beds in each quarter, the General Arenales on his horse in the middle.
  const beds: [number, number][] = [[4, 2], [14, 2], [4, 6.5], [14, 6.5]];
  for (const [bx, by] of beds) {
    const cx = X + bx * T;
    const cy = Y + by * T;
    ellipse(ctx, cx, cy, 20, 9, 'grassDk');
    for (let k = 0; k < 40; k++) {
      const a = hash(k, bx) * Math.PI * 2;
      const r = Math.sqrt(hash(k, by)) * 0.9;
      px(ctx, cx + Math.cos(a) * 18 * r, cy + Math.sin(a) * 8 * r, (['red', 'yellow', 'paper', 'rose'] as const)[k % 4]!);
    }
  }
  const mx = X + 10 * T;
  const my = Y + 4.6 * T;
  ellipse(ctx, mx, my + 6, 26, 10, 'fog');
  ellipse(ctx, mx, my + 5, 22, 8, 'bone');
  rect(ctx, mx - 8, my - 22, 16, 26, 'fog');
  rect(ctx, mx - 8, my - 22, 16, 2, 'paper');
  rect(ctx, mx + 4, my - 20, 4, 24, 'stone');
  // Horse and rider in bronze.
  rect(ctx, mx - 10, my - 34, 20, 8, 'slate');
  rect(ctx, mx - 10, my - 26, 2, 5, 'slate');
  rect(ctx, mx + 8, my - 26, 2, 5, 'slate');
  rect(ctx, mx + 8, my - 40, 5, 8, 'slate');
  rect(ctx, mx - 3, my - 44, 5, 11, 'night');
  rect(ctx, mx - 2, my - 47, 3, 3, 'night');
}

// =============================================================================
// Córdoba
// =============================================================================

/** Bridge rows of the Cañada (the streets over it), section-local. */
const CANADA_BRIDGES = [0, 13, 26, 39];

function canada(ctx: Ctx, X: number, Y: number): void {
  const x0 = X + 2 * T;
  const x1 = X + 6 * T;
  const stone: Paint = 'cream';
  const stoneDk: Paint = 'creamDk';
  const wall = 14;
  for (let row = 0; row < S.canada.h; row++) {
    const yy = Y + row * T;
    if (CANADA_BRIDGES.some((b) => row >= b && row < b + 3)) continue;
    // Water: shallow, brown-green, a lighter thread where it runs, leaves floating.
    rect(ctx, x0 + wall, yy, x1 - x0 - 2 * wall, T, 'tileLn');
    rect(ctx, x0 + wall, yy, 3, T, 'brown');
    for (let k = 0; k < 5; k++) rect(ctx, x0 + wall + 4 + Math.floor(hash(row, k) * 24), yy + Math.floor(hash(k, row) * 15), 3 + (k % 3), 1, k % 2 ? 'tile' : 'grassDk');
    if (hash(row, 9) < 0.5) px(ctx, x0 + wall + 8 + Math.floor(hash(row, 10) * 16), yy + 7, 'yellow');
    // The stone walls: courses of pale stone, the parapet, a blind arch every other tile.
    for (const [wx, left] of [[x0, true], [x1 - wall, false]] as const) {
      rect(ctx, wx, yy, wall, T, left ? stone : stoneDk);
      for (let j = 3; j < T; j += 4) rect(ctx, wx, yy + j, wall, 1, left ? stoneDk : 'brown');
      for (let j = 0; j < T; j += 4) px(ctx, wx + ((j / 4 + row) % 2 ? 4 : 9), yy + j + 1, left ? stoneDk : 'brown');
      if (row % 2 === 0) {
        rect(ctx, wx + 4, yy + 4, 6, 12, left ? 'brown' : 'brownDk');
        rect(ctx, wx + 5, yy + 3, 4, 1, left ? 'brown' : 'brownDk');
      }
      rect(ctx, left ? wx - 4 : wx + wall, yy, 4, T, 'bone');
      rect(ctx, left ? wx - 4 : wx + wall + 3, yy, 1, T, 'fog');
    }
  }
  // The stone bridges: balustrades, the arch's shadow on the water.
  for (const b of CANADA_BRIDGES) {
    const top = Y + b * T;
    const bot = Y + (b + 3) * T;
    for (const by of [top, bot - 6]) {
      rect(ctx, x0 - 6, by, x1 - x0 + 12, 6, stone);
      rect(ctx, x0 - 6, by, x1 - x0 + 12, 1, 'paper');
      rect(ctx, x0 - 6, by + 5, x1 - x0 + 12, 1, stoneDk);
      for (let x = x0 - 4; x < x1 + 4; x += 4) rect(ctx, x, by + 2, 2, 3, stoneDk);
      for (const x of [x0 - 8, x1 + 2]) rect(ctx, x, by - 3, 6, 9, 'bone');
    }
    if (b + 3 < S.canada.h) {
      alpha(ctx, 0.55, () => ellipse(ctx, (x0 + x1) / 2, bot + 1, (x1 - x0) / 2 - wall, 8, 'night'));
      rect(ctx, x0 + wall, bot, x1 - x0 - 2 * wall, 2, stoneDk);
    }
  }
}

function cordobaCatedral(ctx: Ctx, X: number, Y: number): void {
  const W = S.cordobaCatedral.w * T;
  const H = S.cordobaCatedral.h * T;
  const base = Y + H;
  const sand: Paint = 'sand';
  const sandDk: Paint = 'ochre';
  const trim: Paint = 'cream';
  // The Cabildo's white arcade on the left.
  const cw = 76;
  tiles(ctx, X, Y + 40, cw, 10);
  rect(ctx, X, Y + 50, cw, H - 50, 'paper');
  arcade(ctx, X + 2, X + cw - 2, Y + 58, 34, 14, 'slate', 'paper');
  arcade(ctx, X + 2, X + cw - 2, base - 30, 30, 14, 'slate', 'paper');
  rect(ctx, X, Y + 92, cw, 3, 'bone');
  // Cathedral: dome behind, then facade between the towers.
  const fx = X + cw + 6;
  const fw = W - cw - 6;
  const cx = fx + fw / 2;
  rect(ctx, cx - 30, Y - 14, 60, 34, sandDk);
  for (let x = cx - 30; x < cx + 30; x += 10) rect(ctx, x + 3, Y - 8, 4, 12, 'night');
  ellipse(ctx, cx, Y - 14, 34, 32, (x, y) => ((x - cx + 40) % 11 === 0 ? 'brown' : x < cx - 8 ? 'sand' : y % 2 ? 'ochre' : 'terra'));
  rect(ctx, cx - 7, Y - 58, 14, 14, trim);
  rect(ctx, cx - 5, Y - 54, 3, 8, 'night');
  rect(ctx, cx + 2, Y - 54, 3, 8, 'night');
  ellipse(ctx, cx, Y - 58, 8, 6, sandDk);
  rect(ctx, cx, Y - 72, 1, 10, 'night');
  rect(ctx, cx - 3, Y - 69, 7, 1, 'night');
  // Facade.
  rect(ctx, fx + 30, Y + 20, fw - 60, H - 20, sand);
  for (let i = 0; i < 20; i++) rect(ctx, cx - 40 + i * 2, Y + 20 - i, 80 - i * 4, 1, i % 5 === 0 ? trim : sand);
  rect(ctx, fx + 30, Y + 20, fw - 60, 3, trim);
  rect(ctx, fx + 30, Y + 60, fw - 60, 3, trim);
  // Portico: three arches, the doors deep inside.
  arcade(ctx, fx + 32, fx + fw - 32, base - 44, 44, Math.floor((fw - 64) / 3), 'brownDk', trim);
  rect(ctx, cx - 1, base - 40, 2, 40, 'brown');
  ellipse(ctx, cx, Y + 40, 8, 8, trim);
  ellipse(ctx, cx, Y + 40, 5, 5, 'navy');
  // The towers: square bodies, octagonal belfries with arches, little domes.
  for (const tx of [fx + 15, fx + fw - 15]) {
    rect(ctx, tx - 15, Y + 4, 30, H - 4, sand);
    rect(ctx, tx + 7, Y + 4, 8, H - 4, sandDk);
    rect(ctx, tx - 16, Y + 4, 32, 3, trim);
    rect(ctx, tx - 16, Y + 64, 32, 3, trim);
    rect(ctx, tx - 3, Y + 22, 6, 14, 'night');
    rect(ctx, tx - 3, base - 34, 6, 14, 'night');
    // Belfry stage.
    rect(ctx, tx - 12, Y - 26, 24, 30, sand);
    rect(ctx, tx + 5, Y - 26, 7, 30, sandDk);
    for (const ax of [tx - 9, tx + 1]) {
      rect(ctx, ax, Y - 20, 7, 16, 'night');
      rect(ctx, ax + 1, Y - 21, 5, 1, 'night');
    }
    px(ctx, tx - 5, Y - 14, 'gold');
    px(ctx, tx + 5, Y - 14, 'gold');
    rect(ctx, tx - 13, Y - 28, 26, 3, trim);
    ellipse(ctx, tx, Y - 28, 12, 12, (x, y) => (x < tx - 3 ? 'sand' : (x + y) % 5 === 0 ? 'brown' : 'ochre'));
    rect(ctx, tx - 3, Y - 46, 6, 8, trim);
    rect(ctx, tx, Y - 54, 1, 8, 'night');
    rect(ctx, tx - 2, Y - 51, 5, 1, 'night');
    // Angel musicians on the corners.
    for (const ex of [tx - 14, tx + 12]) rect(ctx, ex, Y - 34, 2, 5, 'bone');
  }
  for (let i = 0; i < 3; i++) rect(ctx, fx + 24 - i * 3, base - 3 + i, fw - 48 + i * 6, 1, i % 2 ? 'fog' : 'bone');
}

function cordobaPlaza(ctx: Ctx, X: number, Y: number): void {
  for (const [bx, by] of [[4.5, 2], [14.5, 2], [4.5, 7.5], [14.5, 7.5]] as const) {
    const cx = X + bx * T;
    const cy = Y + by * T;
    ellipse(ctx, cx, cy, 26, 10, 'grassDk');
    for (let k = 0; k < 50; k++) {
      const a = hash(k, bx * 3) * Math.PI * 2;
      const r = Math.sqrt(hash(k, by * 5)) * 0.9;
      px(ctx, cx + Math.cos(a) * 24 * r, cy + Math.sin(a) * 9 * r, (['red', 'yellow', 'lilac', 'paper'] as const)[k % 4]!);
    }
  }
  // San Martín on horseback over a tall pedestal.
  const mx = X + 10 * T;
  const my = Y + 5 * T;
  ellipse(ctx, mx, my + 6, 30, 11, 'fog');
  ellipse(ctx, mx, my + 5, 26, 9, 'bone');
  rect(ctx, mx - 10, my - 26, 20, 30, 'fog');
  rect(ctx, mx + 4, my - 24, 6, 28, 'stone');
  rect(ctx, mx - 11, my - 26, 22, 3, 'paper');
  rect(ctx, mx - 12, my - 38, 22, 9, 'slate');
  rect(ctx, mx + 6, my - 46, 6, 12, 'slate');
  rect(ctx, mx + 9, my - 48, 4, 4, 'slate'); // the horse rearing
  rect(ctx, mx - 12, my - 29, 2, 4, 'slate');
  rect(ctx, mx - 7, my - 29, 2, 4, 'slate');
  rect(ctx, mx - 3, my - 50, 5, 13, 'night');
  rect(ctx, mx - 2, my - 53, 3, 3, 'night');
  rect(ctx, mx + 2, my - 52, 6, 1, 'night'); // pointing the way
}

// =============================================================================
// Mendoza
// =============================================================================

/** Columns (section-local) of the Ruta 40 through the cordillera. */
const RUTA40 = 46;

function mendozaAndes(ctx: Ctx, X: number, Y: number): void {
  const W = S.mendozaAndes.w * T;
  const H = S.mendozaAndes.h * T;
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'lakeLt']);
  // The high Andes, snow-capped, and Aconcagua over all of them.
  range(ctx, X, Y + H - 26, W, { seed: 12, spacing: 80, minH: 40, maxH: 70, snow: 0.5, rock: 'fog', rockSh: 'stone' });
  const ax = X + Math.round(W * 0.28);
  for (let x = ax - 170; x < ax + 170; x++) {
    const d = Math.abs(x - ax);
    // Twin summits: the main one and the lower south shoulder.
    const top = Y + 1 + Math.min(d * 0.48, Math.abs(x - (ax + 46)) * 0.5 + 10) + (d < 8 ? 0 : 2 * Math.sin(x / 7));
    const lit = x < ax + 4 || (x > ax + 20 && x < ax + 46);
    for (let y = Math.round(top); y < Y + H - 26; y++) {
      const snow = y < top + 40 - d * 0.12 + (hash(x, 4) - 0.5) * 8;
      const gully = !snow && hash(x >> 1, 9) < 0.12;
      px(ctx, x, y, snow ? (lit ? 'paper' : 'snowSh') : gully ? 'bone' : lit ? 'fog' : 'stone');
    }
  }
  // Dry precordillera, ochre and brown.
  const foot = (x: number) => Y + H - 30 - 8 * Math.sin((x - X) / 47) - 4 * Math.sin((x - X) / 15 + 1);
  ridge(ctx, X, W, Y + H, foot, (x, y) => (hash(x >> 2, y >> 2) < 0.06 ? 'brown' : Math.cos((x - X) / 47) > 0 ? 'sand' : 'ochre'));
  // Rows of álamos (poplars) along the farms below.
  for (let x = X + 4; x < X + W; x += 7) {
    if (Math.abs(x - (X + RUTA40 * T + 24)) < 40) continue;
    const h = 18 + Math.floor(hash(x, 8) * 10);
    ellipse(ctx, x, Y + H - h / 2 - 2, 3, h / 2, (xx) => (xx < x ? 'grass' : 'grassDk'));
    rect(ctx, x, Y + H - 3, 1, 3, 'brownDk');
  }
  // The Ruta 40 coming down through the notch.
  const rx = X + RUTA40 * T;
  rect(ctx, rx - 4, Y + 30, 56, H - 30, 'sand');
  rect(ctx, rx, Y + 30, 48, H - 30, 'asphalt');
  for (let y = Y + 32; y < Y + H; y += 10) rect(ctx, rx + 23, y, 2, 5, 'paper');
  rect(ctx, rx + 2, Y + 30, 1, H - 30, 'yellow');
  rect(ctx, rx + 45, Y + 30, 1, H - 30, 'yellow');
  for (let y = Y + 34; y < Y + H; y += 12) rect(ctx, rx - 4, y, 3, 6, 'paper'), rect(ctx, rx + 49, y, 3, 6, 'paper');
  // The road vanishing into the mountains.
  for (let i = 0; i < 30; i++) rect(ctx, rx + i * 0.5, Y + 30 - i, 48 - i, 1, 'asphalt');
  for (let i = 0; i < 30; i += 6) rect(ctx, rx + 23, Y + 28 - i, 2, 3, 'paper');
  // Ruta 40 shield.
  rect(ctx, rx - 22, Y + 40, 16, 18, 'paper');
  rect(ctx, rx - 21, Y + 41, 14, 16, 'night');
  text(ctx, '40', rx - 14, Y + 45, 'paper');
  rect(ctx, rx - 15, Y + 58, 2, 14, 'slate');
}

function portones(ctx: Ctx, X: number, Y: number): void {
  const W = S.portones.w * T;
  const cx = X + (22 - 14 + 1) * T; // between the two path columns
  const iron: Paint = 'night';
  const gold: Paint = 'gold';
  const fy = Y + 58;
  // Railings to both sides, gold spear tips, gold rosettes.
  for (const [a, b] of [[X, cx - 70], [cx + 70, X + W]] as const) {
    rect(ctx, a, fy + 30, b - a, 6, 'stone');
    rect(ctx, a, fy + 30, b - a, 2, 'fog');
    rect(ctx, a, fy + 2, b - a, 2, iron);
    rect(ctx, a, fy + 24, b - a, 2, iron);
    for (let x = a + 2; x < b; x += 4) {
      rect(ctx, x, fy - 4, 1, 34, iron);
      px(ctx, x, fy - 5, gold);
    }
    for (let x = a + 8; x < b; x += 16) {
      ellipse(ctx, x, fy + 13, 5, 5, iron);
      ellipse(ctx, x, fy + 13, 2, 2, gold);
    }
  }
  // The great stone pillars, urns on top.
  for (const p0 of [cx - 70, cx + 42]) {
    rect(ctx, p0, fy - 56, 28, 92, 'fog');
    rect(ctx, p0 + 20, fy - 56, 8, 92, 'stone');
    rect(ctx, p0 - 3, fy - 60, 34, 6, 'bone');
    rect(ctx, p0 - 3, fy + 30, 34, 6, 'bone');
    rect(ctx, p0 - 2, fy - 20, 32, 3, 'bone');
    rect(ctx, p0 + 7, fy - 12, 14, 34, 'stone');
    rect(ctx, p0 + 7, fy - 48, 14, 22, 'stone');
    ellipse(ctx, p0 + 14, fy - 70, 9, 9, (x) => (x < p0 + 12 ? 'yellow' : gold));
    rect(ctx, p0 + 9, fy - 64, 10, 4, 'ochre');
    rect(ctx, p0 + 13, fy - 82, 2, 4, gold);
  }
  // The gates: open leaves of wrought iron with gilded scrolls.
  for (const [a, b] of [[cx - 42, cx - 4], [cx + 4, cx + 42]] as const) {
    rect(ctx, a, fy - 20, b - a, 3, iron);
    rect(ctx, a, fy + 28, b - a, 3, iron);
    rect(ctx, a, fy + 4, b - a, 2, iron);
    for (let x = a; x <= b; x += 3) {
      rect(ctx, x, fy - 20, 1, 50, iron);
      px(ctx, x, fy - 21, gold);
    }
    for (const y of [fy - 10, fy + 14]) {
      ellipse(ctx, (a + b) / 2, y, 11, 6, iron);
      ellipse(ctx, (a + b) / 2, y, 8, 4, (xx, yy) => ((xx + yy) % 3 ? null : gold));
      ellipse(ctx, (a + b) / 2, y, 3, 2, gold);
    }
  }
  // The crown arch over the gate.
  for (let i = -42; i <= 42; i++) {
    const y = fy - 22 - Math.round(30 * Math.sqrt(1 - (i / 43) ** 2));
    rect(ctx, cx + i, y, 1, 3, iron);
    if (i % 4 === 0) line(ctx, cx + i, y, cx + i, fy - 20, iron);
    if (i % 8 === 0) px(ctx, cx + i, y - 1, gold);
  }
  for (let i = -34; i <= 34; i++) px(ctx, cx + i, fy - 26 - Math.round(20 * Math.sqrt(1 - (i / 35) ** 2)), gold);
  // The national shield and the condor on top.
  ellipse(ctx, cx, fy - 52, 11, 12, gold);
  ellipse(ctx, cx, fy - 52, 8, 9, 'celeste');
  rect(ctx, cx - 8, fy - 52, 16, 9, 'paper');
  rect(ctx, cx - 1, fy - 56, 3, 12, 'skin');
  ellipse(ctx, cx, fy - 63, 5, 4, gold);
  rect(ctx, cx - 26, fy - 78, 52, 4, iron);
  for (let i = 0; i < 8; i++) rect(ctx, cx - 26 + i * 2, fy - 78 + i, 3, 2, iron), rect(ctx, cx + 23 - i * 2, fy - 78 + i, 3, 2, iron);
  rect(ctx, cx - 5, fy - 84, 10, 10, iron);
  rect(ctx, cx - 3, fy - 88, 6, 4, 'paper');
  px(ctx, cx + 3, fy - 86, 'gold');
  sign(ctx, 'PARQUE SAN MARTÍN', cx, fy + 34, 'night', 'gold', 'night');
}

function mendozaLago(ctx: Ctx, X: number, Y: number): void {
  const W = S.mendozaLago.w * T;
  const H = S.mendozaLago.h * T;
  rect(ctx, X - 2, Y - 2, W + 4, H + 4, 'fog');
  rect(ctx, X - 2, Y - 2, W + 4, 2, 'bone');
  rect(ctx, X, Y, W, H, 'lake');
  for (let y = Y + 4; y < Y + H; y += 2) for (let x = X; x < X + W; x += 2) if (hash(x, y) < (y - Y) / H * 0.5) px(ctx, x + (y % 4 ? 1 : 0), y, 'lakeDk');
  for (let k = 0; k < 30; k++) rect(ctx, X + 4 + Math.floor(hash(k, 3) * (W - 12)), Y + 3 + Math.floor(hash(k, 4) * (H - 6)), 3 + Math.floor(hash(k, 5) * 5), 1, 'lakeLt');
  alpha(ctx, 0.4, () => rect(ctx, X, Y, W, 4, 'grassDk'));
}

function vinedos(ctx: Ctx, X: number, Y: number): void {
  const W = S.vinedos.w * T;
  const H = S.vinedos.h * T;
  rect(ctx, X, Y, W, H, 'sand');
  for (let k = 0; k < (W * H) / 30; k++) px(ctx, X + Math.floor(hash(k, 1) * W), Y + Math.floor(hash(k, 2) * H), hash(k, 3) < 0.5 ? 'ochre' : 'tileLn');
  rect(ctx, X, Y, W, 10, 'tile');
  rect(ctx, X, Y, 12, H, 'tile');
  for (let y = Y + 18; y < Y + H - 4; y += 14) {
    // A trellis row: posts and wire, leaves, grapes.
    rect(ctx, X + 16, y + 6, W - 20, 3, 'brown');
    for (let x = X + 16; x < X + W - 4; x += 3) {
      const h = hash(x, y);
      rect(ctx, x, y - 2 + Math.floor(h * 3), 3, 8 - Math.floor(h * 3), h < 0.5 ? 'vine' : 'grassDk');
      if (h > 0.82) rect(ctx, x + 1, y + 5, 2, 3, 'wine');
      if (h < 0.05) px(ctx, x, y - 2, 'lime');
    }
    for (let x = X + 16; x < X + W - 4; x += 24) rect(ctx, x, y - 4, 2, 12, 'brownDk');
  }
}

function bodega(ctx: Ctx, X: number, Y: number): void {
  const W = S.bodega.w * T;
  const H = S.bodega.h * T;
  const base = Y + H;
  tiles(ctx, X - 2, Y - 6, W + 4, 20);
  rect(ctx, X, Y + 14, W, H - 14, 'cream');
  for (let y = Y + 16; y < base; y += 5)
    for (let x = X + ((y / 5) % 2 ? 0 : 4); x < X + W; x += 8) rect(ctx, x, y, 7, 4, hash(x, y) < 0.5 ? 'creamDk' : 'cream');
  rect(ctx, X + W / 2 - 14, base - 30, 28, 30, 'bone');
  ellipse(ctx, X + W / 2, base - 30, 14, 10, 'bone');
  rect(ctx, X + W / 2 - 11, base - 28, 22, 28, 'brownDk');
  ellipse(ctx, X + W / 2, base - 28, 11, 8, 'brownDk');
  rect(ctx, X + W / 2, base - 34, 1, 34, 'brown');
  // Barrels by the door.
  for (const bx of [X + 12, X + 26, X + W - 26, X + W - 14]) {
    ellipse(ctx, bx, base - 6, 6, 7, 'brown');
    rect(ctx, bx - 6, base - 9, 12, 1, 'slate');
    rect(ctx, bx - 6, base - 4, 12, 1, 'slate');
  }
  sign(ctx, 'BODEGA', X + W / 2, Y + 18, 'wine', 'paper', 'brownDk');
}

/** Streets of Mendoza's grid (section-local, as argentinaNorte.ts lays them). */
const ACEQUIA_V = [3, 22, 26, 45, 49, 68];

function acequias(ctx: Ctx, X: number, Y: number): void {
  const ditch = (x: number, y: number, w: number, h: number) => {
    rect(ctx, x, y, w, h, 'stone');
    rect(ctx, x + (w > h ? 0 : 1), y + (w > h ? 1 : 0), w > h ? w : w - 2, w > h ? h - 2 : h, 'blue');
    for (let i = 0; i < Math.max(w, h); i += 7) px(ctx, x + (w > h ? i : 1), y + (w > h ? 1 : i), 'celeste');
  };
  // Along the vertical streets, over the veredas, from the top street to the cross street.
  for (const c of ACEQUIA_V) {
    const x = X + c * T + (c === 3 || c === 26 || c === 49 ? 1 : 11);
    ditch(x, Y + 10 * T, 4, 16 * T);
    // Stone slabs to step over, now and then.
    for (let r = 12; r < 26; r += 4) rect(ctx, x - 1, Y + r * T + 4, 6, 5, 'fog');
  }
  // Along the cross street (row 26), under the trees.
  for (const [a, b] of [[3, 23], [26, 46], [49, 69]] as const) {
    ditch(X + a * T, Y + 25 * T + 11, (b - a) * T, 4);
    for (let c = a + 2; c < b; c += 4) rect(ctx, X + c * T, Y + 25 * T + 10, 5, 6, 'fog');
  }
}

// =============================================================================
// Rosario
// =============================================================================

function parana(ctx: Ctx, X: number, Y: number): void {
  const W = S.parana.w * T;
  const H = S.parana.h * T;
  // Brown water, darker in the channel, long lazy ripples.
  rect(ctx, X, Y, W, H, 'tileLn');
  for (let y = Y + 60; y < Y + 118; y += 2) for (let x = X; x < X + W; x += 2) if (hash(x >> 3, y) < ((y - Y - 60) / 58) * 0.7) px(ctx, x + (y % 4 ? 1 : 0), y, 'brown');
  for (let k = 0; k < (W * H) / 900; k++) {
    const h = hash(k, 7);
    const ry = Y + 32 + Math.floor(hash(k, 8) * (H - 50));
    const rx = X + Math.floor(h * W);
    rect(ctx, rx, ry, 8 + Math.floor(h * 14), 1, 'tile');
    rect(ctx, rx + 4, ry + 1, 6, 1, 'brown');
  }
  // The islands beyond: willows and ceibos down to the water, sandbanks.
  const isl = (x: number) => Y + 20 + 4 * Math.sin((x - X) / 37) + 3 * Math.sin((x - X) / 11);
  rect(ctx, X, Y, W, 20, 'lakeLt');
  ridge(ctx, X, W, Y + 30, isl, (x, y) => (y > isl(x) + 7 ? 'sand' : hash(x >> 1, y >> 1) < 0.2 ? 'leaf' : x % 37 < 18 ? 'grass' : 'grassDk'));
  for (let x = X + 6; x < X + W; x += 13) {
    const r = 5 + Math.floor(hash(x, 2) * 5);
    ellipse(ctx, x, isl(x) - 2, r, r * 0.8, (xx, yy) => (hash(xx >> 1, yy) < 0.15 ? 'leaf' : xx < x ? 'grass' : 'grassDk'));
  }
  // The Rosario-Victoria bridge: a long deck, two pylons, the stays.
  const deckY = Y + 26;
  const d0 = X + Math.round(W * 0.42);
  const d1 = X + W;
  rect(ctx, d0, deckY, d1 - d0, 3, 'fog');
  rect(ctx, d0, deckY + 3, d1 - d0, 1, 'slate');
  for (let x = d0 + 10; x < d1; x += 34) rect(ctx, x, deckY + 4, 3, 8, 'stone');
  for (const p of [d0 + 170, d0 + 470]) {
    rect(ctx, p - 6, Y + 1, 3, deckY + 12 - Y - 1, 'bone');
    rect(ctx, p + 3, Y + 1, 3, deckY + 12 - Y - 1, 'fog');
    rect(ctx, p - 6, Y + 8, 12, 2, 'bone');
    for (let k = 1; k <= 7; k++) {
      line(ctx, p, Y + 3 + k, p - k * 20, deckY, 'fog');
      line(ctx, p, Y + 3 + k, p + k * 20, deckY, 'fog');
    }
  }
  // A grain ship heading down to the sea.
  const sx = X + 140;
  const sy = Y + 58;
  rect(ctx, sx, sy, 150, 14, 'red');
  rect(ctx, sx + 4, sy + 14, 142, 4, 'night');
  rect(ctx, sx, sy - 2, 150, 2, 'paper');
  for (let x = sx + 10; x < sx + 110; x += 20) rect(ctx, x, sy - 8, 16, 6, 'ochre');
  rect(ctx, sx + 118, sy - 22, 24, 20, 'paper');
  rect(ctx, sx + 120, sy - 18, 20, 3, 'navy');
  rect(ctx, sx + 132, sy - 30, 5, 8, 'navy');
  alpha(ctx, 0.4, () => rect(ctx, sx - 30, sy + 18, 200, 2, 'tile'));
  // The costanera wall and its railing on the near bank.
  rect(ctx, X, Y + H - 10, W, 10, 'fog');
  rect(ctx, X, Y + H - 10, W, 2, 'bone');
  for (let x = X; x < X + W; x += 10) rect(ctx, x, Y + H - 8, 1, 8, 'stone');
  rect(ctx, X, Y + H - 18, W, 1, 'night');
  for (let x = X + 2; x < X + W; x += 5) rect(ctx, x, Y + H - 18, 1, 8, 'night');
}

function monumento(ctx: Ctx, X: number, Y: number): void {
  const W = S.monumento.w * T;
  const H = S.monumento.h * T;
  const base = Y + H;
  const trav: Paint = 'bone';
  const travDk: Paint = 'creamDk';
  // The Patio Cívico in front: broad travertine steps down to the city.
  for (let y = base; y < base + 4 * T; y += 4) {
    rect(ctx, X - 8, y, W + 16, 4, ((y - base) / 4) % 2 ? 'fog' : 'bone');
    rect(ctx, X - 8, y + 3, W + 16, 1, 'stone');
  }
  // The eternal flame on its altar.
  const fxm = X + 200;
  rect(ctx, fxm - 10, base + 34, 20, 10, 'stone');
  rect(ctx, fxm - 12, base + 32, 24, 3, 'fog');
  ellipse(ctx, fxm, base + 26, 5, 8, 'orange');
  ellipse(ctx, fxm, base + 28, 3, 5, 'yellow');
  // The platform.
  rect(ctx, X, base - 26, W, 26, trav);
  for (let x = X; x < X + W; x += 24) rect(ctx, x, base - 26, 1, 26, travDk);
  rect(ctx, X, base - 26, W, 2, 'paper');
  for (let i = 0; i < 4; i++) rect(ctx, X + 40 + i * 6, base - 26 + i * 6, W - 220 - i * 12, 6, i % 2 ? 'fog' : 'bone');
  // The propylaeum: a long colonnade under a flat roof with its frieze.
  const p0 = X + 16;
  const p1 = X + 370;
  rect(ctx, p0, Y + 14, p1 - p0, 60, 'slate');
  rect(ctx, p0, Y + 14, p1 - p0, 8, 'night');
  for (let x = p0 + 4; x < p1 - 6; x += 16) {
    rect(ctx, x, Y + 22, 9, 52, trav);
    rect(ctx, x + 7, Y + 22, 2, 52, travDk);
    rect(ctx, x - 1, Y + 70, 11, 4, 'fog');
  }
  rect(ctx, p0 - 4, Y + 4, p1 - p0 + 8, 12, trav);
  rect(ctx, p0 - 4, Y + 4, p1 - p0 + 8, 2, 'paper');
  rect(ctx, p0 - 4, Y + 14, p1 - p0 + 8, 2, travDk);
  for (let x = p0; x < p1; x += 6) rect(ctx, x, Y + 8, 3, 4, travDk);
  // The Tower: slender, fluted, the "proa" at its foot, the lookout on top.
  const tx = X + 404;
  const tw = 56;
  const tTop = Y - 176;
  rect(ctx, tx, tTop, tw, base - 26 - tTop, trav);
  rect(ctx, tx + tw - 12, tTop, 12, base - 26 - tTop, travDk);
  for (let x = tx + 5; x < tx + tw - 12; x += 6) rect(ctx, x, tTop + 26, 1, base - 60 - tTop, 'fog');
  rect(ctx, tx - 4, tTop, tw + 8, 5, 'paper');
  for (let wx = tx + 5; wx < tx + tw - 6; wx += 10) rect(ctx, wx, tTop + 8, 6, 12, 'night');
  rect(ctx, tx - 4, tTop + 22, tw + 8, 3, 'paper');
  // Reliefs.
  for (let k = 0; k < 8; k++) rect(ctx, tx + 8 + (k % 2) * 22, tTop + 50 + k * 20, 12, 14, 'creamDk');
  // The prow, pointing at the river.
  for (let i = 0; i < 30; i++) rect(ctx, tx - 30 + i, base - 26 - 30 + i, tw + 60 - i * 2, 1, i < 4 ? 'paper' : i % 6 ? trav : 'fog');
  // The great flag on its mast.
  const fx = X + W - 40;
  rect(ctx, fx, Y - 110, 3, H + 84, 'fog');
  rect(ctx, fx - 1, Y - 112, 5, 3, 'gold');
  const fy = Y - 106;
  for (let i = 0; i < 46; i++) {
    const wav = Math.round(2 * Math.sin(i / 6));
    rect(ctx, fx + 3 + i, fy + wav, 1, 8, 'celeste');
    rect(ctx, fx + 3 + i, fy + 8 + wav, 1, 8, 'paper');
    rect(ctx, fx + 3 + i, fy + 16 + wav, 1, 8, 'celeste');
  }
  ellipse(ctx, fx + 26, fy + 12 + Math.round(2 * Math.sin(23 / 6)), 3, 3, 'gold');
  sign(ctx, 'MONUMENTO A LA BANDERA', X + 190, base - 22, 'navy', 'paper', 'navy');
}

function silos(ctx: Ctx, X: number, Y: number): void {
  const W = S.silos.w * T;
  const H = S.silos.h * T;
  const base = Y + H;
  const n = 7;
  const sw = Math.floor((W - 8) / n);
  const top = Y - 56;
  const schemes: Paint[][] = [
    ['yellow', 'orange'], ['rose', 'magenta'], ['celeste', 'blue'], ['lime', 'grass'], ['orange', 'red'], ['lilac', 'violet'], ['teal', 'celeste'],
  ];
  // The head house across the top.
  rect(ctx, X + 4, top - 24, W - 8, 26, 'fog');
  rect(ctx, X + 4, top - 24, W - 8, 3, 'bone');
  for (let x = X + 10; x < X + W - 10; x += 12) rect(ctx, x, top - 16, 6, 8, 'navy');
  for (let i = 0; i < n; i++) {
    const x0 = X + 4 + i * sw;
    const [a, b] = schemes[i]!;
    for (let x = x0; x < x0 + sw; x++) {
      const t = (x - x0) / sw;
      const shade = t > 0.7 ? 1 : t < 0.2 ? -1 : 0;
      for (let y = top; y < base - 14; y++) {
        // Painted bands and stripes, each silo its own.
        const band = i % 2 ? Math.floor((y - top + x * 0.4) / 12) % 2 : Math.floor((y - top) / 18) % 2;
        let c: Paint = band ? a! : b!;
        if (shade > 0) c = band ? b! : 'night';
        if (shade < 0 && band) c = 'paper';
        px(ctx, x, y, c);
      }
    }
    ellipse(ctx, x0 + sw / 2, top, sw / 2, 5, 'bone');
    rect(ctx, x0, top, 1, base - 14 - top, 'night');
  }
  rect(ctx, X, base - 14, W, 14, 'stone');
  rect(ctx, X, base - 14, W, 2, 'fog');
  for (let x = X + 10; x < X + W - 20; x += 40) rect(ctx, x, base - 11, 14, 11, 'night');
  sign(ctx, 'MACRO', X + W / 2, base - 13, 'magenta', 'paper', 'night');
}

// =============================================================================
// Road signs
// =============================================================================

function cartel(label: string) {
  return (ctx: Ctx, X: number, Y: number): void => {
    const cx = X + T;
    const lines = label.split(' · ');
    const tw = Math.max(...lines.map((l) => l.length)) * 5 + 8;
    const h = lines.length * 10 + 4;
    const top = Y + 6 - h;
    rect(ctx, cx - tw / 2 + 3, Y + 6, 2, 26, 'slate');
    rect(ctx, cx + tw / 2 - 5, Y + 6, 2, 26, 'slate');
    rect(ctx, cx - tw / 2, top, tw, h, 'paper');
    rect(ctx, cx - tw / 2 + 1, top + 1, tw - 2, h - 2, 'grassDk');
    lines.forEach((l, i) => text(ctx, l, cx, top + 3 + i * 10, 'paper'));
    // The kilometre post (mojón) at its foot.
    rect(ctx, cx - 3, Y + 20, 6, 12, 'paper');
    rect(ctx, cx - 3, Y + 20, 6, 3, 'red');
  };
}

registerLandmark('saltaCerro', { ...S.saltaCerro, paint: saltaCerro });
registerLandmark('saltaCabildo', { ...S.saltaCabildo, paint: saltaCabildo });
registerLandmark('saltaCatedral', { ...S.saltaCatedral, paint: saltaCatedral });
registerLandmark('saltaPlaza', { ...S.saltaPlaza, paint: saltaPlaza });
registerLandmark('canada', { ...S.canada, paint: canada });
registerLandmark('cordobaCatedral', { ...S.cordobaCatedral, paint: cordobaCatedral });
registerLandmark('cordobaPlaza', { ...S.cordobaPlaza, paint: cordobaPlaza });
registerLandmark('mendozaAndes', { ...S.mendozaAndes, paint: mendozaAndes });
registerLandmark('portones', { ...S.portones, paint: portones });
registerLandmark('mendozaLago', { ...S.mendozaLago, paint: mendozaLago });
registerLandmark('vinedos', { ...S.vinedos, paint: vinedos });
registerLandmark('bodega', { ...S.bodega, paint: bodega });
registerLandmark('acequias', { ...S.acequias, paint: acequias });
registerLandmark('parana', { ...S.parana, paint: parana });
registerLandmark('monumento', { ...S.monumento, paint: monumento });
registerLandmark('silos', { ...S.silos, paint: silos });
for (const [name, label] of Object.entries(AR_CARTELES)) registerLandmark(name, { ...S.cartel, paint: cartel(label) });

void cobbles;
void person;
void pineTree;
void roundTree;
