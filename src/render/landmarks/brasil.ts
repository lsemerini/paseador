import type { BuildingDef, BuildingKind } from '../../world/types';
import { BRASILIA } from '../../world/countries/brasil/brasilia';
import { MANAUS } from '../../world/countries/brasil/manaus';
import { RECIFE } from '../../world/countries/brasil/recife';
import { SALVADOR } from '../../world/countries/brasil/salvador';
import { registerBuildingStyle, registerLandmark } from './registry';
import {
  alpha, backdropPalm, box, brickWall, canopy, clayRoof, clouds, doorAt, ellipse, facadeEdges, flatRoof, foliage, hash, isShop,
  label, line, measureText, pickC, px, rect, ridge, shopFront, sky, TILE, wallOf, waterTank, windowAt, type Ctx, type PaletteName,
} from './sudPaint';

/**
 * Brasil's north: Manaus (Teatro Amazonas, the Rio Negro), Brasília (the
 * Catedral, the Esplanada and the Congresso, superquadras), Recife (Olinda,
 * Marco Zero's compass rose, the reef), Salvador (Pelourinho, the Rosário dos
 * Pretos, the Elevador Lacerda, the Mercado Modelo, the bay).
 */

const SIGNS: Partial<Record<BuildingKind, string>> = {
  kiosco: 'BANCA', panaderia: 'PADARIA', verduleria: 'FRUTAS', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'PET SHOP',
};
const SIGNS_MANAUS = { ...SIGNS, verduleria: 'TACACÁ', cafe: 'GUARANÁ' };
const SIGNS_SALVADOR = { ...SIGNS, cafe: 'BAR', kiosco: 'ACARAJÉ' };

// =============================================================================
// Building styles
// =============================================================================

const SHUTTERS: PaletteName[] = ['grassDk', 'blue', 'brownDk', 'navy', 'red', 'paper'];

/** Colourful colonial houses (Salvador, Recife, Manaus): tall shuttered doors-windows, iron balconies, white trims. */
function casario(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number, kind: 'salvador' | 'recife' | 'manaus'): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  const sh = pickC(SHUTTERS.filter((c) => c !== w), hash(b.x, 31));
  // Roof: clay tiles in Salvador and Recife; a flat roof behind an ornate platband in Manaus.
  if (kind === 'manaus') {
    flatRoof(ctx, k, 'fog', 'stone', 'paper', 'stone');
    if (b.tank && k.rh >= 16) waterTank(ctx, k.rx + k.rw - 14, k.ry + 4, true);
  } else clayRoof(ctx, k, 'brick', 'brickDk', 'peach');
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          doorAt(ctx, X, Y, pickC(['brown', 'grassDk', 'blue', 'red'] as const, hash(b.x, 7)), 'paper', true);
          continue;
        }
        windowAt(ctx, X, Y, { frame: 'paper', glass: 'navy', bars: kind !== 'recife', arch: true });
        continue;
      }
      // Upper floors: a tall door-window with its two shutters ajar and an iron balcony.
      rect(ctx, X + 3, Y + 1, 10, 13, 'paper');
      rect(ctx, X + 4, Y + 2, 8, 12, 'night');
      rect(ctx, X + 4, Y + 2, 3, 12, sh);
      rect(ctx, X + 9, Y + 2, 3, 12, sh);
      for (let j = Y + 3; j < Y + 13; j += 2) rect(ctx, X + 4, j, 3, 1, W), rect(ctx, X + 9, j, 3, 1, W);
      rect(ctx, X + 2, Y + 10, 12, 1, 'night');
      for (let j = X + 3; j < X + 14; j += 2) rect(ctx, j, Y + 11, 1, 3, 'night');
      rect(ctx, X + 2, Y + 14, 12, 1, 'night');
      if (hash(X, Y) < 0.25) rect(ctx, X + 3, Y + 9, 10, 1, pickC(['red', 'rose', 'grass'] as const, hash(Y, X)));
      // Floor band.
      rect(ctx, X, Y + 15, TILE, 1, W);
    }
  }
  // Cornice, pilasters, plinth.
  rect(ctx, k.rx, k.fy, k.rw, 3, 'paper');
  rect(ctx, k.rx, k.fy + 3, k.rw, 1, W);
  rect(ctx, k.rx, k.fy, 2, k.fh, 'paper');
  rect(ctx, k.rx + k.rw - 2, k.fy, 2, k.fh, 'paper');
  facadeEdges(ctx, k, W);
  if (kind === 'recife' && k.rh >= 10) {
    // A curved pediment (frontão) above the cornice.
    const cx = k.rx + k.rw / 2;
    ellipse(ctx, cx, k.fy, Math.min(14, k.rw / 2 - 1), 8, w, 'top');
    rect(ctx, cx - 1, k.fy - 7, 3, 2, 'paper');
    ellipse(ctx, cx, k.fy, Math.min(14, k.rw / 2 - 1), 8, (x, y) => (y === Math.round(k.fy - 8) || hash(x, y) < 0 ? 'paper' : null), 'top');
  }
  if (kind === 'manaus' && k.rh >= 6) {
    // Platband with balusters and a little central crest.
    rect(ctx, k.rx, k.fy - 6, k.rw, 6, w);
    rect(ctx, k.rx, k.fy - 6, k.rw, 1, 'paper');
    for (let x = k.rx + 3; x < k.rx + k.rw - 2; x += 3) rect(ctx, x, k.fy - 4, 1, 4, 'paper');
    rect(ctx, k.rx + k.rw / 2 - 4, k.fy - 10, 8, 4, 'paper');
  }
  if (isShop(b)) shopFront(ctx, b, bottom, top, kind === 'manaus' ? SIGNS_MANAUS : kind === 'salvador' ? SIGNS_SALVADOR : SIGNS);
}

registerBuildingStyle('salvador-casario', (ctx, b, r, t, bo) => casario(ctx, b, r, t, bo, 'salvador'));
registerBuildingStyle('recife-sobrado', (ctx, b, r, t, bo) => casario(ctx, b, r, t, bo, 'recife'));
registerBuildingStyle('manaus-casario', (ctx, b, r, t, bo) => casario(ctx, b, r, t, bo, 'manaus'));

/** Athos Bulcão's tiles: blue-white geometric azulejos. */
function athos(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  rect(ctx, x, y, w, h, 'paper');
  for (let j = 0; j < h; j += 4)
    for (let i = 0; i < w; i += 4) {
      const r = hash(Math.floor((x + i) / 4), Math.floor((y + j) / 4));
      if (r < 0.5) rect(ctx, x + i + (r < 0.25 ? 0 : 2), y + j, 2, 4, 'blue');
      else rect(ctx, x + i, y + j + (r < 0.75 ? 0 : 2), 4, 2, 'blue');
    }
}

