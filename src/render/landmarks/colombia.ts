import type { BuildingDef } from '../../world/types';
import { CO, METROCABLE } from '../../world/countries/colombia/styles';
import { registerBuildingStyle, registerLandmark } from './registry';
import { fillGroundTex } from '../wangGround';
import { HD } from '../../art/hdArt';
import {
  alpha, backdropPalm, box, brickWall, clayRoof, clouds, doorAt, ellipse, facadeEdges, flatRoof, foliage, hash, isShop, label, line,
  measureText, pickC, px, rect, ridge, shopFront, sky, TILE, tinRoof, wallOf, waterTank, windowAt, type Ctx, type PaletteName,
} from './sudPaint';

/**
 * Colombia: Cartagena's walls and Torre del Reloj, Barranquilla's Ventana al
 * Mundo and carnival plaza, Medellín's hillside with the Metrocable and the
 * Comuna 13 escalators, the Palacio de la Cultura and Botero's figures,
 * Cali's hills with Cristo Rey, the Gato del Río and a salsa hall, and the
 * Valle de Cocora's wax palms. Plus four building styles.
 */

const FLOWERS: PaletteName[] = ['rose', 'red', 'lilac', 'rose', 'paper'];

/** HD: soft low-frequency blotches in [0,1] (no per-pixel speckle, which Scale2x turns into noise). */
const blot = (x: number, y: number, s: number): number =>
  0.5 + (Math.sin(x / s) * Math.sin(y / (s * 0.7)) + 0.6 * Math.sin((x + y) / (s * 1.7) + 1) + 0.5 * Math.sin((x - 2 * y) / (s * 2.3))) / 4.2;

// =============================================================================
// Building styles
// =============================================================================

const SIGNS_CO = { kiosco: 'TIENDA', panaderia: 'PANADERÍA', verduleria: 'FRUTERÍA', cafe: 'TINTO', carniceria: 'CARNES', veterinaria: 'VETE' };
const SIGNS_CARTAGENA = { ...SIGNS_CO, verduleria: 'FRUTAS', cafe: 'CAFÉ', kiosco: 'ARTESANÍAS' };
const SIGNS_CARIBE = { ...SIGNS_CO, kiosco: 'TIENDA', cafe: 'FRITOS', verduleria: 'JUGOS' };
const SIGNS_CAFETERO = { ...SIGNS_CO, cafe: 'CAFÉ', kiosco: 'TIENDA' };

/** Wooden balcony along a floor, bougainvillea spilling over it. */
function flowerBalcony(ctx: Ctx, x: number, y: number, w: number, wood: PaletteName, seed: number): void {
  rect(ctx, x + 1, y + 1, w - 2, 2, 'brownDk'); // roof of the balcony
  rect(ctx, x + 2, y + 9, w - 4, 1, wood);
  rect(ctx, x + 2, y + 13, w - 4, 2, wood);
  for (let i = x + 3; i < x + w - 3; i += 3) rect(ctx, i, y + 10, 1, 3, wood);
  for (let i = x + 4; i < x + w - 4; i += 8) rect(ctx, i, y + 15, 2, 1, 'brownDk');
  // Bougainvillea: a cascade of magenta-rose and green.
  const h0 = hash(seed, y);
  if (h0 < 0.75) {
    const fx = x + 2 + Math.floor(hash(y, seed) * (w - 14));
    const fw = 10 + Math.floor(h0 * 10);
    for (let i = 0; i < fw; i++)
      for (let j = 0; j < 4 + ((i * 7) % 5); j++) {
        const hh = hash(fx + i, y + j);
        px(ctx, fx + i, y + 8 + j, hh < 0.25 ? 'grassDk' : hh < 0.7 ? 'rose' : hh < 0.85 ? 'red' : 'lilac');
      }
  }
}

registerBuildingStyle('cartagena-balcon', (ctx, b, roofY, top, bottom) => {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  clayRoof(ctx, k);
  if (b.tank && k.rh >= 24) waterTank(ctx, k.rx + k.rw - 14, k.ry + 5);
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  for (let fy = top; fy < bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      rect(ctx, X + 4, Y + 1, 8, 12, 'brownDk');
      rect(ctx, X + 5, Y + 2, 3, 10, 'brown');
      rect(ctx, X + 8, Y + 2, 3, 10, 'brown');
    }
    flowerBalcony(ctx, k.rx, Y, k.rw, 'brown', b.x * 31 + fy);
  }
  const Y = bottom * TILE;
  for (let i = 0; i < b.w; i++) {
    const X = (b.x + i) * TILE;
    if (isShop(b)) break;
    if (i === b.door) {
      doorAt(ctx, X, Y, 'brown', 'paper', true);
      continue;
    }
    // Window with turned-wood bars.
    rect(ctx, X + 3, Y + 2, 10, 11, 'paper');
    rect(ctx, X + 4, Y + 3, 8, 9, 'night');
    for (let j = 5; j < 12; j += 2) rect(ctx, X + j, Y + 3, 1, 9, 'brown');
    rect(ctx, X + 3, Y + 12, 10, 1, W);
  }
  rect(ctx, k.rx, k.fy, k.rw, 2, 'paper');
  facadeEdges(ctx, k, W);
  if (isShop(b)) shopFront(ctx, b, bottom, top, SIGNS_CARTAGENA);
});

registerBuildingStyle('medellin-comuna', (ctx, b, roofY, top, bottom) => {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  flatRoof(ctx, k, 'fog', 'stone', 'stone', 'slate');
  if (k.rh >= 16) waterTank(ctx, k.rx + 3, k.ry + 4, true);
  if (k.rh >= 24 && b.w >= 2) for (let i = 18; i < k.rw - 4; i += 5) rect(ctx, k.rx + i, k.ry + 8, 3, 3, pickC(['red', 'grassDk', 'rose'] as const, hash(i, b.x)));
  // Unplastered brick upstairs, the ground floor painted.
  brickWall(ctx, k.rx, k.fy, k.rw, k.fh, 'brick', 'brickDk');
  rect(ctx, k.rx, bottom * TILE, k.rw, TILE, w === 'brick' ? 'peach' : w);
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          rect(ctx, X + 4, Y + 3, 8, 13, pickC(['grassDk', 'blue', 'red', 'navy'] as const, hash(b.x, 5)));
          rect(ctx, X + 5, Y + 5, 6, 3, 'night');
          px(ctx, X + 10, Y + 10, 'yellow');
          continue;
        }
        // Comuna 13: murals on some ground floors.
        if (hash(X, 41) < 0.35) {
          for (let j = 0; j < 14; j++) rect(ctx, X + 1 + j, Y + 2 + ((j * 3) % 5), 1, 9 - ((j * 2) % 4), pickC(['yellow', 'celeste', 'orange', 'grass', 'lilac', 'red'] as const, hash(X + j, Y)));
          continue;
        }
      }
      windowAt(ctx, X, Y, { frame: 'bone', glass: hash(X, Y) < 0.25 ? 'yellow' : 'night', flowers: hash(Y, X) < 0.7, bars: fy === bottom });
    }
    rect(ctx, k.rx, Y + 15, k.rw, 1, fy === bottom ? W : 'fog');
  }
  rect(ctx, k.rx, k.fy, k.rw, 2, 'fog');
  rect(ctx, k.rx, k.fy, 1, k.fh, 'night');
  if (isShop(b)) shopFront(ctx, b, bottom, top, SIGNS_CO);
});

