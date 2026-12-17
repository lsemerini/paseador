/**
 * Puerto Madero's art: the diques (water, granite quays, bollards, the crane
 * rails, the bridge deck), the Puente de la Mujer's leaning mast, the Fragata
 * Sarmiento and the old cranes (y-sorted 'upright' sprites: you walk behind
 * them), the brick docks (building style 'pm-dock') and the glass towers
 * ('pm-torre'). Footprints: world/barrios/puertomadero.ts.
 */
import { alpha, board, bricks, ellipse, hash, label, line, px, rect, shadow, thin, type Ctx, type Shade } from '../../art/sprites/paintKit';
import { DIQUES, FRAGATA, PUENTE_MUJER, PUENTE_PIVOT } from '../../world/barrios/puertomadero';
import { TILE, type BuildingDef } from '../../world/types';
import { fillGroundTex } from '../wangGround';
import { HD } from '../../art/hdArt';
import { registerBuildingStyle, registerLandmark } from './registry';

// --- the diques --------------------------------------------------------------------

function water(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  // The diques hold still, murky green-brown water (PixelLab texture when loaded).
  const tex = fillGroundTex(ctx, 'water-lake', x, y, w, h);
  if (!tex) rect(ctx, x, y, w, h, 'blue');
  rect(ctx, x, y, w, 4, 'navy');
  // HD: the 32px water has its own wavelets (tools/pixellab/terrain_hd.py).
  for (let k = 0; k < (tex ? (HD ? 0 : (w * h) / 400) : (w * h) / 70); k++) {
    const rx = x + Math.floor(hash(k, x) * (w - 6));
    const ry = y + 6 + Math.floor(hash(x, k) * (h - 9));
    rect(ctx, rx, ry, 3 + Math.floor(hash(k, 3) * 4), 1, hash(k, 5) < 0.3 ? 'paper' : 'celeste');
  }
  // Granite edges.
  rect(ctx, x, y - 2, w, 2, 'fog');
  rect(ctx, x, y - 1, w, 1, 'stone');
  rect(ctx, x, y + h, w, 2, 'fog');
  rect(ctx, x, y + h, w, 1, 'paper');
  rect(ctx, x - 2, y - 2, 2, h + 4, 'fog');
  rect(ctx, x + w, y - 2, 2, h + 4, 'stone');
}

function bollard(ctx: Ctx, x: number, y: number): void {
  rect(ctx, x, y, 4, 4, 'night');
  rect(ctx, x - 1, y, 6, 1, 'slate');
  px(ctx, x + 1, y + 1, 'stone');
}

/** (X, Y): the quays' top-left (area x 0, row 16). */
function diques(ctx: Ctx, X: number, Y: number): void {
  const wy = Y + (DIQUES.y0 - 16) * TILE;
  const wh = (DIQUES.y1 - DIQUES.y0 + 1) * TILE;
  for (const d of [DIQUES.dique3, DIQUES.dique4]) {
    const x0 = X + d.x0 * TILE;
    const w = (d.x1 - d.x0 + 1) * TILE;
    water(ctx, x0, wy, w, wh);
    for (let x = x0 + 10; x < x0 + w - 6; x += 44) bollard(ctx, x, wy - 7), bollard(ctx, x + 20, wy + wh + 3);
    // The cranes' rails along the north quay.
    rect(ctx, x0, wy - 22, w, 1, 'slate');
    rect(ctx, x0, wy - 12, w, 1, 'slate');
  }
  // Reflections of the towers on the far side.
  alpha(ctx, 0.18, () => {
    for (let x = X + 60; x < X + 70 * TILE; x += 37) rect(ctx, x, wy + wh - 22, 14, 18, 'celeste');
  });
  // The Puente de la Mujer turns over the water (render/LocalView.ts draws it):
  // here only its round pier, ringed by ripples, and the landings on each quay.
  const dx = X + PUENTE_MUJER.x * TILE;
  const dw = PUENTE_MUJER.w * TILE;
  const cx = X + PUENTE_PIVOT.x * TILE;
  const cy = Y + (PUENTE_PIVOT.y - 16) * TILE;
  alpha(ctx, 0.25, () => ellipse(ctx, cx, cy + 2, 20, 18, 'paper'));
  ellipse(ctx, cx, cy + 2, 17, 15, 'night');
  ellipse(ctx, cx, cy, 17, 15, 'slate');
  ellipse(ctx, cx, cy - 1, 15, 13, 'stone');
  alpha(ctx, 0.6, () => ellipse(ctx, cx, cy - 1, 11, 9, 'slate'));
  for (const ly of [wy - 2, wy + wh]) {
    rect(ctx, dx - 2, ly, dw + 4, 2, 'stone');
    rect(ctx, dx - 2, ly, dw + 4, 1, 'paper');
  }
  // A plaque for the frigate on the quay.
  board(ctx, 'FRAGATA SARMIENTO', X + (FRAGATA.x + 6.5) * TILE, Y + 2, 'navy', 'paper');
  board(ctx, 'PUENTE DE LA MUJER', dx - 64, Y + 2, 'paper', 'navy');
}