/** Superquadra slab: pilotis on the ground floor, cobogó screens and window bands above. */
function superquadra(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  flatRoof(ctx, k, 'bone', 'fog', 'paper', 'fog');
  if (k.rh >= 16) {
    rect(ctx, k.rx + k.rw / 2 - 10, k.ry + 4, 20, Math.min(10, k.rh - 6), 'fog');
    rect(ctx, k.rx + k.rw / 2 - 10, k.ry + 4, 20, 2, 'paper');
  }
  if (isShop(b)) {
    // The comércio local: a low row of shops.
    rect(ctx, k.rx, k.fy, k.rw, k.fh, 'paper');
    for (let fy = top; fy < bottom; fy++) {
      rect(ctx, k.rx, fy * TILE + 2, k.rw, 9, 'navy');
      for (let x = k.rx; x < k.rx + k.rw; x += 8) rect(ctx, x, fy * TILE + 2, 1, 9, 'paper');
    }
    shopFront(ctx, b, bottom, top, SIGNS);
    return;
  }
  // Upper floors.
  for (let fy = top; fy < bottom; fy++) {
    const Y = fy * TILE;
    const cobogo = (fy - top) % 2 === 1;
    if (cobogo) {
      // Hollow-brick screen: white with a grid of little square holes.
      rect(ctx, k.rx, Y, k.rw, TILE, 'paper');
      for (let y = Y + 1; y < Y + 15; y += 3) for (let x = k.rx + 1; x < k.rx + k.rw - 1; x += 3) rect(ctx, x, y, 2, 2, hash(x, y) < 0.15 ? 'yellow' : 'slate');
    } else {
      rect(ctx, k.rx, Y, k.rw, TILE, 'paper');
      rect(ctx, k.rx, Y + 3, k.rw, 9, 'navy');
      for (let x = k.rx; x < k.rx + k.rw; x += 6) {
        rect(ctx, x, Y + 3, 1, 9, 'fog');
        if (hash(x, Y) < 0.2) rect(ctx, x + 1, Y + 4, 4, 7, 'yellow');
        else rect(ctx, x + 2, Y + 4, 1, 3, 'celeste');
      }
    }
    rect(ctx, k.rx, Y + 15, k.rw, 1, 'fog');
  }
  // Coloured end walls (each superquadra has its colour).
  rect(ctx, k.rx, k.fy, 6, k.fh - TILE, w);
  rect(ctx, k.rx + k.rw - 6, k.fy, 6, k.fh - TILE, w);
  rect(ctx, k.rx + 5, k.fy, 1, k.fh - TILE, W);
  // Pilotis: the open ground floor, columns, and a lobby wall in Athos Bulcão tiles.
  const Y = bottom * TILE;
  rect(ctx, k.rx, Y, k.rw, TILE, 'slate');
  rect(ctx, k.rx, Y, k.rw, 2, 'night');
  const dx = (b.x + b.door) * TILE;
  athos(ctx, dx - 6, Y + 3, 28, 12);
  rect(ctx, dx + 3, Y + 4, 10, 12, 'celeste');
  rect(ctx, dx + 8, Y + 4, 1, 12, 'navy');
  px(ctx, dx + 7, Y + 10, 'yellow');
  for (let x = k.rx + 3; x < k.rx + k.rw - 2; x += 12) if (Math.abs(x - dx - 8) > 14) rect(ctx, x, Y + 1, 3, 15, 'paper'), rect(ctx, x + 2, Y + 1, 1, 15, 'fog');
  rect(ctx, k.rx, Y + 14, k.rw, 2, 'stone');
}
registerBuildingStyle('brasilia-superquadra', superquadra);

// =============================================================================
// Manaus
// =============================================================================

registerLandmark('manaus-margem', {
  ...MANAUS.margem,
  paint: (ctx, X, Y) => {
    const W = MANAUS.margem.w * TILE;
    const H = MANAUS.margem.h * TILE;
    sky(ctx, X, Y, W, H, ['celeste', 'bone']);
    clouds(ctx, X, Y + 4, W, 8, 61, 6);
    // The far bank: a wall of canopy, kapok trees standing out, a muddy bank.
    canopy(ctx, X, Y + 16, W, H - 20, 7);
    for (let x = X; x < X + W; x++) {
      const t = Y + 20 + Math.round(4 * Math.sin(x / 17) + 3 * Math.sin(x / 5.3));
      for (let y = t; y < Y + H - 4; y++) if (hash(x, y) < 0.9) px(ctx, x, y, hash(x >> 2, y >> 2) < 0.3 ? 'grassDk' : 'leaf');
    }
    canopy(ctx, X, Y + 18, W, H - 24, 9);
    for (let k = 0; k < 7; k++) {
      // Samaúma: a broad flat crown above the rest.
      const cx = X + 60 + k * 160 + Math.floor(hash(k, 3) * 60);
      ellipse(ctx, cx, Y + 13, 18, 6, (x, y) => (y < Y + 11 ? 'grass' : hash(x, y) < 0.3 ? 'leaf' : 'grassDk'));
    }
    rect(ctx, X, Y + H - 4, W, 4, 'brown');
    for (let x = X; x < X + W; x += 5) px(ctx, x + (x % 3), Y + H - 3, 'sand');
  },
});

registerLandmark('manaus-rionegro', {
  ...MANAUS.rioNegro,
  paint: (ctx, X, Y) => {
    const W = MANAUS.rioNegro.w * TILE;
    const H = MANAUS.rioNegro.h * TILE;
    // Black water, like strong tea; on the right, the Solimões' sandy water meets it and won't mix.
    for (let x = X; x < X + W; x++) {
      for (let y = Y; y < Y + H; y++) {
        const edge = X + W * 0.8 + 8 * Math.sin((y - Y) / 7) + 4 * Math.sin((y - Y) / 3 + x / 40);
        const sol = x > edge;
        const band = Math.sin(y / 2.3 + Math.sin(x / 29) * 2.5 + Math.sin(x / 7)) > 0.93;
        px(ctx, x, y, sol ? (band ? 'sand' : 'brown') : band ? 'brownDk' : y > Y + H - 22 && hash(x >> 1, y) < 0.3 ? 'brownDk' : 'night');
      }
    }
    // Sky reflections and ripples.
    for (let k = 0; k < 140; k++) {
      const x = X + Math.floor(hash(k, 1) * W);
      const y = Y + 4 + Math.floor(hash(1, k) * (H - 16));
      const sol = x > X + W * 0.8;
      rect(ctx, x, y, 3 + Math.floor(hash(k, 2) * 5), 1, sol ? 'tile' : hash(k, 4) < 0.5 ? 'slate' : 'navy');
    }
    // Swirls where the two rivers meet.
    for (let y = Y + 2; y < Y + H - 10; y += 5) {
      const ex = X + W * 0.8 + 8 * Math.sin((y - Y) / 7);
      rect(ctx, ex - 4, y, 4, 1, 'brownDk');
      rect(ctx, ex, y + 2, 5, 1, 'tile');
    }
    // The floating port: pontoons and a wooden deck along our bank.
    rect(ctx, X, Y + H - 7, W, 5, 'brown');
    rect(ctx, X, Y + H - 7, W, 1, 'sand');
    for (let x = X; x < X + W; x += 6) rect(ctx, x, Y + H - 6, 1, 4, 'brownDk');
    rect(ctx, X, Y + H - 2, W, 2, 'brownDk');
    for (let x = X + 20; x < X + W; x += 96) {
      rect(ctx, x, Y + H - 12, 3, 8, 'brownDk');
      rect(ctx, x + 1, Y + H - 13, 1, 1, 'fog');
    }
  },
});

