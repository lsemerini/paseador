import type { BuildingDef, BuildingKind } from '../../world/types';
import { BH } from '../../world/countries/brasil/bh';
import { CURITIBA } from '../../world/countries/brasil/curitiba';
import { FLORIPA } from '../../world/countries/brasil/floripa';
import { registerBuildingStyle, registerLandmark } from './registry';
import {
  TILE, alpha, box, clayRoof, ellipse, facadeEdges, flatRoof, foliage, hash, isShop, label, line, measureText, pickC, px, rect, ridge,
  shopFront, sky, clouds, waterTank, wallOf, windowAt, doorAt, type Ctx, type PaletteName,
} from './sudPaint';

/**
 * Brasil, south and centre: Curitiba (the Jardim Botânico greenhouse,
 * araucarias, the tube station, the Rua XV bondinho, wooden houses with
 * lambrequins), Belo Horizonte (Serra do Curral, Niemeyer's church at
 * Pampulha, yellow ipês, modernist flats) and Florianópolis (Ponte Hercílio
 * Luz, Joaquina's dunes, Azorean houses).
 */

const SIGNS: Partial<Record<BuildingKind, string>> = {
  kiosco: 'MERCEARIA', panaderia: 'PADARIA', verduleria: 'FRUTAS', cafe: 'CAFÉ', carniceria: 'AÇOUGUE', veterinaria: 'PET SHOP',
};
const BH_SIGNS: Partial<Record<BuildingKind, string>> = { ...SIGNS, kiosco: 'BOTECO', panaderia: 'PÃO DE QUEIJO', verduleria: 'QUITANDA' };
const FLORIPA_SIGNS: Partial<Record<BuildingKind, string>> = { ...SIGNS, kiosco: 'ARMAZÉM', verduleria: 'PEIXARIA', cafe: 'OSTRAS' };

// =============================================================================
// Curitiba
// =============================================================================

/** Glass panes in a white iron grid. */
const glass = (x: number, y: number): PaletteName => (x % 6 === 0 || y % 5 === 0 ? 'paper' : hash(x >> 2, y >> 2) < 0.12 ? 'bone' : (x + y) % 9 === 0 ? 'paper' : 'celeste');
const glassDim = (x: number, y: number): PaletteName => (x % 6 === 0 || y % 5 === 0 ? 'paper' : hash(x >> 2, y >> 2) < 0.25 ? 'grassDk' : 'blue');

function glassBox(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(ctx, i, j, j > y + h * 0.55 ? glassDim(i, j) : glass(i, j));
  rect(ctx, x, y, w, 1, 'paper');
  rect(ctx, x, y, 1, h, 'paper');
  rect(ctx, x + w - 1, y, 1, h, 'fog');
}

function glassVault(ctx: Ctx, cx: number, base: number, rx: number, ry: number): void {
  ellipse(ctx, cx, base, rx, ry, (x, y) => (x > cx + rx * 0.55 ? (x % 6 === 0 || y % 5 === 0 ? 'fog' : 'blue') : glass(x, y)), 'top');
  // Iron ribs.
  for (let a = -2; a <= 2; a++) line(ctx, cx, base - ry, cx + (a * rx) / 2.2, base, 1, 'paper');
}