registerBuildingStyle('barranquilla-caribe', (ctx, b, roofY, top, bottom) => {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  flatRoof(ctx, k, 'bone', 'fog', 'paper', 'fog');
  if (b.tank && k.rh >= 16) waterTank(ctx, k.rx + k.rw - 14, k.ry + 4, true);
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          doorAt(ctx, X, Y, pickC(['celeste', 'grassDk', 'yellow', 'paper'] as const, hash(b.x, 9)), 'paper');
          continue;
        }
      }
      // Louvred windows (persianas) in a contrasting colour.
      const sh = pickC(['paper', 'grassDk', 'blue', 'yellow'] as const, hash(b.x, fy));
      rect(ctx, X + 3, Y + 2, 10, 10, sh);
      for (let j = Y + 3; j < Y + 12; j += 2) rect(ctx, X + 4, j, 8, 1, W);
      rect(ctx, X + 3, Y + 12, 10, 1, 'paper');
    }
  }
  // Carnival bunting along the top of every facade.
  for (let x = k.rx; x < k.rx + k.rw; x += 4) {
    const c = pickC(['red', 'yellow', 'grass', 'celeste', 'orange', 'lilac'] as const, hash(x, 3));
    rect(ctx, x, k.fy + 2, 3, 2, c);
    px(ctx, x + 1, k.fy + 4, c);
  }
  rect(ctx, k.rx, k.fy + 1, k.rw, 1, 'night');
  rect(ctx, k.rx, k.fy, k.rw, 1, 'paper');
  facadeEdges(ctx, k, W);
  if (isShop(b)) shopFront(ctx, b, bottom, top, SIGNS_CARIBE);
});

/** Salento / San Antonio: white bahareque walls, every balcony and door a different strong colour, clay roofs. */
registerBuildingStyle('cafetero-bahareque', (ctx, b: BuildingDef, roofY, top, bottom) => {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  clayRoof(ctx, k);
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  const wood = pickC(['red', 'blue', 'grassDk', 'yellow', 'orange', 'celeste', 'lilacDk'] as const, hash(b.x, 17));
  const wood2 = pickC(['yellow', 'red', 'celeste', 'grass', 'orange'] as const, hash(b.x, 19));
  for (let fy = top; fy < bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) windowAt(ctx, (b.x + i) * TILE, Y, { frame: wood, glass: 'night', shutters: wood2 });
    // Carved wooden balcony rail.
    rect(ctx, k.rx + 1, Y + 9, k.rw - 2, 1, wood);
    for (let x = k.rx + 2; x < k.rx + k.rw - 2; x += 3) rect(ctx, x, Y + 10, 2, 4, x % 2 ? wood : wood2);
    rect(ctx, k.rx + 1, Y + 14, k.rw - 2, 1, wood);
  }
  const Y = bottom * TILE;
  for (let i = 0; i < b.w; i++) {
    const X = (b.x + i) * TILE;
    if (isShop(b)) break;
    if (i === b.door) doorAt(ctx, X, Y, wood, wood2);
    else windowAt(ctx, X, Y, { frame: wood2, glass: 'navy', bars: true, flowers: hash(X, 3) < 0.5 });
  }
  // Coloured plinth (the zócalo).
  rect(ctx, k.rx, Y + 12, k.rw, 4, wood);
  facadeEdges(ctx, k, W, wood);
  if (isShop(b)) shopFront(ctx, b, bottom, top, SIGNS_CAFETERO);
});

// =============================================================================
// Water (the Magdalena, the río Cali; the Caribbean is plain sea: GeneratedArea.waters)
// =============================================================================

/** Water with ripples: `bands` from far (top) to near (bottom); skip(tileX) leaves bridges alone. */
function water(ctx: Ctx, X: number, Y: number, W: number, H: number, bands: PaletteName[], ripple: PaletteName, skip: (i: number) => boolean = () => false): void {
  for (let x = X; x < X + W; x++) {
    if (skip(Math.floor((x - X) / TILE))) continue;
    for (let y = Y; y < Y + H; y++) {
      const t = Math.min(bands.length - 1, Math.floor(((y - Y) / H) * bands.length));
      const r = hash(x >> 3, y) < 0.12 && (x + y * 3) % 8 < 4;
      px(ctx, x, y, r ? ripple : bands[t]!);
    }
  }
}

registerLandmark('barranquilla-magdalena', {
  ...CO.magdalena,
  paint: (ctx, X, Y) => {
    const W = CO.magdalena.w * TILE;
    const H = CO.magdalena.h * TILE;
    // Brown river water meeting the blue sea at Bocas de Ceniza.
    // HD: the sea and the river as 32px water (tools/pixellab/terrain_hd.py), the silt lines left to the texture.
    if (!(HD && fillGroundTex(ctx, 'water-sea', X, Y, W, 3 * TILE))) water(ctx, X, Y, W, 3 * TILE, ['blue', 'tileLn', 'brown'], 'sand');
    // The Magdalena is heavy with silt (PixelLab brown water when loaded).
    if (!fillGroundTex(ctx, 'water-plata', X, Y + 3 * TILE, W, H - 3 * TILE)) water(ctx, X, Y + 3 * TILE, W, H - 3 * TILE, ['brown'], 'sand');
    if (!HD) for (let y = Y + 3 * TILE; y < Y + H; y += 5) rect(ctx, X + 20 + Math.floor(hash(y, 1) * (W - 40)), y, 6 + Math.floor(hash(1, y) * 8), 1, 'tileLn');
    // Floating water hyacinth (taruya) drifting down.
    for (let k = 0; k < 14; k++) {
      const x = X + 12 + Math.floor(hash(k, 5) * (W - 24));
      const y = Y + 60 + Math.floor(hash(5, k) * (H - 70));
      ellipse(ctx, x, y, 4, 2, (xx, yy) => (hash(xx, yy) < 0.2 ? 'lilac' : 'grassDk'));
    }
    rect(ctx, X, Y + 5 * TILE, 2, H - 5 * TILE, 'stone');
    rect(ctx, X + 2, Y + 5 * TILE, 1, H - 5 * TILE, 'brownDk');
  },
});

