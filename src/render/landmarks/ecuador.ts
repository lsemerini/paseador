import type { BuildingDef, BuildingKind } from '../../world/types';
import { CUENCA_ART } from '../../world/countries/ecuador/cuenca';
import { GUAYAQUIL_ART } from '../../world/countries/ecuador/guayaquil';
import { QUITO_ART } from '../../world/countries/ecuador/quito';
import { registerBuildingStyle, registerLandmark } from './registry';
import {
  TILE, alpha, backdropPalm, box, brickWall, clayRoof, clouds, doorAt, ellipse, facadeEdges, foliage, hash, isShop, label, line,
  measureText, pickC, px, rect, ridge, shopFront, sky, tinRoof, volcano, wallOf, windowAt, type Ctx, type PaletteName,
} from './sudPaint';

/**
 * Ecuador: Quito (the Virgen del Panecillo, Cotopaxi, San Francisco, the
 * Basílica), Guayaquil (Las Peñas and the lighthouse, the Torre Morisca, La
 * Rotonda, Bolívar in Parque Seminario, the Malecón's railing) and Cuenca (the
 * Catedral Nueva's blue domes, the Tomebamba's bridges, the hat stall), plus
 * two building styles: 'ecuador-colonial' and 'guayaquil-penas'.
 */

// =============================================================================
// Building styles
// =============================================================================

const SIGNS_SIERRA: Partial<Record<BuildingKind, string>> = {
  kiosco: 'TIENDA', panaderia: 'PANADERÍA', verduleria: 'FRUTAS', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'VETE',
};
const SIGNS_COSTA: Partial<Record<BuildingKind, string>> = {
  kiosco: 'TIENDA', panaderia: 'PANADERÍA', verduleria: 'JUGOS', cafe: 'BOLÓN', carniceria: 'CARNES', veterinaria: 'VETE',
};

/** White walls, red clay roof, wooden balconies painted blue or green (Quito, Cuenca). */
function colonial(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  clayRoof(ctx, k);
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  const bal: PaletteName = pickC(['blue', 'grassDk', 'navy', 'blue', 'grassDk'] as const, hash(b.x, 5));
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) doorAt(ctx, X, Y, 'brown', 'bone', true);
        else windowAt(ctx, X, Y, { frame: 'bone', bars: true });
        continue;
      }
      // Tall balcony doors with painted shutters.
      rect(ctx, X + 4, Y + 1, 8, 11, 'navy');
      rect(ctx, X + 5, Y + 2, 2, 5, 'celeste');
      rect(ctx, X + 2, Y + 1, 2, 11, bal);
      rect(ctx, X + 12, Y + 1, 2, 11, bal);
      if (hash(X, Y) < 0.35) for (let j = 0; j < 4; j++) px(ctx, X + 4 + j * 2 + (Y & 1), Y + 9, pickC(['red', 'rose', 'yellow', 'paper'] as const, hash(j, X)));
    }
    if (fy < bottom) {
      // Wooden balcony rail across the whole floor.
      rect(ctx, k.rx + 1, Y + 10, k.rw - 2, 1, bal);
      for (let x = k.rx + 2; x < k.rx + k.rw - 2; x += 2) rect(ctx, x, Y + 11, 1, 3, bal);
      rect(ctx, k.rx + 1, Y + 13, k.rw - 2, 1, bal);
      rect(ctx, k.rx + 1, Y + 14, k.rw - 2, 1, 'brownDk');
      rect(ctx, k.rx, Y + 15, k.rw, 1, W);
    }
  }
  // Wooden eave under the tiles.
  rect(ctx, k.rx, k.fy, k.rw, 2, 'brownDk');
  for (let x = k.rx + 2; x < k.rx + k.rw; x += 5) rect(ctx, x, k.fy + 2, 2, 1, 'brownDk');
  facadeEdges(ctx, k, W);
  if (isShop(b)) shopFront(ctx, b, bottom, top, SIGNS_SIERRA);
}

/** Las Peñas: clapboard houses in bright colours, porches with white balusters, tin or tile roofs. */
function penas(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  if (hash(b.x, 9) < 0.5) tinRoof(ctx, k, 'fog', 'stone');
  else clayRoof(ctx, k);
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  alpha(ctx, 0.35, () => {
    for (let y = k.fy + 3; y < k.fy + k.fh; y += 4) rect(ctx, k.rx, y, k.rw, 1, W);
  });
  const trim: PaletteName = pickC(['paper', 'paper', 'navy', 'brownDk', 'grassDk'] as const, hash(b.x, 3));
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          rect(ctx, X + 3, Y + 2, 10, 14, trim === 'paper' ? 'brownDk' : trim);
          rect(ctx, X + 4, Y + 3, 8, 13, pickC(['blue', 'red', 'grassDk', 'brown'] as const, hash(b.x, 7)));
          rect(ctx, X + 5, Y + 4, 6, 4, 'navy');
          px(ctx, X + 10, Y + 11, 'yellow');
        } else {
          // Louvred wooden window.
          rect(ctx, X + 3, Y + 3, 10, 9, trim);
          for (let j = Y + 4; j < Y + 11; j += 2) rect(ctx, X + 4, j, 8, 1, 'brown');
        }
        continue;
      }
      rect(ctx, X + 3, Y + 1, 10, 9, trim);
      rect(ctx, X + 4, Y + 2, 8, 8, 'navy');
      rect(ctx, X + 5, Y + 3, 2, 3, 'celeste');
      if (hash(X, Y + 1) < 0.4) {
        rect(ctx, X + 10, Y + 6, 3, 4, 'grassDk');
        px(ctx, X + 11, Y + 5, 'red');
      }
    }
    if (fy < bottom) {
      // Porch with white balusters.
      rect(ctx, k.rx, Y + 10, k.rw, 1, 'paper');
      for (let x = k.rx + 1; x < k.rx + k.rw; x += 3) rect(ctx, x, Y + 11, 1, 3, 'paper');
      rect(ctx, k.rx, Y + 14, k.rw, 1, 'paper');
      rect(ctx, k.rx, Y + 15, k.rw, 1, W);
    }
  }
  rect(ctx, k.rx, k.fy, k.rw, 2, trim);
  facadeEdges(ctx, k, W);
  if (isShop(b)) shopFront(ctx, b, bottom, top, SIGNS_COSTA);
}

