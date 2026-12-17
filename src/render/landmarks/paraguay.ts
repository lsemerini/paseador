import { TILE } from '../../world/types';
import { PY_SIZE } from '../../world/countries/paraguay';
import { alpha, ellipse, hash, person, px, rect, roundTree, text, water, type Ctx } from './conoSurPaint';
import { registerLandmark } from './registry';

/** Landmarks of Paraguay (Asunción): the bay, the Palacio de los López, the Panteón de los Héroes. */

/** The bay of Asunción: the Chaco shore far off, river water, the Costanera's wall. */
function bahia(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  water(ctx, X, Y, W, H, 'tileLn', 'tileDk', 'tile', X);
  alpha(ctx, 0.18, () => rect(ctx, X, Y + 12, W, H - 12, 'celeste'));
  // The Chaco shore: a low green line of trees across the river.
  for (let x = X; x < X + W; x++) {
    const h = 6 + Math.round(3 * Math.sin(x / 23) + 2 * hash(x >> 2, 5));
    rect(ctx, x, Y, 1, h, hash(x >> 1, 9) < 0.2 ? 'leaf' : 'grassDk');
    px(ctx, x, Y + h, 'leaf');
  }
  rect(ctx, X, Y, W, 2, 'celeste');
  // Boats: a lancha and a few canoes.
  for (const [bx, by] of [[X + W * 0.22, Y + 30], [X + W * 0.68, Y + 48], [X + W * 0.9, Y + 24]] as const) {
    rect(ctx, bx, by, 22, 4, 'paper');
    rect(ctx, bx + 2, by + 4, 18, 2, 'red');
    rect(ctx, bx + 6, by - 5, 9, 5, 'bone');
    rect(ctx, bx + 7, by - 4, 2, 2, 'navy');
    rect(ctx, bx + 11, by - 4, 2, 2, 'navy');
    alpha(ctx, 0.3, () => rect(ctx, bx - 4, by + 7, 30, 1, 'paper'));
  }
  // The Costanera wall.
  rect(ctx, X, Y + H - 7, W, 2, 'paper');
  rect(ctx, X, Y + H - 5, W, 5, 'fog');
  for (let x = X; x < X + W; x += 10) rect(ctx, x, Y + H - 5, 1, 5, 'stone');
}