function estufa(ctx: Ctx, X: number, Y: number): void {
  const W = CURITIBA.estufa.w * TILE;
  const H = CURITIBA.estufa.h * TILE;
  // Garden behind: hedges and a row of araucaria crowns.
  rect(ctx, X, Y, W, H, 'grass');
  for (let x = X; x < X + W; x += 2) rect(ctx, x, Y, 2, 10 + Math.floor(hash(x, 3) * 6), hash(x >> 3, 1) < 0.5 ? 'leaf' : 'grassDk');
  for (let k = 0; k < 6; k++) {
    const ax = X + 8 + k * 42 + Math.floor(hash(k, 5) * 10);
    rect(ctx, ax - 10, Y + 3, 20, 3, 'leaf');
    rect(ctx, ax - 12, Y + 1, 4, 3, 'leaf');
    rect(ctx, ax + 8, Y + 1, 4, 3, 'leaf');
  }
  const base = Y + H - 14;
  const cx = X + W / 2;
  // Wings: long glass bodies under barrel vaults, small pavilions at the ends.
  for (const side of [-1, 1]) {
    const wx = side < 0 ? X + 6 : cx + 30;
    const ww = cx - 30 - (X + 6);
    glassBox(ctx, wx, base - 34, ww, 34);
    glassVault(ctx, wx + ww / 2, base - 34, ww / 2, 14);
    const px0 = side < 0 ? X + 2 : X + W - 26;
    glassBox(ctx, px0, base - 46, 24, 46);
    glassVault(ctx, px0 + 12, base - 46, 12, 10);
    rect(ctx, px0 + 11, base - 60, 2, 6, 'paper');
  }
  // The central pavilion: tall glass body, bulb vault, lantern and its little dome.
  glassBox(ctx, cx - 30, base - 62, 60, 62);
  glassVault(ctx, cx, base - 62, 30, 26);
  glassBox(ctx, cx - 9, base - 98, 18, 12);
  glassVault(ctx, cx, base - 98, 9, 9);
  rect(ctx, cx - 1, base - 112, 2, 6, 'paper');
  px(ctx, cx, base - 113, 'yellow');
  // Arched entrance and white iron frame.
  rect(ctx, cx - 9, base - 26, 18, 26, 'paper');
  ellipse(ctx, cx, base - 26, 9, 8, 'paper', 'top');
  rect(ctx, cx - 7, base - 24, 14, 24, 'grassDk');
  ellipse(ctx, cx, base - 24, 7, 6, 'leaf', 'top');
  rect(ctx, cx - 1, base - 24, 2, 24, 'paper');
  for (const x of [cx - 30, cx + 29]) rect(ctx, x, base - 62, 2, 62, 'paper');
  // Stone base and the steps down to the garden.
  rect(ctx, X + 2, base, W - 4, 6, 'bone');
  rect(ctx, X + 2, base, W - 4, 1, 'paper');
  rect(ctx, X + 2, base + 5, W - 4, 1, 'fog');
  for (let s = 0; s < 4; s++) rect(ctx, cx - 16 - s * 3, base + 6 + s * 2, 32 + s * 6, 2, s % 2 ? 'fog' : 'bone');
  // Flower urns at the corners of the stairs.
  for (const x of [cx - 32, cx + 28]) {
    rect(ctx, x, base + 6, 4, 6, 'fog');
    rect(ctx, x - 1, base + 3, 6, 3, 'red');
    px(ctx, x + 1, base + 2, 'rose');
  }
}

function araucaria(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 8;
  const foot = Y + 15;
  const top = foot - 70;
  // Shadow, trunk (bare, straight, scaly).
  alpha(ctx, 0.2, () => ellipse(ctx, cx + 2, foot, 12, 3, 'ink'));
  for (let y = top + 6; y <= foot; y++) {
    rect(ctx, cx - 1, y, 3, 1, y % 4 ? 'brown' : 'brownDk');
    px(ctx, cx - 1, y, 'brownDk');
  }
  // Branches curving up from the trunk to a flat top: the Paraná pine's candelabra.
  const clump = (x: number, y: number, rx: number, ry: number) =>
    ellipse(ctx, x, y, rx, ry, (xx, yy) => (yy < y - ry * 0.3 ? (hash(xx, yy) < 0.35 ? 'grassDk' : 'leaf') : hash(xx >> 1, yy) < 0.25 ? 'ink' : 'leaf'));
  const tiers = 5;
  for (let k = tiers - 1; k >= 0; k--) {
    const sy = top + 10 + k * 5; // where it leaves the trunk
    const r = 6 + k * 4; // reach
    const tipY = top + 3 + k; // tips nearly level: a flat crown
    for (const s of [-1, 1]) {
      const tx = cx + s * r;
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        // Out first, then up (a quadratic bend).
        const x = cx + s * r * Math.sqrt(t);
        const y = sy + (tipY - sy) * t * t;
        rect(ctx, x, y, 2, 1, 'brownDk');
      }
      clump(tx, tipY, 6 + (k > 2 ? 1 : 0), 3.5);
      clump(cx + s * r * 0.6, tipY + 2, 4, 2.5);
    }
  }
  clump(cx, top + 2, 7, 3.5);
}