registerBuildingStyle('ecuador-colonial', colonial);
registerBuildingStyle('guayaquil-penas', penas);

// =============================================================================
// Quito
// =============================================================================

/**
 * The winged aluminium Virgin of Quito on her globe with the chained dragon,
 * on the stone plinth of the mirador. (X, Y): top-left of the 4 x 2 footprint;
 * she rises ~120 px above it.
 */
function virgen(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 32;
  const S = 1.75;
  const r = (v: number) => Math.round(v * S);
  // Plinth: the viewpoint building, stone with little windows and steps.
  rect(ctx, X + 2, Y + 8, 60, 24, 'fog');
  rect(ctx, X + 2, Y + 8, 60, 2, 'bone');
  rect(ctx, X + 54, Y + 10, 8, 22, 'stone');
  for (let x = X + 8; x < X + 50; x += 9) rect(ctx, x, Y + 14, 4, 6, 'slate');
  for (let i = 0; i < 3; i++) rect(ctx, X + 20 - i * 2, Y + 24 + i * 3, 24 + i * 4, 3, i % 2 ? 'fog' : 'bone');
  rect(ctx, cx - 14, Y - 4, 28, 12, 'stone');
  rect(ctx, cx - 14, Y - 4, 28, 1, 'fog');
  rect(ctx, cx + 8, Y - 3, 6, 11, 'slate');
  const foot = Y - 4;
  // Globe and the dragon on its chain.
  ellipse(ctx, cx, foot - r(6), r(7), r(6), (x, y) => (x < cx - 2 && y < foot - r(6) ? 'paper' : x < cx + 4 ? 'fog' : 'stone'));
  for (let t = 0; t < r(22); t++) {
    const y = foot - r(4) + Math.round(Math.sin(t / r(2.4)) * r(2));
    rect(ctx, cx - r(9) + t, y, 1, 2, 'slate');
  }
  rect(ctx, cx + r(8), foot - r(9), r(4), r(3), 'slate');
  px(ctx, cx + r(12), foot - r(9), 'night');
  // Robe: lit left, shaded right, folds.
  const hem = foot - r(11);
  const sh = foot - r(46);
  for (let y = sh; y <= hem; y++) {
    const half = r(3) + Math.round(((y - sh) / (hem - sh)) * r(6));
    rect(ctx, cx - half, y, half, 1, 'paper');
    rect(ctx, cx, y, half, 1, 'fog');
    if ((y - sh) % 9 === 4) rect(ctx, cx - half + 3, y, 3, 1, 'bone');
    if ((y - sh) % 8 === 2) rect(ctx, cx + half - 4, y, 2, 1, 'stone');
  }
  rect(ctx, cx - 1, sh + 8, 1, hem - sh - 8, 'bone');
  rect(ctx, cx + 3, sh + 12, 1, hem - sh - 14, 'stone');
  // Wings: feathers fanning up and out.
  for (const sd of [-1, 1] as const) {
    for (let f = 0; f < 9; f++) {
      const x0 = cx + sd * r(3);
      const y0 = sh + r(3) + f * 2;
      const x1 = cx + sd * (r(12) + f * 3);
      const y1 = sh - r(17) + f * 7;
      line(ctx, x0, y0, x1, y1, 3, f % 2 ? (sd < 0 ? 'bone' : 'stone') : sd < 0 ? 'paper' : 'fog');
    }
  }
  // Arms: one raised holding the chain, one along the side.
  line(ctx, cx + r(3), sh + r(5), cx + r(9), sh + r(13), 3, 'fog');
  for (let y = sh + r(14); y < foot - r(8); y += 2) px(ctx, cx + r(9) + ((y >> 1) & 1), y, 'slate');
  line(ctx, cx - r(3), sh + r(5), cx - r(5), sh + r(14), 3, 'paper');
  // Head, veil, crown of stars.
  ellipse(ctx, cx, sh - r(4), r(4), r(4), (x) => (x < cx ? 'paper' : 'fog'));
  rect(ctx, cx - 1, sh - r(4), 3, 3, 'stone');
  for (let a = 0; a < 9; a++) {
    const t = Math.PI * (0.08 + (a / 8) * 0.84);
    rect(ctx, cx - Math.cos(t) * r(7.5), sh - r(5) - Math.sin(t) * r(7.5), 2, 2, a % 2 ? 'bone' : 'paper');
  }
}