registerLandmark('cali-rio', {
  ...CO.caliRio,
  paint: (ctx, X, Y) => {
    const W = CO.caliRio.w * TILE;
    const H = CO.caliRio.h * TILE;
    const bridge = (i: number) => i % 23 <= 2 || i >= 69;
    water(ctx, X, Y, W, H, ['grassDk', 'blue', 'celeste'], 'paper', bridge);
    // Round stones in the shallow river, stone banks.
    for (let k = 0; k < 60; k++) {
      const x = X + Math.floor(hash(k, 21) * W);
      if (bridge(Math.floor((x - X) / TILE))) continue;
      ellipse(ctx, x, Y + 6 + hash(21, k) * (H - 10), 3, 2, (xx, yy) => (yy < Y + 6 + hash(21, k) * (H - 10) ? 'fog' : 'stone'));
    }
    for (let x = X; x < X + W; x++) {
      if (bridge(Math.floor((x - X) / TILE))) continue;
      px(ctx, x, Y, 'stone');
      px(ctx, x, Y + H - 1, 'slate');
    }
    // Bridge railings.
    for (const i of [0, 23, 46, 69]) {
      const x0 = X + i * TILE;
      for (const x of [x0, x0 + 3 * TILE - 2]) {
        rect(ctx, x, Y - 2, 2, H + 4, 'fog');
        for (let y = Y; y < Y + H; y += 4) px(ctx, x + (x === x0 ? 2 : -1), y, 'stone');
      }
    }
  },
});

// =============================================================================
// Cartagena
// =============================================================================

/** A garita: the walls' round sentry box with its little dome. */
function garita(ctx: Ctx, cx: number, base: number): void {
  rect(ctx, cx - 7, base - 18, 14, 20, 'sand');
  rect(ctx, cx - 7, base - 18, 3, 20, 'tile');
  rect(ctx, cx + 4, base - 18, 3, 20, 'brown');
  rect(ctx, cx - 1, base - 13, 2, 6, 'night');
  rect(ctx, cx - 8, base - 20, 16, 3, 'tile');
  ellipse(ctx, cx, base - 20, 7, 6, (x) => (x < cx - 2 ? 'tile' : x > cx + 3 ? 'brown' : 'sand'), 'top');
  rect(ctx, cx - 1, base - 29, 2, 4, 'sand');
  rect(ctx, cx - 7, base + 2, 14, 2, 'brown');
}

registerLandmark('cartagena-murallas', {
  ...CO.murallas,
  paint: (ctx, X, Y) => {
    const W = CO.murallas.w * TILE;
    const H = CO.murallas.h * TILE;
    const gate0 = X + 23 * TILE;
    const gate1 = X + 26 * TILE;
    for (let x = X; x < X + W; x++) {
      if (x >= gate0 && x < gate1) continue;
      // Top walkway (lighter), parapet, then the sloped stone face.
      for (let y = Y; y < Y + H; y++) {
        const t = y - Y;
        let c: PaletteName;
        if (t < 3) c = 'tile';
        else if (t < 5) c = 'tileLn';
        else if (t < 12) c = hash(x >> 2, y >> 1) < 0.08 ? 'grass' : 'tileDk';
        else {
          const row = Math.floor((t - 12) / 6);
          const joint = (t - 12) % 6 === 5 || (x + row * 7) % 14 === 0;
          c = joint ? 'brown' : hash(x >> 3, row) < 0.3 ? 'sand' : hash(x >> 3, row + 9) < 0.4 ? 'tileLn' : 'tileDk';
        }
        px(ctx, x, y, c);
      }
    }
    // Crenels on the parapet and moss streaks.
    for (let x = X; x < X + W; x += 10) if (x + 6 < gate0 || x >= gate1) rect(ctx, x, Y - 3, 6, 3, 'tile');
    for (let x = X + 5; x < X + W; x += 37) if (x < gate0 - 4 || x > gate1) rect(ctx, x, Y + 13, 1, 18, 'grassDk');
    // Garitas at the corners of the bastions.
    for (const t of [3, 15, 33, 47, 60, 69]) garita(ctx, X + t * TILE, Y + 6);
    // Cannons pointing out to the Caribbean.
    for (const t of [9, 40, 54]) {
      rect(ctx, X + t * TILE, Y - 6, 10, 4, 'night');
      rect(ctx, X + t * TILE - 2, Y - 7, 3, 6, 'slate');
    }
    // The gate: a cobbled passage, stone jambs and a lintel with a coat of arms.
    for (let y = Y; y < Y + H; y++)
      for (let x = gate0; x < gate1; x++) px(ctx, x, y, (x >> 2) % 2 === (y >> 2) % 2 ? 'tile' : hash(x >> 2, y >> 2) < 0.5 ? 'tileDk' : 'tileLn');
    alpha(ctx, 0.25, () => rect(ctx, gate0, Y, gate1 - gate0, 10, 'night'));
    rect(ctx, gate0 - 4, Y - 4, 4, H + 4, 'sand');
    rect(ctx, gate1, Y - 4, 4, H + 4, 'brown');
    rect(ctx, gate0 - 4, Y - 8, gate1 - gate0 + 8, 6, 'tile');
    rect(ctx, gate0 - 4, Y - 2, gate1 - gate0 + 8, 1, 'brown');
    rect(ctx, (gate0 + gate1) / 2 - 3, Y - 8, 6, 6, 'yellow');
  },
});

/**
 * The Torre del Reloj is two y-sorted sprites so you stay visible walking
 * through its main arch: the building with the arch cut out (sorting at the
 * front of its footprint) and the dark passage behind it (sorting at the back),
 * so in the passage you are drawn between the two.
 */
const RELOJ_ARCH = { x0: 32, x1: 64, y0: -16 } as const;
function relojOpening(ctx: Ctx, X: number, Y: number, c: PaletteName): void {
  const r = (RELOJ_ARCH.x1 - RELOJ_ARCH.x0) / 2;
  ellipse(ctx, X + RELOJ_ARCH.x0 + r, Y + RELOJ_ARCH.y0 + r, r, r, c, 'top');
  rect(ctx, X + RELOJ_ARCH.x0, Y + RELOJ_ARCH.y0 + r, 2 * r, 32 - RELOJ_ARCH.y0 - r, c);
}

registerLandmark('cartagena-reloj-arco', {
  ...CO.reloj,
  paint: (ctx, X, Y) => {
    relojOpening(ctx, X, Y, 'night');
    // Light falling through the main arch.
    alpha(ctx, 0.35, () => rect(ctx, X + 34, Y + 20, 28, 12, 'yellow'));
  },
});

registerLandmark('cartagena-reloj', {
  ...CO.reloj,
  paint: (ctx, X, Y) => {
    paintReloj(ctx, X, Y);
    // Cut the main arch out: the passage is 'cartagena-reloj-arco', drawn behind you.
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    relojOpening(ctx, X, Y, 'night');
    ctx.restore();
  },
});