// --- the Puente de la Mujer's mast -------------------------------------------------------

/** (X, Y): top-left of an 8 x 3 footprint from x 27, row 18.5; the pier is at X + 64, Y + 48. */
function puenteMujer(ctx: Ctx, X: number, Y: number): void {
  const bx = X + 62;
  const by = Y + 46;
  const tx = X + 14;
  const ty = Y - 112;
  // Cables: from the mast to the deck, fanning out.
  for (let i = 0; i < 9; i++) {
    const t = 0.25 + i * 0.085;
    const mx = bx + (tx - bx) * t;
    const my = by + (ty - by) * t;
    const deckY = Y + 40 - i * 6;
    thin(ctx, mx, my, X + 56, deckY, i % 2 ? 'fog' : 'paper');
  }
  // The mast: a white blade, thick at the foot.
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const x = bx + (tx - bx) * t;
    const y = by + (ty - by) * t;
    const w = 6 - 4 * t;
    rect(ctx, x - w / 2 - 1, y, w + 2, 3, 'stone');
    rect(ctx, x - w / 2, y, w, 3, 'paper');
    rect(ctx, x - w / 2, y, 1, 3, 'bone');
  }
  // Foot of the mast on the pier.
  rect(ctx, bx - 5, by - 2, 10, 6, 'fog');
  rect(ctx, bx - 5, by - 2, 10, 1, 'paper');
}

// --- the Fragata Sarmiento ------------------------------------------------------------------

function fragata(ctx: Ctx, X: number, Y: number): void {
  const W = FRAGATA.w * TILE;
  const wl = Y + 42;
  const x0 = X + 6;
  const x1 = X + W - 14;
  // Reflection and shadow on the water.
  alpha(ctx, 0.35, () => rect(ctx, x0 + 4, wl, x1 - x0 - 6, 5, 'ink'));
  // Masts, yards with furled sails, rigging (behind the hull's top).
  const masts = [x0 + 52, x0 + 102, x0 + 148];
  const tops = [wl - 128, wl - 140, wl - 116];
  masts.forEach((mx, i) => {
    const top = tops[i]!;
    thin(ctx, mx, top + 6, i === 0 ? x0 + 4 : masts[i - 1]!, i === 0 ? wl - 26 : tops[i - 1]! + 30, 'night');
    thin(ctx, mx, top + 6, i === 2 ? x1 + 22 : masts[i + 1]!, i === 2 ? wl - 22 : tops[i + 1]! + 30, 'night');
    for (const s of [-1, 1]) thin(ctx, mx, top + 20, mx + s * 16, wl - 20, 'slate');
    rect(ctx, mx - 1, top, 3, wl - 18 - top, 'brownDk');
    px(ctx, mx, top, 'yellow');
    for (let k = 0; k < 4; k++) {
      const yy = top + 14 + k * 22;
      const half = 14 + k * 5;
      rect(ctx, mx - half, yy, half * 2, 2, 'brownDk');
      rect(ctx, mx - half + 2, yy + 2, half * 2 - 4, 3, 'bone');
      rect(ctx, mx - half + 2, yy + 4, half * 2 - 4, 1, 'fog');
    }
    // Pennant.
    rect(ctx, mx + 1, top - 1, 8, 1, 'celeste');
    rect(ctx, mx + 1, top, 6, 1, 'paper');
  });
  // Bowsprit and jib stays.
  line(ctx, x1 - 6, wl - 24, x1 + 24, wl - 34, 2, 'brownDk');
  thin(ctx, x1 + 22, wl - 33, masts[2]!, tops[2]! + 10, 'night');
  // The hull: black, a white band with gunports, the gilded stern.
  for (let y = wl - 24; y < wl; y++) {
    const t = (y - (wl - 24)) / 24;
    const a = x0 + Math.round(t * t * 8);
    const b = x1 - Math.round(t * 16);
    rect(ctx, a, y, b - a, 1, y < wl - 20 ? 'brown' : y < wl - 16 ? 'paper' : 'night');
  }
  for (let x = x0 + 14; x < x1 - 14; x += 9) rect(ctx, x, wl - 19, 4, 2, 'night');
  rect(ctx, x0, wl - 30, 18, 8, 'night');
  rect(ctx, x0 + 1, wl - 29, 16, 2, 'yellow');
  rect(ctx, x0 + 4, wl - 26, 3, 3, 'yellow'), rect(ctx, x0 + 10, wl - 26, 3, 3, 'yellow');
  rect(ctx, x0 + 18, wl - 26, x1 - x0 - 24, 2, 'brownDk');
  for (let x = x0 + 18; x < x1 - 6; x += 4) rect(ctx, x, wl - 28, 1, 3, 'brownDk');
  label(ctx, 'SARMIENTO', (x0 + x1) / 2, wl - 11, 'paper');
  // The flag at the stern.
  rect(ctx, x0 - 1, wl - 46, 1, 18, 'night');
  rect(ctx, x0 - 11, wl - 46, 10, 2, 'celeste');
  rect(ctx, x0 - 11, wl - 44, 10, 2, 'paper');
  rect(ctx, x0 - 11, wl - 42, 10, 2, 'celeste');
  px(ctx, x0 - 6, wl - 44, 'yellow');
  // Gangway to the quay.
  line(ctx, x0 + 70, wl - 24, x0 + 78, wl - 40, 2, 'stone');
}