function tubo(ctx: Ctx, X: number, Y: number): void {
  const W = CURITIBA.tubo.w * TILE;
  const y0 = Y - 18;
  const h = 28;
  // Platform.
  rect(ctx, X + 2, Y + 8, W - 4, 8, 'fog');
  rect(ctx, X + 2, Y + 8, W - 4, 1, 'bone');
  rect(ctx, X + 2, Y + 15, W - 4, 1, 'stone');
  // The glass tube with its ends rounded and steel hoops.
  alpha(ctx, 0.75, () => {
    rect(ctx, X + 10, y0, W - 20, h, 'celeste');
    ellipse(ctx, X + 10, y0 + h / 2, 8, h / 2, 'celeste');
    ellipse(ctx, X + W - 10, y0 + h / 2, 8, h / 2, 'celeste');
  });
  rect(ctx, X + 10, y0 + 3, W - 20, 2, 'paper');
  rect(ctx, X + 10, y0 + h - 4, W - 20, 2, 'blue');
  for (let x = X + 8; x < X + W - 6; x += 8) rect(ctx, x, y0, 1, h, 'stone');
  rect(ctx, X + 4, y0 + h, W - 8, 2, 'slate');
  // Turnstile door (the tube opens level with the bus floor) and the sign.
  rect(ctx, X + W / 2 - 6, y0 + 6, 12, h - 6, 'navy');
  rect(ctx, X + W / 2 - 1, y0 + 6, 2, h - 6, 'stone');
  rect(ctx, X + 12, y0 - 7, 22, 8, 'navy');
  label(ctx, 'TUBO', X + 14, y0 - 7, 'paper');
}

function bondinho(ctx: Ctx, X: number, Y: number): void {
  const W = CURITIBA.bondinho.w * TILE;
  const y0 = Y - 16;
  alpha(ctx, 0.25, () => rect(ctx, X + 2, Y + 12, W, 4, 'ink'));
  rect(ctx, X, y0, W, 26, 'yellow');
  rect(ctx, X, y0 + 18, W, 8, 'red');
  rect(ctx, X + 2, y0 - 4, W - 4, 4, 'red');
  rect(ctx, X + 4, y0 - 6, W - 8, 2, 'brickDk');
  for (let x = X + 3; x < X + W - 6; x += 8) {
    rect(ctx, x, y0 + 4, 6, 8, 'navy');
    rect(ctx, x + 1, y0 + 5, 2, 3, 'celeste');
  }
  rect(ctx, X + 2, y0 + 14, W - 4, 4, 'paper');
  label(ctx, 'LEITURA', X + 3, y0 + 13, 'red');
  rect(ctx, X + 6, Y + 10, 6, 4, 'ink');
  rect(ctx, X + W - 12, Y + 10, 6, 4, 'ink');
}

// --- curitiba-madeira: wooden immigrant houses with lambrequins; plain flats -----

function lambrequim(ctx: Ctx, x: number, y: number, w: number): void {
  rect(ctx, x, y, w, 2, 'paper');
  for (let i = x; i < x + w; i += 4) {
    rect(ctx, i, y + 2, 3, 2, 'paper');
    px(ctx, i + 1, y + 4, 'paper');
  }
}

