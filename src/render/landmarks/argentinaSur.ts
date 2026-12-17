import { TILE } from '../../world/types';
import { SUR_LANDMARKS as S } from '../../world/countries/argentinaSur';
import { registerLandmark } from './registry';
import {
  alpha, clouds, cobbles, ellipse, hash, line, person, pineTree, px, range, rect, ridge, sign, sky, text, water, type Ctx, type Paint,
} from './conoSurPaint';

/**
 * Argentina's south: Nahuel Huapi and the Centro Cívico (Bariloche), the
 * Casino, the Hotel Provincial and the stone lobos marinos (Mar del Plata),
 * the Martial range, the Fin del Mundo sign and Les Éclaireurs lighthouse
 * (Ushuaia), and the green road signs on the links between cities.
 */

const T = TILE;

// --- Bariloche ---------------------------------------------------------------------

function nahuelHuapi(ctx: Ctx, X: number, Y: number): void {
  const W = S.nahuelHuapi.w * T;
  const shore = Y + 5 * T;
  const H = S.nahuelHuapi.h * T;
  sky(ctx, X, Y, W, 5 * T, ['celeste', 'celeste', 'lakeLt', 'bone']);
  clouds(ctx, X, Y, W, 20, 41, 5);
  // Far cordillera, then Cerro Catedral's spires and Cerro López, forested feet.
  range(ctx, X, shore - 8, W, { seed: 3, spacing: 90, minH: 30, maxH: 58, snow: 0.6, rock: 'stone', rockSh: 'slate', snowSh: 'snowSh' });
  const catX = X + Math.round(W * 0.28);
  for (let i = -6; i <= 6; i++) {
    const h = 54 - Math.abs(i) * 5 + Math.round(hash(i, 4) * 8);
    const x = catX + i * 7;
    for (let y = 0; y < h; y++) {
      const w = Math.max(1, Math.round((y / h) * 5) + 1);
      rect(ctx, x - w, shore - 10 - h + y, w * 2, 1, y < h * 0.55 ? (i < 0 ? 'paper' : 'snowSh') : i < 0 ? 'fog' : 'stone');
    }
  }
  const lopX = X + Math.round(W * 0.72);
  ridge(ctx, lopX - 110, 220, shore, (x) => shore - 62 + Math.abs(x - lopX) * 0.55, (x, y) =>
    y < shore - 46 + Math.abs(x - lopX) * 0.2 ? (x < lopX ? 'paper' : 'snowSh') : x < lopX ? 'fog' : 'stone',
  );
  const forest = (x: number) => shore - 12 - 5 * Math.sin(x / 37) - 3 * Math.sin(x / 11);
  ridge(ctx, X, W, shore, forest, (x, y) => (hash(x >> 1, y >> 1) < 0.15 ? 'pineDk' : y < forest(x) + 3 ? 'pine' : 'pineDk'));
  for (let x = X + 4; x < X + W; x += 5 + Math.floor(hash(x, 1) * 6)) pineTree(ctx, x, Math.round(forest(x)) + 4, 6 + Math.floor(hash(x, 2) * 5), hash(x, 3) < 0.5);
  // The lake: deep blue, the mountains' reflection, wind ripples.
  water(ctx, X, shore, W, H - 5 * T, 'lakeDk', 'lake', 'lakeLt', 9);
  alpha(ctx, 0.35, () => {
    for (let x = X; x < X + W; x += 1) {
      const d = Math.round(shore - forest(x));
      rect(ctx, x, shore, 1, d + 4, 'pineDk');
    }
  });
  rect(ctx, X, shore, W, 1, 'lakeLt');
  // Isla Huemul and a far sail.
  ellipse(ctx, X + W * 0.6, shore + 42, 46, 9, (x, y) => (hash(x >> 1, y) < 0.2 ? 'pineDk' : 'pine'));
  for (let x = X + W * 0.6 - 36; x < X + W * 0.6 + 36; x += 7) pineTree(ctx, Math.round(x), shore + 40, 6, false);
  for (const [sx, sy] of [[0.12, 30], [0.86, 60]] as const) {
    const x = X + W * sx;
    rect(ctx, x, shore + sy, 14, 3, 'paper');
    for (let j = 0; j < 12; j++) rect(ctx, x + 6, shore + sy - 12 + j, Math.round(j / 2), 1, 'paper');
    rect(ctx, x + 5, shore + sy - 13, 1, 13, 'night');
  }
  // Pebble shore.
  for (let x = X; x < X + W; x += 2) px(ctx, x, Y + H - 2 - (x % 4 === 0 ? 1 : 0), hash(x, 5) < 0.5 ? 'fog' : 'stone');
  rect(ctx, X, Y + H - 1, W, 1, 'stone');
}