// --- the cranes -------------------------------------------------------------------------------

/** An old port crane: a portal on the rails, the cabin, the lattice jib up in the air. (X, Y): 2 x 2 footprint. */
function grua(ctx: Ctx, X: number, Y: number): void {
  const c: Shade = 'brick';
  const d: Shade = 'brickDk';
  shadow(ctx, X + 16, Y + 30, 18, 4, 0.25);
  // Portal legs over the rails.
  for (const lx of [X + 2, X + 26]) {
    line(ctx, lx + 2, Y + 30, X + 16 + (lx < X + 10 ? -5 : 5), Y + 4, 3, d);
    rect(ctx, lx, Y + 29, 6, 3, 'night');
  }
  rect(ctx, X + 6, Y + 2, 20, 5, c);
  rect(ctx, X + 6, Y + 2, 20, 1, 'peach');
  // The tower and cabin.
  rect(ctx, X + 10, Y - 26, 12, 28, c);
  for (let y = Y - 24; y < Y; y += 6) line(ctx, X + 10, y, X + 22, y + 6, 1, d);
  rect(ctx, X + 6, Y - 40, 22, 15, c);
  rect(ctx, X + 6, Y - 40, 22, 2, 'peach');
  rect(ctx, X + 22, Y - 36, 5, 6, 'celeste');
  rect(ctx, X + 8, Y - 34, 10, 8, d);
  // The counterweight behind and the jib reaching out (lattice).
  rect(ctx, X - 4, Y - 38, 10, 9, 'slate');
  const jx = X + 26;
  const jy = Y - 40;
  const ex = X + 76;
  const ey = Y - 112;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = jx + (ex - jx) * t;
    const y = jy + (ey - jy) * t;
    rect(ctx, x, y, 2, 2, c);
    rect(ctx, x - 3, y + 3, 2, 2, d);
    if (i % 4 === 0) line(ctx, x, y, x - 3, y + 4, 1, d);
  }
  // Cable and hook.
  thin(ctx, ex, ey, ex, ey + 54, 'night');
  rect(ctx, ex - 2, ey + 54, 4, 3, 'night');
  thin(ctx, X + 17, Y - 40, ex, ey, 'slate');
}

// --- building styles ------------------------------------------------------------------------

