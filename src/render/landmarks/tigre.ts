/**
 * Tigre's art: the Estación Fluvial (the Mitre train waiting behind it), the
 * Museo de Arte Tigre (the old Tigre Club, Belle Époque on the river), the
 * Puerto de Frutos' shed, the river with its muelles, camalotes, reeds and
 * the red iron footbridge (one baked painting, 'tgRio'), the palafitos on the
 * island (building style 'tg-palafito') and the market stalls ('tg-puesto').
 * Footprints: world/barrios/tigre.ts.
 */
import { MIMBRE_KEY } from '../../art/sprites/tigre';
import { alpha, board, bricks, chapa, ellipse, hash, line, px, rect, shadow, type Ctx, type Shade } from '../../art/sprites/paintKit';
import { ARROYO, ESTACION, FRUTOS, MUELLES, MUSEO, PUENTE, RIO } from '../../world/barrios/tigre';
import { TILE, type BuildingDef } from '../../world/types';
import { registerAmbient } from '../barrioProps';
import { fillGroundTex } from '../wangGround';
import { registerBuildingStyle, registerLandmark } from './registry';

function arch(ctx: Ctx, x: number, y: number, w: number, h: number, c: Shade, frame?: Shade): void {
  if (frame) ellipse(ctx, x + w / 2, y + w / 2 - 1, w / 2 + 1, w / 2 + 1, frame, 'top'), rect(ctx, x - 1, y + w / 2 - 1, w + 2, h - w / 2 + 1, frame);
  ellipse(ctx, x + w / 2, y + w / 2, w / 2, w / 2, c, 'top');
  rect(ctx, x, y + w / 2, w, h - w / 2, c);
}

// --- Estación Fluvial ------------------------------------------------------------------