/** Arched ground floor of grey-green stone, log storey above, steep slate roof. */
function civicoWing(ctx: Ctx, x: number, w: number, ground: number, floors: number, roofH: number, seed: number): void {
  const fh = floors * 22;
  const top = ground - fh;
  // Stone masonry.
  rect(ctx, x, ground - 26, w, 26, 'stone');
  for (let y = ground - 26; y < ground; y += 4)
    for (let i = x + ((y >> 2) % 2) * 3; i < x + w; i += 7) {
      rect(ctx, i, y, 6, 3, hash(i, y + seed) < 0.33 ? 'fog' : hash(i, y) < 0.6 ? 'stone' : 'tealDk');
      px(ctx, i + 6, y, 'slate');
    }
  for (let i = x + 4; i + 12 < x + w; i += 16) {
    rect(ctx, i, ground - 20, 12, 20, 'night');
    ellipse(ctx, i + 6, ground - 20, 6, 4, 'night');
    rect(ctx, i + 1, ground - 2, 10, 2, 'slate');
  }
  // Log upper floors.
  rect(ctx, x, top, w, fh - 26, 'brown');
  for (let y = top + 2; y < ground - 26; y += 3) rect(ctx, x, y, w, 1, 'brownDk');
  for (let i = x + 6; i + 8 < x + w; i += 14) {
    rect(ctx, i - 1, top + 5, 10, 11, 'paper');
    rect(ctx, i, top + 6, 8, 9, hash(i, seed) < 0.3 ? 'yellow' : 'navy');
    rect(ctx, i + 3, top + 6, 1, 9, 'paper');
    rect(ctx, i - 2, top + 16, 12, 2, 'brownDk');
  }
  rect(ctx, x, ground - 27, w, 2, 'bone');
  // Steep slate roof with dormers.
  for (let j = 0; j < roofH; j++) {
    const inset = Math.round(j * 0.25);
    rect(ctx, x - 3 + inset, top - j, w + 6 - 2 * inset, 1, j % 3 === 0 ? 'pineDk' : j < roofH / 2 ? 'tealDk' : 'slate');
  }
  for (let i = x + 10; i + 10 < x + w; i += 26) {
    rect(ctx, i, top - roofH + 8, 10, 9, 'brown');
    rect(ctx, i + 2, top - roofH + 11, 6, 6, 'navy');
    for (let j = 0; j < 5; j++) rect(ctx, i - 1 + j, top - roofH + 8 - j, 12 - 2 * j, 1, 'slate');
  }
  // Snow on the ridge.
  rect(ctx, x + Math.round(roofH * 0.25) - 3, top - roofH, w + 6 - 2 * Math.round(roofH * 0.25), 2, 'paper');
}