function paintReloj(ctx: Ctx, X: number, Y: number): void {
  {
    const W = CO.reloj.w * TILE;
    const cx = X + W / 2;
    // Gate building: three arches, the middle one open (you walk through it).
    rect(ctx, X, Y - 44, W, 76, 'cream');
    rect(ctx, X, Y - 44, 4, 76, 'paper');
    rect(ctx, X + W - 4, Y - 44, 4, 76, 'creamDk');
    rect(ctx, X, Y - 46, W, 4, 'paper');
    rect(ctx, X, Y - 20, W, 3, 'paper');
    const arch = (x0: number, x1: number, y0: number, open: boolean) => {
      const r = (x1 - x0) / 2;
      ellipse(ctx, x0 + r, y0 + r, r + 2, r + 2, 'paper', 'top');
      ellipse(ctx, x0 + r, y0 + r, r, r, open ? 'night' : 'creamDk', 'top');
      rect(ctx, x0, y0 + r, x1 - x0, Y + 32 - y0 - r, open ? 'night' : 'creamDk');
      if (!open) rect(ctx, x0 + 3, y0 + r + 4, x1 - x0 - 6, Y + 28 - y0 - r - 4, 'yellow');
    };
    arch(X + 32, X + 64, Y - 16, true);
    arch(X + 8, X + 24, Y - 4, false);
    arch(X + W - 24, X + W - 8, Y - 4, false);
    // The tower: yellow with white cornices, the clock.
    const tx = cx - 22;
    rect(ctx, tx, Y - 98, 44, 54, 'yellow');
    rect(ctx, tx, Y - 98, 4, 54, 'paper');
    rect(ctx, tx + 40, Y - 98, 4, 54, 'orange');
    rect(ctx, tx - 2, Y - 100, 48, 4, 'paper');
    rect(ctx, tx - 2, Y - 50, 48, 4, 'paper');
    ellipse(ctx, cx, Y - 74, 12, 12, 'paper');
    ellipse(ctx, cx, Y - 74, 10, 10, 'bone');
    for (let a = 0; a < 12; a++) px(ctx, cx + Math.round(Math.cos((a * Math.PI) / 6) * 8), Y - 74 + Math.round(Math.sin((a * Math.PI) / 6) * 8), 'night');
    line(ctx, cx, Y - 74, cx, Y - 81, 1, 'night');
    line(ctx, cx, Y - 74, cx + 5, Y - 72, 1, 'night');
    // Belfry with arched openings, then the little cupola and its spire.
    rect(ctx, cx - 15, Y - 116, 30, 16, 'yellow');
    rect(ctx, cx - 15, Y - 116, 3, 16, 'paper');
    rect(ctx, cx + 12, Y - 116, 3, 16, 'orange');
    for (const ox of [-8, 3]) {
      rect(ctx, cx + ox, Y - 112, 5, 10, 'night');
      px(ctx, cx + ox + 2, Y - 108, 'sand');
    }
    rect(ctx, cx - 17, Y - 118, 34, 3, 'paper');
    ellipse(ctx, cx, Y - 118, 11, 8, (x) => (x < cx - 3 ? 'paper' : x > cx + 4 ? 'creamDk' : 'bone'), 'top');
    rect(ctx, cx - 1, Y - 128, 2, 4, 'slate');
    px(ctx, cx, Y - 128, 'yellow');
    // Little urns on the corners.
    for (const x of [X + 2, X + W - 6, tx, tx + 40]) rect(ctx, x, x < tx || x > tx + 40 ? Y - 51 : Y - 105, 4, 5, 'paper');
  }
}

// =============================================================================
// Barranquilla
// =============================================================================

const WAYUU: PaletteName[] = ['red', 'yellow', 'orange', 'celeste', 'blue', 'grass', 'lilac', 'rose', 'navy', 'paper', 'red', 'yellow'];

registerLandmark('barranquilla-ventana', {
  ...CO.ventana,
  paint: (ctx, X, Y) => {
    // Plinth.
    rect(ctx, X - 4, Y + 2, 72, 14, 'fog');
    rect(ctx, X - 4, Y + 2, 72, 2, 'bone');
    rect(ctx, X - 4, Y + 14, 72, 2, 'stone');
    const x0 = X + 4;
    const x1 = X + 60;
    const y0 = Y - 124;
    const y1 = Y + 4;
    const inside = (x: number, y: number) => x >= X + 17 && x < X + 47 && y >= Y - 102 && y < Y - 14;
    // The frame: triangles of colour like a woven mochila, a darker side for depth.
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        if (inside(x, y)) continue;
        const cx = Math.floor((x - x0) / 7);
        const cy = Math.floor((y - y0) / 7);
        const lx = (x - x0) % 7;
        const ly = (y - y0) % 7;
        const upper = (cx + cy) % 2 ? lx > ly : lx + ly < 6;
        const c = WAYUU[Math.floor(hash(cx * 2 + (upper ? 1 : 0), cy) * WAYUU.length)]!;
        px(ctx, x, y, lx === 6 || ly === 6 ? 'night' : c);
      }
    // Edges.
    rect(ctx, x0, y0, x1 - x0, 1, 'night');
    rect(ctx, x0, y0, 1, y1 - y0, 'night');
    rect(ctx, x1 - 1, y0, 1, y1 - y0, 'night');
    rect(ctx, x1, y0 + 3, 4, y1 - y0 - 3, 'slate');
    rect(ctx, X + 17, Y - 102, 30, 1, 'night');
    rect(ctx, X + 17, Y - 102, 1, 88, 'night');
    rect(ctx, X + 46, Y - 102, 1, 88, 'night');
    rect(ctx, X + 17, Y - 15, 30, 1, 'night');
    // Inner reveal (the frame's thickness seen through the window).
    rect(ctx, X + 18, Y - 101, 4, 86, 'slate');
  },
});

registerLandmark('barranquilla-guirnaldas', {
  ...CO.guirnaldas,
  paint: (ctx, X, Y) => {
    const W = CO.guirnaldas.w * TILE;
    // Confetti on the brick.
    for (let k = 0; k < W / 3; k++) {
      const x = X + Math.floor(hash(k, 1) * W);
      const y = Y + 4 + Math.floor(hash(1, k) * 58);
      px(ctx, x, y, pickC(['red', 'yellow', 'grass', 'celeste', 'lilac', 'orange'] as const, hash(k, 7)));
    }
    // The motto painted across the plaza.
    const text = '¡QUIEN LO VIVE ES QUIEN LO GOZA!';
    const tw = measureText(text);
    for (const x of [X + 60, X + W - tw - 120]) {
      rect(ctx, x - 4, Y + 25, tw + 8, 13, 'night');
      label(ctx, text, x, Y + 27, 'yellow');
    }
    // Bunting: strings of little flags from pole to pole.
    for (let p = 0; p <= 8; p++) {
      const xp = X + 8 + p * ((W - 16) / 8);
      rect(ctx, xp - 1, Y - 14, 2, 22, 'slate');
      if (p === 8) break;
      const xn = xp + (W - 16) / 8;
      for (let x = xp; x < xn; x++) {
        const t = (x - xp) / (xn - xp);
        const y = Y - 13 + Math.sin(t * Math.PI) * 9;
        px(ctx, x, y, 'night');
        if ((x - xp) % 6 === 2) {
          const c = pickC(['red', 'yellow', 'grass', 'celeste', 'orange', 'lilac', 'paper'] as const, hash(x, p));
          rect(ctx, x, y + 1, 4, 2, c);
          rect(ctx, x + 1, y + 3, 2, 2, c);
        }
      }
    }
  },
});