/** Palacio de los López: white palace with its central tower, the flag on top. */
function palacio(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const base = Y + H;
  const fTop = base - 74;
  const cx = X + W / 2;
  // Roof terraces (seen from above) with balustrades.
  rect(ctx, X + 2, Y + 18, W - 4, fTop - Y - 18, 'fog');
  for (let y = Y + 22; y < fTop; y += 6) rect(ctx, X + 4, y, W - 8, 1, 'bone');
  rect(ctx, X + 2, Y + 18, W - 4, 2, 'paper');
  // Facade.
  rect(ctx, X, fTop, W, base - fTop, 'paper');
  rect(ctx, X + W - 30, fTop, 30, base - fTop, 'bone');
  // Ground floor arcade, piano nobile windows with pediments.
  for (let x = X + 6; x < X + W - 12; x += 14) {
    const arch = base - 30;
    rect(ctx, x, arch + 4, 9, 26, 'navy');
    ellipse(ctx, x + 4.5, arch + 5, 4.5, 4, 'navy');
    rect(ctx, x + 1, arch + 8, 7, 22, 'night');
    const wy = fTop + 12;
    rect(ctx, x + 1, wy, 7, 16, 'navy');
    rect(ctx, x + 2, wy + 1, 2, 6, 'celeste');
    for (let i = 0; i < 5; i++) rect(ctx, x - 1 + i, wy - 2 - i, 11 - i * 2, 1, 'bone');
    rect(ctx, x - 1, wy + 16, 11, 2, 'bone');
    for (let i = 0; i < 9; i += 2) rect(ctx, x + i, wy + 18, 1, 3, 'fog');
  }
  rect(ctx, X, base - 34, W, 3, 'bone');
  rect(ctx, X, fTop, W, 4, 'bone');
  for (let x = X + 1; x < X + W; x += 4) rect(ctx, x, fTop - 5, 2, 5, 'paper');
  rect(ctx, X, fTop - 6, W, 2, 'paper');
  // Central pavilion, a little forward, with columns and a pediment.
  const pw = 92;
  const px0 = cx - pw / 2;
  rect(ctx, px0, fTop - 8, pw, base - fTop + 8, 'paper');
  for (let x = px0 + 6; x < px0 + pw - 4; x += 11) {
    rect(ctx, x, fTop + 2, 4, base - fTop - 8, 'bone');
    rect(ctx, x, fTop + 2, 1, base - fTop - 8, 'paper');
    rect(ctx, x + 3, fTop + 2, 1, base - fTop - 8, 'fog');
  }
  for (let i = 0; i < 12; i++) rect(ctx, px0 + i * 3.5, fTop - 8 - i, pw - i * 7, 1, i === 0 ? 'fog' : 'paper');
  rect(ctx, cx - 9, base - 26, 18, 26, 'brownDk');
  rect(ctx, cx - 8, base - 25, 7, 25, 'brown');
  rect(ctx, cx + 1, base - 25, 7, 25, 'brown');
  // Steps.
  for (let i = 0; i < 3; i++) rect(ctx, cx - 24 - i * 4, base - 6 + i * 2, 48 + i * 8, 2, i % 2 ? 'fog' : 'bone');
  // Corner pavilions with small domes.
  for (const tx of [X + 2, X + W - 24]) {
    rect(ctx, tx, fTop - 16, 22, 12, 'paper');
    rect(ctx, tx, fTop - 16, 22, 2, 'bone');
    ellipse(ctx, tx + 11, fTop - 16, 8, 6, (x) => (x < tx + 9 ? 'paper' : 'fog'));
    rect(ctx, tx + 10, fTop - 26, 2, 5, 'slate');
  }
  // The tower: three stages and a lantern.
  const t1 = { w: 38, top: fTop - 62 };
  rect(ctx, cx - t1.w / 2, t1.top, t1.w, fTop - 8 - t1.top, 'paper');
  rect(ctx, cx + t1.w / 2 - 9, t1.top, 9, fTop - 8 - t1.top, 'bone');
  for (const dx of [-10, 3]) {
    rect(ctx, cx + dx, t1.top + 10, 7, 18, 'navy');
    ellipse(ctx, cx + dx + 3.5, t1.top + 10, 3.5, 3, 'navy');
  }
  // Clock.
  ellipse(ctx, cx, t1.top + 38, 6, 6, 'ink');
  ellipse(ctx, cx, t1.top + 38, 5, 5, 'paper');
  rect(ctx, cx, t1.top + 34, 1, 4, 'ink');
  rect(ctx, cx, t1.top + 38, 3, 1, 'ink');
  rect(ctx, cx - t1.w / 2 - 2, t1.top - 3, t1.w + 4, 3, 'fog');
  for (let x = cx - t1.w / 2 - 1; x < cx + t1.w / 2; x += 4) rect(ctx, x, t1.top - 7, 2, 4, 'paper');
  const t2 = { w: 26, top: t1.top - 30 };
  rect(ctx, cx - t2.w / 2, t2.top, t2.w, 25, 'paper');
  rect(ctx, cx + t2.w / 2 - 6, t2.top, 6, 25, 'bone');
  for (const dx of [-8, 2]) {
    rect(ctx, cx + dx, t2.top + 6, 5, 14, 'night');
    ellipse(ctx, cx + dx + 2.5, t2.top + 6, 2.5, 2, 'night');
  }
  rect(ctx, cx - t2.w / 2 - 2, t2.top - 2, t2.w + 4, 2, 'fog');
  ellipse(ctx, cx, t2.top - 2, 10, 9, (x) => (x < cx - 2 ? 'paper' : 'fog'));
  rect(ctx, cx - 3, t2.top - 20, 6, 8, 'paper');
  rect(ctx, cx - 1, t2.top - 18, 2, 4, 'night');
  ellipse(ctx, cx, t2.top - 20, 4, 3, 'fog');
  // Flag of Paraguay.
  rect(ctx, cx, t2.top - 44, 1, 22, 'night');
  rect(ctx, cx + 1, t2.top - 44, 14, 3, 'red');
  rect(ctx, cx + 1, t2.top - 41, 14, 3, 'paper');
  rect(ctx, cx + 1, t2.top - 38, 14, 3, 'blue');
  px(ctx, cx + 7, t2.top - 40, 'yellow');
  // Granaderos at the door.
  for (const gx of [cx - 18, cx + 15]) {
    rect(ctx, gx, base - 14, 4, 3, 'red');
    rect(ctx, gx, base - 11, 4, 2, 'skinDk');
    rect(ctx, gx - 1, base - 9, 6, 5, 'navy');
    rect(ctx, gx, base - 4, 4, 4, 'paper');
  }
  rect(ctx, X, base - 2, W, 2, 'stone');
}

