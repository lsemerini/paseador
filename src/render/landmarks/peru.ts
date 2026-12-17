import { AREQUIPA_ART } from '../../world/countries/peru/arequipa';
import { CUSCO_ART } from '../../world/countries/peru/cusco';
import type { BuildingDef, BuildingKind } from '../../world/types';
import { registerBuildingStyle, registerLandmark } from './registry';
import {
  TILE, box, canopy, clayRoof, clouds, doorAt, ellipse, facadeEdges, foliage, hash, incaStone, isShop,
  label, line, measureText, px, rect, ridge, shopFront, sky, volcano, wallOf, windowAt, type Ctx, type PaletteName,
} from './sudPaint';

/**
 * Perú's new sections (Lima's art stays in render/cityBaker.ts):
 *   Cusco     the Andes with Sacsayhuamán and the Cristo Blanco, the Cathedral,
 *             La Compañía, Pachacútec's fountain, the twelve-angled stone;
 *             style 'cusco' (white walls, clay roofs, blue balconies, Inca stone
 *             ground floors on Hatun Rumiyoc).
 *   Arequipa  El Misti, Chachani and Pichu Pichu over the Chili's campiña, the
 *             white Cathedral, Santa Catalina, the bronze fountain; styles
 *             'sillar' and 'sillar-portal' (white volcanic stone, vaults, arcades).
 */

// =============================================================================
// Building styles
// =============================================================================

const CUSCO_SIGNS: Partial<Record<BuildingKind, string>> = {
  kiosco: 'BODEGA', panaderia: 'PANADERÍA', verduleria: 'FRUTERÍA', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'VETE',
};
const AREQUIPA_SIGNS: Partial<Record<BuildingKind, string>> = {
  kiosco: 'BODEGA', panaderia: 'PANADERÍA', verduleria: 'FRUTERÍA', cafe: 'PICANTES', carniceria: 'CARNES', veterinaria: 'VETE',
};

/** Cusco's closed wooden balcony, painted blue (or green), on one storey. */
function blueBalcony(ctx: Ctx, x: number, y: number, w: number, paint: PaletteName, dark: PaletteName): void {
  rect(ctx, x + 1, y + 14, w - 2, 2, 'slate'); // shadow on the wall
  rect(ctx, x, y + 1, w, 2, dark); // little roof
  rect(ctx, x + 1, y + 3, w - 2, 11, paint);
  for (let i = x + 2; i < x + w - 3; i += 6) {
    rect(ctx, i, y + 4, 4, 5, 'celeste');
    rect(ctx, i, y + 4, 1, 5, 'paper');
    rect(ctx, i, y + 10, 4, 3, dark);
  }
  rect(ctx, x + 1, y + 9, w - 2, 1, dark);
  rect(ctx, x + 1, y + 13, w - 2, 1, dark);
  for (let i = x + 2; i < x + w - 2; i += 5) rect(ctx, i, y + 14, 2, 2, dark);
}

function cusco(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const inca = b.wall === 'inca';
  const [w, W] = inca ? (['paper', 'fog'] as [PaletteName, PaletteName]) : wallOf(b);
  clayRoof(ctx, k, 'brick', 'brickDk', 'peach');
  // A chimney or a pair of toritos de Pucará on the ridge now and then.
  if (k.rh >= 32 && hash(b.x, 7) < 0.4) {
    const tx = k.rx + 4 + Math.floor(hash(b.x, 8) * (k.rw - 12));
    const ty = k.ry + Math.floor(k.rh / 2) - 6;
    rect(ctx, tx, ty + 2, 6, 3, 'brownDk');
    rect(ctx, tx + 1, ty, 1, 2, 'brownDk');
    rect(ctx, tx + 4, ty, 1, 2, 'brownDk');
    px(ctx, tx + 3, ty + 1, 'red');
  }
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  const blue: PaletteName = hash(b.x, 3) < 0.75 ? 'blue' : 'grassDk';
  const blueDk: PaletteName = blue === 'blue' ? 'navy' : 'leaf';
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    if (fy === bottom) {
      if (inca) incaStone(ctx, k.rx, Y, k.rw, TILE, b.x);
      else rect(ctx, k.rx, Y + 11, k.rw, 5, 'stone');
      for (let i = 0; i < b.w; i++) {
        const X = (b.x + i) * TILE;
        if (isShop(b)) break;
        if (i === b.door) {
          // A trapezoidal Inca doorway on Hatun Rumiyoc; a stone-framed one elsewhere.
          if (inca) {
            rect(ctx, X + 3, Y + 2, 10, 14, 'slate');
            rect(ctx, X + 4, Y + 3, 8, 13, blue);
            rect(ctx, X + 3, Y + 2, 1, 6, 'stone');
            rect(ctx, X + 12, Y + 2, 1, 6, 'stone');
            px(ctx, X + 9, Y + 10, 'yellow');
          } else doorAt(ctx, X, Y, blue, 'stone', true);
          continue;
        }
        if (!inca) windowAt(ctx, X, Y - 1, { frame: 'stone', glass: 'navy', bars: true });
      }
    } else if ((fy - top) % 2 === 0 && b.w >= 2) {
      blueBalcony(ctx, k.rx + 3, Y, k.rw - 6, blue, blueDk);
    } else {
      for (let i = 0; i < b.w; i++) windowAt(ctx, (b.x + i) * TILE, Y, { frame: blue, glass: 'navy', flowers: hash(b.x + i, fy) < 0.45 });
    }
  }
  facadeEdges(ctx, k, W, inca ? 'slate' : 'stone');
  if (isShop(b)) shopFront(ctx, b, bottom, top, CUSCO_SIGNS);
}