// =============================================================================
// Medellín
// =============================================================================

registerLandmark('medellin-ladera', {
  ...CO.ladera,
  paint: (ctx, X, Y) => {
    const W = CO.ladera.w * TILE;
    const H = CO.ladera.h * TILE;
    sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
    clouds(ctx, X + W * 0.45, Y + 8, W * 0.5, 30, 31, 3);
    // The valley's far side, then the slope rising to the left.
    ridge(ctx, X + W * 0.4, W * 0.6, Y + H, (x) => Y + 70 + 10 * Math.sin(x / 37), (x, y) => ((HD ? blot(x, y, 9) < 0.3 : hash(x >> 1, y >> 1) < 0.2) ? 'grassDk' : 'leaf'));
    // The comunas climbing the far side of the valley too, small with distance.
    for (let y = Y + H - 4; y > Y + 74; y -= 5)
      for (let x = X + W * 0.4 + ((y >> 2) % 2) * 3; x < X + W - 4; x += 7) {
        const h = hash(x, y + 3);
        if (y - 4 < Y + 72 + 10 * Math.sin(x / 37) + 3 || h < 0.25) continue;
        rect(ctx, x, y - 4, 5, 4, h < 0.7 ? 'brick' : pickC(['peach', 'bone', 'yellow', 'celeste'] as const, hash(y, x)));
        rect(ctx, x, y - 4, 5, 1, 'fog');
        if (!HD) px(ctx, x + 1, y - 2, 'night');
      }
    const top = (x: number) => Y + 6 + Math.pow((x - X) / W, 1.4) * (H - 70) + 4 * Math.sin(x / 19);
    ridge(ctx, X, W, Y + H, top, HD ? (x, y) => (blot(x, y, 11) < 0.28 ? 'grassDk' : 'leaf') : foliage(top, 'grassDk', 'leaf', 'leaf'));
    const esc0 = X + 15 * TILE;
    const esc1 = X + 17 * TILE;
    const stair = (x: number, y: number) => (x >= esc0 - 6 && x < esc1 + 6 && y > Y + 14) || (y < Y + 50 && x > X + 150 && x < X + 340);
    const ox = X - 3 * TILE;
    const stationB = { x: ox + METROCABLE.x0 - 24, y: Y + METROCABLE.y0 - 14 };
    // Brick houses stacked up the slope: some painted, flowers, blue tanks.
    for (let y = Y + H - 2; y > Y + 10; y -= 9) {
      for (let x = X + ((y >> 3) % 2) * 6; x < X + W - 6; x += 11 + Math.floor(hash(x, y) * 4)) {
        const h = hash(x, y);
        const w = 9 + Math.floor(h * 5);
        if (y - 9 < top(x + w / 2) + 2 || h < 0.08) continue;
        if (stair(x, y) || stair(x + w, y)) continue;
        if (x + w > stationB.x - 4 && y > stationB.y - 6) continue;
        const wall: PaletteName = h < (HD ? 0.66 : 0.55) ? 'brick' : h < (HD ? 0.78 : 0.65) ? 'brickDk' : pickC(['yellow', 'celeste', 'rose', 'paper', 'grass', 'orange'] as const, hash(y, x));
        rect(ctx, x, y - 8, w, 9, wall);
        if (wall === 'brick' && !HD) for (let j = y - 6; j < y; j += 3) rect(ctx, x, j, w, 1, 'brickDk');
        if (HD) rect(ctx, x + w - 1, y - 8, 1, 9, wall === 'brick' ? 'brickDk' : 'stone'); // HD: a shaded side reads as a box
        rect(ctx, x, y - 9, w, 2, hash(x, 2) < 0.5 ? 'fog' : 'stone');
        rect(ctx, x + 2, y - 5, 2, 3, h > 0.8 ? 'yellow' : 'night');
        if (w > 11) rect(ctx, x + w - 5, y - 5, 2, 3, 'night');
        if (!HD && hash(x, 5) < 0.4) for (let j = 0; j < 3; j++) px(ctx, x + 1 + j, y - 2, pickC(FLOWERS, hash(x + j, y)));
        if (hash(x, 6) < 0.15) rect(ctx, x + w - 4, y - 13, 4, 4, 'blue');
      }
    }
    // Comuna 13 escalators: steps under orange canopies, murals on the side walls.
    for (let y = Y + 2 * TILE; y < Y + H; y++) {
      rect(ctx, esc0, y, esc1 - esc0, 1, (y >> 1) % 2 ? 'fog' : 'stone');
      px(ctx, esc0 + 15, y, 'slate');
    }
    for (let y = Y + 3 * TILE; y < Y + H; y += 20) {
      rect(ctx, esc0 - 4, y, 4, 12, 'orange');
      rect(ctx, esc1, y, 4, 12, 'brick');
      rect(ctx, esc0 - 4, y, esc1 - esc0 + 8, 2, 'orange');
    }
    for (let y = Y + 2 * TILE; y < Y + H; y += 6) {
      const c1 = pickC(['yellow', 'celeste', 'lilac', 'grass', 'red', 'orange'] as const, hash(y, 1));
      const c2 = pickC(['yellow', 'celeste', 'lilac', 'grass', 'red', 'orange'] as const, hash(y, 2));
      rect(ctx, esc0 - 6, y, 2, 6, c1);
      rect(ctx, esc1 + 4, y, 2, 6, c2);
    }
    // The mirador at the top, and its sign.
    const m0 = X + 10 * TILE;
    rect(ctx, m0, Y + TILE, 11 * TILE, 2 * TILE, 'brown');
    for (let x = m0; x < m0 + 11 * TILE; x += 4) rect(ctx, x, Y + TILE, 1, 2 * TILE, 'brownDk');
    rect(ctx, m0, Y + TILE - 2, 11 * TILE, 2, 'night');
    for (let x = m0; x < m0 + 11 * TILE; x += 6) rect(ctx, x, Y + TILE - 6, 1, 5, 'night');
    rect(ctx, m0 + 2, Y + 3, measureText('COMUNA 13') + 6, 11, 'yellow');
    label(ctx, 'COMUNA 13', m0 + 5, Y + 4, 'night');
    // Metrocable: pylons, the cable, the stations at both ends.
    const at = (t: number) => ({ x: ox + METROCABLE.x0 + (METROCABLE.x1 - METROCABLE.x0) * t, y: Y + METROCABLE.y0 + (METROCABLE.y1 - METROCABLE.y0) * t });
    for (const t of [0.3, 0.62]) {
      const p = at(t);
      const foot = Math.max(p.y + 20, top(p.x) + 14);
      for (let y = p.y + 2; y < foot; y++) {
        px(ctx, p.x - 2 - Math.floor((y - p.y) / 10), y, 'stone');
        px(ctx, p.x + 2 + Math.floor((y - p.y) / 10), y, 'slate');
        if ((y - p.y) % 6 === 0) rect(ctx, p.x - 2 - Math.floor((y - p.y) / 10), y, 5 + 2 * Math.floor((y - p.y) / 10), 1, 'stone');
      }
      rect(ctx, p.x - 6, p.y, 13, 3, 'slate');
    }
    const a = at(0);
    const b = at(1);
    line(ctx, a.x, a.y, b.x, b.y, 1, 'night');
    line(ctx, a.x, a.y + 3, b.x, b.y + 3, 1, 'slate');
    // Bottom station (Acevedo-like): white shell, green band.
    rect(ctx, a.x - 20, a.y - 6, 44, 36, 'bone');
    rect(ctx, a.x - 20, a.y - 8, 44, 4, 'paper');
    rect(ctx, a.x - 20, a.y + 4, 44, 4, 'grassDk');
    rect(ctx, a.x - 14, a.y + 12, 32, 12, 'navy');
    label(ctx, 'METRO', a.x - 13, a.y + 13, 'paper');
    rect(ctx, b.x - 14, b.y - 6, 28, 18, 'bone');
    rect(ctx, b.x - 14, b.y - 8, 28, 3, 'paper');
    rect(ctx, b.x - 14, b.y + 2, 28, 3, 'grassDk');
  },
});