function quitoBackdrop(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y + 6, W, 26, 31, 5);
  // Cotopaxi far away (right): a perfect snow cone, blue with distance.
  volcano(ctx, X + 930, Y + 22, 120, Y + 96, 0.5, ['fog', 'stone']);
  alpha(ctx, 0.18, () => rect(ctx, X + 800, Y + 20, 260, 80, 'celeste'));
  // Pichincha on the left: páramo slopes, ochre and green.
  const pich = (x: number) => Y + 18 + Math.abs(x - (X + 200)) * 0.22 + 6 * Math.sin(x / 23) + 3 * Math.sin(x / 7);
  ridge(ctx, X, 560, Y + H, pich, (x, y) => (y < pich(x) + 10 ? (hash(x >> 1, y) < 0.3 ? 'sand' : 'tileLn') : foliage(pich, 'grass', 'grassDk', 'leaf')(x, y)));
  // Green hills behind the city.
  const hills = (x: number) => Y + 74 + 8 * Math.sin(x / 61) + 4 * Math.sin(x / 17 + 2);
  ridge(ctx, X, W, Y + H, hills, foliage(hills, 'grass', 'grassDk', 'leaf'));
  // El Panecillo: the round hill in the middle, eucalyptus and the Virgin on top.
  const cx = X + W / 2;
  const pan = (x: number) => {
    const d = (x - cx) / 210;
    return Y + 56 + 72 * Math.min(1, d * d);
  };
  ridge(ctx, cx - 210, 420, Y + H, pan, foliage(pan, 'grass', 'grassDk', 'leaf'));
  for (let i = 0; i < 40; i++) {
    const tx = cx - 190 + Math.floor(hash(i, 4) * 380);
    const ty = pan(tx) + 6 + Math.floor(hash(i, 5) * 30);
    if (ty > Y + H - 18) continue;
    rect(ctx, tx, ty - 7, 3, 8, 'leaf');
    rect(ctx, tx + 1, ty - 9, 1, 2, 'grassDk');
  }
  // The road zigzagging up.
  for (let k = 0; k < 5; k++) {
    const y = Y + 120 - k * 11;
    const half = 30 + (4 - k) * 18;
    line(ctx, cx - half, y, cx + half, y - 6, 1, 'tile');
  }
  // The old town at the foot: white walls, red roofs, church towers and domes.
  for (let x = X; x < X + W; x += 9) {
    const near = Math.abs(x - cx) < 150;
    const hh = 6 + Math.floor(hash(x, 2) * 8) - (near ? 3 : 0);
    const y = Y + H - hh;
    rect(ctx, x, y + 3, 8, hh - 3, hash(x, 3) < 0.8 ? 'paper' : 'bone');
    rect(ctx, x, y, 8, 3, hash(x, 6) < 0.5 ? 'brick' : 'brickDk');
    rect(ctx, x, y + 3, 8, 1, 'brickDk');
    if (hh > 6) rect(ctx, x + 2, y + 5, 2, 2, 'navy');
  }
  for (const [tx, th] of [[X + 120, 22], [X + 330, 18], [X + 790, 24], [X + 1010, 20]] as const) {
    rect(ctx, tx, Y + H - th, 8, th, 'paper');
    rect(ctx, tx + 2, Y + H - th + 3, 4, 5, 'night');
    rect(ctx, tx + 1, Y + H - th - 4, 6, 4, 'fog');
    rect(ctx, tx + 3, Y + H - th - 8, 2, 4, 'stone');
  }
  ellipse(ctx, X + 260, Y + H - 12, 9, 8, (x) => (x < X + 258 ? 'yellow' : 'orange'), 'top');
  ellipse(ctx, X + 880, Y + H - 12, 8, 7, (x) => (x < X + 878 ? 'grass' : 'grassDk'), 'top');
}

/** Stone steps up the Panecillo's garden, low walls each side. */
function escalinata(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  rect(ctx, X, Y, W, H, 'tile');
  for (let y = Y; y < Y + H; y += 5) {
    rect(ctx, X + 3, y, W - 6, 1, 'paper');
    rect(ctx, X + 3, y + 3, W - 6, 2, 'tileDk');
    rect(ctx, X + 3, y + 4, W - 6, 1, 'tileLn');
  }
  for (const x of [X, X + W - 3]) {
    rect(ctx, x, Y, 3, H, 'stone');
    rect(ctx, x, Y, 1, H, 'fog');
  }
  // Flower pots on the landings.
  for (let y = Y + 30; y < Y + H - 10; y += 48)
    for (const x of [X + 4, X + W - 9]) {
      rect(ctx, x, y, 5, 4, 'brick');
      rect(ctx, x, y - 2, 5, 2, 'grassDk');
      px(ctx, x + 2, y - 3, 'red');
    }
}

function belfry(ctx: Ctx, x: number, y: number, w: number, h: number, wall: PaletteName, shade: PaletteName, cap: PaletteName): void {
  rect(ctx, x, y, w, h, wall);
  rect(ctx, x + w - 4, y, 4, h, shade);
  // Bell openings.
  for (const yy of [y + 8, y + 30]) {
    rect(ctx, x + 5, yy, w - 10, 12, 'night');
    ellipse(ctx, x + w / 2, yy + 1, (w - 10) / 2, 3, 'night', 'top');
    rect(ctx, x + w / 2 - 2, yy + 4, 4, 4, 'yellow');
    rect(ctx, x + 3, yy + 12, w - 6, 2, shade);
  }
  rect(ctx, x - 2, y - 3, w + 4, 3, shade);
  // Cupola with cross.
  ellipse(ctx, x + w / 2, y - 3, w / 2 - 2, 10, (xx) => (xx < x + w / 2 ? cap : 'stone'), 'top');
  rect(ctx, x + w / 2 - 1, y - 22, 2, 9, 'stone');
  rect(ctx, x + w / 2 - 4, y - 19, 8, 2, 'stone');
}