function centroCivico(ctx: Ctx, X: number, Y: number): void {
  const W = S.centroCivico.w * T;
  const G = Y + S.centroCivico.h * T;
  // Courtyard behind (the plaza opens to the lake behind the buildings).
  rect(ctx, X, Y, W, G - Y, 'tile');
  // Left wing, right wing, the Museo in the middle with its big gable.
  civicoWing(ctx, X, 108, G, 3, 26, 1);
  civicoWing(ctx, X + W - 112, 112, G, 3, 26, 2);
  civicoWing(ctx, X + 108, W - 220, G - 4, 4, 30, 3);
  // The clock tower.
  const tx = X + 76;
  const tw = 30;
  const tTop = Y - 44;
  rect(ctx, tx, tTop, tw, G - tTop, 'stone');
  for (let y = tTop; y < G; y += 4)
    for (let i = tx + ((y >> 2) % 2) * 3; i < tx + tw; i += 7) rect(ctx, i, y, 6, 3, hash(i, y) < 0.35 ? 'fog' : hash(i, y) < 0.7 ? 'stone' : 'tealDk');
  rect(ctx, tx + tw - 6, tTop, 6, G - tTop, 'slate');
  rect(ctx, tx + 8, G - 26, 14, 26, 'night');
  ellipse(ctx, tx + 15, G - 26, 7, 5, 'night');
  // Clock face.
  ellipse(ctx, tx + 15, tTop + 22, 10, 10, 'paper');
  ellipse(ctx, tx + 15, tTop + 22, 8, 8, 'bone');
  rect(ctx, tx + 15, tTop + 15, 1, 8, 'ink');
  rect(ctx, tx + 15, tTop + 22, 5, 1, 'ink');
  rect(ctx, tx - 2, tTop + 34, tw + 4, 3, 'bone');
  for (let i = tx + 3; i < tx + tw - 2; i += 6) rect(ctx, i, tTop + 40, 3, 10, 'night');
  // Lookout and pyramid roof with snow.
  rect(ctx, tx - 3, tTop - 2, tw + 6, 3, 'brownDk');
  for (let i = tx - 2; i < tx + tw + 2; i += 5) rect(ctx, i, tTop - 12, 2, 10, 'brown');
  rect(ctx, tx - 3, tTop - 13, tw + 6, 2, 'brownDk');
  for (let j = 0; j < 30; j++) {
    const w = Math.round(((30 - j) / 30) * (tw + 10));
    rect(ctx, tx + tw / 2 - w / 2, tTop - 14 - j, w, 1, j % 3 ? 'tealDk' : 'pineDk');
    if (j > 18 || j % 5 === 0) rect(ctx, tx + tw / 2 - w / 2, tTop - 14 - j, Math.max(1, w / 2), 1, 'paper');
  }
  rect(ctx, tx + tw / 2, tTop - 52, 1, 8, 'night');
  // Flags on the Museo.
  for (const fx of [X + 150, X + 190]) {
    rect(ctx, fx, Y - 34, 1, 28, 'night');
    rect(ctx, fx + 1, Y - 34, 12, 3, 'celeste');
    rect(ctx, fx + 1, Y - 31, 12, 2, 'paper');
    px(ctx, fx + 6, Y - 31, 'yellow');
    rect(ctx, fx + 1, Y - 29, 12, 3, 'celeste');
  }
  sign(ctx, 'CENTRO CÍVICO', X + W / 2 + 10, G - 44, 'paper', 'tealDk', 'night');
}

// --- Mar del Plata ------------------------------------------------------------------

/** One of the twin Bustillo buildings: brick and stone, mansard roof, corner towers. */
function bustillo(ctx: Ctx, x: number, w: number, Y: number, G: number, label: string, mirror: boolean): void {
  const roofB = Y + 44;
  // Roof seen from above: slate with dormers and chimneys.
  rect(ctx, x, Y + 6, w, roofB - Y - 6, 'slate');
  for (let y = Y + 9; y < roofB; y += 5) rect(ctx, x, y, w, 1, 'night');
  for (let i = x + 12; i + 12 < x + w; i += 22) {
    rect(ctx, i, roofB - 14, 12, 12, 'bone');
    rect(ctx, i + 3, roofB - 11, 6, 8, 'navy');
    rect(ctx, i - 1, roofB - 16, 14, 3, 'slate');
  }
  for (const cx of [x + 30, x + w - 40]) {
    rect(ctx, cx, Y, 8, 14, 'brick');
    rect(ctx, cx - 1, Y, 10, 2, 'stone');
  }
  // Corner tower (towards the middle walk).
  const tx = mirror ? x : x + w - 42;
  rect(ctx, tx, Y - 14, 42, roofB - Y + 14, 'slate');
  for (let j = 0; j < 18; j++) rect(ctx, tx + 2 + j, Y - 14 - j, 38 - 2 * j, 1, j % 3 ? 'slate' : 'night');
  rect(ctx, tx + 20, Y - 40, 2, 10, 'night');
  // Facade: red brick, stone frames and cornices.
  const fy = roofB;
  rect(ctx, x, fy, w, G - fy, 'brick');
  for (let y = fy + 3; y < G; y += 4) for (let i = x + ((y >> 2) % 2) * 4; i < x + w; i += 8) px(ctx, i, y, 'brickDk');
  rect(ctx, x, fy, w, 4, 'bone');
  rect(ctx, x, fy + 4, w, 1, 'stone');
  const floors = Math.floor((G - fy - 26) / 18);
  for (let f = 0; f < floors; f++) {
    const y = fy + 8 + f * 18;
    for (let i = x + 6; i + 10 < x + w; i += 15) {
      rect(ctx, i - 1, y - 1, 12, 14, 'bone');
      rect(ctx, i, y, 10, 12, f === 1 && hash(i, 3) < 0.3 ? 'yellow' : 'navy');
      rect(ctx, i + 5, y, 1, 12, 'bone');
      rect(ctx, i - 2, y + 13, 14, 2, 'fog');
    }
    rect(ctx, x, y + 16, w, 1, 'brickDk');
  }
  // Stone arcade on the ground floor.
  rect(ctx, x, G - 26, w, 26, 'fog');
  rect(ctx, x, G - 26, w, 2, 'bone');
  for (let i = x + 5; i + 14 < x + w; i += 20) {
    rect(ctx, i, G - 18, 14, 18, 'night');
    ellipse(ctx, i + 7, G - 18, 7, 5, 'night');
    rect(ctx, i + 16, G - 24, 3, 24, 'stone');
  }
  // Pilasters.
  for (const px0 of [x, x + w - 5]) rect(ctx, px0, fy, 5, G - fy, 'bone');
  sign(ctx, label, x + w / 2, fy - 6, 'navy', 'paper', 'navy');
}