registerLandmark('medellin-palacio', {
  ...CO.palacio,
  paint: (ctx, X, Y) => {
    const W = CO.palacio.w * TILE;
    const H = CO.palacio.h * TILE;
    const roofH = 22;
    // Slate roofs with pinnacles, the central dome.
    rect(ctx, X, Y, W, roofH, 'slate');
    for (let x = X + 2; x < X + W; x += 6) rect(ctx, x, Y + 2, 1, roofH - 4, 'night');
    ellipse(ctx, X + W / 2, Y + roofH, 22, 20, (x) => (x < X + W / 2 - 6 ? 'stone' : 'slate'), 'top');
    rect(ctx, X + W / 2 - 1, Y, 2, 4, 'yellow');
    // Facade: the black-and-white stripes of the Palacio de la Cultura.
    for (let y = Y + roofH; y < Y + H; y++) rect(ctx, X, y, W, 1, Math.floor((y - Y - roofH) / 4) % 2 ? 'night' : 'paper');
    // Pointed-arch windows in two rows, a central portal.
    for (let x = X + 10; x < X + W - 10; x += 20) {
      for (const wy of [Y + roofH + 6, Y + roofH + 30]) {
        if (wy > Y + roofH + 20 && Math.abs(x + 4 - (X + W / 2)) < 14) continue;
        rect(ctx, x, wy + 3, 9, 14, 'paper');
        rect(ctx, x + 1, wy + 4, 7, 13, 'navy');
        px(ctx, x + 4, wy + 1, 'paper');
        rect(ctx, x + 3, wy + 2, 3, 2, 'paper');
        rect(ctx, x + 4, wy + 4, 1, 13, 'paper');
      }
    }
    const cx = X + W / 2;
    rect(ctx, cx - 12, Y + H - 28, 24, 28, 'paper');
    rect(ctx, cx - 9, Y + H - 22, 18, 22, 'brownDk');
    rect(ctx, cx - 5, Y + H - 28, 10, 6, 'paper');
    rect(ctx, cx - 1, Y + H - 22, 2, 22, 'brown');
    // Pinnacles along the cornice.
    for (let x = X; x <= X + W - 4; x += 16) {
      rect(ctx, x, Y + roofH - 6, 4, 8, 'paper');
      px(ctx, x + 1, Y + roofH - 8, 'paper');
      px(ctx, x + 2, Y + roofH - 8, 'paper');
    }
    rect(ctx, X, Y + roofH, W, 2, 'stone');
    rect(ctx, X, Y + H - 2, W, 2, 'stone');
  },
});

/** Botero's figures: bronze, round, on stone plinths (a woman, a horse, a bird, by tile x). */
registerLandmark('medellin-botero', {
  ...CO.botero,
  paint: (ctx, X, Y, p) => {
    rect(ctx, X + 1, Y + 2, 30, 13, 'fog');
    rect(ctx, X + 1, Y + 2, 30, 2, 'bone');
    rect(ctx, X + 1, Y + 13, 30, 2, 'stone');
    const bronze = (cx: number, cy: number) => (x: number, y: number): PaletteName =>
      x < cx - 3 && y < cy ? 'sand' : x > cx + 4 || y > cy + 4 ? 'brownDk' : 'brown';
    const v = Math.floor(p.x / 6) % 3;
    const cx = X + 16;
    if (v === 0) {
      // A plump woman, hand on hip.
      ellipse(ctx, cx, Y - 14, 11, 15, bronze(cx, Y - 14));
      ellipse(ctx, cx, Y - 33, 6, 6, bronze(cx, Y - 33));
      rect(ctx, cx - 3, Y - 40, 6, 3, 'brownDk');
      ellipse(ctx, cx - 12, Y - 16, 4, 7, bronze(cx - 12, Y - 18));
      ellipse(ctx, cx + 12, Y - 18, 4, 6, bronze(cx + 12, Y - 20));
      ellipse(ctx, cx - 4, Y + 1, 4, 3, 'brownDk');
      ellipse(ctx, cx + 5, Y + 1, 4, 3, 'brownDk');
    } else if (v === 1) {
      // The horse.
      ellipse(ctx, cx - 2, Y - 14, 14, 10, bronze(cx - 2, Y - 14));
      ellipse(ctx, cx + 12, Y - 26, 5, 8, bronze(cx + 12, Y - 26));
      ellipse(ctx, cx + 15, Y - 32, 6, 4, bronze(cx + 15, Y - 32));
      for (const lx of [cx - 11, cx - 5, cx + 3, cx + 8]) rect(ctx, lx, Y - 7, 4, 9, 'brownDk');
      rect(ctx, cx - 16, Y - 18, 3, 10, 'brownDk');
      px(ctx, cx + 18, Y - 33, 'night');
    } else {
      // The bird.
      ellipse(ctx, cx, Y - 14, 13, 12, bronze(cx, Y - 14));
      ellipse(ctx, cx + 10, Y - 27, 6, 5, bronze(cx + 10, Y - 27));
      rect(ctx, cx + 16, Y - 27, 5, 2, 'sand');
      ellipse(ctx, cx - 5, Y - 15, 7, 5, 'brownDk', 'bottom');
      rect(ctx, cx - 3, Y - 2, 2, 4, 'brownDk');
      rect(ctx, cx + 3, Y - 2, 2, 4, 'brownDk');
      px(ctx, cx + 12, Y - 28, 'night');
    }
  },
});

// =============================================================================
// Cali
// =============================================================================