/** (X, Y): top-left of the 12 x 8 footprint (row 3); tracks and the train at the back, the hall in front. */
function estacion(ctx: Ctx, X: number, Y: number): void {
  const L = X + 16;
  const R = X + ESTACION.w * TILE - 16;
  const W = R - L;
  const cx = (L + R) / 2;
  const foot = Y + ESTACION.h * TILE;
  // Track bed and the train (white and celeste, the Mitre line).
  rect(ctx, L, Y, W, 26, 'stone');
  for (const ty of [Y + 6, Y + 17]) rect(ctx, L, ty, W, 1, 'slate'), rect(ctx, L, ty + 4, W, 1, 'slate');
  for (let x = L + 2; x < R; x += 5) rect(ctx, x, Y + 5, 2, 14, 'brownDk');
  const tx = L + 6;
  const tw = W - 40;
  rect(ctx, tx, Y + 2, tw, 14, 'paper');
  rect(ctx, tx, Y + 2, tw, 3, 'fog');
  rect(ctx, tx, Y + 11, tw, 2, 'blue');
  rect(ctx, tx, Y + 13, tw, 1, 'celeste');
  for (let x = tx + 4; x < tx + tw - 6; x += 9) rect(ctx, x, Y + 6, 6, 4, 'navy'), px(ctx, x + 1, Y + 6, 'celeste');
  rect(ctx, tx + tw - 2, Y + 3, 4, 12, 'yellow');
  rect(ctx, tx + tw + 1, Y + 6, 1, 4, 'paper');
  for (let x = tx + 30; x < tx + tw; x += 32) rect(ctx, x, Y + 2, 1, 14, 'stone');
  // Platform canopy: a long slate roof on iron posts.
  rect(ctx, L, Y + 22, W, 12, 'slate');
  for (let x = L; x < R; x += 4) rect(ctx, x, Y + 22, 1, 12, 'night');
  rect(ctx, L, Y + 33, W, 2, 'stone');
  // The hall: pitched clay roof, cream walls, brick quoins.
  const roofTop = Y + 36;
  const eave = Y + 62;
  for (let y = roofTop; y < eave; y++) {
    const t = (y - roofTop) / (eave - roofTop);
    const inset = Math.round((1 - t) * 10);
    rect(ctx, L + inset, y, W - inset * 2, 1, y % 3 === 0 ? 'brickDk' : 'teja');
  }
  rect(ctx, L - 2, eave - 2, W + 4, 3, 'brown');
  rect(ctx, L, eave, W, foot - eave, 'cream');
  rect(ctx, L, eave, W, 2, 'bone');
  for (const qx of [L, R - 5, cx - 22, cx + 17]) for (let y = eave + 2; y < foot - 4; y += 6) rect(ctx, qx, y, 5, 3, 'brick');
  // Arched windows, two storeys.
  for (const wy of [eave + 8, eave + 36]) {
    for (let x = L + 9; x < R - 12; x += 16) {
      if (Math.abs(x + 4 - cx) < 22) continue;
      arch(ctx, x, wy, 8, 16, 'navy', 'bone');
      rect(ctx, x + 1, wy + 5, 2, 9, 'blue');
      rect(ctx, x - 1, wy + 16, 10, 2, 'creamDk');
    }
  }
  // The entrance: a big arch, the clock tower above it.
  arch(ctx, cx - 14, eave + 20, 28, foot - eave - 20, 'brownDk', 'brick');
  rect(ctx, cx - 12, foot - 30, 24, 30, 'night');
  rect(ctx, cx - 10, foot - 28, 9, 28, 'brown');
  rect(ctx, cx + 1, foot - 28, 9, 28, 'brown');
  for (const x of [cx - 8, cx + 3]) rect(ctx, x, foot - 25, 5, 9, 'celeste');
  rect(ctx, cx - 18, foot - 3, 36, 3, 'fog');
  // Tower: brick, a clock, a little slate spire.
  const tl = cx - 11;
  const tt = Y + 4;
  bricks(ctx, tl, tt + 12, 22, eave + 14 - tt - 12, 'brick', 'brickDk');
  rect(ctx, tl - 1, tt + 12, 24, 2, 'bone');
  ellipse(ctx, cx, tt + 26, 7, 7, 'bone');
  ellipse(ctx, cx, tt + 26, 6, 6, 'paper');
  rect(ctx, cx, tt + 21, 1, 6, 'ink');
  rect(ctx, cx, tt + 26, 4, 1, 'ink');
  for (let i = 0; i < 12; i++) {
    const h = 1 + Math.round(i * 0.9);
    rect(ctx, cx - h, tt + i, h * 2, 1, i < 3 ? 'stone' : 'slate');
    px(ctx, cx + h - 1, tt + i, 'night');
  }
  rect(ctx, cx, tt - 6, 1, 6, 'night');
  // The sign over the door.
  board(ctx, 'ESTACIÓN TIGRE', cx, eave + 6, 'navy', 'paper');
  board(ctx, 'FLUVIAL', L + 24, foot - 16, 'celeste', 'navy');
}

// --- Museo de Arte Tigre ---------------------------------------------------------------