function casinoMdp(ctx: Ctx, X: number, Y: number): void {
  const W = S.casinoMdp.w * T;
  const G = Y + S.casinoMdp.h * T;
  const bw = 15 * T;
  // The walk between them: the stairs down to the Rambla, the Plaza Colón palms behind.
  cobbles(ctx, X + bw, Y + 20, W - 2 * bw, G - Y - 20, 'tile', 'tileLn', 'bone');
  for (let y = G - 40; y < G; y += 5) rect(ctx, X + bw, y, W - 2 * bw, 1, 'tileLn');
  for (const fx of [X + bw + 30, X + W - bw - 30]) {
    rect(ctx, fx - 1, Y - 10, 3, 60, 'brown');
    for (const [dx, dy] of [[-12, 2], [12, 2], [-9, -4], [9, -4], [0, -6], [-14, 8], [14, 8]] as const) line(ctx, fx, Y - 10, fx + dx, Y - 10 + dy, 'grassDk', 2);
  }
  // Flag in the middle.
  const cx = X + W / 2;
  rect(ctx, cx, Y - 20, 1, 60, 'night');
  rect(ctx, cx + 1, Y - 20, 16, 4, 'celeste');
  rect(ctx, cx + 1, Y - 16, 16, 3, 'paper');
  px(ctx, cx + 8, Y - 15, 'yellow');
  rect(ctx, cx + 1, Y - 13, 16, 4, 'celeste');
  bustillo(ctx, X, bw, Y, G, 'CASINO', false);
  bustillo(ctx, X + W - bw, bw, Y, G, 'HOTEL PROVINCIAL', true);
}

/** A stone sea lion on its plinth, looking out to sea; facing left or right. */
function loboMarino(ctx: Ctx, X: number, Y: number, flip: boolean): void {
  const W = S.loboMarino.w * T;
  const G = Y + 2 * T;
  const fx = (x: number) => (flip ? X + W - (x - X) : x);
  const r = (x: number, y: number, w: number, h: number, c: Paint) => rect(ctx, flip ? X + W - (x - X) - w : x, y, w, h, c);
  // Plinth: rough stone blocks.
  r(X + 6, G - 30, W - 12, 30, 'stone');
  for (let y = G - 30; y < G; y += 6) for (let i = X + 6 + ((y / 6) % 2) * 6; i < X + W - 8; i += 12) r(i, y, 11, 5, hash(i, y) < 0.5 ? 'fog' : 'stone');
  r(X + 2, G - 4, W - 4, 4, 'slate');
  r(X + 4, G - 32, W - 8, 3, 'bone');
  // The sea lion: body low behind, chest high, head up with whiskers.
  const base = G - 32;
  const lit: Paint = 'bone';
  const sh: Paint = 'fog';
  const dk: Paint = 'stone';
  ellipse(ctx, fx(X + 30), base - 10, 26, 11, (x) => ((flip ? -1 : 1) * (x - fx(X + 30)) < -6 ? lit : sh));
  ellipse(ctx, fx(X + 52), base - 26, 13, 24, (x, y) => ((flip ? -1 : 1) * (x - fx(X + 52)) > 4 ? dk : y < base - 34 ? lit : sh));
  ellipse(ctx, fx(X + 56), base - 50, 9, 8, (x) => ((flip ? -1 : 1) * (x - fx(X + 56)) > 3 ? dk : lit));
  r(X + 62, base - 52, 9, 6, lit);
  r(X + 70, base - 51, 2, 3, 'slate');
  r(X + 58, base - 54, 2, 2, 'night');
  // Flipper, tail.
  r(X + 52, base - 10, 14, 6, dk);
  r(X + 6, base - 6, 12, 5, sh);
  r(X + 2, base - 3, 8, 3, dk);
  r(X + 8, base - 1, W - 20, 1, 'slate');
}