function curitibaMadeira(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  if (b.kind === 'edificio') {
    // Brick and glass flats.
    flatRoof(ctx, k, 'fog', 'stone', 'bone', 'stone');
    if (b.tank && k.rh >= 16) waterTank(ctx, k.rx + 4, k.ry + 4);
    rect(ctx, k.rx, k.fy, k.rw, k.fh, 'brick');
    for (let y = k.fy; y < k.fy + k.fh; y += 4) rect(ctx, k.rx, y + 3, k.rw, 1, 'brickDk');
    for (let fy = top; fy <= bottom; fy++)
      for (let i = 0; i < b.w; i++) {
        const X = (b.x + i) * TILE;
        const Y = fy * TILE;
        if (fy === bottom && i === b.door) doorAt(ctx, X, Y, 'navy', 'bone');
        else rect(ctx, X + 2, Y + 3, 12, 9, 'navy'), rect(ctx, X + 3, Y + 4, 3, 4, 'celeste'), rect(ctx, X + 2, Y + 12, 12, 1, 'bone');
      }
    rect(ctx, k.rx, k.fy, k.rw, 2, 'bone');
    facadeEdges(ctx, k, 'brickDk');
    return;
  }
  clayRoof(ctx, k, 'brick', 'brickDk', 'peach');
  // Planks.
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  for (let y = k.fy + 2; y < k.fy + k.fh; y += 3) rect(ctx, k.rx, y, k.rw, 1, W);
  for (let x = k.rx; x < k.rx + k.rw; x += 16) rect(ctx, x, k.fy, 1, k.fh, W);
  lambrequim(ctx, k.rx, k.fy, k.rw);
  for (let fy = top; fy <= bottom; fy++)
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      const Y = fy * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          doorAt(ctx, X, Y, 'brown', 'paper');
          continue;
        }
      }
      windowAt(ctx, X, Y + (fy === top ? 2 : 0), { frame: 'paper', shutters: pickC(['grassDk', 'brownDk', 'blue', 'red'] as const, hash(b.x, 7)), flowers: hash(X, Y) < 0.35 });
    }
  // Little stone porch steps.
  rect(ctx, k.rx, bottom * TILE + 14, k.rw, 2, 'stone');
  facadeEdges(ctx, k, W);
  if (isShop(b)) shopFront(ctx, b, bottom, top, SIGNS);
}

// =============================================================================
// Belo Horizonte
// =============================================================================

function serra(ctx: Ctx, X: number, Y: number): void {
  const W = BH.serra.w * TILE;
  const H = BH.serra.h * TILE;
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y + 6, W, 18, 31, 6);
  // The Serra do Curral: a long saw-toothed ridge, iron-red rock on the crests.
  const top = (x: number) => {
    const t = (x - X) / W;
    return Y + 20 + 10 * Math.sin(t * 9.4) + 6 * Math.abs(Math.sin(t * 31)) + 4 * Math.sin(t * 57 + 1);
  };
  const fol = foliage(top, 'grass', 'grassDk', 'leaf');
  ridge(ctx, X, W, Y + H, top, (x, y) => (y < top(x) + 5 && hash(x >> 1, y) < 0.55 ? (hash(x, y) < 0.5 ? 'brown' : 'brick') : fol(x, y)));
  // The city climbing to the foot of the hills: white towers.
  for (let x = X; x < X + W; x += 9) {
    const h = hash(x, 41);
    const bh = 10 + Math.floor(h * 22);
    if (h < 0.15) {
      ellipse(ctx, x + 4, Y + H - 6, 6, 6, 'leaf');
      continue;
    }
    const c: PaletteName = h < 0.5 ? 'bone' : h < 0.75 ? 'paper' : 'cream';
    rect(ctx, x, Y + H - bh, 8, bh, c);
    rect(ctx, x + 7, Y + H - bh, 1, bh, 'fog');
    for (let y = Y + H - bh + 2; y < Y + H - 2; y += 3) for (let i = 1; i < 7; i += 2) px(ctx, x + i, y, 'stone');
  }
  rect(ctx, X, Y + H - 2, W, 2, 'leaf');
}

/** One concrete vault (parabola) with its front face. */
function vault(ctx: Ctx, cx: number, base: number, rx: number, h: number, face: (x: number, y: number) => PaletteName | null): void {
  for (let x = Math.round(cx - rx); x < cx + rx; x++) {
    const d = (x - cx) / rx;
    const t = Math.round(base - h * (1 - d * d));
    rect(ctx, x, t, 1, 3, Math.abs(d) < 0.6 ? 'paper' : d < 0 ? 'bone' : 'fog');
    for (let y = t + 3; y < base; y++) {
      const c = face(x, y);
      if (c) px(ctx, x, y, c);
    }
  }
}