/** (X, Y): top-left of the 16 x 8 footprint (row 3); the palace stands on rows 5-10. */
function museo(ctx: Ctx, X: number, Y: number): void {
  const L = X + 16;
  const R = X + MUSEO.w * TILE - 16;
  const W = R - L;
  const cx = (L + R) / 2;
  const foot = Y + MUSEO.h * TILE;
  const mans = Y + 34;
  const cornice = Y + 60;
  shadow(ctx, cx + 4, foot - 2, W / 2 + 6, 5, 0.18);
  // Mansard roof, slate with dormers.
  rect(ctx, L + 4, mans, W - 8, cornice - mans, 'slate');
  for (let x = L + 6; x < R - 6; x += 5) rect(ctx, x, mans + 2, 1, cornice - mans - 2, 'night');
  rect(ctx, L + 4, mans, W - 8, 2, 'stone');
  for (let x = L + 50; x < R - 50; x += 18) {
    if (Math.abs(x + 4 - cx) < 30) continue;
    rect(ctx, x, cornice - 15, 9, 11, 'bone');
    arch(ctx, x + 2, cornice - 13, 5, 8, 'navy');
  }
  // White walls, two storeys of tall arched windows, a balustrade on top.
  rect(ctx, L, cornice, W, foot - cornice, 'paper');
  rect(ctx, L, cornice, W, 3, 'bone');
  rect(ctx, L, cornice - 4, W, 4, 'fog');
  for (let x = L + 1; x < R; x += 4) rect(ctx, x, cornice - 4, 2, 3, 'paper');
  const mid = cornice + 32;
  rect(ctx, L, mid, W, 2, 'fog');
  for (const wy of [cornice + 8, mid + 6]) {
    for (let x = L + 8; x < R - 10; x += 14) {
      if (Math.abs(x + 4 - cx) < 34) continue;
      arch(ctx, x, wy, 9, 20, 'navy', 'fog');
      rect(ctx, x + 1, wy + 6, 3, 12, 'blue');
      rect(ctx, x - 2, wy + 20, 13, 2, 'stone');
    }
  }
  // Corner towers: taller, with rounded mansard caps and a finial.
  for (const tx of [L - 4, R - 36]) {
    rect(ctx, tx, cornice - 6, 40, foot - cornice + 6, 'paper');
    rect(ctx, tx, cornice - 6, 40, 2, 'fog');
    rect(ctx, tx + 38, cornice - 6, 2, foot - cornice + 6, 'fog');
    ellipse(ctx, tx + 20, cornice - 6, 20, 26, (x) => (x < tx + 12 ? 'stone' : x > tx + 30 ? 'night' : 'slate'), 'top');
    for (let x = tx + 4; x < tx + 37; x += 5) rect(ctx, x, cornice - 22, 1, 15, 'night');
    rect(ctx, tx - 1, cornice - 7, 42, 2, 'bone');
    rect(ctx, tx + 16, cornice - 30, 8, 5, 'bone');
    arch(ctx, tx + 17, cornice - 30, 6, 5, 'navy');
    rect(ctx, tx + 19, cornice - 38, 2, 8, 'night');
    for (const wy of [cornice + 6, mid + 6]) arch(ctx, tx + 14, wy, 12, 22, 'navy', 'bone'), rect(ctx, tx + 16, wy + 7, 3, 13, 'blue');
  }
  // The central pavilion: columns, a balcony, a pediment with a clock, the flag.
  const pl = cx - 30;
  rect(ctx, pl, cornice - 12, 60, foot - cornice + 12, 'bone');
  for (let i = 0; i < 12; i++) rect(ctx, cx - 30 + i * 2.5, cornice - 12 - i, 60 - i * 5, 1, i < 2 ? 'fog' : 'paper');
  ellipse(ctx, cx, cornice - 14, 5, 5, 'navy');
  ellipse(ctx, cx, cornice - 14, 4, 4, 'paper');
  rect(ctx, cx, cornice - 17, 1, 3, 'ink');
  rect(ctx, cx, cornice - 34, 1, 10, 'night');
  rect(ctx, cx + 1, cornice - 34, 8, 2, 'celeste');
  rect(ctx, cx + 1, cornice - 32, 8, 2, 'paper');
  rect(ctx, cx + 1, cornice - 30, 8, 2, 'celeste');
  for (let x = pl + 4; x < pl + 58; x += 9) {
    rect(ctx, x, cornice + 2, 4, foot - cornice - 12, 'paper');
    rect(ctx, x + 3, cornice + 2, 1, foot - cornice - 12, 'fog');
  }
  for (let x = pl + 9; x < pl + 52; x += 9) arch(ctx, x, cornice + 10, 4, 18, 'night'), arch(ctx, x, mid + 6, 4, 18, 'night');
  rect(ctx, pl - 2, mid - 2, 64, 3, 'fog');
  for (let x = pl; x < pl + 60; x += 3) rect(ctx, x, mid - 6, 1, 4, 'fog');
  // Steps down to the river walk.
  for (let i = 0; i < 4; i++) rect(ctx, cx - 26 - i * 3, foot - 10 + i * 2.5, 52 + i * 6, 3, i % 2 ? 'fog' : 'bone');
  board(ctx, 'MUSEO DE ARTE TIGRE', cx, cornice + 1, 'paper', 'navy', 'stone');
}