function playaMdp(ctx: Ctx, X: number, Y: number): void {
  const W = S.playaMdp.w * T;
  // Balneario: a row of striped carpas, then umbrellas and towels down to the water.
  const stripes: [Paint, Paint][] = [['blue', 'paper'], ['red', 'paper'], ['orange', 'yellow'], ['grassDk', 'paper'], ['celeste', 'paper']];
  for (let x = X + 4, k = 0; x < X + W - 24; x += 26, k++) {
    const [a, b] = stripes[Math.floor(k / 4) % stripes.length]!;
    rect(ctx, x, Y + 3, 22, 13, 'night');
    for (let i = 0; i < 22; i += 4) rect(ctx, x + i, Y + 2, 2, 12, a), rect(ctx, x + i + 2, Y + 2, 2, 12, b);
    rect(ctx, x - 1, Y + 1, 24, 3, a);
    rect(ctx, x + 8, Y + 8, 6, 8, 'brownDk');
    rect(ctx, x, Y + 16, 22, 1, 'creamDk');
  }
  for (let k = 0; k < 26; k++) {
    const x = X + 10 + Math.floor(hash(k, 61) * (W - 30));
    const y = Y + 30 + Math.floor(hash(k, 62) * 20);
    const c = (['red', 'yellow', 'celeste', 'orange', 'lilac', 'grass'] as const)[k % 6]!;
    rect(ctx, x + 6, y + 3, 1, 10, 'night');
    ellipse(ctx, x + 6, y + 3, 9, 4, (xx) => ((xx >> 2) % 2 ? c : 'paper'));
    rect(ctx, x - 4, y + 11, 9, 4, (['rose', 'yellow', 'celeste', 'paper'] as const)[k % 4]!);
    if (hash(k, 63) < 0.6) person(ctx, x + 10, y + 14, k);
  }
}

function atlanticoMdp(ctx: Ctx, X: number, Y: number): void {
  const W = S.atlanticoMdp.w * T;
  const H = S.atlanticoMdp.h * T;
  water(ctx, X, Y, W, H, 'seaDk', 'sea', 'celeste', 21);
  for (let i = 0; i < W; i++) {
    const gx = X + i;
    const h = 3 + Math.round(1.5 * Math.sin(gx / 6) + Math.sin(gx / 17));
    rect(ctx, gx, Y, 1, h, 'paper');
    px(ctx, gx, Y + h + 4 + Math.round(Math.sin(gx / 9)), (gx >> 2) % 2 ? 'celeste' : 'paper');
    if ((gx >> 3) % 5 === 0) px(ctx, gx, Y + 26 + Math.round(2 * Math.sin(gx / 11)), 'paper');
  }
  // The Escollera Norte's rocks at the right, where the sea lions bask.
  for (let k = 0; k < 14; k++) {
    const x = X + W - 70 + Math.floor(hash(k, 3) * 66);
    const y = Y + 14 + Math.floor(hash(k, 4) * 40);
    ellipse(ctx, x, y, 8, 5, (xx, yy) => (yy < y - 1 ? 'fog' : xx < x ? 'stone' : 'slate'));
  }
  for (let k = 0; k < 10; k++) {
    const x = X + 30 + Math.floor(hash(k, 13) * 30);
    ellipse(ctx, x, Y + 24 + Math.floor(hash(k, 14) * 40), 8, 5, (xx, yy) => (yy < Y + 20 ? 'fog' : 'stone'));
  }
}

// --- Ushuaia -----------------------------------------------------------------------