/** Teatro Amazonas: pink facade with white columns, and the dome of 36 000 tiles in green, yellow and blue. */
registerLandmark('manaus-teatro', {
  w: MANAUS.teatro.w,
  h: MANAUS.teatro.h,
  paint: (ctx, X, Y) => {
    const W = MANAUS.teatro.w * TILE;
    const H = MANAUS.teatro.h * TILE;
    const cx = X + W / 2;
    // Roof terrace (seen from above), white balustrade.
    rect(ctx, X + 6, Y + 18, W - 12, 64, 'bone');
    for (let y = Y + 22; y < Y + 80; y += 6) rect(ctx, X + 8, y, W - 16, 1, 'fog');
    rect(ctx, X + 6, Y + 18, W - 12, 2, 'paper');
    rect(ctx, X + 6, Y + 18, 2, 64, 'paper');
    rect(ctx, X + W - 8, Y + 18, 2, 64, 'fog');
    // Side pavilions' roofs, pink.
    for (const sx of [X + 8, X + W - 64]) {
      rect(ctx, sx, Y + 40, 56, 40, 'rose');
      for (let y = Y + 42; y < Y + 80; y += 4) rect(ctx, sx + 2, y, 52, 1, 'peach');
      rect(ctx, sx, Y + 40, 56, 2, 'paper');
    }
    // The drum, pink with white windows.
    const dy = Y + 70;
    rect(ctx, cx - 52, dy - 18, 104, 22, 'rose');
    rect(ctx, cx - 52, dy - 18, 104, 2, 'paper');
    rect(ctx, cx - 52, dy + 2, 104, 2, 'paper');
    for (let x = cx - 48; x < cx + 48; x += 10) {
      rect(ctx, x + 2, dy - 13, 5, 11, 'paper');
      rect(ctx, x + 3, dy - 11, 3, 8, 'navy');
    }
    // The dome: a lattice of green, yellow and blue tiles, lit from the left.
    const ry = 60;
    ellipse(ctx, cx, dy - 18, 54, ry, (x, y) => {
      const u = Math.floor((x - cx + (y - dy) * 0.9 + 400) / 5);
      const v = Math.floor((x - cx - (y - dy) * 0.9 + 400) / 5);
      const c: PaletteName = (u + v) % 3 === 0 ? 'yellow' : (u + 2 * v) % 3 === 0 ? 'blue' : 'grass';
      const shade = x > cx + 22 || (x > cx + 8 && hash(x, y) < 0.4);
      if ((x - cx + (y - dy) * 0.9) % 5 === 0 || (x - cx - (y - dy) * 0.9) % 5 === 0) return shade ? 'navy' : 'paper';
      return shade ? (c === 'yellow' ? 'orange' : c === 'blue' ? 'navy' : 'grassDk') : c;
    }, 'top');
    // Ribs and the lantern on top.
    for (const k of [-0.6, -0.2, 0.2, 0.6]) {
      for (let y = dy - 18 - ry; y < dy - 18; y++) {
        const t = (dy - 18 - y) / ry;
        px(ctx, cx + k * 54 * Math.sqrt(Math.max(0, 1 - t * t)), y, 'paper');
      }
    }
    rect(ctx, cx - 7, dy - 18 - ry - 10, 14, 12, 'paper');
    rect(ctx, cx - 5, dy - 18 - ry - 8, 3, 6, 'navy');
    rect(ctx, cx + 2, dy - 18 - ry - 8, 3, 6, 'navy');
    ellipse(ctx, cx, dy - 18 - ry - 10, 8, 6, 'grassDk', 'top');
    rect(ctx, cx, dy - 18 - ry - 22, 1, 8, 'night');
    rect(ctx, cx - 2, dy - 18 - ry - 20, 5, 1, 'night');
    // The facade: two storeys, pink, arcade below and columns above, the central portico.
    const fy = Y + 82;
    const fh = H - 82 - 10;
    rect(ctx, X, fy, W, fh, 'rose');
    rect(ctx, X, fy, W, 4, 'paper');
    rect(ctx, X, fy + 4, W, 1, 'brick');
    for (let x = X + 6; x < X + W - 10; x += 16) {
      // Upper windows between white columns.
      rect(ctx, x, fy + 6, 3, 20, 'paper');
      rect(ctx, x + 6, fy + 9, 6, 14, 'navy');
      rect(ctx, x + 6, fy + 8, 6, 1, 'paper');
      rect(ctx, x + 7, fy + 10, 1, 4, 'celeste');
      // Arcade below.
      rect(ctx, x + 4, fy + 30, 10, 16, 'night');
      ellipse(ctx, x + 9, fy + 31, 5, 3, 'night', 'top');
      rect(ctx, x + 5, fy + 36, 8, 10, 'brownDk');
      rect(ctx, x, fy + 28, 3, fh - 28, 'paper');
    }
    rect(ctx, X, fy + 26, W, 3, 'paper');
    // Central portico: a white pediment over paired columns.
    const pw = 96;
    rect(ctx, cx - pw / 2, fy - 4, pw, fh + 4, 'rose');
    for (let x = cx - pw / 2 + 2; x < cx + pw / 2; x += 12) rect(ctx, x, fy + 2, 4, fh - 2, 'paper'), rect(ctx, x + 3, fy + 2, 1, fh - 2, 'fog');
    for (let i = 0; i < 12; i++) rect(ctx, cx - pw / 2 + i * 4, fy - 4 - i, pw - i * 8, 1, i ? 'paper' : 'fog');
    rect(ctx, cx - 30, fy - 2, 60, 1, 'brick');
    rect(ctx, cx - 12, fy - 10, 24, 4, 'rose');
    label(ctx, 'TEATRO', cx - measureText('TEATRO') / 2, fy + 18, 'brickDk');
    rect(ctx, cx - pw / 2, fy + fh - 2, pw, 2, 'fog');
    // White stairs.
    for (let i = 0; i < 5; i++) rect(ctx, X + 8 + i * 2, Y + H - 10 + i * 2, W - 16 - i * 4, 2, i % 2 ? 'bone' : 'paper');
  },
});