// --- Puerto de Frutos -------------------------------------------------------------------

const GOODS: Shade[] = ['sand', 'brown', 'orange', 'red', 'yellow', 'leaf', 'cream'];

/** (X, Y): top-left of the 14 x 8 footprint (row 3); the shed is solid on rows 5-9, the market in front. */
function frutos(ctx: Ctx, X: number, Y: number): void {
  const L = X + 14;
  const R = X + FRUTOS.w * TILE - 14;
  const W = R - L;
  const cx = (L + R) / 2;
  const foot = Y + (FRUTOS.h - 1) * TILE;
  const eave = Y + 62;
  // Barrel roof: corrugated iron, rusty in places.
  ellipse(ctx, cx, eave, W / 2, 34, (x, y) => (x % 3 === 0 ? 'slate' : y < eave - 26 ? 'fog' : hash(x >> 3, y >> 3) < 0.18 ? 'brick' : 'stone'), 'top');
  rect(ctx, L, eave - 3, W, 4, 'brownDk');
  // Brick front with big arches open onto the goods.
  bricks(ctx, L, eave, W, foot - eave, 'brick', 'brickDk');
  rect(ctx, L, eave, W, 2, 'peach');
  for (let x = L + 8, i = 0; x < R - 22; x += 30, i++) {
    arch(ctx, x, eave + 14, 24, foot - eave - 14, 'night', 'cream');
    // Baskets, fruit crates, plants inside.
    for (let j = 0; j < 5; j++) {
      const c = GOODS[(i * 3 + j) % GOODS.length]!;
      const gx = x + 2 + j * 4;
      const gh = 5 + Math.floor(hash(gx, i) * 8);
      rect(ctx, gx, foot - gh, 4, gh, c);
      rect(ctx, gx, foot - gh, 4, 1, 'paper');
    }
    for (let k = 0; k < 3; k++) ellipse(ctx, x + 6 + k * 6, eave + 24, 2, 2, 'sand'), rect(ctx, x + 6 + k * 6, eave + 18, 1, 4, 'brown');
  }
  board(ctx, 'PUERTO DE FRUTOS', cx, eave + 2, 'yellow', 'brownDk');
  // Old cargo rails curving out of the shed (it was a fruit port, the boats came to its back).
  rect(ctx, L - 6, foot, W + 12, 3, 'stone');
}

// --- the river, the piers, the bridge -------------------------------------------------

function water(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  // The Luján and the Delta's arroyos carry the Paraná's silt: brown water (PixelLab texture when loaded).
  const tex = fillGroundTex(ctx, 'water-plata', x, y, w, h);
  if (!tex) rect(ctx, x, y, w, h, 'blue');
  rect(ctx, x, y, w, 3, tex ? 'brownDk' : 'navy');
  rect(ctx, x, y + 3, w, 2, tex ? 'brown' : 'slate');
  // Willows' reflections along the near bank, ripples, the sky.
  alpha(ctx, 0.25, () => {
    for (let i = x + 20; i < x + w; i += 71) ellipse(ctx, i, y + 9, 14, 4, 'leaf');
  });
  for (let k = 0; k < (tex ? 0 : (w * h) / 60); k++) {
    const rx = x + Math.floor(hash(k, x + y) * (w - 6));
    const ry = y + 7 + Math.floor(hash(x + y, k) * (h - 10));
    rect(ctx, rx, ry, 3 + Math.floor(hash(k, 3) * 5), 1, hash(k, 7) < 0.25 ? 'paper' : 'celeste');
  }
  // Camalotes: floating water hyacinths, the Delta's own.
  for (let k = 0; k < w / 120; k++) {
    const cx = x + 30 + Math.floor(hash(k, y) * (w - 60));
    const cy = y + 12 + Math.floor(hash(y, k) * Math.max(1, h - 22));
    ellipse(ctx, cx, cy, 6, 3, 'grassDk');
    ellipse(ctx, cx - 1, cy - 1, 4, 2, 'grass');
    px(ctx, cx + 1, cy - 2, 'lilac');
    px(ctx, cx - 2, cy - 1, 'lilacLt');
  }
}