/** The docks: red brick warehouses (now lofts, offices and restaurants), arched windows, white trim. */
function dock(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const ry = roofY * TILE;
  const fy = top * TILE;
  const by = (bottom + 1) * TILE;
  // Zinc roof with skylights.
  rect(ctx, X, ry, W, fy - ry, 'stone');
  for (let x = X + 2; x < X + W; x += 4) rect(ctx, x, ry, 1, fy - ry, 'slate');
  if (fy - ry >= 12) for (let x = X + 6; x < X + W - 10; x += 16) rect(ctx, x, ry + 3, 8, 5, 'celeste'), rect(ctx, x, ry + 3, 8, 1, 'paper');
  rect(ctx, X, ry, W, 2, 'fog');
  // Brick front with a white cornice and string courses.
  bricks(ctx, X, fy, W, by - fy, 'brick', 'brickDk');
  rect(ctx, X, fy, W, 3, 'paper');
  rect(ctx, X, fy + 3, W, 1, 'fog');
  rect(ctx, X + W - 2, fy, 2, by - fy, 'brickDk');
  for (let fl = top; fl <= bottom; fl++) {
    const Y = fl * TILE;
    for (let i = 0; i < b.w; i++) {
      const wx = X + i * TILE;
      if (fl === bottom && i === b.door) {
        rect(ctx, wx + 3, Y + 2, 10, 14, 'paper');
        rect(ctx, wx + 4, Y + 3, 8, 13, 'night');
        ellipse(ctx, wx + 8, Y + 4, 4, 2, 'night', 'top');
        rect(ctx, wx + 5, Y + 6, 6, 4, 'navy');
        continue;
      }
      // Arched window, white frame.
      rect(ctx, wx + 4, Y + 4, 8, 9, 'paper');
      rect(ctx, wx + 5, Y + 5, 6, 8, 'navy');
      px(ctx, wx + 4, Y + 4, 'brick'), px(ctx, wx + 11, Y + 4, 'brick');
      rect(ctx, wx + 5, Y + 5, 1, 7, 'blue');
      rect(ctx, wx + 8, Y + 5, 1, 8, 'paper');
      rect(ctx, wx + 3, Y + 13, 10, 1, 'paper');
    }
    if (fl < bottom) rect(ctx, X, Y + 15, W, 1, 'brickDk');
  }
  if (b.kind !== 'casa' && b.kind !== 'ph' && b.kind !== 'edificio') {
    // A restaurant on the ground floor: awning and the warm-lit window.
    rect(ctx, X + 1, by - 14, W - 2, 12, 'night');
    rect(ctx, X + 2, by - 12, W - 4, 8, 'orange');
    for (let x = X; x < X + W; x += 4) rect(ctx, x, by - 18, 2, 4, 'navy'), rect(ctx, x + 2, by - 18, 2, 4, 'paper');
    board(ctx, hash(b.x, roofY) < 0.5 ? 'PARRILLA' : 'BAR', X + W / 2, by - 30, 'paper', 'brickDk');
  }
  rect(ctx, X, by - 2, W, 2, 'stone');
}

const GLASS: Record<string, [Shade, Shade, Shade]> = {
  glass: ['celeste', 'blue', 'paper'],
  night: ['navy', 'night', 'celeste'],
  white: ['paper', 'fog', 'navy'],
  teal: ['grass', 'grassDk', 'celeste'],
};

/** A Puerto Madero tower: a glass curtain wall, a crown, the lobby. */
function torre(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const ry = roofY * TILE;
  const fy = top * TILE;
  const by = (bottom + 1) * TILE;
  const [c, d, l] = GLASS[b.wall] ?? GLASS.glass!;
  // Roof: helipad or plant room.
  rect(ctx, X, ry, W, fy - ry, 'stone');
  rect(ctx, X, ry, W, 2, 'fog');
  if (fy - ry >= 10 && W >= 48) {
    ellipse(ctx, X + W / 2, ry + (fy - ry) / 2, 7, 5, 'night');
    label(ctx, 'H', X + W / 2, ry + (fy - ry) / 2 - 3, 'yellow');
  } else if (fy - ry >= 8) rect(ctx, X + 4, ry + 3, W - 8, fy - ry - 5, 'slate');
  // Curtain wall.
  rect(ctx, X, fy, W, by - fy, c);
  for (let y = fy; y < by; y += 4) rect(ctx, X, y, W, 1, d);
  for (let x = X; x < X + W; x += 8) rect(ctx, x, fy, 1, by - fy, d);
  // Sky reflections: a diagonal glint and a lighter left edge.
  for (let i = 0; i < Math.min(W, by - fy); i++) px(ctx, X + 4 + i * 0.6, fy + 4 + i, l), px(ctx, X + 5 + i * 0.6, fy + 4 + i, l);
  rect(ctx, X, fy, 2, by - fy, l);
  rect(ctx, X + W - 2, fy, 2, by - fy, 'night');
  if (b.wall === 'white')
    for (let y = fy + 4; y < by - 16; y += 8)
      for (let x = X + 3; x < X + W - 4; x += 6) rect(ctx, x, y, 4, 4, 'navy');
  // Crown and lobby.
  rect(ctx, X, fy, W, 3, 'paper');
  rect(ctx, X + 1, by - 14, W - 2, 12, 'night');
  for (let x = X + 3; x < X + W - 3; x += 5) rect(ctx, x, by - 12, 3, 10, 'celeste');
  rect(ctx, X + b.door * TILE + 4, by - 13, 8, 11, 'yellow');
  rect(ctx, X, by - 2, W, 2, 'stone');
}

registerLandmark('diques', { w: 72, h: 10, paint: diques });
registerLandmark('puenteMujer', { w: 8, h: 3, paint: puenteMujer });
registerLandmark('fragata', { w: FRAGATA.w, h: FRAGATA.h, paint: fragata });
registerLandmark('grua', { w: 6, h: 2, paint: grua });
registerBuildingStyle('pm-dock', dock);
registerBuildingStyle('pm-torre', torre);