function martial(ctx: Ctx, X: number, Y: number, notch: number | null): void {
  const W = S.martial.w * T;
  const H = S.martial.h * T;
  sky(ctx, X, Y, W, H, ['blue', 'celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y, W, 24, notch ?? 7, 4);
  range(ctx, X, Y + H - 14, W, { seed: notch ?? 11, spacing: 64, minH: 50, maxH: 88, snow: 0.7, rock: 'stone', rockSh: 'rockDk', snowSh: 'snowSh' });
  // The glacier tongue.
  const gx = X + Math.round(W * 0.4);
  ridge(ctx, gx - 40, 80, Y + H - 22, (x) => Y + H - 60 + Math.abs(x - gx) * 0.7, (x, y) => (hash(x, y) < 0.08 ? 'lakeLt' : 'ice'));
  // Lenga forest: dark green with rusty patches.
  const forest = (x: number) => Y + H - 26 - 6 * Math.sin(x / 29) - 3 * Math.sin(x / 9);
  ridge(ctx, X, W, Y + H, forest, (x, y) => {
    const h = hash(x >> 2, y >> 2);
    return h < 0.12 ? 'terra' : h < 0.2 ? 'ochre' : h < 0.35 ? 'pineDk' : y > Y + H - 6 ? 'pineDk' : 'pine';
  });
  for (let x = X + 3; x < X + W; x += 6 + Math.floor(hash(x, 7) * 6)) pineTree(ctx, x, Math.round(forest(x)) + 6, 7 + Math.floor(hash(x, 8) * 6), true);
  // Snowy ground along the bottom.
  for (let x = X; x < X + W; x++) rect(ctx, x, Y + H - 3 - Math.round(hash(x >> 2, 1) * 2), 1, 5, hash(x, 2) < 0.3 ? 'snowSh' : 'paper');
  if (notch !== null) {
    // The road down from the north, through the notch.
    const rx = X + notch * T;
    rect(ctx, rx - 4, Y, 3 * T + 8, H, 'paper');
    rect(ctx, rx, Y, 3 * T, H, 'asphalt');
    for (let y = Y + 2; y < Y + H; y += 10) rect(ctx, rx + 23, y, 2, 5, 'paper');
    rect(ctx, rx - 2, Y, 2, H, 'snowSh');
    rect(ctx, rx + 3 * T, Y, 2, H, 'snowSh');
  }
}

function finDelMundo(ctx: Ctx, X: number, Y: number): void {
  const W = S.finDelMundo.w * T;
  const G = Y + S.finDelMundo.h * T;
  // Posts and a big wooden board.
  for (const x of [X + 14, X + W - 20]) {
    rect(ctx, x, G - 70, 6, 70, 'brownDk');
    rect(ctx, x + 1, G - 70, 2, 70, 'brown');
  }
  const by = G - 76;
  rect(ctx, X + 2, by, W - 4, 46, 'brownDk');
  rect(ctx, X + 4, by + 2, W - 8, 42, 'brown');
  for (let y = by + 6; y < by + 44; y += 7) rect(ctx, X + 4, y, W - 8, 1, 'brownDk');
  rect(ctx, X, by - 3, W, 4, 'paper');
  text(ctx, 'USHUAIA', X + W / 2, by + 8, 'paper');
  text(ctx, 'FIN DEL MUNDO', X + W / 2, by + 20, 'yellow');
  text(ctx, 'TIERRA DEL FUEGO', X + W / 2, by + 32, 'bone');
  rect(ctx, X + 6, G - 6, W - 12, 6, 'stone');
  rect(ctx, X + 6, G - 6, W - 12, 1, 'fog');
}

function shoreFoam(ctx: Ctx, X: number, Y: number, W: number): void {
  for (let i = 0; i < W; i++) {
    const gx = X + i;
    rect(ctx, gx, Y, 1, 2 + Math.round(Math.sin(gx / 5) + 0.6 * Math.sin(gx / 13)), 'paper');
  }
}

function beagleUsh(ctx: Ctx, X: number, Y: number): void {
  const W = S.beagleUsh.w * T;
  const H = S.beagleUsh.h * T;
  water(ctx, X, Y, W, H, 'seaDk', 'tealDk', 'lakeLt', 31);
  shoreFoam(ctx, X, Y, W);
}

function lighthouse(ctx: Ctx, cx: number, base: number): void {
  const h = 100;
  for (let j = 0; j < h; j++) {
    const w = Math.round(17 - (j / h) * 5);
    const y = base - j;
    const band: Paint = j > h * 0.36 && j < h * 0.68 ? 'red' : 'paper';
    const sh: Paint = band === 'red' ? 'brickDk' : 'fog';
    rect(ctx, cx - w, y, w * 2, 1, band);
    rect(ctx, cx + Math.round(w * 0.35), y, Math.round(w * 0.65), 1, sh);
    px(ctx, cx - w, y, band === 'red' ? 'brick' : 'bone');
  }
  // Door, windows.
  rect(ctx, cx - 3, base - 12, 6, 12, 'night');
  rect(ctx, cx - 1, base - 50, 3, 5, 'night');
  rect(ctx, cx - 1, base - 80, 3, 5, 'night');

  // Gallery, lantern room, cap.
  const t = base - h;
  rect(ctx, cx - 16, t - 2, 32, 4, 'night');
  for (let i = cx - 15; i < cx + 15; i += 3) rect(ctx, i, t - 8, 1, 6, 'night');
  rect(ctx, cx - 16, t - 9, 32, 1, 'night');
  rect(ctx, cx - 9, t - 20, 18, 18, 'night');
  rect(ctx, cx - 7, t - 18, 14, 14, 'yellow');
  rect(ctx, cx - 1, t - 18, 2, 14, 'paper');
  for (let j = 0; j < 8; j++) rect(ctx, cx - 10 + j, t - 21 - j, 20 - 2 * j, 1, 'night');
  rect(ctx, cx, t - 33, 1, 5, 'night');
  // Beam.
  alpha(ctx, 0.25, () => {
    for (let i = 0; i < 60; i++) rect(ctx, cx + 8 + i, t - 11 - Math.round(i * 0.15), 1, 4 + Math.round(i * 0.3), 'yellow');
  });
}

function rock(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, guano = true): void {
  ellipse(ctx, cx, cy, rx, ry, (x, y) => {
    const h = hash(x >> 1, y >> 1);
    if (guano && y < cy - ry * 0.4 && h < 0.35) return 'bone';
    return y < cy - ry * 0.2 ? (x < cx ? 'stone' : 'slate') : h < 0.3 ? 'rockDk' : 'slate';
  });
  for (let x = cx - rx; x < cx + rx; x += 2) px(ctx, x, cy + ry - 1 + (x % 4 ? 0 : 1), 'paper');
}

function beagleCanal(ctx: Ctx, X: number, Y: number): void {
  const W = S.beagleCanal.w * T;
  const H = S.beagleCanal.h * T;
  water(ctx, X, Y, W, H, 'seaDk', 'tealDk', 'lakeLt', 47);
  // Seawall along the costanera.
  rect(ctx, X, Y, W, 4, 'stone');
  rect(ctx, X, Y + 4, W, 1, 'slate');
  // The pier (walkable planks) and its bollards.
  const px0 = X + 12 * T;
  rect(ctx, px0, Y, 3 * T, 6 * T, 'brown');
  for (let y = Y; y < Y + 6 * T; y += 3) rect(ctx, px0, y, 3 * T, 1, 'brownDk');
  rect(ctx, px0 - 2, Y, 2, 6 * T + 4, 'brownDk');
  rect(ctx, px0 + 3 * T, Y, 2, 6 * T + 4, 'brownDk');
  for (let y = Y + 8; y < Y + 6 * T; y += 18) rect(ctx, px0 + 2, y, 4, 4, 'night'), rect(ctx, px0 + 3 * T - 6, y, 4, 4, 'night');
  // A cruise ship moored east of the pier.
  const sx = X + 22 * T;
  const sy = Y + 4;
  rect(ctx, sx, sy + 30, 200, 26, 'navy');
  rect(ctx, sx, sy + 30, 200, 3, 'red');
  for (let i = 0; i < 8; i++) rect(ctx, sx + 4 + i * 6, sy + 56 + i % 2, 200 - 8 - i * 12, 1, 'seaDk');
  rect(ctx, sx + 16, sy + 8, 160, 22, 'paper');
  rect(ctx, sx + 30, sy - 4, 120, 12, 'paper');
  for (let i = sx + 20; i < sx + 172; i += 6) rect(ctx, i, sy + 14, 3, 3, 'navy'), rect(ctx, i, sy + 22, 3, 3, 'navy');
  for (let i = sx + 34; i < sx + 146; i += 6) rect(ctx, i, sy, 3, 3, 'navy');
  rect(ctx, sx + 120, sy - 22, 16, 18, 'red');
  rect(ctx, sx + 120, sy - 22, 16, 4, 'night');
  rect(ctx, sx + 16, sy + 28, 160, 2, 'fog');
  // Les Éclaireurs: the rock and sea lion rocks around (the lighthouse itself is an upright: 'eclaireurs').
  const lx = X + 53 * T + 8;
  const lb = Y + 8 * T + 6;
  rock(ctx, lx, lb + 6, 60, 18);
  rock(ctx, lx - 70, lb + 22, 22, 9);
  rock(ctx, lx + 76, lb + 18, 26, 10);
  // Isla Martillo: a low island with tussock grass, penguins' burrows.
  const ix = X + 66 * T;
  const iy = Y + 4 * T + 6;
  ellipse(ctx, ix + 8, iy + 4, 74, 22, (x, y) => (y > iy + 16 ? 'stone' : hash(x >> 1, y >> 1) < 0.25 ? 'grassDk' : y < iy - 8 ? 'grass' : 'sand'));
  for (let k = 0; k < 14; k++) {
    const x = ix - 50 + Math.floor(hash(k, 81) * 110);
    const y = iy - 10 + Math.floor(hash(k, 82) * 20);
    if (hash(k, 83) < 0.5) rect(ctx, x, y, 4, 2, 'brownDk');
    else for (let j = 0; j < 4; j++) px(ctx, x + j, y - (j % 2), 'grassDk');
  }
  for (let x = ix - 64; x < ix + 80; x += 2) px(ctx, x, iy + 24, 'paper');
}

// --- Road signs on the links between cities -----------------------------------------

function cartel(ctx: Ctx, X: number, Y: number, lines: string[]): void {
  const w = Math.max(...lines.map((l) => l.length)) * 4 + 12;
  const h = lines.length * 9 + 5;
  const cx = X + T;
  const G = Y + T;
  rect(ctx, cx - w / 2 + 4, G - h - 18, 2, h + 18, 'fog');
  rect(ctx, cx + w / 2 - 6, G - h - 18, 2, h + 18, 'fog');
  rect(ctx, cx - w / 2, G - h - 20, w, h, 'paper');
  rect(ctx, cx - w / 2 + 1, G - h - 19, w - 2, h - 2, 'grassDk');
  lines.forEach((l, i) => text(ctx, l, cx, G - h - 17 + i * 9, 'paper'));
  // The concrete mojón at its foot.
  rect(ctx, cx - 4, G - 10, 8, 10, 'paper');
  rect(ctx, cx - 4, G - 10, 8, 3, 'red');
}

const CARTELES: Record<string, string[]> = {
  cartelBariMdp: ['MAR DEL PLATA', '1.580 KM'],
  cartelBariUsh: ['RUTA 40 · 3', 'USHUAIA 2.210 KM'],
  cartelMdpBari: ['BARILOCHE', '1.580 KM'],
  cartelMdpRos: ['ROSARIO', '720 KM'],
  cartelUshBari: ['BARILOCHE', '2.210 KM'],
  cartelUshPuerto: ['PUERTO', 'CANAL BEAGLE'],
  cartelPuertoUsh: ['CENTRO', 'USHUAIA'],
};

registerLandmark('nahuelHuapi', { ...S.nahuelHuapi, paint: (ctx, X, Y) => nahuelHuapi(ctx, X, Y) });
registerLandmark('centroCivico', { ...S.centroCivico, paint: (ctx, X, Y) => centroCivico(ctx, X, Y) });
registerLandmark('casinoMdp', { ...S.casinoMdp, paint: (ctx, X, Y) => casinoMdp(ctx, X, Y) });
registerLandmark('loboMarinoL', { ...S.loboMarino, paint: (ctx, X, Y) => loboMarino(ctx, X, Y, true) });
registerLandmark('loboMarinoR', { ...S.loboMarino, paint: (ctx, X, Y) => loboMarino(ctx, X, Y, false) });
registerLandmark('playaMdp', { ...S.playaMdp, paint: (ctx, X, Y) => playaMdp(ctx, X, Y) });
registerLandmark('atlanticoMdp', { ...S.atlanticoMdp, paint: (ctx, X, Y) => atlanticoMdp(ctx, X, Y) });
registerLandmark('martial', { ...S.martial, paint: (ctx, X, Y) => martial(ctx, X, Y, 46) });
registerLandmark('martialE', { ...S.martial, paint: (ctx, X, Y) => martial(ctx, X, Y, null) });
registerLandmark('finDelMundo', { ...S.finDelMundo, paint: (ctx, X, Y) => finDelMundo(ctx, X, Y) });
registerLandmark('beagleUsh', { ...S.beagleUsh, paint: (ctx, X, Y) => beagleUsh(ctx, X, Y) });
registerLandmark('beagleCanal', { ...S.beagleCanal, paint: (ctx, X, Y) => beagleCanal(ctx, X, Y) });
// Les Éclaireurs' lighthouse, standing on its rock in beagleCanal (prop at the rock's tile: 53, 8 rows into the channel).
registerLandmark('eclaireurs', { w: 1, h: 1, paint: (ctx, X, Y) => lighthouse(ctx, X + 8, Y + 6) });
for (const [name, lines] of Object.entries(CARTELES)) registerLandmark(name, { ...S.cartel, paint: (ctx, X, Y) => cartel(ctx, X, Y, lines) });