/** Barrel vaults of sillar seen from above (Arequipa roofs). */
function vaultRoof(ctx: Ctx, k: ReturnType<typeof box>): void {
  if (k.rh <= 0) return;
  rect(ctx, k.rx, k.ry, k.rw, k.rh, 'bone');
  for (let y = k.ry + 3; y < k.ry + k.rh - 3; y += 8) {
    rect(ctx, k.rx + 2, y, k.rw - 4, 2, 'paper');
    rect(ctx, k.rx + 2, y + 2, k.rw - 4, 3, 'bone');
    rect(ctx, k.rx + 2, y + 5, k.rw - 4, 2, 'fog');
  }
  rect(ctx, k.rx, k.ry, k.rw, 2, 'paper');
  rect(ctx, k.rx, k.ry, 2, k.rh, 'paper');
  rect(ctx, k.rx + k.rw - 2, k.ry, 2, k.rh, 'fog');
  rect(ctx, k.rx, k.ry + k.rh - 2, k.rw, 2, 'fog');
}

/** A carved sillar portal (mestizo baroque) around a door. */
function sillarPortal(ctx: Ctx, X: number, Y: number, wood: PaletteName): void {
  rect(ctx, X + 1, Y - 3, 14, 19, 'paper');
  rect(ctx, X + 1, Y - 3, 14, 1, 'fog');
  for (let j = 0; j < 4; j++) px(ctx, X + 3 + j * 3, Y - 2, 'fog');
  rect(ctx, X + 1, Y - 1, 2, 17, 'bone');
  rect(ctx, X + 13, Y - 1, 2, 17, 'bone');
  for (let j = Y; j < Y + 15; j += 3) px(ctx, X + 2, j, 'fog'), px(ctx, X + 13, j + 1, 'fog');
  rect(ctx, X + 4, Y + 1, 8, 15, 'slate');
  rect(ctx, X + 5, Y + 1, 6, 1, 'slate');
  rect(ctx, X + 4, Y + 2, 8, 14, wood === 'brown' ? 'brownDk' : wood);
  rect(ctx, X + 5, Y + 3, 3, 12, wood);
  rect(ctx, X + 8, Y + 3, 3, 12, wood);
  px(ctx, X + 4, Y + 1, 'paper');
  px(ctx, X + 11, Y + 1, 'paper');
  px(ctx, X + 9, Y + 9, 'yellow');
}

function sillar(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top, bottom);
  const portal = b.style === 'sillar-portal';
  const [w, W] = wallOf(b);
  vaultRoof(ctx, k);
  if (b.tank && k.rh >= 24) rect(ctx, k.rx + k.rw - 13, k.ry + 4, 9, 8, 'slate'), rect(ctx, k.rx + k.rw - 12, k.ry + 4, 7, 2, 'stone');
  rect(ctx, k.rx, k.fy, k.rw, k.fh, w);
  // Ashlar joints of the sillar blocks.
  for (let y = k.fy + 5; y < k.fy + k.fh; y += 6) {
    rect(ctx, k.rx, y, k.rw, 1, W === 'fog' ? 'bone' : W);
    for (let x = k.rx + ((y / 6) % 2) * 6; x < k.rx + k.rw; x += 12) px(ctx, x, y - 3, W === 'fog' ? 'bone' : W);
  }
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (portal) {
          // The portales: round sillar arches on the ground floor, shade behind.
          rect(ctx, X + 1, Y + 3, 14, 13, 'slate');
          ellipse(ctx, X + 8, Y + 4, 7, 3, 'slate', 'top');
          rect(ctx, X + 1, Y + 9, 14, 7, 'night');
          if (i === b.door && !isShop(b)) doorAt(ctx, X, Y, 'brown', 'paper', true);
          rect(ctx, X, Y, 2, 16, 'paper');
          rect(ctx, X + 14, Y, 2, 16, 'paper');
          continue;
        }
        if (isShop(b)) continue;
        if (i === b.door) {
          sillarPortal(ctx, X, Y, hash(b.x, 5) < 0.5 ? 'brown' : 'grassDk');
          continue;
        }
        windowAt(ctx, X, Y, { frame: 'paper', glass: 'night', bars: true, arch: true });
      } else {
        windowAt(ctx, X, Y, { frame: 'paper', glass: 'navy', arch: true, flowers: hash(X, Y) < 0.3, shutters: hash(Y, X) < 0.4 ? 'brown' : undefined });
        // A carved ornament between the windows.
        if (hash(X, fy) < 0.35) {
          px(ctx, X + 1, Y + 5, 'fog');
          px(ctx, X + 1, Y + 7, 'fog');
          px(ctx, X, Y + 6, 'fog');
          px(ctx, X + 2, Y + 6, 'fog');
        }
      }
    }
  }
  // Cornice and a carved band under it.
  rect(ctx, k.rx, k.fy, k.rw, 2, 'paper');
  rect(ctx, k.rx, k.fy + 2, k.rw, 1, 'fog');
  facadeEdges(ctx, k, 'fog', 'stone');
  if (isShop(b)) shopFront(ctx, b, bottom, top, AREQUIPA_SIGNS);
}