/** Puddles on the streets after the afternoon shower and a light humid haze. */
registerLandmark('manaus-chuva', {
  ...MANAUS.chuva,
  paint: (ctx, X, Y) => {
    const W = MANAUS.chuva.w * TILE;
    alpha(ctx, 0.06, () => rect(ctx, X, Y + 48, W, MANAUS.chuva.h * TILE - 48, 'celeste'));
    for (const row of [10, 28, 39]) {
      for (let k = 0; k < 9; k++) {
        const px0 = X + 20 + Math.floor(hash(k, row) * (W - 40));
        const py = Y + (row + 0.6 + hash(row, k) * 1.8) * TILE;
        const rw = 7 + Math.floor(hash(k + 3, row) * 9);
        ellipse(ctx, px0, py, rw, 3, (x, y) => (y < py - 1 ? 'celeste' : hash(x, y) < 0.3 ? 'fog' : 'slate'));
      }
    }
  },
});

// =============================================================================
// Brasília
// =============================================================================

registerLandmark('brasilia-esplanada', {
  ...BRASILIA.esplanada,
  paint: (ctx, X, Y) => {
    const W = BRASILIA.esplanada.w * TILE;
    const H = BRASILIA.esplanada.h * TILE;
    const cx = X + W / 2;
    // The famously enormous sky.
    sky(ctx, X, Y, W, H - 22, ['celeste', 'celeste', 'celeste', 'bone']);
    clouds(ctx, X, Y + 8, W, 30, 17, 8);
    // Cerrado horizon: red earth, twisted little trees.
    const hz = Y + H - 26;
    rect(ctx, X, hz, W, 6, 'brick');
    for (let x = X; x < X + W; x += 7) if (hash(x, 5) < 0.6) rect(ctx, x, hz - 3, 4, 3, hash(x, 6) < 0.5 ? 'grassDk' : 'leaf'), px(ctx, x + 1, hz, 'brownDk');
    // The lawn of the Esplanada running up to the Congresso, ministries on both sides.
    for (let y = hz + 6; y < Y + H; y++) {
      const t = (y - hz - 6) / (Y + H - hz - 6);
      const half = 60 + t * (W / 2 - 60);
      rect(ctx, cx - half, y, half * 2, 1, hash(1, y) < 0.5 ? 'grass' : 'grassDk');
      rect(ctx, X, y, cx - half - X, 1, 'brick');
      rect(ctx, cx + half, y, X + W - cx - half, 1, 'brick');
    }
    // Ministries: identical green-glass slabs in a row, smaller towards the Congresso.
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const sw = 30 - t * 12;
      const sh = 54 - t * 24;
      const off = 480 - i * 46;
      for (const side of [-1, 1]) {
        const sx = side < 0 ? cx - off - sw : cx + off;
        const by = hz + 10 - t * 4;
        rect(ctx, sx, by - sh, sw, sh, 'grassDk');
        for (let y = by - sh + 2; y < by; y += 3) rect(ctx, sx + 1, y, sw - 2, 1, 'celeste');
        rect(ctx, sx, by - sh, sw, 1, 'paper');
        rect(ctx, side < 0 ? sx + sw - 2 : sx, by - sh, 2, sh, 'leaf');
      }
    }
    // The Congresso: the platform, the Senate's dome (left), the Chamber's bowl (right), the twin towers.
    const py = hz + 4;
    rect(ctx, cx - 160, py - 8, 320, 10, 'paper');
    rect(ctx, cx - 160, py + 2, 320, 3, 'fog');
    rect(ctx, cx - 150, py - 5, 300, 1, 'fog');
    for (let x = cx - 150; x < cx + 150; x += 10) rect(ctx, x, py - 3, 6, 3, 'slate');
    ellipse(ctx, cx - 86, py - 8, 32, 20, (x) => (x < cx - 94 ? 'paper' : x < cx - 70 ? 'bone' : 'fog'), 'top');
    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      const half = 22 + t * 24;
      rect(ctx, cx + 86 - half, py - 8 - (21 - i), half * 2, 1, i < 3 ? 'fog' : i < 8 ? 'bone' : 'paper');
    }
    ellipse(ctx, cx + 86, py - 29, 46, 5, 'fog');
    for (const tx of [cx - 17, cx + 3]) {
      rect(ctx, tx, py - 104, 14, 96, 'bone');
      rect(ctx, tx, py - 104, 4, 96, 'paper');
      for (let y = py - 102; y < py - 8; y += 3) rect(ctx, tx + 4, y, 10, 1, 'celeste');
      rect(ctx, tx + 13, py - 104, 1, 96, 'fog');
    }
    rect(ctx, cx - 17, py - 72, 34, 7, 'paper');
    rect(ctx, cx - 17, py - 66, 34, 1, 'fog');
    // Reflecting pool in front.
    rect(ctx, cx - 110, py + 6, 220, 6, 'blue');
    for (let x = cx - 104; x < cx + 104; x += 9) rect(ctx, x, py + 8, 4, 1, 'celeste');
    // A flag.
    rect(ctx, cx + 150, py - 50, 1, 50, 'stone');
    rect(ctx, cx + 151, py - 50, 14, 9, 'grass');
    rect(ctx, cx + 155, py - 48, 6, 5, 'yellow');
    rect(ctx, cx + 157, py - 47, 2, 3, 'blue');
  },
});

/** The white concrete plaza of the cathedral: big slabs with expansion joints. */
registerLandmark('brasilia-plaza', {
  w: BRASILIA.plaza.w,
  h: BRASILIA.plaza.h,
  paint: (ctx, X, Y) => {
    const W = BRASILIA.plaza.w * TILE;
    const H = BRASILIA.plaza.h * TILE;
    rect(ctx, X, Y, W, H, 'bone');
    for (let y = Y; y < Y + H; y += 24) rect(ctx, X, y, W, 1, 'fog');
    for (let x = X; x < X + W; x += 24) rect(ctx, x, Y, 1, H, 'fog');
    for (let k = 0; k < W * H / 90; k++) px(ctx, X + Math.floor(hash(k, 1) * W), Y + Math.floor(hash(1, k) * H), hash(k, 2) < 0.5 ? 'paper' : 'fog');
    // The entrance ramp going down under the pool, in shadow.
    const cx = X + W / 2 - 4;
    rect(ctx, cx - 8, Y + H - 120, 16, 44, 'stone');
    for (let y = Y + H - 120; y < Y + H - 76; y += 4) rect(ctx, cx - 8, y, 16, 1, 'slate');
  },
});