registerLandmark('cali-cerros', {
  ...CO.cerros,
  paint: (ctx, X, Y) => {
    const W = CO.cerros.w * TILE;
    const H = CO.cerros.h * TILE;
    sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
    clouds(ctx, X, Y + 6, W, 24, 77, 5);
    // The Farallones far away, blue.
    const far = (x: number) => Y + 58 + 8 * Math.sin(x / 53) + 5 * Math.sin(x / 17);
    ridge(ctx, X, W, Y + H, far, (x) => (far(x + 3) < far(x - 3) ? 'fog' : 'stone'));
    alpha(ctx, 0.4, () => ridge(ctx, X, W, Y + H, far, () => 'bone'));
    // Green hills: Tres Cruces on the left, Cristo Rey's hill right of centre.
    const cr = X + Math.round(W * 0.64);
    const tc = X + Math.round(W * 0.2);
    const hill = (x: number) => Y + Math.min(H - 18 + 6 * Math.sin(x / 31), 68 + Math.abs(x - cr) * 0.45, 70 + Math.abs(x - tc) * 0.5);
    ridge(ctx, X, W, Y + H, hill, foliage(hill));
    // Las Tres Cruces.
    for (const dx of [-8, 0, 8]) {
      const top = hill(tc + dx) - (dx === 0 ? 16 : 12);
      rect(ctx, tc + dx, top, 2, dx === 0 ? 16 : 12, 'paper');
      rect(ctx, tc + dx - 3, top + 3, 8, 2, 'paper');
    }
    // Cristo Rey: arms wide open over the city.
    const base = hill(cr);
    rect(ctx, cr - 9, base - 12, 18, 13, 'stone');
    rect(ctx, cr - 9, base - 12, 18, 2, 'bone');
    rect(ctx, cr + 4, base - 10, 5, 11, 'slate');
    rect(ctx, cr - 5, base - 56, 10, 44, 'paper');
    rect(ctx, cr + 2, base - 56, 3, 44, 'fog');
    rect(ctx, cr - 8, base - 28, 16, 16, 'paper');
    rect(ctx, cr + 4, base - 28, 4, 16, 'fog');
    rect(ctx, cr - 28, base - 54, 56, 5, 'paper');
    rect(ctx, cr - 28, base - 50, 56, 1, 'fog');
    ellipse(ctx, cr, base - 61, 5, 5, 'paper');
    px(ctx, cr + 3, base - 61, 'fog');
    // Houses and trees at the foot of the hills.
    for (let x = X; x < X + W; x += 7) {
      const h = hash(x, 31);
      const bh = 4 + Math.floor(h * 6);
      if (h < 0.35) backdropPalm(ctx, x + 3, Y + H, 12 + Math.floor(h * 30));
      else {
        rect(ctx, x, Y + H - bh, 6, bh, h < 0.6 ? 'paper' : h < 0.8 ? 'peach' : 'bone');
        rect(ctx, x, Y + H - bh - 1, 6, 2, 'brick');
        px(ctx, x + 2, Y + H - bh + 2, 'night');
      }
    }
  },
});

registerLandmark('cali-gato', {
  ...CO.gato,
  paint: (ctx, X, Y) => {
    rect(ctx, X - 2, Y + 4, 36, 11, 'stone');
    rect(ctx, X - 2, Y + 4, 36, 2, 'fog');
    const cx = X + 16;
    const bronze = (x: number, y: number): PaletteName => (x < cx - 4 && hash(x, y) < 0.8 ? 'brown' : 'brownDk');
    // Sitting cat, seen from the front, tail curled round the feet.
    ellipse(ctx, cx, Y - 10, 12, 15, bronze);
    ellipse(ctx, cx, Y - 32, 10, 9, bronze);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) rect(ctx, cx + s * (4 + i / 2) - (s < 0 ? 2 : 0), Y - 44 + i, 2 + Math.floor(i / 2), 1, 'brownDk');
      rect(ctx, cx + s * 4 - 1, Y - 34, 2, 2, 'yellow');
    }
    px(ctx, cx, Y - 30, 'night');
    rect(ctx, cx - 4, Y - 27, 8, 1, 'night');
    for (let x = cx - 14; x < cx + 16; x++) px(ctx, x, Y + 3 + Math.round(Math.sin((x - cx) / 6)), 'brownDk');
    rect(ctx, cx - 6, Y - 2, 4, 5, 'brown');
    rect(ctx, cx + 2, Y - 2, 4, 5, 'brown');
  },
});

registerLandmark('cali-salsateca', {
  ...CO.salsateca,
  paint: (ctx, X, Y) => {
    const W = CO.salsateca.w * TILE;
    const roofH = 3 * TILE;
    const fy = Y + roofH;
    const fh = CO.salsateca.h * TILE - roofH;
    flatRoof(ctx, { rx: X, ry: Y, rw: W, rh: roofH, fy, fh }, 'slate', 'night', 'stone', 'night');
    tinRoof(ctx, { rx: X + 8, ry: Y + 8, rw: W - 16, rh: 20, fy, fh }, 'stone', 'slate');
    rect(ctx, X, fy, W, fh, 'navy');
    for (let x = X + 2; x < X + W; x += 6) rect(ctx, x, fy, 1, fh, 'night');
    // The neon sign.
    rect(ctx, X + 4, fy + 4, W - 8, 13, 'night');
    rect(ctx, X + 4, fy + 4, W - 8, 1, 'rose');
    rect(ctx, X + 4, fy + 16, W - 8, 1, 'rose');
    label(ctx, 'SALSA', X + (W - measureText('SALSA')) / 2, fy + 6, 'yellow');
    // Posters and musical notes.
    rect(ctx, X + 6, fy + 22, 14, 18, 'red');
    rect(ctx, X + 8, fy + 24, 10, 6, 'yellow');
    rect(ctx, X + 44, fy + 22, 14, 18, 'lilac');
    rect(ctx, X + 46, fy + 32, 10, 6, 'paper');
    for (const [nx, ny] of [[26, 24], [34, 30], [40, 22]] as const) {
      rect(ctx, X + nx, fy + ny, 3, 2, 'yellow');
      rect(ctx, X + nx + 2, fy + ny - 6, 1, 7, 'yellow');
    }
    // A marquee of light bulbs over the open doors, warm light inside.
    const dy = fy + fh - 22;
    rect(ctx, X + 12, dy - 4, W - 24, 4, 'red');
    for (let x = X + 13; x < X + W - 12; x += 3) px(ctx, x, dy - 3, 'yellow');
    rect(ctx, X + 16, dy, W - 32, 22, 'orange');
    rect(ctx, X + 18, dy + 2, W - 36, 20, 'yellow');
    rect(ctx, X + W / 2 - 1, dy, 2, 22, 'brownDk');
    rect(ctx, X, fy + fh - 2, W, 2, 'stone');
    rect(ctx, X, fy, W, 2, 'rose');
  },
});

// =============================================================================
// Eje Cafetero: the Valle de Cocora
// =============================================================================