/** San Francisco: whitewashed twin towers, stone baroque portal, the fan-shaped atrium steps. */
function sanFrancisco(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  // Nave roof from above, clay tiles.
  clayRoof(ctx, { rx: X + 30, ry: Y - 4, rw: W - 60, rh: 34, fy: Y + 30, fh: 0 });
  // Facade.
  rect(ctx, X + 30, Y + 30, W - 60, H - 30, 'paper');
  rect(ctx, X + 30, Y + 30, W - 60, 2, 'fog');
  // Baroque stone portal.
  const cx = X + W / 2;
  rect(ctx, cx - 30, Y + 34, 60, H - 40, 'stone');
  rect(ctx, cx - 30, Y + 34, 60, 2, 'fog');
  for (const dx of [-26, -18, 14, 22]) {
    rect(ctx, cx + dx, Y + 38, 4, H - 46, 'fog');
    rect(ctx, cx + dx + 3, Y + 38, 1, H - 46, 'slate');
  }
  rect(ctx, cx - 8, Y + 56, 16, H - 62, 'night');
  ellipse(ctx, cx, Y + 57, 8, 6, 'night', 'top');
  rect(ctx, cx - 6, Y + 60, 5, H - 66, 'brownDk');
  rect(ctx, cx + 1, Y + 60, 5, H - 66, 'brownDk');
  ellipse(ctx, cx, Y + 44, 5, 5, 'navy');
  rect(ctx, cx - 1, Y + 39, 2, 10, 'paper');
  // Towers.
  belfry(ctx, X + 2, Y - 26, 34, H + 26 - 10, 'paper', 'fog', 'bone');
  belfry(ctx, X + W - 36, Y - 26, 34, H + 26 - 10, 'paper', 'fog', 'bone');
  // Atrium steps along the bottom.
  for (let i = 0; i < 3; i++) {
    rect(ctx, X - 2 + i * 4, Y + H - 10 + i * 3, W + 4 - i * 8, 3, i % 2 ? 'fog' : 'bone');
    rect(ctx, X - 2 + i * 4, Y + H - 8 + i * 3, W + 4 - i * 8, 1, 'stone');
  }
}

/** Basílica del Voto Nacional: grey gothic, two clock towers with spires, a rose window. */
function basilica(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  rect(ctx, X + 24, Y - 6, W - 48, 40, 'slate');
  for (let x = X + 26; x < X + W - 24; x += 4) rect(ctx, x, Y - 6, 1, 40, 'night');
  rect(ctx, X + 24, Y + 30, W - 48, H - 30, 'stone');
  const cx = X + W / 2;
  // Gable with the rose window.
  for (let i = 0; i < 26; i++) rect(ctx, cx - 40 + i * 1.5, Y + 30 - i, 80 - i * 3, 1, 'stone');
  ellipse(ctx, cx, Y + 28, 12, 12, (x, y) => (Math.hypot(x - cx, y - Y - 28) < 3 ? 'yellow' : (Math.atan2(y - Y - 28, x - cx) * 4) % 1 < 0.5 ? 'lilacDk' : 'celeste'));
  ellipse(ctx, cx, Y + 28, 12, 12, (x, y) => (Math.hypot(x - cx, y - Y - 28) > 10.5 ? 'fog' : null));
  // Pointed portals.
  for (const dx of [-26, 0, 26]) {
    const pw = dx === 0 ? 16 : 10;
    rect(ctx, cx + dx - pw / 2, Y + 58, pw, H - 58, 'night');
    for (let i = 0; i < pw / 2; i++) rect(ctx, cx + dx - pw / 2 + i, Y + 58 - i * 1.4, pw - i * 2, 2, 'night');
    rect(ctx, cx + dx - pw / 2 - 2, Y + 58, 2, H - 58, 'fog');
  }
  // Two towers with spires and clocks.
  for (const tx of [X + 2, X + W - 34]) {
    rect(ctx, tx, Y - 70, 32, H + 70, 'stone');
    rect(ctx, tx + 26, Y - 70, 6, H + 70, 'slate');
    rect(ctx, tx, Y - 70, 2, H + 70, 'fog');
    for (const yy of [Y - 54, Y - 4, Y + 46]) {
      rect(ctx, tx + 10, yy, 4, 16, 'night');
      rect(ctx, tx + 18, yy, 4, 16, 'night');
      px(ctx, tx + 11, yy - 1, 'night');
      px(ctx, tx + 19, yy - 1, 'night');
    }
    ellipse(ctx, tx + 16, Y - 20, 7, 7, 'paper');
    rect(ctx, tx + 16, Y - 25, 1, 5, 'ink');
    rect(ctx, tx + 16, Y - 20, 4, 1, 'ink');
    rect(ctx, tx - 2, Y - 72, 36, 3, 'fog');
    // Spire with pinnacles.
    for (let i = 0; i < 40; i++) rect(ctx, tx + 2 + i * 0.35, Y - 72 - i, 28 - i * 0.7, 1, i % 6 === 0 ? 'fog' : i % 2 ? 'stone' : 'slate');
    for (const p of [tx, tx + 28]) {
      rect(ctx, p, Y - 84, 4, 12, 'stone');
      px(ctx, p + 1, Y - 86, 'fog');
    }
    rect(ctx, tx + 15, Y - 120, 2, 8, 'slate');
  }
  rect(ctx, X - 2, Y + H - 4, W + 4, 4, 'fog');
}

registerLandmark('quito-backdrop', { ...QUITO_ART.backdrop, paint: (ctx, X, Y) => quitoBackdrop(ctx, X, Y, QUITO_ART.backdrop.w * TILE, QUITO_ART.backdrop.h * TILE) });
registerLandmark('quito-virgen', { ...QUITO_ART.virgen, paint: (ctx, X, Y) => virgen(ctx, X, Y) });
registerLandmark('quito-escalinata', { ...QUITO_ART.escalinata, paint: (ctx, X, Y) => escalinata(ctx, X, Y, QUITO_ART.escalinata.w * TILE, QUITO_ART.escalinata.h * TILE) });
registerLandmark('quito-sanfrancisco', { ...QUITO_ART.sanfrancisco, paint: (ctx, X, Y) => sanFrancisco(ctx, X, Y, QUITO_ART.sanfrancisco.w * TILE, QUITO_ART.sanfrancisco.h * TILE) });
registerLandmark('quito-basilica', { ...QUITO_ART.basilica, paint: (ctx, X, Y) => basilica(ctx, X, Y, QUITO_ART.basilica.w * TILE, QUITO_ART.basilica.h * TILE) });

// =============================================================================
// Guayaquil
// =============================================================================