/** Catedral Metropolitana: sixteen white curves (a crown of hands) over blue glass, the pool, the evangelists, the bell tower. */
registerLandmark('brasilia-catedral', {
  w: BRASILIA.catedral.w,
  h: BRASILIA.catedral.h,
  paint: (ctx, X, Y) => {
    const W = BRASILIA.catedral.w * TILE;
    const H = BRASILIA.catedral.h * TILE;
    const cx = X + W / 2 - 4;
    const base = Y + H - 26;
    // The reflecting pool all round.
    ellipse(ctx, cx, base + 4, W / 2 + 6, 20, (x, y) => (hash(x >> 2, y) < 0.15 ? 'celeste' : 'blue'));
    ellipse(ctx, cx, base + 4, W / 2 + 6, 20, (x, y) => (y >= base + 22 ? 'paper' : null));
    ellipse(ctx, cx, base, 58, 16, 'fog');
    ellipse(ctx, cx, base - 2, 56, 15, 'bone');
    const r = (h: number) => (h < 92 ? 16 + 42 * Math.pow((92 - h) / 92, 1.5) : 16 + 24 * Math.pow((h - 92) / 46, 1.3));
    const top = 140;
    // Blue glass between the columns (Marianne Peretti's stained glass).
    for (let h = 0; h < 96; h++) {
      const rr = r(h);
      const y = base - h;
      for (let x = Math.round(cx - rr); x < cx + rr; x++) {
        const t = (x - cx) / rr;
        const g = hash(x >> 2, y >> 3);
        px(ctx, x, y, g < 0.1 ? 'celeste' : g < 0.16 ? 'grassDk' : t > 0.45 || t < -0.75 ? 'navy' : 'blue');
      }
    }
    // Angels hanging inside.
    for (const [ax, ay] of [[-12, 50], [6, 62], [16, 44]] as const) {
      rect(ctx, cx + ax, base - ay, 2, 5, 'paper');
      rect(ctx, cx + ax - 2, base - ay + 1, 6, 1, 'paper');
    }
    // The sixteen columns: back ones first, then the front ones, bright white.
    const cols = [...Array(16).keys()].map((i) => (i / 16) * Math.PI * 2 + 0.1).sort((a, b) => Math.sin(a) - Math.sin(b));
    for (const th of cols) {
      const front = Math.sin(th) > 0;
      for (let h = 0; h < top; h++) {
        const rr = r(h);
        const x = cx + rr * Math.cos(th);
        const y = base - h + rr * Math.sin(th) * 0.28;
        if (front) {
          rect(ctx, x - 2, y, 5, 1, 'paper');
          px(ctx, x + 2, y, 'fog');
        } else rect(ctx, x - 1, y, 2, 1, 'stone');
      }
      const rr = r(top);
      rect(ctx, cx + rr * Math.cos(th) - 2, base - top + rr * Math.sin(th) * 0.28 - 2, 5, 3, front ? 'paper' : 'fog');
    }
    // The ring where they meet.
    ellipse(ctx, cx, base - 92, 17, 5, (x, y) => (y < base - 92 ? 'paper' : 'fog'));
    rect(ctx, cx, base - top - 12, 1, 14, 'stone');
    rect(ctx, cx - 3, base - top - 8, 7, 1, 'stone');
    // The four evangelists in bronze at the entrance.
    for (const ex of [-34, -18, 14, 30]) {
      rect(ctx, cx + ex, base + 6, 3, 16, 'brown');
      rect(ctx, cx + ex, base + 3, 3, 3, 'brownDk');
      px(ctx, cx + ex, base + 8, 'sand');
    }
    // The bell tower: a slender cross-shaped mast with four bells.
    const bx = X + W + 4;
    rect(ctx, bx, Y - 60, 3, H + 50, 'paper');
    rect(ctx, bx + 2, Y - 60, 1, H + 50, 'fog');
    rect(ctx, bx - 10, Y - 40, 23, 3, 'paper');
    for (const [dx, dy] of [[-9, -36], [-4, -36], [6, -36], [10, -36]] as const) {
      rect(ctx, bx + dx, Y + dy, 3, 4, 'yellow');
      px(ctx, bx + dx + 1, Y + dy + 4, 'brownDk');
    }
  },
});

// =============================================================================
// Recife
// =============================================================================

registerLandmark('recife-olinda', {
  ...RECIFE.olinda,
  paint: (ctx, X, Y) => {
    const W = RECIFE.olinda.w * TILE;
    const H = RECIFE.olinda.h * TILE;
    sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
    clouds(ctx, X, Y + 6, W, 20, 23, 6);
    // The sea to the east.
    rect(ctx, X + W - 250, Y + H - 40, 250, 40, 'blue');
    for (let x = X + W - 246; x < X + W; x += 7) rect(ctx, x, Y + H - 34 + (x % 5) * 5, 4, 1, 'celeste');
    // Olinda's hill.
    const hx = X + 360;
    const f = (x: number) => Y + 44 + Math.pow(Math.abs(x - hx) / 360, 1.7) * 80;
    ridge(ctx, X, W - 240, Y + H, f, foliage(f));
    // Houses of every colour climbing it.
    const colors: PaletteName[] = ['yellow', 'celeste', 'rose', 'orange', 'grass', 'lilac', 'paper', 'blue', 'peach'];
    for (let y = Y + H - 4; y > Y + 40; y -= 9) {
      for (let x = X + 10 + ((y >> 1) % 7); x < X + W - 260; x += 13) {
        const h = hash(x, y);
        if (y < f(x + 4) + 8 || h < 0.45) continue;
        rect(ctx, x, y - 6, 8, 6, colors[Math.floor(hash(y, x) * colors.length)]!);
        rect(ctx, x - 1, y - 8, 10, 2, 'brick');
        px(ctx, x + 2, y - 4, 'night');
        px(ctx, x + 5, y - 4, 'night');
      }
    }
    // Palms everywhere.
    for (let k = 0; k < 28; k++) {
      const x = X + 10 + Math.floor(hash(k, 77) * (W - 280));
      const y = Math.max(f(x) + 14, Y + 40);
      if (y < Y + H) backdropPalm(ctx, x, Math.min(Y + H - 2, y + 10), 14 + Math.floor(hash(k, 78) * 8), hash(k, 79) < 0.5 ? -3 : 3);
    }
    // The Sé on the summit (white, one tower) and São Bento below it.
    const sx = hx - 20;
    const sy = f(hx) + 4;
    rect(ctx, sx - 2, sy - 2, 44, 3, 'fog');
    rect(ctx, sx, sy - 22, 26, 20, 'paper');
    for (let i = 0; i < 8; i++) rect(ctx, sx + i, sy - 30 + i, 26 - i * 2, 1, 'paper');
    rect(ctx, sx + 26, sy - 38, 12, 36, 'paper');
    rect(ctx, sx + 26, sy - 42, 12, 4, 'brick');
    rect(ctx, sx + 30, sy - 32, 4, 6, 'night');
    rect(ctx, sx + 10, sy - 14, 6, 12, 'brownDk');
    rect(ctx, sx + 12, sy - 22, 2, 4, 'navy');
    const bx = hx + 120;
    const by = f(bx) + 18;
    rect(ctx, bx, by - 20, 34, 18, 'paper');
    for (const tx of [bx - 6, bx + 34]) rect(ctx, tx, by - 30, 7, 28, 'paper'), rect(ctx, tx, by - 34, 7, 4, 'grassDk');
    rect(ctx, bx + 14, by - 12, 6, 10, 'brownDk');
    // Treeline at the foot.
    for (let x = X; x < X + W - 250; x += 3) rect(ctx, x, Y + H - 3 - Math.floor(hash(x, 8) * 3), 3, 4, 'leaf');
  },
});