/** A wax palm: very tall, pale, ringed trunk, a small crown of stiff fronds. */
function waxPalm(ctx: Ctx, x: number, foot: number, h: number, scale = 1): void {
  const tw = scale > 0.7 ? 3 : 2;
  for (let y = 0; y < h; y++) {
    const xx = x + Math.round(Math.sin(y / 60) * 2 * scale);
    rect(ctx, xx, foot - y, tw, 1, y % 7 === 0 ? 'stone' : 'bone');
    px(ctx, xx + tw - 1, foot - y, 'fog');
  }
  const tx = x + Math.round(Math.sin(h / 60) * 2 * scale) + 1;
  const ty = foot - h;
  const r = Math.round(9 * scale) + 2;
  for (const [dx, dy] of [[-1, -0.3], [1, -0.3], [-0.9, 0.4], [0.9, 0.4], [-0.5, -0.9], [0.5, -0.9], [-0.2, 0.8], [0.2, 0.8], [0, -1]] as const)
    line(ctx, tx, ty, tx + dx * r, ty + dy * r * 0.8, 1, dy > 0.3 ? 'leaf' : 'grassDk');
  rect(ctx, tx - 1, ty - 1, 3, 3, 'grass');
}

registerLandmark('cafetero-cocora', {
  ...CO.cocora,
  paint: (ctx, X, Y) => {
    const W = CO.cocora.w * TILE;
    const H = CO.cocora.h * TILE;
    sky(ctx, X, Y, W, 200, ['celeste', 'celeste', 'bone', 'bone']);
    clouds(ctx, X, Y + 14, W, 50, 5, 7);
    rect(ctx, X, Y + 200, W, H - 200, 'leaf');
    // Far ranges, then the valley's green hills, each softened by mist.
    const r1 = (x: number) => Y + 90 + 26 * Math.sin(x / 90) + 12 * Math.sin(x / 31);
    ridge(ctx, X, W, Y + H, r1, (x, y) => ((HD ? blot(x, y, 14) < 0.3 : hash(x >> 2, y >> 2) < 0.2) ? 'grassDk' : 'leaf'));
    alpha(ctx, 0.45, () => ridge(ctx, X, W, Y + H, r1, () => 'fog'));
    for (let k = 0; k < 40; k++) waxPalm(ctx, X + Math.floor(hash(k, 3) * W), Math.round(r1(X + hash(k, 3) * W)) + 10, 30 + Math.floor(hash(k, 4) * 30), 0.45);
    const r2 = (x: number) => Y + 170 + 30 * Math.sin(x / 70 + 1) + 10 * Math.sin(x / 23);
    ridge(ctx, X, W, Y + H, r2, (x, y) => {
      const h = HD ? blot(x + 50, y, 10) + (hash(x >> 2, y >> 2) - 0.5) * 0.08 : hash(x >> 2, y >> 2); // HD: forest patches, leafy edges
      return HD ? (h < 0.32 ? 'leaf' : 'grass') : h < 0.12 ? 'leaf' : h < 0.75 ? 'grass' : 'grassDk';
    });
    alpha(ctx, 0.25, () => {
      for (let k = 0; k < 12; k++) rect(ctx, X + hash(k, 9) * W, Y + 150 + hash(9, k) * 60, 80 + hash(k, 8) * 120, 4, 'paper');
    });
    for (let k = 0; k < 26; k++) {
      const x = X + Math.floor(hash(k, 13) * W);
      waxPalm(ctx, x, Math.round(r2(x)) + 16, 70 + Math.floor(hash(k, 14) * 70), 0.7);
    }
    // Foreground: rows of coffee on the slope, plantains, the finca, the red jeep road.
    const r3 = (x: number) => Y + 300 + 20 * Math.sin(x / 110 + 2);
    ridge(ctx, X, W, Y + H, r3, (x, y) => (HD ? 'grassDk' : hash(x >> 1, y >> 1) < 0.15 ? 'grass' : 'grassDk'));
    for (let y = Y + 300; y < Y + H - 6; y += 9)
      for (let x = X + ((y / 9) % 2) * 6; x < X + W; x += 12) {
        if (y < r3(x) + 6) continue;
        ellipse(ctx, x, y, 6, 4, (xx, yy) => (yy < y - 1 ? 'grass' : hash(xx, yy) < (HD ? 0.03 : 0.1) ? 'red' : 'leaf'));
      }
    const road = (x: number) => Y + H - 30 + 10 * Math.sin(x / 80);
    for (let x = X; x < X + W; x++) {
      const y = Math.round(road(x));
      rect(ctx, x, y, 1, 7, 'tileLn');
      px(ctx, x, y, 'sand');
      px(ctx, x, y + 7, 'brown');
    }
    // The finca: white walls, red trim, clay roof, a hammock on the veranda.
    const fx = X + Math.round(W * 0.72);
    const fy = Math.round(r3(fx)) + 4;
    rect(ctx, fx - 4, fy - 26, 88, 12, 'brick');
    for (let x = fx - 4; x < fx + 84; x += 4) px(ctx, x, fy - 22, 'brickDk');
    rect(ctx, fx - 6, fy - 14, 92, 2, 'brickDk');
    rect(ctx, fx, fy - 12, 80, 22, 'paper');
    rect(ctx, fx, fy + 6, 80, 4, 'red');
    for (let x = fx + 6; x < fx + 76; x += 14) {
      rect(ctx, x, fy - 8, 6, 9, 'red');
      rect(ctx, x + 1, fy - 7, 4, 7, 'night');
    }
    for (let x = fx; x <= fx + 80; x += 20) rect(ctx, x, fy - 12, 2, 18, 'brown');
    for (let x = fx + 24; x < fx + 38; x++) px(ctx, x, fy - 4 + Math.round(Math.sin(((x - fx - 24) / 14) * Math.PI) * 3), 'yellow');
    // Plantains by the house.
    for (const px0 of [fx - 26, fx + 96, X + 180, X + 640]) {
      const base = Math.round(r3(px0)) + 18;
      rect(ctx, px0, base - 22, 2, 22, 'grassDk');
      for (const [dx, dy] of [[-12, -4], [12, -6], [-9, 6], [10, 4]] as const) line(ctx, px0, base - 22, px0 + dx, base - 22 + dy, 2, 'grass');
    }
    // Two giant wax palms in front, the valley's signature.
    for (const [x, h] of [[X + 90, 300], [X + 420, 260], [X + 980, 320], [X + 1110, 240]] as const) waxPalm(ctx, x, Y + H - 4, h, 1);
    // A Willys on the road.
    const wx = X + 540;
    const wy = Math.round(road(wx)) + 4;
    rect(ctx, wx, wy - 10, 22, 8, 'red');
    rect(ctx, wx + 3, wy - 16, 12, 6, 'navy');
    rect(ctx, wx + 2, wy - 20, 16, 4, 'brown');
    rect(ctx, wx + 3, wy - 2, 4, 4, 'night');
    rect(ctx, wx + 15, wy - 2, 4, 4, 'night');
  },
});