function guayaquilBackdrop(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y + 6, W, 20, 47, 5);
  // Downtown towers on the right.
  for (let x = X + 600; x < X + W; x += 26) {
    const th = 40 + Math.floor(hash(x, 1) * 50);
    const tw = 18 + Math.floor(hash(x, 2) * 8);
    const glass = hash(x, 3) < 0.5;
    rect(ctx, x, Y + H - th, tw, th, glass ? 'celeste' : 'fog');
    rect(ctx, x + tw - 4, Y + H - th, 4, th, glass ? 'blue' : 'stone');
    for (let y = Y + H - th + 4; y < Y + H - 4; y += 6) rect(ctx, x + 2, y, tw - 7, 2, glass ? 'blue' : 'slate');
  }
  // Cerro del Carmen with its white Sagrado Corazón.
  const carmen = (x: number) => Y + 46 + Math.pow(Math.abs(x - (X + 540)) / 90, 2) * 40;
  ridge(ctx, X + 440, 200, Y + H, carmen, foliage(carmen, 'grass', 'grassDk', 'leaf'));
  rect(ctx, X + 539, Y + 32, 3, 14, 'paper');
  rect(ctx, X + 534, Y + 36, 13, 2, 'paper');
  rect(ctx, X + 537, Y + 44, 7, 3, 'fog');
  // Cerro Santa Ana: Las Peñas' coloured houses climbing to the lighthouse.
  const cx = X + 250;
  const ana = (x: number) => {
    const d = (x - cx) / 250;
    return Y + 48 + (H - 48) * Math.min(1, d * d);
  };
  ridge(ctx, X, 520, Y + H, ana, foliage(ana, 'grass', 'grassDk', 'leaf'));
  const colours: PaletteName[] = ['yellow', 'celeste', 'orange', 'rose', 'grass', 'lilac', 'paper', 'peach', 'blue'];
  for (let y = Y + H - 2, row = 0; y > Y + 52; y -= 10, row++) {
    for (let x = X + (row % 2) * 7; x < X + 510; x += 15) {
      const h = hash(x, y);
      if (y - 9 < ana(x) + 2 || ana(x + 12) > y - 9) continue;
      if (h < 0.22) {
        ellipse(ctx, x + 6, y - 4, 6, 5, (xx, yy) => (hash(xx, yy) < 0.3 ? 'grass' : 'leaf'));
        continue;
      }
      const c = colours[Math.floor(hash(y, x) * colours.length)]!;
      rect(ctx, x, y - 8, 12, 8, c);
      rect(ctx, x + 10, y - 8, 2, 8, c === 'paper' ? 'fog' : 'brownDk');
      rect(ctx, x - 1, y - 10, 14, 2, h < 0.55 ? 'fog' : 'brick');
      rect(ctx, x + 2, y - 6, 2, 3, 'navy');
      rect(ctx, x + 6, y - 6, 2, 3, 'navy');
      rect(ctx, x, y - 2, 12, 1, 'paper');
    }
  }
  // The escalinata Diego Noboa: 444 numbered steps up the middle.
  for (let y = Y + H - 1, x = cx + 34; y > Y + 50; y -= 2, x += Math.round(Math.sin(y / 9))) rect(ctx, x, y, 5, 1, y % 4 ? 'bone' : 'tileDk');
  // Chapel and the lighthouse on the summit.
  ctx.save();
  ctx.translate(0, 8);
  rect(ctx, cx - 30, Y + 30, 18, 12, 'paper');
  rect(ctx, cx - 14, Y + 30, 2, 12, 'fog');
  ellipse(ctx, cx - 21, Y + 30, 6, 7, 'celeste', 'top');
  rect(ctx, cx - 22, Y + 19, 2, 5, 'paper');
  rect(ctx, cx - 24, Y + 20, 6, 1, 'paper');
  rect(ctx, cx - 23, Y + 35, 4, 7, 'night');
  rect(ctx, cx - 4, Y + 38, 22, 4, 'fog');
  for (let y = Y + 8; y < Y + 38; y += 5) {
    rect(ctx, cx, y, 14, 5, ((y - Y - 8) / 5) % 2 ? 'blue' : 'paper');
    rect(ctx, cx + 11, y, 3, 5, ((y - Y - 8) / 5) % 2 ? 'navy' : 'fog');
  }
  rect(ctx, cx - 3, Y + 6, 20, 2, 'slate');
  for (let x = cx - 2; x < cx + 16; x += 3) rect(ctx, x, Y + 3, 1, 3, 'slate');
  rect(ctx, cx + 3, Y - 2, 8, 8, 'yellow');
  rect(ctx, cx + 6, Y - 2, 1, 8, 'paper');
  rect(ctx, cx + 2, Y - 5, 10, 3, 'red');
  rect(ctx, cx + 6, Y - 8, 2, 3, 'slate');
  // Its beam over the river.
  alpha(ctx, 0.35, () => {
    for (let i = 0; i < 40; i++) rect(ctx, cx + 12 + i * 2, Y + 1 - Math.floor(i / 5), 2, 1 + Math.floor(i / 8), 'yellow');
  });
  ctx.restore();
  // Palms at the foot.
  for (let x = X + 12; x < X + W; x += 48 + Math.floor(hash(x, 5) * 30)) backdropPalm(ctx, x, Y + H, 22 + Math.floor(hash(x, 6) * 12), Math.floor(hash(x, 7) * 6) - 3);
}