registerBuildingStyle('cusco', cusco);
registerBuildingStyle('sillar', sillar);
registerBuildingStyle('sillar-portal', sillar);

// =============================================================================
// Cusco
// =============================================================================

/** Sacsayhuamán: three tiers of zigzag Inca walls up a grassy hill. */
function sacsayhuaman(ctx: Ctx, x0: number, w: number, hill: (x: number) => number): void {
  for (let tier = 0; tier < 3; tier++) {
    const tw = w - tier * 24;
    const tx = x0 + tier * 12;
    for (let x = tx; x < tx + tw; x++) {
      const zig = Math.abs(((x - tx) % 16) - 8) * 0.7;
      const top = Math.round(hill(x) + 3 + tier * 11 + zig);
      for (let yy = top; yy < top + 7; yy++) px(ctx, x, yy, (x + yy) % 9 === 0 || yy === top + 6 ? 'slate' : hash(x >> 2, yy >> 1) < 0.3 ? 'fog' : 'stone');
      px(ctx, x, top, 'fog');
    }
  }
}

function cuscoAndes(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y + 6, W, 16, 31, 5);
  // Far cordillera: blue ridges and a snowy Ausangate.
  ridge(ctx, X, W, Y + H, (x) => Y + 30 + 8 * Math.sin(x / 37) + 5 * Math.sin(x / 11), (x, y) => (hash(x >> 1, y) < 0.1 ? 'navy' : 'blue'));
  volcano(ctx, X + Math.round(W * 0.8), Y + 14, 80, Y + 46, 0.4, ['fog', 'stone']);
  // The hills that close the city in: grass gone gold in the dry season.
  const hill = (x: number) => Y + 42 + 14 * Math.sin((x - X) / 90) - 18 * Math.exp(-Math.pow((x - X - W * 0.22) / 140, 2)) - 10 * Math.exp(-Math.pow((x - X - W * 0.52) / 90, 2));
  const green = foliage(hill, 'grass', 'grassDk', 'leaf');
  ridge(ctx, X, W, Y + H, hill, (x, y) => {
    // Broad patches of grass gone gold in the dry season.
    const dry = Math.sin(x / 47) + Math.sin(y / 9 + x / 83) > 0.9;
    if (dry) return hash(x >> 1, y >> 1) < 0.15 ? 'tileLn' : 'sand';
    return green(x, y);
  });
  // Terraces (andenes) on the right slope.
  for (let k = 0; k < 6; k++) {
    const y = Y + 58 + k * 6;
    for (let x = X + Math.round(W * 0.62); x < X + Math.round(W * 0.78) - k * 6; x++) if (y > hill(x) + 2) px(ctx, x, y, 'leaf');
  }
  // Sacsayhuamán on the hilltop, left.
  sacsayhuaman(ctx, X + Math.round(W * 0.1), 190, hill);
  // The Cristo Blanco, arms open over the city.
  const cx = X + Math.round(W * 0.47);
  const cy = Math.round(hill(cx)) - 2;
  rect(ctx, cx - 2, cy - 4, 5, 4, 'fog');
  rect(ctx, cx - 1, cy - 20, 3, 16, 'paper');
  rect(ctx, cx - 7, cy - 17, 15, 2, 'paper');
  rect(ctx, cx - 1, cy - 23, 3, 3, 'paper');
  px(ctx, cx + 1, cy - 19, 'fog');
  // "VIVA EL PERU", spelled in white stones on the hillside.
  const text = 'VIVA EL PERU';
  const tx = X + Math.round(W * 0.66);
  label(ctx, text, tx, Math.round(hill(tx + 30)) + 8, 'paper');
  // San Blas climbing the slope: white houses with red roofs, eucalyptus between.
  for (let x = X; x < X + W; x += 9) {
    const h = hash(x, 91);
    const base = Y + H;
    const yTop = Math.max(Math.round(hill(x)) + 4, base - 14 - Math.floor(h * 10));
    if (h < 0.22) {
      rect(ctx, x + 2, yTop - 10, 3, base - yTop + 10, 'leaf');
      rect(ctx, x + 1, yTop - 12, 5, 6, 'grassDk');
      continue;
    }
    rect(ctx, x, yTop, 8, base - yTop, 'paper');
    rect(ctx, x - 1, yTop - 2, 10, 3, h < 0.6 ? 'brick' : 'brickDk');
    px(ctx, x + 2, yTop + 3, 'blue');
    px(ctx, x + 5, yTop + 3, 'blue');
  }
  rect(ctx, X, Y + H - 2, W, 2, 'brickDk');
}