/** Reeds and mud where the island meets the water (row y, the bank's top). */
function bank(ctx: Ctx, x: number, y: number, w: number): void {
  rect(ctx, x, y - 2, w, 3, 'brownDk');
  rect(ctx, x, y + 1, w, 1, 'brown');
  for (let i = x; i < x + w; i += 2) {
    const h = 3 + Math.floor(hash(i, y) * 6);
    if (hash(y, i) < 0.55) rect(ctx, i, y - h, 1, h, hash(i, 3) < 0.5 ? 'grassDk' : 'olive');
  }
}

function muelle(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  shadow(ctx, x + w / 2 + 2, y + h + 1, w / 2 + 2, 3, 0.3);
  rect(ctx, x, y, w, h, 'brown');
  for (let j = y + 3; j < y + h; j += 4) rect(ctx, x, j, w, 1, 'brownDk');
  rect(ctx, x, y, w, 1, 'sand');
  for (const [px0, py0] of [[x - 1, y], [x + w - 2, y], [x - 1, y + h - 3], [x + w - 2, y + h - 3]] as const) rect(ctx, px0, py0, 3, 5, 'brownDk');
  for (const [px0, py0] of [[x - 1, y], [x + w - 2, y]] as const) px(ctx, px0 + 1, py0, 'sand');
}

/** (X, Y): the riverside's top-left (area x 0, row 16). */
function rio(ctx: Ctx, X: number, Y: number): void {
  const W = 84 * TILE;
  const row = (r: number) => Y + (r - 16) * TILE;
  // The river and its quay on the town side.
  water(ctx, X, row(RIO.y0), W, (RIO.y1 - RIO.y0 + 1) * TILE);
  rect(ctx, X, row(RIO.y0) - 3, W, 3, 'fog');
  rect(ctx, X, row(RIO.y0) - 1, W, 1, 'stone');
  for (let x = X + 6; x < X + W; x += 32) rect(ctx, x, row(RIO.y0) - 7, 2, 5, 'navy'), rect(ctx, x - 1, row(RIO.y0) - 7, 4, 1, 'navy');
  rect(ctx, X, row(RIO.y0) - 6, W, 1, 'navy');
  bank(ctx, X, row(RIO.y1 + 1), W);
  // The arroyo behind the island.
  water(ctx, X, row(ARROYO.y0), W, (ARROYO.y1 - ARROYO.y0 + 1) * TILE);
  bank(ctx, X, row(ARROYO.y0), W);
  // The muelles, with their sign.
  for (const m of MUELLES) {
    for (const t of [m.a, m.b]) {
      const top = t === m.a ? row(t.y) - 4 : row(t.y);
      const bottom = t === m.a ? row(t.y + t.h) : row(t.y + t.h) + 3;
      muelle(ctx, X + t.x * TILE + 2, top, t.w * TILE - 4, bottom - top);
    }
    board(ctx, 'LANCHAS', X + (m.a.x + m.a.w / 2) * TILE, row(m.a.y) - 18, 'yellow', 'navy');
  }
  // The red iron footbridge: deck planks, a truss on each side, piers in the water.
  const bx = X + PUENTE.x * TILE;
  const bw = PUENTE.w * TILE;
  const by0 = row(RIO.y0) - 8;
  const by1 = row(RIO.y1 + 1) + 4;
  for (const py of [row(23), row(27)]) ellipse(ctx, bx + bw / 2, py + 6, bw / 2 + 4, 5, 'stone');
  rect(ctx, bx + 2, by0, bw - 4, by1 - by0, 'brown');
  for (let y = by0 + 2; y < by1; y += 3) rect(ctx, bx + 2, y, bw - 4, 1, 'brownDk');
  for (const sx of [bx, bx + bw - 5]) {
    rect(ctx, sx, by0 - 2, 5, by1 - by0 + 2, 'red');
    rect(ctx, sx + 1, by0 - 2, 1, by1 - by0 + 2, 'orange');
    for (let y = by0; y < by1 - 8; y += 10) {
      line(ctx, sx + 1, y, sx + 3, y + 10, 1, 'brickDk');
      rect(ctx, sx, y, 5, 1, 'brickDk');
    }
  }
  alpha(ctx, 0.3, () => rect(ctx, bx + bw, by0 + 6, 5, by1 - by0 - 6, 'ink'));
}