/** Torre Morisca: white Moorish clock tower on the Malecón. */
function torreMorisca(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 16;
  const base = Y + 16;
  rect(ctx, cx - 13, base - 8, 26, 8, 'fog');
  rect(ctx, cx - 13, base - 8, 26, 1, 'bone');
  rect(ctx, cx - 9, base - 96, 18, 88, 'paper');
  rect(ctx, cx + 5, base - 96, 4, 88, 'fog');
  // Horseshoe arches, stacked.
  for (const y of [base - 30, base - 52]) {
    rect(ctx, cx - 5, y, 10, 12, 'navy');
    ellipse(ctx, cx, y + 1, 6, 4, 'navy', 'top');
    rect(ctx, cx - 6, y + 12, 12, 2, 'bone');
  }
  // Blue-tile band, the clock.
  for (let x = cx - 9; x < cx + 9; x += 2) rect(ctx, x, base - 66, 1, 3, 'blue');
  ellipse(ctx, cx, base - 77, 7, 7, 'paper');
  ellipse(ctx, cx, base - 77, 7, 7, (x, y) => (Math.hypot(x - cx, y - (base - 77)) > 6 ? 'ink' : null));
  rect(ctx, cx, base - 82, 1, 5, 'ink');
  rect(ctx, cx, base - 77, 4, 1, 'ink');
  // Balcony and the pointed cap.
  rect(ctx, cx - 11, base - 98, 22, 3, 'bone');
  for (let x = cx - 10; x < cx + 10; x += 3) rect(ctx, x, base - 104, 1, 6, 'bone');
  rect(ctx, cx - 11, base - 105, 22, 1, 'bone');
  for (let i = 0; i < 14; i++) rect(ctx, cx - 7 + i / 2, base - 106 - i, 14 - i, 1, i % 3 ? 'paper' : 'celeste');
  rect(ctx, cx, base - 124, 1, 5, 'slate');
}

/** La Rotonda: the white hemicycle of columns, Bolívar and San Martín shaking hands in the middle. */
function rotonda(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const cx = X + W / 2;
  rect(ctx, X, Y + H - 12, W, 12, 'fog');
  rect(ctx, X, Y + H - 12, W, 2, 'bone');
  rect(ctx, X + 4, Y + H - 4, W - 8, 1, 'stone');
  // Back of the hemicycle: columns on an arc, tops joined by the entablature.
  const cols = 15;
  const tops: { x: number; y: number }[] = [];
  for (let i = 0; i < cols; i++) {
    const a = Math.PI * (i / (cols - 1));
    const x = cx - Math.cos(a) * (W / 2 - 8);
    const foot = Y + H - 12 - Math.sin(a) * 10;
    const h = 40;
    rect(ctx, x - 2, foot - h, 5, h, 'paper');
    rect(ctx, x + 2, foot - h, 1, h, 'fog');
    rect(ctx, x - 3, foot - h - 2, 7, 2, 'bone');
    tops.push({ x, y: foot - h - 2 });
  }
  for (let i = 0; i < tops.length - 1; i++) line(ctx, tops[i]!.x, tops[i]!.y - 2, tops[i + 1]!.x, tops[i + 1]!.y - 2, 4, 'paper');
  // Flags at both ends.
  for (const fx of [X + 2, X + W - 3]) {
    rect(ctx, fx, Y - 34, 1, 34 + H - 12, 'slate');
    rect(ctx, fx + 1, Y - 34, 10, 3, 'yellow');
    rect(ctx, fx + 1, Y - 31, 10, 2, 'blue');
    rect(ctx, fx + 1, Y - 29, 10, 2, 'red');
  }
  // The two liberators on their plinth, shaking hands.
  rect(ctx, cx - 14, Y + H - 26, 28, 14, 'stone');
  rect(ctx, cx - 14, Y + H - 26, 28, 1, 'fog');
  for (const s of [-1, 1] as const) {
    const fx = cx + s * 6;
    rect(ctx, fx - 3, Y + H - 46, 6, 12, 'slate');
    rect(ctx, fx - 2, Y + H - 34, 2, 8, 'night');
    rect(ctx, fx + 1, Y + H - 34, 2, 8, 'night');
    rect(ctx, fx - 2, Y + H - 51, 4, 5, 'slate');
    rect(ctx, fx - 4, Y + H - 44, 2, 9, 'night');
  }
  rect(ctx, cx - 3, Y + H - 41, 6, 2, 'slate');
}

/** Bolívar on horseback, Parque Seminario. */
function bolivar(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 16;
  const base = Y + 16;
  rect(ctx, cx - 12, base - 6, 24, 6, 'fog');
  rect(ctx, cx - 8, base - 30, 16, 24, 'stone');
  rect(ctx, cx - 8, base - 30, 16, 2, 'fog');
  rect(ctx, cx + 5, base - 28, 3, 22, 'slate');
  // Horse rearing slightly, rider with bicorne.
  rect(ctx, cx - 9, base - 42, 16, 7, 'slate');
  rect(ctx, cx + 5, base - 48, 5, 9, 'slate');
  rect(ctx, cx + 8, base - 50, 4, 4, 'slate');
  rect(ctx, cx - 8, base - 35, 2, 5, 'night');
  rect(ctx, cx - 3, base - 35, 2, 5, 'night');
  rect(ctx, cx + 3, base - 35, 2, 5, 'night');
  rect(ctx, cx - 11, base - 41, 3, 6, 'night');
  rect(ctx, cx - 2, base - 52, 5, 10, 'night');
  rect(ctx, cx - 3, base - 55, 7, 3, 'night');
  rect(ctx, cx + 3, base - 56, 1, 9, 'stone');
}

/** The Malecón's white railing over the Guayas. */
function baranda(ctx: Ctx, X: number, Y: number, W: number): void {
  alpha(ctx, 0.3, () => rect(ctx, X, Y + 7, W, 4, 'brownDk'));
  rect(ctx, X, Y, W, 2, 'paper');
  rect(ctx, X, Y + 2, W, 1, 'fog');
  for (let x = X + 2; x < X + W; x += 4) rect(ctx, x, Y + 3, 2, 4, 'paper');
  rect(ctx, X, Y + 7, W, 1, 'fog');
  for (let x = X + 8; x < X + W; x += 64) rect(ctx, x, Y - 2, 4, 10, 'bone');
}