/** Cícero Dias' compass rose on the Marco Zero plaza. */
registerLandmark('recife-marcozero', {
  ...RECIFE.marcoZero,
  paint: (ctx, X, Y) => {
    const W = RECIFE.marcoZero.w * TILE;
    const H = RECIFE.marcoZero.h * TILE;
    const cx = X + W / 2;
    const cy = Y + H / 2;
    const rx = W / 2 - 4;
    const ry = H / 2 - 6;
    ellipse(ctx, cx, cy + 2, rx + 4, ry + 4, 'stone');
    ellipse(ctx, cx, cy, rx + 3, ry + 3, 'navy');
    ellipse(ctx, cx, cy, rx, ry, 'bone');
    ellipse(ctx, cx, cy, rx * 0.82, ry * 0.82, 'paper');
    // Sixteen points, alternating long and short, each half lit, half dark.
    const colors: PaletteName[] = ['red', 'yellow', 'blue', 'grassDk'];
    for (let x = Math.round(cx - rx); x < cx + rx; x++)
      for (let y = Math.round(cy - ry); y < cy + ry; y++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const d = Math.hypot(dx, dy);
        if (d > 0.8) continue;
        const a = Math.atan2(dy, dx);
        const seg = (a + Math.PI) / ((Math.PI * 2) / 16);
        const i = Math.floor(seg);
        const f = seg - i;
        const long = i % 2 === 0;
        const reach = (long ? 0.8 : 0.5) * (1 - Math.abs(f - 0.5) * 2);
        if (d < reach + 0.06) px(ctx, x, y, d < 0.1 ? 'ink' : f < 0.5 ? colors[(i >> 1) % 4]! : long ? 'ink' : 'navy');
      }
    ellipse(ctx, cx, cy, 6, 4, 'yellow');
    // N mark and the little marker pillar.
    label(ctx, 'N', cx - 2, Y + 4, 'ink');
    rect(ctx, cx + rx - 18, cy - 24, 6, 20, 'fog');
    rect(ctx, cx + rx - 18, cy - 24, 2, 20, 'paper');
    rect(ctx, cx + rx - 20, cy - 6, 10, 3, 'stone');
  },
});

/** The sea off Boa Viagem: turquoise inside the reef, deep blue beyond, the Picão lighthouse. */
registerLandmark('recife-mar', {
  w: RECIFE.mar.w,
  h: RECIFE.mar.h,
  paint: (ctx, X, Y) => {
    const W = RECIFE.mar.w * TILE;
    const H = RECIFE.mar.h * TILE;
    const reef = (y: number) => X + 70 + Math.round(6 * Math.sin(y / 37) + 3 * Math.sin(y / 11));
    for (let y = Y; y < Y + H; y++)
      for (let x = X; x < X + W; x++) {
        const r = reef(y);
        const d = x - X;
        let c: PaletteName = d < 16 ? 'celeste' : x < r ? (hash(x >> 2, y >> 1) < 0.2 ? 'celeste' : 'blue') : x < r + 60 ? 'blue' : 'navy';
        if (Math.abs(x - r) < 4) c = hash(x, y >> 1) < 0.5 ? 'slate' : 'brownDk';
        px(ctx, x, y, c);
      }
    // Foam on the reef and along the beach.
    for (let y = Y; y < Y + H; y++) {
      const r = reef(y);
      if (hash(3, y) < 0.7) rect(ctx, r + 3, y, 1 + Math.floor(hash(y, 3) * 3), 1, 'paper');
      const sx = X + 2 + Math.round(1.5 * Math.sin(y / 5) + Math.sin(y / 13));
      rect(ctx, X, y, sx - X + 1, 1, 'paper');
      px(ctx, X + 7 + Math.round(1.5 * Math.sin(y / 7 + 2)), y, (y >> 2) % 2 ? 'celeste' : 'paper');
    }
    // Ripples.
    for (let k = 0; k < 120; k++) {
      const x = X + 20 + Math.floor(hash(k, 9) * (W - 24));
      const y = Y + Math.floor(hash(9, k) * H);
      if (Math.abs(x - reef(y)) > 6) rect(ctx, x, y, 3, 1, x < reef(y) ? 'paper' : 'celeste');
    }
    // Surf along the bottom, where the beach turns.
    for (let x = X; x < X + W; x++) rect(ctx, x, Y + H - 3 + Math.round(Math.sin(x / 5)), 1, 3, 'paper');
    // The Picão lighthouse at the reef's tip.
    const lx = reef(Y + 30) - 3;
    const ly = Y + 40;
    rect(ctx, lx - 4, ly, 14, 4, 'stone');
    rect(ctx, lx, ly - 22, 7, 22, 'paper');
    rect(ctx, lx, ly - 14, 7, 3, 'red');
    rect(ctx, lx, ly - 6, 7, 3, 'red');
    rect(ctx, lx - 1, ly - 26, 9, 4, 'night');
    rect(ctx, lx + 1, ly - 25, 5, 2, 'yellow');
  },
});

// =============================================================================
// Salvador
// =============================================================================

/** Pé-de-moleque cobbles over the Largo. */
registerLandmark('salvador-cobbles', {
  w: SALVADOR.cobbles.w,
  h: SALVADOR.cobbles.h,
  paint: (ctx, X, Y) => {
    const W = SALVADOR.cobbles.w * TILE;
    const H = SALVADOR.cobbles.h * TILE;
    rect(ctx, X, Y, W, H, 'tileLn');
    for (let y = Y; y < Y + H; y += 4)
      for (let x = X + ((y >> 2) % 2) * 3; x < X + W; x += 6) {
        const h = hash(x, y);
        rect(ctx, x, y, 5, 3, h < 0.3 ? 'fog' : h < 0.6 ? 'stone' : h < 0.85 ? 'tile' : 'tileDk');
        px(ctx, x, y, 'tileLn');
        px(ctx, x + 1, y, 'bone');
      }
  },
});