/** A Cusco bell tower: stone shaft, belfry with arches, small dome and lantern. */
function cuscoTower(ctx: Ctx, x: number, top: number, w: number, bottom: number, stone: PaletteName, shade: PaletteName, light: PaletteName, slender: boolean): void {
  rect(ctx, x, top + 20, w, bottom - top - 20, stone);
  rect(ctx, x + w - 4, top + 20, 4, bottom - top - 20, shade);
  rect(ctx, x, top + 20, 2, bottom - top - 20, light);
  // Belfry with two arched openings and bells.
  const by = top + 22;
  for (const ox of [Math.round(w * 0.18), Math.round(w * 0.56)]) {
    rect(ctx, x + ox, by + 2, Math.round(w * 0.26), 12, 'night');
    ellipse(ctx, x + ox + w * 0.13, by + 3, w * 0.13, 3, 'night', 'top');
    rect(ctx, x + ox + 2, by + 7, Math.round(w * 0.26) - 4, 4, 'orange');
  }
  rect(ctx, x - 2, by + 16, w + 4, 3, light);
  rect(ctx, x - 2, by - 1, w + 4, 3, light);
  // Dome and lantern (taller and finer on La Compañía).
  ellipse(ctx, x + w / 2, top + 20, w / 2 - (slender ? 4 : 2), slender ? 12 : 9, (xx) => (xx < x + w / 2 ? light : stone), 'top');
  rect(ctx, x + w / 2 - 2, top + (slender ? 4 : 8), 4, slender ? 6 : 4, light);
  rect(ctx, x + w / 2 - 1, top + (slender ? -3 : 3), 2, slender ? 7 : 5, 'yellow');
  rect(ctx, x + w / 2 - 3, top + (slender ? -1 : 4), 6, 1, 'yellow');
  // Corner pinnacles.
  for (const ox of [-2, w]) rect(ctx, x + ox, by - 5, 2, 5, light);
}

/** Andesite masonry for the churches. */
function ashlar(ctx: Ctx, x: number, y: number, w: number, h: number, base: PaletteName, joint: PaletteName): void {
  rect(ctx, x, y, w, h, base);
  for (let yy = y + 5; yy < y + h; yy += 6) {
    rect(ctx, x, yy, w, 1, joint);
    for (let xx = x + ((yy / 6) % 2) * 5; xx < x + w; xx += 10) rect(ctx, xx, yy - 5, 1, 5, joint);
  }
}

function churchRoof(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  // Stone vaults seen from above, with a dome over the crossing.
  rect(ctx, x, y, w, h, 'tileLn');
  for (let yy = y + 2; yy < y + h; yy += 5) rect(ctx, x + 2, yy, w - 4, 1, 'brown');
  rect(ctx, x, y, w, 2, 'tile');
  rect(ctx, x, y + h - 2, w, 2, 'brownDk');
  const dx = x + Math.round(w * (0.45 + hash(seed, 1) * 0.1));
  ellipse(ctx, dx, y + h / 2 + 2, 16, 12, (xx, yy) => (xx < dx - 3 && yy < y + h / 2 ? 'tile' : 'tileLn'));
  rect(ctx, dx - 3, y + h / 2 - 14, 6, 8, 'tile');
  rect(ctx, dx - 1, y + h / 2 - 20, 2, 6, 'yellow');
}

function cuscoCatedral(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  // Side chapels: El Triunfo (left) and the Sagrada Familia (right), lower, with little domes.
  for (const [cx, cw] of [[X, 52], [X + W - 52, 52]] as const) {
    churchRoof(ctx, cx, Y + 20, cw, 28, cx);
    ashlar(ctx, cx, Y + 48, cw, H - 48, 'tileDk', 'tileLn');
    rect(ctx, cx + cw / 2 - 7, Y + H - 30, 14, 22, 'night');
    ellipse(ctx, cx + cw / 2, Y + H - 30, 7, 5, 'night', 'top');
    rect(ctx, cx + cw / 2 - 6, Y + H - 28, 12, 20, 'brownDk');
    rect(ctx, cx, Y + 48, cw, 2, 'tile');
  }
  // The cathedral proper.
  const x0 = X + 52;
  const w = W - 104;
  churchRoof(ctx, x0 + 30, Y + 8, w - 60, 40, 3);
  ashlar(ctx, x0, Y + 40, w, H - 40, 'tileLn', 'brown');
  // Squat twin towers.
  cuscoTower(ctx, x0, Y + 2, 30, Y + H - 8, 'tileLn', 'brown', 'tile', false);
  cuscoTower(ctx, x0 + w - 30, Y + 2, 30, Y + H - 8, 'tileLn', 'brown', 'tile', false);
  // The retablo-like centre: columns, niches, the great portal.
  const c = x0 + w / 2;
  rect(ctx, c - 40, Y + 40, 80, 2, 'tile');
  for (const ox of [-36, -24, 20, 32]) {
    rect(ctx, c + ox, Y + 44, 4, H - 54, 'tile');
    rect(ctx, c + ox + 3, Y + 44, 1, H - 54, 'brown');
  }
  for (const ox of [-30, 26]) {
    rect(ctx, c + ox, Y + 50, 4, 9, 'brownDk');
    rect(ctx, c + ox + 1, Y + 52, 2, 6, 'stone');
  }
  rect(ctx, c - 14, Y + H - 40, 28, 32, 'night');
  ellipse(ctx, c, Y + H - 40, 14, 9, 'night', 'top');
  rect(ctx, c - 12, Y + H - 38, 24, 30, 'brownDk');
  rect(ctx, c - 1, Y + H - 38, 2, 30, 'night');
  for (const ox of [-9, 3]) for (let j = 0; j < 3; j++) rect(ctx, c + ox, Y + H - 34 + j * 9, 6, 6, 'brown');
  ellipse(ctx, c, Y + 52, 6, 6, 'navy');
  ellipse(ctx, c, Y + 52, 4, 4, 'celeste');
  // Atrium steps.
  for (let k = 0; k < 4; k++) rect(ctx, X + 4 - k * 1, Y + H - 8 + k * 2, W - 8 + k * 2, 2, k % 2 ? 'fog' : 'stone');
}