// --- buildings ---------------------------------------------------------------------------

const PALAFITO: Record<string, [Shade, Shade]> = {
  grass: ['grass', 'grassDk'],
  brick: ['brick', 'brickDk'],
  celeste: ['celeste', 'blue'],
  cream: ['cream', 'creamDk'],
  yellow: ['yellow', 'sand'],
  lilac: ['lilac', 'lilacDk'],
  brown: ['sand', 'brown'],
};

/**
 * A house on stilts: a pitched roof, the house's one storey of wooden boards
 * (on row `top`), and under it (row `bottom`) the stilts and the stairs up to
 * the door, which opens at the stairs' foot (where clients stand).
 */
function palafito(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const ry = roofY * TILE;
  const fy = top * TILE;
  const sy = bottom * TILE;
  const foot = (bottom + 1) * TILE;
  const [wall, dark] = PALAFITO[b.wall] ?? PALAFITO.cream!;
  // Stilts and the shade under the house.
  alpha(ctx, 0.35, () => rect(ctx, X + 2, sy, W - 4, TILE - 2, 'ink'));
  for (let x = X + 3; x < X + W - 2; x += 10) rect(ctx, x, sy, 2, TILE, 'brownDk');
  rect(ctx, X + W - 5, sy, 2, TILE, 'brownDk');
  // Roof: corrugated, red or grey, eaves over the deck.
  const red = b.roof === 'clay';
  chapa(ctx, X - 2, ry + 2, W + 4, fy - ry - 1, red ? 'brick' : 'stone', red ? 'brickDk' : 'slate');
  rect(ctx, X - 2, ry + 2, W + 4, 2, red ? 'peach' : 'fog');
  rect(ctx, X - 2, fy, W + 4, 2, 'night');
  // Wooden boards, a window or two with shutters.
  rect(ctx, X, fy + 2, W, sy - fy - 2, wall);
  for (let y = fy + 4; y < sy; y += 3) rect(ctx, X, y, W, 1, dark);
  const doorX = X + b.door * TILE;
  for (let i = 0; i < b.w; i++) {
    const wx = X + i * TILE;
    if (i === b.door) continue;
    rect(ctx, wx + 4, fy + 4, 8, 7, 'night');
    rect(ctx, wx + 5, fy + 5, 3, 3, 'celeste');
    rect(ctx, wx + 2, fy + 4, 2, 7, 'paper');
    rect(ctx, wx + 12, fy + 4, 2, 7, 'paper');
    if (b.plants && i % 2 === 0) rect(ctx, wx + 4, fy + 11, 8, 2, 'leaf'), px(ctx, wx + 6, fy + 10, 'pink');
  }
  // The deck along the front, its railing, the laundry.
  rect(ctx, X - 1, sy - 2, W + 2, 3, 'brown');
  rect(ctx, X - 1, sy + 1, W + 2, 1, 'brownDk');
  for (let x = X; x < X + W; x += 3) if (x < doorX || x > doorX + TILE) rect(ctx, x, sy - 6, 1, 4, 'brownDk');
  rect(ctx, X, sy - 6, W, 1, 'brown');
  if (b.laundry) {
    line(ctx, X + 2, ry + 1, X + W - 3, ry + 2, 1, 'stone');
    const cols: Shade[] = ['paper', 'red', 'celeste', 'yellow'];
    for (let x = X + 4; x < X + W - 4; x += 6) rect(ctx, x, ry + 2, 3, 4, cols[(x >> 2) % cols.length]!);
  }
  // The door up on the deck and the stairs down to the grass.
  rect(ctx, doorX + 4, fy + 2, 8, sy - fy - 2, 'brownDk');
  rect(ctx, doorX + 5, fy + 3, 6, sy - fy - 4, 'brown');
  px(ctx, doorX + 9, fy + 9, 'yellow');
  for (let s = 0; s < 4; s++) rect(ctx, doorX + 3, sy + 1 + s * 4, 10, 2, s % 2 ? 'brown' : 'sand');
  rect(ctx, doorX + 2, sy, 1, foot - sy, 'brownDk');
  rect(ctx, doorX + 13, sy, 1, foot - sy, 'brownDk');
}