/** Igreja de Nossa Senhora do Rosário dos Pretos: the blue church on the Largo do Pelourinho. */
registerLandmark('salvador-rosario', {
  w: SALVADOR.rosario.w,
  h: SALVADOR.rosario.h,
  paint: (ctx, X, Y) => {
    const W = SALVADOR.rosario.w * TILE;
    const H = SALVADOR.rosario.h * TILE;
    const cx = X + W / 2;
    // The nave's clay roof, behind.
    const k = { rx: X + 34, ry: Y + 4, rw: W - 68, rh: 44, fy: Y + 48, fh: 0 };
    clayRoof(ctx, k);
    // Facade.
    const fy = Y + 46;
    const fb = Y + H - 12;
    rect(ctx, X + 28, fy, W - 56, fb - fy, 'blue');
    // Curly rococo pediment.
    ellipse(ctx, cx, fy + 2, 30, 18, 'blue', 'top');
    ellipse(ctx, cx, fy + 2, 30, 18, (x, y) => (Math.abs(Math.hypot((x - cx) / 30, (y - fy - 2) / 18) - 0.95) < 0.07 ? 'paper' : null), 'top');
    rect(ctx, cx - 1, fy - 24, 3, 8, 'paper');
    rect(ctx, cx - 4, fy - 21, 9, 2, 'paper');
    ellipse(ctx, cx, fy - 4, 6, 6, 'paper');
    ellipse(ctx, cx, fy - 4, 4, 4, 'celeste');
    rect(ctx, X + 28, fy + 2, W - 56, 2, 'paper');
    // Windows, door, white pilasters.
    for (const wx of [cx - 26, cx - 5, cx + 16]) {
      rect(ctx, wx, fy + 10, 10, 14, 'paper');
      rect(ctx, wx + 2, fy + 12, 6, 11, 'navy');
      rect(ctx, wx + 1, fy + 23, 8, 2, 'paper');
    }
    rect(ctx, cx - 7, fb - 26, 14, 26, 'paper');
    rect(ctx, cx - 5, fb - 23, 10, 23, 'brownDk');
    ellipse(ctx, cx, fb - 23, 5, 3, 'brownDk', 'top');
    rect(ctx, cx, fb - 22, 1, 22, 'brown');
    for (const px0 of [X + 28, cx - 18, cx + 14, X + W - 32]) rect(ctx, px0, fy + 2, 4, fb - fy - 2, 'paper');
    // Two towers with tiled bulb spires.
    for (const tx of [X + 10, X + W - 30]) {
      rect(ctx, tx, Y + 26, 20, fb - Y - 26, 'blue');
      rect(ctx, tx, Y + 26, 3, fb - Y - 26, 'paper');
      rect(ctx, tx + 17, Y + 26, 3, fb - Y - 26, 'paper');
      rect(ctx, tx + 6, Y + 34, 8, 12, 'night');
      ellipse(ctx, tx + 10, Y + 35, 4, 3, 'night', 'top');
      rect(ctx, tx + 9, Y + 38, 2, 4, 'yellow');
      rect(ctx, tx + 6, fy + 14, 8, 10, 'navy');
      rect(ctx, tx - 1, Y + 24, 22, 3, 'paper');
      ellipse(ctx, tx + 10, Y + 24, 10, 14, (x, y) => ((x + y) % 4 === 0 ? 'paper' : x < tx + 10 ? 'celeste' : 'blue'), 'top');
      rect(ctx, tx + 9, Y + 4, 2, 7, 'paper');
      rect(ctx, tx + 7, Y + 6, 6, 1, 'paper');
    }
    // Wide steps down to the Largo.
    for (let i = 0; i < 6; i++) rect(ctx, X + 6 - i, fb + i * 2, W - 12 + i * 2, 2, i % 2 ? 'fog' : 'bone');
  },
});

/** The green escarpment between Cidade Alta and Cidade Baixa. */
registerLandmark('salvador-escarpa', {
  w: SALVADOR.escarpa.w,
  h: SALVADOR.escarpa.h,
  paint: (ctx, X, Y) => {
    const W = SALVADOR.escarpa.w * TILE;
    const H = SALVADOR.escarpa.h * TILE;
    // The slope: steep, its face lit from the west, rock showing through the green.
    for (let x = X; x < X + W; x++)
      for (let y = Y; y < Y + H; y++) {
        const h = hash(x >> 1, y >> 1);
        const rock = hash((x + (y >> 1)) >> 3, y >> 3) < 0.16;
        const lit = Math.sin((x + y * 0.6) / 23) > 0.3;
        px(ctx, x, y, rock ? (lit ? 'stone' : 'slate') : h < 0.12 ? 'grass' : lit ? (h < 0.6 ? 'grass' : 'grassDk') : h < 0.55 ? 'grassDk' : 'leaf');
      }
    canopy(ctx, X, Y + 14, W, H - 34, 41);
    // Old houses perched on the slope, just below the edge.
    const colors: PaletteName[] = ['yellow', 'celeste', 'rose', 'paper', 'orange', 'grass'];
    for (let x = X + 30; x < X + W - 40; x += 37 + Math.floor(hash(x, 2) * 40)) {
      const c = pickC(colors, hash(x, 3));
      rect(ctx, x, Y + 10, 18, 16, c);
      rect(ctx, x - 1, Y + 7, 20, 4, 'brick');
      rect(ctx, x + 3, Y + 14, 4, 6, 'navy');
      rect(ctx, x + 11, Y + 14, 4, 6, 'navy');
      rect(ctx, x, Y + 26, 18, 2, 'slate');
      rect(ctx, x + 2, Y + 28, 2, 6, 'slate');
      rect(ctx, x + 14, Y + 28, 2, 6, 'slate');
    }
    canopy(ctx, X, Y + 40, W, H - 54, 43);
    // The lookout's railing along the top, the retaining wall at the foot.
    rect(ctx, X, Y, W, 3, 'paper');
    for (let x = X; x < X + W; x += 4) rect(ctx, x, Y + 3, 1, 3, 'paper');
    rect(ctx, X, Y + 6, W, 1, 'fog');
    rect(ctx, X, Y + H - 8, W, 8, 'stone');
    for (let x = X; x < X + W; x += 8) rect(ctx, x, Y + H - 8, 1, 8, 'slate');
    rect(ctx, X, Y + H - 8, W, 1, 'fog');
    rect(ctx, X, Y + H - 1, W, 1, 'slate');
  },
});