function cuscoCompania(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const c = X + W / 2;
  // The dome behind the facade.
  churchRoof(ctx, X + 40, Y + 18, W - 80, 30, 9);
  ellipse(ctx, c, Y + 30, 26, 18, (xx, yy) => (xx < c - 6 && yy < Y + 26 ? 'tile' : 'tileDk'));
  rect(ctx, c - 4, Y + 8, 8, 6, 'tile');
  rect(ctx, c - 1, Y + 1, 2, 7, 'yellow');
  rect(ctx, c - 3, Y + 3, 6, 1, 'yellow');
  // Facade: lighter, finely carved stone.
  ashlar(ctx, X + 38, Y + 44, W - 76, H - 44, 'tile', 'tileDk');
  // Tall slender towers.
  cuscoTower(ctx, X + 6, Y + 2, 32, Y + H - 8, 'tile', 'tileLn', 'bone', true);
  cuscoTower(ctx, X + W - 38, Y + 2, 32, Y + H - 8, 'tile', 'tileLn', 'bone', true);
  // The carved retablo between them: superimposed columns, a broken pediment, a big window.
  for (let tier = 0; tier < 2; tier++) {
    const ty = Y + 46 + tier * 26;
    rect(ctx, X + 40, ty, W - 80, 2, 'bone');
    for (let i = 0; i < 6; i++) {
      const xx = X + 46 + i * ((W - 96) / 5);
      rect(ctx, xx - 2, ty + 2, 4, 24, 'bone');
      rect(ctx, xx + 1, ty + 2, 1, 24, 'tileLn');
      px(ctx, xx - 2, ty + 2, 'paper');
    }
  }
  ellipse(ctx, c, Y + 50, 18, 6, 'bone', 'top');
  rect(ctx, c - 6, Y + 50, 12, 18, 'navy');
  ellipse(ctx, c, Y + 50, 6, 4, 'navy', 'top');
  rect(ctx, c - 4, Y + 52, 2, 6, 'celeste');
  rect(ctx, c - 12, Y + H - 34, 24, 26, 'night');
  ellipse(ctx, c, Y + H - 34, 12, 8, 'night', 'top');
  rect(ctx, c - 10, Y + H - 32, 20, 24, 'brownDk');
  rect(ctx, c - 1, Y + H - 32, 2, 24, 'night');
  for (let k = 0; k < 4; k++) rect(ctx, X + 4 - k, Y + H - 8 + k * 2, W - 8 + k * 2, 2, k % 2 ? 'fog' : 'stone');
}

/** The twelve-angled stone of Hatun Rumiyoc, set into the Inca wall. */
function piedra12(ctx: Ctx, X: number, Y: number): void {
  incaStone(ctx, X - 8, Y, 32, TILE, 12);
  const pts: [number, number][] = [[4, 2], [9, 1], [13, 3], [15, 6], [14, 10], [12, 13], [8, 14], [4, 14], [1, 12], [0, 8], [1, 5], [2, 3]];
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(X + x, Y + y) : ctx.moveTo(X + x, Y + y)));
  ctx.closePath();
  ctx.clip();
  rect(ctx, X, Y, TILE, TILE, 'stone');
  rect(ctx, X, Y, TILE, 5, 'fog');
  rect(ctx, X + 9, Y + 8, 7, 8, 'slate');
  ctx.restore();
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i]!;
    const [bx, by] = pts[(i + 1) % pts.length]!;
    line(ctx, X + ax, Y + ay, X + bx, Y + by, 1, 'night');
  }
}

/** Plaza de Armas fountain: stone basin, the golden Inca Pachacútec on top. */
function cuscoPileta(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const c = X + W / 2;
  ellipse(ctx, c, Y + H - 8, W / 2, 10, 'stone');
  ellipse(ctx, c, Y + H - 11, W / 2 - 2, 7, 'blue');
  ellipse(ctx, c, Y + H - 12, W / 2 - 6, 4, 'celeste');
  rect(ctx, X, Y + H - 9, W, 4, 'fog');
  rect(ctx, X + 1, Y + H - 5, W - 2, 3, 'stone');
  // Upper bowl and column.
  rect(ctx, c - 3, Y - 30, 6, 30, 'stone');
  rect(ctx, c - 3, Y - 30, 2, 30, 'fog');
  ellipse(ctx, c, Y - 2, 12, 4, 'fog');
  ellipse(ctx, c, Y - 3, 10, 2, 'celeste');
  for (const dx of [-11, 10]) rect(ctx, c + dx, Y - 1, 1, 8, 'celeste');
  rect(ctx, c - 6, Y - 34, 12, 5, 'fog');
  // Pachacútec, gold, one arm raised.
  const sy = Y - 34;
  rect(ctx, c - 3, sy - 18, 7, 12, 'orange');
  rect(ctx, c - 3, sy - 18, 3, 12, 'yellow');
  rect(ctx, c - 3, sy - 6, 3, 6, 'orange');
  rect(ctx, c + 1, sy - 6, 3, 6, 'brown');
  rect(ctx, c - 2, sy - 24, 5, 5, 'yellow');
  rect(ctx, c - 3, sy - 26, 7, 2, 'orange'); // mascaypacha
  rect(ctx, c + 4, sy - 28, 2, 12, 'yellow'); // raised arm
  rect(ctx, c + 3, sy - 31, 4, 3, 'orange');
  rect(ctx, c - 6, sy - 16, 3, 8, 'orange');
}