/** Portinari's azulejos: blue-and-white tiles with a stylised bird-and-fish motif. */
const azulejo = (x: number, y: number): PaletteName => {
  const gx = x >> 2;
  const gy = y >> 2;
  if (x % 4 === 3 || y % 4 === 3) return 'paper';
  const m = (gx * 3 + gy * 5) % 11;
  if (m === 0 || m === 4) return 'navy';
  if (m === 2 || m === 7) return 'blue';
  if ((gx + gy) % 5 === 0) return 'celeste';
  return 'paper';
};

function igreja(ctx: Ctx, X: number, Y: number): void {
  const W = BH.igreja.w * TILE;
  const H = BH.igreja.h * TILE;
  const base = Y + H - 6;
  // Its own lawn around it (the footprint is solid ground), with the shadow of the vaults.
  for (let y = Y; y < Y + H; y++) for (let x = X; x < X + W; x++) px(ctx, x, y, hash(x >> 1, y >> 1) < 0.08 ? 'grassDk' : 'grass');
  alpha(ctx, 0.22, () => rect(ctx, X + 4, base, W, 6, 'ink'));
  // Plinth.
  rect(ctx, X, base, W, 6, 'fog');
  rect(ctx, X, base, W, 1, 'bone');
  // The main vault (the nave), its front closed by vertical louvres.
  const nx = X + 58;
  vault(ctx, nx, base, 46, 118, (x, y) => {
    if (y > base - 14 && Math.abs(x - nx) < 8) return 'night';
    return (x - nx + 46) % 5 === 0 ? 'bone' : y < base - 70 ? 'paper' : 'fog';
  });
  rect(ctx, nx - 8, base - 14, 16, 14, 'night');
  rect(ctx, nx - 1, base - 14, 2, 14, 'slate');
  // The row of smaller vaults, Portinari's azulejos on their walls.
  for (let i = 0; i < 4; i++) {
    const vx = X + 118 + i * 30;
    vault(ctx, vx, base, 15, 46 - i * 3, (x, y) => (y > base - 34 + i * 3 ? azulejo(x, y) : 'bone'));
  }
  // The long blue band of the mural under them.
  for (let x = X + 103; x < X + W - 2; x++) for (let y = base - 10; y < base; y++) px(ctx, x, y, azulejo(x, y));
  rect(ctx, X + 103, base - 11, W - 105, 1, 'stone');
  // Bell tower: a tapering slab, wider at the top, and the slanted canopy to the nave.
  const tx = X + 6;
  for (let y = base - 96; y < base; y++) {
    const t = (base - y) / 96;
    const hw = 3 + Math.round(5 * t);
    rect(ctx, tx + 6 - hw, y, hw * 2, 1, t > 0.85 ? 'paper' : 'bone');
    px(ctx, tx + 6 + hw - 1, y, 'fog');
  }
  rect(ctx, tx - 3, base - 99, 18, 3, 'paper');
  rect(ctx, tx + 5, base - 108, 2, 9, 'night');
  rect(ctx, tx + 2, base - 105, 8, 2, 'night');
  line(ctx, tx + 10, base - 40, nx - 30, base - 30, 2, 'paper');
  line(ctx, tx + 10, base - 38, nx - 30, base - 28, 1, 'fog');
  rect(ctx, nx - 32, base - 30, 2, 30, 'fog');
}

function ipe(ctx: Ctx, X: number, Y: number): void {
  const cx = X + 8;
  const foot = Y + 15;
  alpha(ctx, 0.2, () => ellipse(ctx, cx + 2, foot, 11, 3, 'ink'));
  // Fallen flowers: the yellow carpet under every ipê in August.
  for (let k = 0; k < 18; k++) px(ctx, cx - 12 + Math.floor(hash(X + k, 3) * 24), foot - 2 + Math.floor(hash(k, Y) * 5), k % 3 ? 'yellow' : 'orange');
  for (let y = foot - 24; y <= foot; y++) rect(ctx, cx - 1, y, 3, 1, y % 5 ? 'brownDk' : 'brown');
  line(ctx, cx, foot - 20, cx - 7, foot - 28, 2, 'brownDk');
  line(ctx, cx, foot - 18, cx + 8, foot - 27, 2, 'brownDk');
  for (const [dx, dy, r] of [[-8, -32, 8], [8, -31, 8], [0, -38, 10], [-3, -28, 6], [5, -27, 6]] as const)
    ellipse(ctx, cx + dx, foot + dy, r, r * 0.75, (x, y) => (y < foot + dy - r * 0.3 ? (hash(x, y) < 0.3 ? 'paper' : 'yellow') : hash(x, y) < 0.3 ? 'brown' : 'orange'));
}