/** Elevador Lacerda: the art-deco tower against the cliff, its lower station, the walkway to the Praça. */
registerLandmark('salvador-elevador', {
  w: SALVADOR.elevador.w,
  h: SALVADOR.elevador.h,
  paint: (ctx, X, Y) => {
    const W = SALVADOR.elevador.w * TILE;
    const H = SALVADOR.elevador.h * TILE;
    const tx = X + 22;
    const tw = 36;
    const top = Y - 14;
    // Walkway from the head over to the Praça Tomé de Sousa.
    rect(ctx, tx - 30, Y - 10, 34, 12, 'bone');
    rect(ctx, tx - 30, Y - 10, 34, 2, 'paper');
    for (let x = tx - 28; x < tx; x += 5) rect(ctx, x, Y - 7, 3, 4, 'navy');
    rect(ctx, tx - 30, Y + 2, 34, 1, 'stone');
    // Lower station.
    rect(ctx, X + 2, Y + H - 30, W - 4, 30, 'bone');
    rect(ctx, X + 2, Y + H - 30, W - 4, 3, 'paper');
    for (let x = X + 6; x < X + W - 8; x += 14) {
      rect(ctx, x, Y + H - 22, 9, 20, 'navy');
      ellipse(ctx, x + 4.5, Y + H - 22, 4.5, 3, 'navy', 'top');
    }
    rect(ctx, X + 2, Y + H - 2, W - 4, 2, 'stone');
    // The tower: cream concrete with vertical grooves, lit on the left, a shadow on the cliff.
    alpha(ctx, 0.3, () => rect(ctx, tx + tw, top + 10, 10, Y + H - 30 - top - 10, 'ink'));
    rect(ctx, tx, top, tw, Y + H - 30 - top, 'cream');
    rect(ctx, tx, top, 6, Y + H - 30 - top, 'paper');
    rect(ctx, tx + tw - 5, top, 5, Y + H - 30 - top, 'creamDk');
    for (let x = tx + 9; x < tx + tw - 6; x += 5) rect(ctx, x, top + 18, 1, Y + H - 52 - top, 'creamDk');
    for (let y = top + 28; y < Y + H - 36; y += 16) rect(ctx, tx + 12, y, 12, 5, 'navy');
    // The head: wider, its windows and its name.
    rect(ctx, tx - 5, top - 6, tw + 10, 24, 'paper');
    rect(ctx, tx - 5, top + 16, tw + 10, 2, 'creamDk');
    for (let x = tx - 2; x < tx + tw + 2; x += 6) rect(ctx, x, top - 2, 4, 6, 'navy');
    rect(ctx, tx - 3, top + 8, tw + 6, 7, 'navy');
    label(ctx, 'LACERDA', tx + tw / 2 - measureText('LACERDA') / 2, top + 8, 'yellow');
    rect(ctx, tx + 2, top - 10, tw - 4, 4, 'cream');
    rect(ctx, tx + tw / 2, top - 20, 1, 10, 'stone');
    px(ctx, tx + tw / 2, top - 21, 'red');
  },
});

/** Mercado Modelo: the old customs house, pale yellow with white trims and tall arches. */
registerLandmark('salvador-mercado', {
  w: SALVADOR.mercado.w,
  h: SALVADOR.mercado.h,
  paint: (ctx, X, Y) => {
    const W = SALVADOR.mercado.w * TILE;
    const H = SALVADOR.mercado.h * TILE;
    // Roof with a long skylight, and the round rotunda at the back.
    ellipse(ctx, X + W / 2, Y + 18, 40, 18, 'cream');
    ellipse(ctx, X + W / 2, Y + 16, 36, 14, 'bone');
    rect(ctx, X + 4, Y + 18, W - 8, 34, 'fog');
    for (let y = Y + 20; y < Y + 52; y += 4) rect(ctx, X + 6, y, W - 12, 1, 'stone');
    rect(ctx, X + 30, Y + 26, W - 60, 16, 'celeste');
    for (let x = X + 30; x < X + W - 30; x += 6) rect(ctx, x, Y + 26, 1, 16, 'blue');
    rect(ctx, X + 4, Y + 18, W - 8, 2, 'paper');
    // Facade.
    const fy = Y + 52;
    rect(ctx, X, fy, W, H - 52, 'yellow');
    rect(ctx, X, fy, W, 12, 'cream');
    rect(ctx, X, fy + 12, W, 2, 'paper');
    label(ctx, 'MERCADO MODELO', X + W / 2 - measureText('MERCADO MODELO') / 2, fy + 2, 'brickDk');
    for (let x = X + 8; x < X + W - 12; x += 22) {
      rect(ctx, x, fy + 18, 14, H - 52 - 20, 'paper');
      rect(ctx, x + 2, fy + 22, 10, H - 52 - 24, 'brownDk');
      ellipse(ctx, x + 7, fy + 22, 5, 4, 'brownDk', 'top');
      rect(ctx, x + 6, fy + 24, 2, H - 52 - 26, 'brown');
      rect(ctx, x + 16, fy + 16, 3, H - 52 - 16, 'cream');
    }
    // Stalls' colours peeking out: ribbons of Bonfim at the doors.
    for (let x = X + 10; x < X + W - 12; x += 22)
      for (let i = 0; i < 4; i++) rect(ctx, x + 2 + i * 3, fy + 22, 1, 6, (['red', 'yellow', 'grass', 'celeste'] as const)[i]!);
    rect(ctx, X, Y + H - 2, W, 2, 'stone');
  },
});

/** Baía de Todos os Santos with the round Forte São Marcelo. */
registerLandmark('salvador-baia', {
  w: SALVADOR.baia.w,
  h: SALVADOR.baia.h,
  paint: (ctx, X, Y) => {
    const W = SALVADOR.baia.w * TILE;
    const H = SALVADOR.baia.h * TILE;
    for (let y = Y; y < Y + H; y++)
      for (let x = X; x < X + W; x++) px(ctx, x, y, x - X < 12 ? 'celeste' : x - X < 60 ? 'blue' : 'navy');
    for (let k = 0; k < 140; k++) rect(ctx, X + 14 + Math.floor(hash(k, 15) * (W - 18)), Y + Math.floor(hash(15, k) * H), 4, 1, hash(k, 16) < 0.5 ? 'celeste' : 'blue');
    for (let k = 0; k < 60; k++) rect(ctx, X + 14 + Math.floor(hash(k, 5) * (W - 16)), Y + Math.floor(hash(5, k) * H), 3, 1, 'paper');
    for (let y = Y; y < Y + H; y++) rect(ctx, X, y, 2 + Math.round(1.5 * Math.sin(y / 5) + Math.sin(y / 13)), 1, 'paper');
    // The foot of the escarpment meets the water at the top.
    rect(ctx, X, Y, W, 3, 'stone');
    // Forte São Marcelo.
    const fx = X + 128;
    const fy = Y + 120;
    ellipse(ctx, fx, fy + 6, 34, 12, 'navy');
    ellipse(ctx, fx, fy, 30, 11, 'stone');
    for (let y = fy; y < fy + 14; y++) rect(ctx, fx - 30, y, 60, 1, y % 3 ? 'stone' : 'slate');
    ellipse(ctx, fx, fy + 13, 30, 6, 'slate', 'bottom');
    ellipse(ctx, fx, fy, 30, 11, 'fog');
    ellipse(ctx, fx, fy, 24, 8, 'tileDk');
    for (let a = 0; a < 12; a++) rect(ctx, fx + Math.cos(a / 1.9) * 28 - 1, fy + Math.sin(a / 1.9) * 10 - 1, 3, 2, 'night');
    ellipse(ctx, fx, fy - 3, 8, 4, 'bone');
    rect(ctx, fx - 4, fy - 10, 8, 7, 'bone');
    rect(ctx, fx, fy - 22, 1, 12, 'stone');
    rect(ctx, fx + 1, fy - 22, 8, 5, 'grass');
    rect(ctx, fx + 3, fy - 21, 4, 3, 'yellow');
  },
});

void brickWall;
void line;