/** A Puerto de Frutos stall: corrugated roof, boards, an awning, the goods out front. */
function puesto(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const ry = roofY * TILE;
  const fy = top * TILE;
  const foot = (bottom + 1) * TILE;
  const [wall, dark] = PALAFITO[b.wall] ?? PALAFITO.brown!;
  chapa(ctx, X, ry, W, fy - ry, 'stone', 'slate', 'fog');
  rect(ctx, X, fy - 2, W, 2, 'night');
  rect(ctx, X, fy, W, foot - fy, wall);
  for (let x = X; x < X + W; x += 4) rect(ctx, x, fy, 1, foot - fy, dark);
  // Awning stripes and the goods: baskets, plants, fruit.
  const aw: Shade = (['red', 'grass', 'blue', 'orange'] as const)[b.x % 4]!;
  for (let x = X; x < X + W; x += 4) rect(ctx, x, foot - 22, 2, 5, aw), rect(ctx, x + 2, foot - 22, 2, 5, 'paper');
  for (let i = 0; i < b.w; i++) {
    const wx = X + i * TILE;
    if (i === b.door) {
      rect(ctx, wx + 3, foot - 16, 10, 16, 'night');
      rect(ctx, wx + 4, foot - 15, 8, 15, 'brownDk');
      continue;
    }
    rect(ctx, wx + 2, foot - 16, 12, 10, 'night');
    for (let k = 0; k < 3; k++) {
      const c = GOODS[(b.x + i * 2 + k) % GOODS.length]!;
      rect(ctx, wx + 2 + k * 4, foot - 8 - k, 4, 8 + k, c);
      rect(ctx, wx + 2 + k * 4, foot - 8 - k, 4, 1, 'paper');
    }
  }
}

registerLandmark('tgEstacion', { w: ESTACION.w, h: ESTACION.h, paint: estacion });
registerLandmark('tgMuseo', { w: MUSEO.w, h: MUSEO.h, paint: museo });
registerLandmark('tgFrutos', { w: FRUTOS.w, h: FRUTOS.h, paint: frutos });
registerLandmark('tgRio', { w: 84, h: 32, paint: rio });
registerBuildingStyle('tg-palafito', palafito);
registerBuildingStyle('tg-puesto', puesto);
registerAmbient('mimbre', { tex: MIMBRE_KEY, vary: 3, shadow: [26, 5] });