// --- bh-predio: modernist flats with brise-soleil; low houses; botecos ------------

function bhPredio(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  flatRoof(ctx, k, 'fog', 'stone', 'paper', 'stone');
  if (b.tank && k.rh >= 16) waterTank(ctx, k.rx + k.rw - 14, k.ry + 4, true);
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  const fins = b.kind === 'edificio';
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          rect(ctx, X + 2, Y + 2, 12, 14, 'night');
          rect(ctx, X + 3, Y + 3, 10, 13, 'navy');
          rect(ctx, X + 8, Y + 3, 1, 13, 'stone');
          px(ctx, X + 6, Y + 9, 'yellow');
          continue;
        }
        if (fins) {
          // Pilotis: the ground floor open between columns, a garden behind.
          rect(ctx, X, Y + 1, TILE, 15, 'slate');
          rect(ctx, X + 1, Y + 9, TILE - 2, 7, 'grassDk');
          rect(ctx, X + 7, Y, 3, 16, 'bone');
          continue;
        }
        windowAt(ctx, X, Y, { frame: 'bone', bars: true });
        continue;
      }
      if (fins) {
        // Window band behind vertical concrete fins (brise-soleil).
        rect(ctx, X, Y + 2, TILE, 11, 'navy');
        rect(ctx, X + 2, Y + 3, 3, 4, 'celeste');
        if (hash(X, Y) < 0.3) rect(ctx, X + 9, Y + 8, 4, 5, pickC(['red', 'grassDk', 'orange'] as const, hash(Y, X)));
        for (let j = 1; j < TILE; j += 4) rect(ctx, X + j, Y + 2, 2, 11, 'bone');
        rect(ctx, X, Y + 13, TILE, 3, W);
      } else windowAt(ctx, X, Y, { frame: 'paper', glass: 'navy' });
    }
  }
  rect(ctx, k.rx, k.fy, k.rw, 2, 'paper');
  facadeEdges(ctx, k, W);
  if (isShop(b)) shopFront(ctx, b, bottom, top, BH_SIGNS);
}

// =============================================================================
// Florianópolis
// =============================================================================