registerLandmark('cusco-andes', { w: CUSCO_ART.andes.w, h: CUSCO_ART.andes.h, paint: (ctx, X, Y) => cuscoAndes(ctx, X, Y, CUSCO_ART.andes.w * TILE, CUSCO_ART.andes.h * TILE) });
registerLandmark('cusco-catedral', { w: CUSCO_ART.catedral.w, h: CUSCO_ART.catedral.h, paint: (ctx, X, Y) => cuscoCatedral(ctx, X, Y, CUSCO_ART.catedral.w * TILE, CUSCO_ART.catedral.h * TILE) });
registerLandmark('cusco-compania', { w: CUSCO_ART.compania.w, h: CUSCO_ART.compania.h, paint: (ctx, X, Y) => cuscoCompania(ctx, X, Y, CUSCO_ART.compania.w * TILE, CUSCO_ART.compania.h * TILE) });
registerLandmark('cusco-piedra', { w: 1, h: 1, paint: (ctx, X, Y) => piedra12(ctx, X, Y) });
registerLandmark('cusco-pileta', { w: CUSCO_ART.fountain.w, h: CUSCO_ART.fountain.h, paint: (ctx, X, Y) => cuscoPileta(ctx, X, Y, CUSCO_ART.fountain.w * TILE, CUSCO_ART.fountain.h * TILE) });

// =============================================================================
// Arequipa
// =============================================================================