registerLandmark('guayaquil-cerro', { ...GUAYAQUIL_ART.backdrop, paint: (ctx, X, Y) => guayaquilBackdrop(ctx, X, Y, GUAYAQUIL_ART.backdrop.w * TILE, GUAYAQUIL_ART.backdrop.h * TILE) });
registerLandmark('guayaquil-torre', { ...GUAYAQUIL_ART.torre, paint: (ctx, X, Y) => torreMorisca(ctx, X, Y) });
registerLandmark('guayaquil-rotonda', { ...GUAYAQUIL_ART.rotonda, paint: (ctx, X, Y) => rotonda(ctx, X, Y, GUAYAQUIL_ART.rotonda.w * TILE, GUAYAQUIL_ART.rotonda.h * TILE) });
registerLandmark('guayaquil-bolivar', { ...GUAYAQUIL_ART.bolivar, paint: (ctx, X, Y) => bolivar(ctx, X, Y) });
registerLandmark('guayaquil-baranda', { ...GUAYAQUIL_ART.baranda, paint: (ctx, X, Y) => baranda(ctx, X, Y, GUAYAQUIL_ART.baranda.w * TILE) });

// =============================================================================
// Cuenca
// =============================================================================

function cuencaBackdrop(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y + 4, W, 18, 61, 4);
  // Far blue cordillera, then the green hills of Turi with their patchwork fields.
  const far = (x: number) => Y + 26 + 10 * Math.sin(x / 53) + 6 * Math.sin(x / 19 + 1);
  ridge(ctx, X, W, Y + H, far, () => 'fog');
  const hill = (x: number) => Y + 44 + 12 * Math.sin(x / 90 + 0.5) + 5 * Math.sin(x / 31);
  ridge(ctx, X, W, Y + H, hill, (x, y) => {
    const fx = Math.floor((x + Math.floor((y - Y) * 0.7)) / 40);
    const fyy = Math.floor((y - Y) / 9);
    const h = hash(fx, fyy);
    return h < 0.15 ? 'sand' : h < 0.55 ? 'grass' : h < 0.85 ? 'grassDk' : 'leaf';
  });
  for (let k = 0; k < 30; k++) {
    const ex = X + Math.floor(hash(k, 71) * W);
    const ey = hill(ex) + 4 + Math.floor(hash(k, 72) * 16);
    rect(ctx, ex, ey - 8, 2, 9, 'leaf');
    rect(ctx, ex - 1, ey - 6, 4, 3, 'leaf');
  }
  // Turi's white church on its hill top.
  const tx = X + 210;
  const ty = Math.round(hill(tx));
  rect(ctx, tx - 9, ty - 9, 18, 9, 'paper');
  rect(ctx, tx - 9, ty - 15, 5, 6, 'paper');
  rect(ctx, tx + 4, ty - 15, 5, 6, 'paper');
  rect(ctx, tx - 9, ty - 17, 5, 2, 'celeste');
  rect(ctx, tx + 4, ty - 17, 5, 2, 'celeste');
  rect(ctx, tx - 2, ty - 6, 4, 6, 'brownDk');
  // Red roofs at the foot.
  for (let x = X; x < X + W; x += 10) {
    const hh = 5 + Math.floor(hash(x, 8) * 5);
    rect(ctx, x, Y + H - hh, 9, hh, 'paper');
    rect(ctx, x, Y + H - hh - 3, 9, 3, hash(x, 9) < 0.5 ? 'brick' : 'brickDk');
  }
}

/** Cuenca's blue dome: tiled gores and a white lantern on a drum. */
function blueDome(ctx: Ctx, cx: number, base: number, r: number): void {
  rect(ctx, cx - r + 2, base, 2 * r - 4, Math.round(r * 0.45), 'bone');
  for (let x = cx - r + 6; x < cx + r - 6; x += 7) rect(ctx, x, base + 3, 3, Math.round(r * 0.45) - 6, 'navy');
  rect(ctx, cx - r + 2, base, 2 * r - 4, 2, 'paper');
  ellipse(ctx, cx, base, r, r * 1.05, (x, y) => {
    const gore = Math.floor(((x - cx) / r) * 5 + 5);
    const edge = Math.abs(((x - cx) / r) * 5 + 5 - gore - 0.5) > 0.42;
    if (edge) return 'paper';
    if ((x + y) % 5 === 0) return 'paper';
    return x < cx - r * 0.25 ? 'celeste' : x < cx + r * 0.3 ? 'blue' : 'navy';
  }, 'top');
  rect(ctx, cx - 4, base - r - 8, 8, 9, 'paper');
  rect(ctx, cx - 2, base - r - 6, 1, 5, 'navy');
  rect(ctx, cx + 1, base - r - 6, 1, 5, 'navy');
  ellipse(ctx, cx, base - r - 8, 5, 4, 'celeste', 'top');
  rect(ctx, cx, base - r - 20, 1, 8, 'yellow');
  rect(ctx, cx - 2, base - r - 17, 5, 1, 'yellow');
}