/** Panteón Nacional de los Héroes: portico, drum and dome. */
function panteon(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const base = Y + H;
  const cx = X + W / 2;
  const fTop = base - 64;
  // Its own plaza: lawn, and a paved forecourt.
  rect(ctx, X, Y, W, H, 'grass');
  for (let k = 0; k < 120; k++) px(ctx, X + hash(k, 1) * W, Y + hash(k, 2) * H, 'grassDk');
  rect(ctx, X + 6, base - 18, W - 12, 18, 'tile');
  for (let x = X + 6; x < X + W - 6; x += 8) rect(ctx, x, base - 18, 1, 18, 'tileDk');
  // Body.
  rect(ctx, X + 8, fTop, W - 16, base - fTop, 'paper');
  rect(ctx, X + W - 30, fTop, 22, base - fTop, 'bone');
  for (let x = X + 14; x < X + W - 14; x += 16) {
    if (Math.abs(x + 3 - cx) < 30) continue;
    rect(ctx, x, fTop + 14, 7, 26, 'navy');
    ellipse(ctx, x + 3.5, fTop + 14, 3.5, 3, 'navy');
  }
  rect(ctx, X + 8, fTop, W - 16, 4, 'bone');
  // Drum with windows, dome with ribs, lantern.
  const dTop = fTop - 34;
  rect(ctx, cx - 34, dTop, 68, 34, 'paper');
  rect(ctx, cx + 14, dTop, 20, 34, 'bone');
  for (let x = cx - 30; x < cx + 30; x += 10) {
    rect(ctx, x, dTop + 8, 2, 24, 'fog');
    rect(ctx, x + 4, dTop + 10, 4, 12, 'night');
  }
  rect(ctx, cx - 36, dTop - 2, 72, 3, 'fog');
  ellipse(ctx, cx, dTop - 2, 34, 36, (x, y) => {
    if (y > dTop - 2) return null;
    const rib = Math.abs(((x - cx) * 36) / Math.max(4, Math.sqrt(Math.max(1, 1225 - (dTop - 2 - y) * (dTop - 2 - y))))) % 9 < 1;
    if (rib) return 'stone';
    return x < cx - 8 ? 'paper' : x < cx + 12 ? 'bone' : 'fog';
  });
  rect(ctx, cx - 5, dTop - 50, 10, 14, 'paper');
  rect(ctx, cx - 2, dTop - 47, 4, 8, 'night');
  ellipse(ctx, cx, dTop - 50, 6, 5, 'fog');
  rect(ctx, cx, dTop - 62, 1, 8, 'slate');
  rect(ctx, cx - 2, dTop - 59, 5, 1, 'slate');
  // Portico: steps, six columns, pediment.
  const pw = 108;
  const p0 = cx - pw / 2;
  for (let i = 0; i < 4; i++) rect(ctx, p0 - 4 - i * 3, base - 8 + i * 2, pw + 8 + i * 6, 2, i % 2 ? 'fog' : 'bone');
  rect(ctx, p0, fTop + 6, pw, base - fTop - 14, 'night');
  rect(ctx, cx - 9, base - 34, 18, 26, 'brownDk');
  rect(ctx, cx - 8, base - 33, 16, 25, 'brown');
  for (let i = 0; i < 6; i++) {
    const x = p0 + 4 + i * 20;
    rect(ctx, x, fTop + 4, 7, base - fTop - 12, 'paper');
    rect(ctx, x + 5, fTop + 4, 2, base - fTop - 12, 'fog');
    rect(ctx, x - 1, fTop + 2, 9, 3, 'bone');
  }
  rect(ctx, p0 - 4, fTop - 4, pw + 8, 7, 'paper');
  rect(ctx, p0 - 4, fTop + 2, pw + 8, 1, 'fog');
  for (let i = 0; i < 14; i++) rect(ctx, p0 - 4 + i * 4, fTop - 4 - i, pw + 8 - i * 8, 1, i === 0 ? 'fog' : 'paper');
  text(ctx, 'PATRIA', cx, fTop - 2, 'slate');
  // Guards.
  for (const gx of [cx - 22, cx + 18]) {
    rect(ctx, gx, base - 22, 4, 3, 'red');
    rect(ctx, gx, base - 19, 4, 2, 'skinDk');
    rect(ctx, gx - 1, base - 17, 6, 6, 'navy');
    rect(ctx, gx, base - 11, 4, 3, 'paper');
  }
  // Visitors on the steps.
  for (let k = 0; k < 4; k++) person(ctx, X + 12 + k * 56 + Math.floor(hash(k, 3) * 10), base + 1, k + 40);
  // A palm-sized hint of green at the sides.
  roundTree(ctx, X + 6, base - 2, 7, 'grass', 'grassDk', 'leaf');
  roundTree(ctx, X + W - 6, base - 2, 7, 'grass', 'grassDk', 'leaf');
}

const T = TILE;
registerLandmark('bahiaAsuncion', { ...PY_SIZE.bahia, paint: (ctx, X, Y) => bahia(ctx, X, Y, PY_SIZE.bahia.w * T, PY_SIZE.bahia.h * T) });
registerLandmark('palacioLopez', { ...PY_SIZE.palacio, paint: (ctx, X, Y) => palacio(ctx, X, Y, PY_SIZE.palacio.w * T, PY_SIZE.palacio.h * T) });
registerLandmark('panteonHeroes', { ...PY_SIZE.panteon, paint: (ctx, X, Y) => panteon(ctx, X, Y, PY_SIZE.panteon.w * T, PY_SIZE.panteon.h * T) });