function arequipaMisti(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  // The famously clear sky of Arequipa.
  sky(ctx, X, Y, W, H, ['blue', 'celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y + 8, W, 20, 77, 3);
  const foot = Y + H - 30;
  // Chachani (left): broad, many-peaked, snowy.
  for (const [dx, h, r] of [[0.1, 30, 120], [0.2, 22, 110], [0.3, 34, 100]] as const) volcano(ctx, X + W * dx, Y + h, r, foot, 0.35, ['fog', 'stone']);
  // Pichu Pichu (right): a long jagged ridge, a little snow.
  ridge(ctx, X + W * 0.74, W * 0.26, foot, (x) => Y + 56 + 8 * Math.abs(Math.sin(x / 13)) + 4 * Math.sin(x / 5), (x, y) =>
    y < Y + 62 + hash(x, 2) * 4 ? 'bone' : Math.cos(x / 13) * Math.sign(Math.sin(x / 13)) > 0 ? 'fog' : 'stone');
  // El Misti: the perfect cone, centre stage.
  volcano(ctx, X + W * 0.56, Y + 4, 270, foot, 0.22, ['tileDk', 'tileLn']);
  // Its summit cross catches the light.
  rect(ctx, X + W * 0.56 - 1, Y + 1, 1, 5, 'yellow');
  rect(ctx, X + W * 0.56 - 2, Y + 2, 3, 1, 'yellow');
  // The campiña: green terraces down to the Chili.
  const valley = (x: number) => foot - 6 + 4 * Math.sin(x / 50);
  ridge(ctx, X, W, Y + H, valley, (x, y) => ((y + Math.round(Math.sin(x / 30) * 3)) % 5 === 0 ? 'leaf' : hash(x >> 3, y >> 2) < 0.3 ? 'grass' : 'grassDk'));
  canopy(ctx, X, foot - 4, W, 10, 5);
  // The river Chili with the Puente Bolognesi's sillar arches.
  const ry = Y + H - 16;
  rect(ctx, X, ry, W, 6, 'blue');
  for (let x = X; x < X + W; x += 7) rect(ctx, x + (x % 3), ry + 2, 3, 1, 'celeste');
  rect(ctx, X, ry - 1, W, 1, 'sand');
  const bx = X + W * 0.36;
  rect(ctx, bx, ry - 6, 120, 4, 'paper');
  rect(ctx, bx, ry - 6, 120, 1, 'bone');
  for (let i = 0; i < 5; i++) {
    rect(ctx, bx + i * 25, ry - 2, 6, 9, 'paper');
    rect(ctx, bx + i * 25 + 6, ry + 4, 19, 3, 'blue');
  }
  // Yanahuara's mirador: a row of white sillar arches on the left.
  const ax = X + 30;
  rect(ctx, ax, ry - 20, 140, 18, 'paper');
  for (let i = 0; i < 8; i++) {
    rect(ctx, ax + 4 + i * 17, ry - 14, 11, 12, 'celeste');
    ellipse(ctx, ax + 9.5 + i * 17, ry - 14, 5.5, 4, 'celeste', 'top');
  }
  rect(ctx, ax, ry - 21, 140, 2, 'bone');
  // White rooftops and molle trees along the bottom.
  for (let x = X; x < X + W; x += 10) {
    const h = hash(x, 44);
    if (x > ax - 4 && x < ax + 144) continue;
    if (h < 0.3) {
      ellipse(ctx, x + 5, Y + H - 6, 6, 5, (xx, yy) => (hash(xx, yy) < 0.3 ? 'grass' : 'grassDk'));
      continue;
    }
    rect(ctx, x, Y + H - 8 - Math.floor(h * 4), 9, 8 + Math.floor(h * 4), h < 0.7 ? 'paper' : 'bone');
    rect(ctx, x, Y + H - 8 - Math.floor(h * 4), 9, 1, 'fog');
  }
  rect(ctx, X, Y + H - 2, W, 2, 'fog');
}

function arequipaTower(ctx: Ctx, x: number, top: number, w: number, bottom: number): void {
  rect(ctx, x, top + 30, w, bottom - top - 30, 'paper');
  rect(ctx, x + w - 4, top + 30, 4, bottom - top - 30, 'fog');
  // Two belfry storeys with arches, then a small dome with a cross.
  for (let s = 0; s < 2; s++) {
    const by = top + 34 + s * 20;
    rect(ctx, x - 2, by - 3, w + 4, 3, 'bone');
    for (const ox of [5, w - 13]) {
      rect(ctx, x + ox, by + 2, 8, 12, 'night');
      ellipse(ctx, x + ox + 4, by + 3, 4, 3, 'night', 'top');
    }
  }
  ellipse(ctx, x + w / 2, top + 30, w / 2 - 3, 10, (xx) => (xx < x + w / 2 ? 'paper' : 'bone'), 'top');
  rect(ctx, x + w / 2 - 1, top + 8, 2, 13, 'slate');
  rect(ctx, x + w / 2 - 4, top + 12, 8, 2, 'slate');
  for (const ox of [-2, w]) rect(ctx, x + ox, top + 26, 2, 5, 'paper');
}

function arequipaCatedral(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  // Roof: sillar vaults and a dome.
  rect(ctx, X + 40, Y + 18, W - 80, 30, 'bone');
  for (let y = Y + 20; y < Y + 46; y += 7) rect(ctx, X + 42, y, W - 84, 2, 'paper'), rect(ctx, X + 42, y + 4, W - 84, 2, 'fog');
  const dx = X + W / 2;
  ellipse(ctx, dx, Y + 30, 22, 14, (xx, yy) => (xx < dx - 4 && yy < Y + 28 ? 'paper' : 'bone'));
  rect(ctx, dx - 4, Y + 12, 8, 6, 'paper');
  rect(ctx, dx - 1, Y + 6, 2, 7, 'slate');
  // The long arcaded front: an order of columns under an entablature.
  const fy = Y + 48;
  rect(ctx, X + 40, fy, W - 80, H - 48, 'paper');
  rect(ctx, X + 40, fy, W - 80, 4, 'bone');
  rect(ctx, X + 40, fy + 4, W - 80, 1, 'fog');
  for (let x = X + 46; x < X + W - 46; x += 12) {
    rect(ctx, x, fy + 7, 5, H - 63, 'bone');
    rect(ctx, x + 4, fy + 7, 1, H - 63, 'fog');
    rect(ctx, x - 1, fy + 6, 7, 2, 'fog');
    rect(ctx, x - 1, Y + H - 10, 7, 2, 'fog');
    // Tall windows between columns.
    if ((x - X) % 24 === 6) {
      rect(ctx, x + 6, fy + 12, 6, 14, 'navy');
      ellipse(ctx, x + 9, fy + 12, 3, 2, 'navy', 'top');
    }
  }
  // Three portals.
  for (const ox of [0.32, 0.5, 0.68]) {
    const px0 = X + W * ox;
    const big = ox === 0.5;
    const pw = big ? 26 : 18;
    rect(ctx, px0 - pw / 2 - 3, fy + 8, pw + 6, H - 56, 'paper');
    rect(ctx, px0 - pw / 2, Y + H - (big ? 38 : 30), pw, big ? 30 : 22, 'night');
    ellipse(ctx, px0, Y + H - (big ? 38 : 30), pw / 2, 6, 'night', 'top');
    rect(ctx, px0 - pw / 2 + 2, Y + H - (big ? 36 : 28), pw - 4, big ? 28 : 20, 'brownDk');
    rect(ctx, px0 - 1, Y + H - (big ? 36 : 28), 2, big ? 28 : 20, 'night');
    // A triangular pediment above.
    for (let j = 0; j < 8; j++) rect(ctx, px0 - pw / 2 - 3 + j * 2, fy + 8 - j, pw + 6 - j * 4, 1, 'bone');
  }
  // The two towers at the ends.
  arequipaTower(ctx, X + 2, Y, 38, Y + H - 8);
  arequipaTower(ctx, X + W - 40, Y, 38, Y + H - 8);
  // Steps along the whole front.
  for (let k = 0; k < 4; k++) rect(ctx, X - k, Y + H - 8 + k * 2, W + 2 * k, 2, k % 2 ? 'bone' : 'fog');
}

/** Santa Catalina: a walled city of lanes painted indigo and terracotta, geraniums, a cloister of orange trees. */
function arequipaCatalina(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  rect(ctx, X, Y, W, H, 'sand');
  // Lanes (walkways seen from above) between painted walls.
  const cells: [number, number, number, number, PaletteName, PaletteName][] = [
    [X + 4, Y + 4, 70, 40, 'blue', 'navy'],
    [X + 80, Y + 4, 108, 26, 'brick', 'brickDk'],
    [X + 4, Y + 50, 50, 44, 'brick', 'brickDk'],
    [X + 140, Y + 36, 48, 58, 'blue', 'navy'],
  ];
  for (const [x, y, w, h, c, d] of cells) {
    rect(ctx, x, y, w, h, c);
    rect(ctx, x, y, w, 2, d);
    rect(ctx, x, y + h - 3, w, 3, d);
    for (let i = x + 4; i < x + w - 4; i += 9) {
      px(ctx, i, y + h - 5, 'red');
      px(ctx, i + 1, y + h - 5, 'rose');
      rect(ctx, i, y + h - 4, 2, 1, 'brownDk');
    }
    // Tiled roofs of the cells on top.
    for (let j = y + 4; j < y + h - 8; j += 4) rect(ctx, x + 2, j, w - 4, 1, d);
  }
  // The Claustro de los Naranjos: a green courtyard with orange trees and a sillar dome.
  const qx = X + 62;
  const qy = Y + 38;
  rect(ctx, qx, qy, 72, 52, 'paper');
  rect(ctx, qx + 6, qy + 6, 60, 40, 'grassDk');
  for (const [ox, oy] of [[16, 14], [48, 14], [16, 36], [48, 36], [32, 25]] as const) {
    ellipse(ctx, qx + ox, qy + oy, 6, 5, (xx, yy) => (hash(xx, yy) < 0.2 ? 'orange' : 'grass'));
  }
  ellipse(ctx, X + 168, Y + 18, 14, 10, (xx, yy) => (xx < X + 165 && yy < Y + 16 ? 'paper' : 'bone'));
  rect(ctx, X + 167, Y + 4, 2, 6, 'slate');
  // Outer wall along the street with the entrance and its plaque.
  const fy = Y + H - 26;
  rect(ctx, X, fy, W, 26, 'brick');
  rect(ctx, X, fy, W, 3, 'paper');
  for (let x = X; x < X + W; x += 12) rect(ctx, x, fy + 3, 1, 23, 'brickDk');
  const dc = X + W / 2;
  rect(ctx, dc - 10, fy + 4, 20, 22, 'paper');
  rect(ctx, dc - 7, fy + 9, 14, 17, 'brownDk');
  ellipse(ctx, dc, fy + 9, 7, 4, 'brownDk', 'top');
  rect(ctx, dc - 1, fy + 9, 2, 17, 'night');
  const t = 'SANTA CATALINA';
  const tw = measureText(t);
  rect(ctx, X + 6, fy + 6, tw + 6, 11, 'paper');
  label(ctx, t, X + 9, fy + 7, 'blue');
  rect(ctx, X, Y + H - 2, W, 2, 'stone');
}

/** The bronze fountain of the Plaza de Armas, the 'Tuturutu' blowing his trumpet on top. */
function arequipaPileta(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const c = X + W / 2;
  ellipse(ctx, c, Y + H - 8, W / 2, 10, 'fog');
  ellipse(ctx, c, Y + H - 11, W / 2 - 2, 7, 'blue');
  ellipse(ctx, c, Y + H - 12, W / 2 - 6, 4, 'celeste');
  rect(ctx, X, Y + H - 9, W, 4, 'paper');
  rect(ctx, X + 1, Y + H - 5, W - 2, 3, 'fog');
  // Three bronze tiers.
  for (const [dy, r] of [[-4, 13], [-20, 9], [-34, 6]] as const) {
    rect(ctx, c - 2, Y + dy, 4, 16, 'slate');
    ellipse(ctx, c, Y + dy, r, 3, 'brownDk');
    ellipse(ctx, c, Y + dy - 1, r - 2, 1.5, 'celeste');
    for (const dx of [-r, r - 1]) rect(ctx, c + dx, Y + dy + 1, 1, 6, 'celeste');
  }
  // The Tuturutu.
  const sy = Y - 38;
  rect(ctx, c - 2, sy - 12, 5, 10, 'brownDk');
  rect(ctx, c - 2, sy - 2, 2, 4, 'slate');
  rect(ctx, c + 1, sy - 2, 2, 4, 'slate');
  rect(ctx, c - 2, sy - 17, 4, 4, 'brown');
  rect(ctx, c + 2, sy - 16, 6, 1, 'yellow');
  rect(ctx, c + 7, sy - 17, 2, 3, 'yellow');
  rect(ctx, c - 3, sy - 18, 6, 2, 'slate');
}

const AQ = AREQUIPA_ART;
registerLandmark('arequipa-misti', { w: AQ.misti.w, h: AQ.misti.h, paint: (ctx, X, Y) => arequipaMisti(ctx, X, Y, AQ.misti.w * TILE, AQ.misti.h * TILE) });
registerLandmark('arequipa-catedral', { w: AQ.catedral.w, h: AQ.catedral.h, paint: (ctx, X, Y) => arequipaCatedral(ctx, X, Y, AQ.catedral.w * TILE, AQ.catedral.h * TILE) });
registerLandmark('arequipa-catalina', { w: AQ.catalina.w, h: AQ.catalina.h, paint: (ctx, X, Y) => arequipaCatalina(ctx, X, Y, AQ.catalina.w * TILE, AQ.catalina.h * TILE) });
registerLandmark('arequipa-pileta', { w: AQ.fountain.w, h: AQ.fountain.h, paint: (ctx, X, Y) => arequipaPileta(ctx, X, Y, AQ.fountain.w * TILE, AQ.fountain.h * TILE) });