/** Catedral Nueva (Inmaculada Concepción): brick and pink marble, stubby unfinished towers, three sky-blue domes. */
function catedral(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const cx = X + W / 2;
  // Nave roof behind.
  rect(ctx, X + 20, Y - 6, W - 40, 42, 'brickDk');
  for (let y = Y - 4; y < Y + 36; y += 4) rect(ctx, X + 20, y, W - 40, 1, 'brownDk');
  blueDome(ctx, X + 62, Y + 22, 26);
  blueDome(ctx, X + W - 62, Y + 22, 26);
  blueDome(ctx, cx, Y + 14, 40);
  // Facade: brick with marble trims.
  brickWall(ctx, X + 12, Y + 36, W - 24, H - 36, 'brick', 'brickDk');
  rect(ctx, X + 12, Y + 36, W - 24, 3, 'peach');
  rect(ctx, X + 12, Y + 39, W - 24, 1, 'bone');
  // Three marble portals.
  for (const dx of [-60, 0, 60]) {
    const pw = dx === 0 ? 28 : 20;
    const top = Y + 56;
    rect(ctx, cx + dx - pw / 2 - 3, top - 6, pw + 6, H - 50, 'rose');
    rect(ctx, cx + dx - pw / 2 - 3, top - 6, pw + 6, 1, 'bone');
    rect(ctx, cx + dx - pw / 2, top + 2, pw, H - 58, 'night');
    ellipse(ctx, cx + dx, top + 3, pw / 2, 6, 'night', 'top');
    rect(ctx, cx + dx - pw / 2 + 2, top + 8, pw - 4, H - 66, 'brownDk');
  }
  // Rose window over the main door.
  ellipse(ctx, cx, Y + 46, 7, 6, (x, y) => ((x + y) % 3 === 0 ? 'yellow' : 'celeste'));
  // Twin stubby towers (left unfinished: too heavy for the ground).
  for (const tx of [X, X + W - 30]) {
    brickWall(ctx, tx, Y + 4, 30, H - 4, 'brick', 'brickDk');
    rect(ctx, tx, Y + 4, 30, 4, 'peach');
    rect(ctx, tx + 24, Y + 8, 6, H - 8, 'brickDk');
    rect(ctx, tx + 10, Y + 18, 8, 14, 'night');
    ellipse(ctx, tx + 14, Y + 19, 4, 3, 'night', 'top');
    rect(ctx, tx + 2, Y + 44, 22, 2, 'bone');
  }
  rect(ctx, X - 2, Y + H - 4, W + 4, 4, 'fog');
  rect(ctx, X - 2, Y + H - 4, W + 4, 1, 'paper');
}

/** A stone bridge over the Tomebamba, seen from above: deck, parapets, lamps. */
function puente(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  rect(ctx, X, Y - 2, W, H + 4, 'tile');
  for (let y = Y; y < Y + H; y += 4) rect(ctx, X + 4, y, W - 8, 1, 'tileDk');
  for (const x of [X, X + W - 4]) {
    rect(ctx, x, Y - 4, 4, H + 8, 'fog');
    rect(ctx, x, Y - 4, 4, 1, 'paper');
    rect(ctx, x + (x === X ? 3 : 0), Y - 4, 1, H + 8, 'stone');
  }
  alpha(ctx, 0.35, () => {
    rect(ctx, X - 2, Y + 2, 2, H - 4, 'night');
    rect(ctx, X + W, Y + 2, 2, H - 4, 'night');
  });
}

/** El Puente Roto: what the 1950 flood left of the old bridge, a stub of arches from the north bank. */
function puenteRoto(ctx: Ctx, X: number, Y: number, W: number): void {
  rect(ctx, X, Y - 2, W, 26, 'fog');
  rect(ctx, X, Y - 2, W, 3, 'paper');
  for (let i = 0; i < 2; i++) {
    const ax = X + 8 + i * 28;
    rect(ctx, ax, Y + 8, 18, 16, 'navy');
    ellipse(ctx, ax + 9, Y + 9, 9, 6, 'navy', 'top');
  }
  // Ragged broken end.
  for (let y = Y - 2; y < Y + 24; y++) rect(ctx, X + W - 4 - Math.floor(hash(y, 3) * 6), y, 6, 1, 'stone');
  for (let y = Y + 24; y < Y + 30; y++) px(ctx, X + W - 8 + Math.floor(hash(y, 4) * 5), y, 'stone');
}

/** The hat stall: toquilla-straw hats on a rack, woven here by hand. */
function sombreros(ctx: Ctx, X: number, Y: number, W: number): void {
  rect(ctx, X + 2, Y + 4, 2, 26, 'brownDk');
  rect(ctx, X + W - 4, Y + 4, 2, 26, 'brownDk');
  rect(ctx, X + 2, Y + 4, W - 4, 2, 'brownDk');
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 5; i++) {
      const hx = X + 8 + i * 11;
      const hy = Y + 12 + r * 9;
      ellipse(ctx, hx, hy + 3, 5, 2, 'bone');
      ellipse(ctx, hx, hy + 2, 3, 3, 'cream', 'top');
      rect(ctx, hx - 3, hy + 1, 6, 1, i % 3 === 0 ? 'navy' : 'ink');
    }
  rect(ctx, X + 4, Y - 6, W - 8, 10, 'paper');
  rect(ctx, X + 4, Y - 6, W - 8, 1, 'ink');
  const t = 'TOQUILLA';
  label(ctx, t, X + Math.floor((W - measureText(t)) / 2), Y - 5, 'brownDk');
}

registerLandmark('cuenca-hills', { ...CUENCA_ART.backdrop, paint: (ctx, X, Y) => cuencaBackdrop(ctx, X, Y, CUENCA_ART.backdrop.w * TILE, CUENCA_ART.backdrop.h * TILE) });
registerLandmark('cuenca-catedral', { ...CUENCA_ART.catedral, paint: (ctx, X, Y) => catedral(ctx, X, Y, CUENCA_ART.catedral.w * TILE, CUENCA_ART.catedral.h * TILE) });
registerLandmark('cuenca-puente', { ...CUENCA_ART.puente, paint: (ctx, X, Y) => puente(ctx, X, Y, CUENCA_ART.puente.w * TILE, CUENCA_ART.puente.h * TILE) });
registerLandmark('cuenca-puenteRoto', { ...CUENCA_ART.puenteRoto, paint: (ctx, X, Y) => puenteRoto(ctx, X, Y, CUENCA_ART.puenteRoto.w * TILE) });
registerLandmark('cuenca-sombreros', { ...CUENCA_ART.sombreros, paint: (ctx, X, Y) => sombreros(ctx, X, Y, CUENCA_ART.sombreros.w * TILE) });