function ponte(ctx: Ctx, X: number, Y: number): void {
  const W = FLORIPA.ponte.w * TILE;
  const deck = Y + 8 * TILE; // far edge of the deck (the street's top row)
  const near = Y + FLORIPA.ponte.h * TILE; // near edge
  const t1 = X + 150;
  const t2 = X + W - 150;
  const topY = Y + 4;
  const steel: PaletteName = 'paper';
  // The deck itself: asphalt with a bike line, over the calçadão the map keeps underneath.
  rect(ctx, X, deck, W, near - deck, 'asphalt');
  for (let x = X; x < X + W; x += 2) px(ctx, x, deck + 2 + Math.floor(hash(x, 5) * 40), 'asphaltLt');
  for (let x = X + 4; x < X + W; x += 20) rect(ctx, x, deck + 23, 10, 2, 'paper');
  rect(ctx, X, near - 8, W, 2, 'red');
  alpha(ctx, 0.35, () => rect(ctx, X, near, W, 12, 'ink'));
  // Piers in the water under the towers and the approach columns.
  for (const tx of [t1, t2]) {
    rect(ctx, tx - 12, near, 24, 30, 'stone');
    rect(ctx, tx - 12, near, 24, 2, 'fog');
    rect(ctx, tx + 8, near, 4, 30, 'slate');
    alpha(ctx, 0.35, () => rect(ctx, tx - 14, near + 30, 28, 3, 'paper'));
  }
  for (let x = X + 30; x < X + W - 20; x += 60) if (Math.abs(x - t1) > 40 && Math.abs(x - t2) > 40) rect(ctx, x, near, 6, 22, 'fog');
  // Truss under the near edge of the deck.
  rect(ctx, X, near - 3, W, 3, 'fog');
  for (let x = X; x < X + W; x += 8) {
    line(ctx, x, near, x + 4, near + 6, 1, 'stone');
    line(ctx, x + 4, near + 6, x + 8, near, 1, 'stone');
  }
  rect(ctx, X, near + 6, W, 1, 'stone');
  // The eyebar chain: from each tower top down to the deck at mid-span, the stiffening
  // truss filling the triangle under it (the bridge's signature), and the side spans.
  const mid = (t1 + t2) / 2;
  const chain = (x: number): number => {
    if (x < t1) return topY + ((t1 - x) / (t1 - X)) * (deck - 6 - topY) + Math.sin(((t1 - x) / (t1 - X)) * Math.PI) * 6;
    if (x > t2) return topY + ((x - t2) / (X + W - t2)) * (deck - 6 - topY) + Math.sin(((x - t2) / (X + W - t2)) * Math.PI) * 6;
    const d = Math.abs(x - mid) / (mid - t1);
    return deck - 4 - (deck - 4 - topY) * Math.pow(d, 1.6);
  };
  // Truss bottom chord runs just above the deck; hangers and diagonals up to the chain.
  rect(ctx, X, deck - 4, W, 2, steel);
  rect(ctx, X, deck - 2, W, 1, 'fog');
  for (let x = X; x < X + W; x += 12) {
    const c = chain(x);
    if (c < deck - 6) {
      rect(ctx, x, Math.round(c), 1, Math.round(deck - 4 - c), 'bone');
      if (x > t1 && x < t2) line(ctx, x, deck - 4, x + 12, chain(x + 12), 1, 'fog');
    }
  }
  for (let x = X; x < X + W; x++) {
    const c = Math.round(chain(x));
    rect(ctx, x, c - 1, 1, 4, steel);
    px(ctx, x, c + 3, 'stone');
  }
  // The towers: tall, slim, lattice legs tapering to a cap.
  for (const tx of [t1, t2]) {
    for (let y = topY - 4; y < deck; y++) {
      const t = (y - topY) / (deck - topY);
      const hw = Math.round(4 + 5 * t);
      rect(ctx, tx - hw, y, 2, 1, steel);
      rect(ctx, tx + hw - 2, y, 2, 1, 'fog');
      const k = (y - topY) % 14;
      const span = 2 * hw - 4;
      const off = Math.round((k / 14) * span);
      px(ctx, tx - hw + 2 + off, y, 'bone');
      px(ctx, tx + hw - 3 - off, y, 'bone');
      if (k === 0) rect(ctx, tx - hw, y, 2 * hw, 1, steel);
    }
    rect(ctx, tx - 6, topY - 8, 12, 4, steel);
    rect(ctx, tx - 4, topY - 10, 8, 2, 'fog');
    px(ctx, tx, topY - 11, 'red');
  }
  // Railings along both edges of the deck, with lamps.
  rect(ctx, X, deck, W, 1, 'fog');
  rect(ctx, X, near - 4, W, 1, 'paper');
  for (let x = X + 10; x < X + W; x += 40) {
    rect(ctx, x, deck - 10, 1, 10, 'slate');
    rect(ctx, x - 1, deck - 11, 3, 2, 'yellow');
  }
}

function dunas(ctx: Ctx, X: number, Y: number): void {
  const W = FLORIPA.dunas.w * TILE;
  const H = FLORIPA.dunas.h * TILE;
  // Wind ripples over the sand and the soft shoulders of Joaquina's dunes.
  for (let k = 0; k < 9; k++) {
    const cx = X + 20 + k * 130 + Math.floor(hash(k, 9) * 40);
    if (k === 2 || k === 6) continue;
    ellipse(ctx, cx, Y + H - 14, 38 + hash(k, 2) * 20, 14, (x, y) => (x < cx ? ((x + y) % 7 === 0 ? 'tileDk' : 'tile') : (x + y) % 7 === 0 ? 'sand' : 'tileDk'), 'top');
  }
  for (let y = Y + 4; y < Y + H; y += 6) for (let x = X + ((y >> 1) % 9); x < X + W; x += 14) rect(ctx, x, y, 5, 1, 'tileDk');
  // Restinga grass tufts at the foot of the dunes.
  for (let k = 0; k < 40; k++) {
    const x = X + Math.floor(hash(k, 77) * W);
    const y = Y + 6 + Math.floor(hash(77, k) * (H - 14));
    px(ctx, x, y, 'grassDk');
    px(ctx, x + 1, y - 1, 'grass');
    px(ctx, x + 2, y, 'grassDk');
  }
}

// --- floripa-acoriana: white Azorean houses, frames in strong colours --------------

function acoriana(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const [w, W] = wallOf(b);
  const frame = pickC(['blue', 'grassDk', 'red', 'yellow', 'navy', 'orange'] as const, hash(b.x * 5, b.floors));
  const trim: PaletteName = w === 'paper' || w === 'bone' ? frame : 'paper';
  clayRoof(ctx, k, 'brick', 'brickDk', 'peach');
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  for (let fy = top; fy <= bottom; fy++)
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      const Y = fy * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          rect(ctx, X + 3, Y + 1, 10, 15, trim);
          rect(ctx, X + 4, Y + 3, 8, 13, frame === 'yellow' ? 'brown' : frame);
          rect(ctx, X + 5, Y + 4, 6, 3, 'celeste');
          rect(ctx, X + 7, Y + 8, 1, 7, 'night');
          px(ctx, X + 9, Y + 11, 'yellow');
          continue;
        }
      }
      // Sash window: small panes, a coloured frame, a cornice over it.
      rect(ctx, X + 3, Y + 1, 10, 2, trim);
      rect(ctx, X + 4, Y + 3, 8, 10, trim);
      rect(ctx, X + 5, Y + 4, 6, 8, 'navy');
      rect(ctx, X + 5, Y + 7, 6, 1, trim);
      rect(ctx, X + 7, Y + 4, 1, 8, trim);
      rect(ctx, X + 5, Y + 4, 2, 2, 'celeste');
    }
  // Corner pilasters and a cornice band in the frame colour (Azorean cunhais).
  rect(ctx, k.rx, k.fy, 3, k.fh, trim);
  rect(ctx, k.rx + k.rw - 3, k.fy, 3, k.fh, trim);
  rect(ctx, k.rx, k.fy, k.rw, 2, trim);
  rect(ctx, k.rx, k.fy + 2, k.rw, 1, W);
  rect(ctx, k.rx, bottom * TILE + 14, k.rw, 2, 'stone');
  if (isShop(b)) shopFront(ctx, b, bottom, top, FLORIPA_SIGNS);
}

// =============================================================================

registerLandmark('curitiba-estufa', { ...CURITIBA.estufa, paint: (ctx, X, Y) => estufa(ctx, X, Y) });
registerLandmark('curitiba-araucaria', { ...CURITIBA.araucaria, paint: (ctx, X, Y) => araucaria(ctx, X, Y) });
registerLandmark('curitiba-tubo', { ...CURITIBA.tubo, paint: (ctx, X, Y) => tubo(ctx, X, Y) });
registerLandmark('curitiba-bondinho', { ...CURITIBA.bondinho, paint: (ctx, X, Y) => bondinho(ctx, X, Y) });
registerLandmark('bh-serra', { ...BH.serra, paint: (ctx, X, Y) => serra(ctx, X, Y) });
registerLandmark('bh-igreja', { ...BH.igreja, paint: (ctx, X, Y) => igreja(ctx, X, Y) });
registerLandmark('bh-ipe', { ...BH.ipe, paint: (ctx, X, Y) => ipe(ctx, X, Y) });
registerLandmark('floripa-ponte', { ...FLORIPA.ponte, paint: (ctx, X, Y) => ponte(ctx, X, Y) });
registerLandmark('floripa-dunas', { ...FLORIPA.dunas, paint: (ctx, X, Y) => dunas(ctx, X, Y) });
registerBuildingStyle('curitiba-madeira', curitibaMadeira);
registerBuildingStyle('bh-predio', bhPredio);
registerBuildingStyle('floripa-acoriana', acoriana);
void measureText;
