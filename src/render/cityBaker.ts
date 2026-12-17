import { setShopLabel } from './hdShopSign';
import { drawText, measureText } from '../art/font';
import { PALETTE, type PaletteName } from '../art/palette';
import { drawMatrix } from '../art/pixelMatrix';
import * as T from '../art/sprites/tiles';
import { LANDMARK_SIZE as S } from '../world/cities/kit';
import { areaOfTile, areaRect, CABA_RECT } from '../world/layout';
import { isPorteno } from '../world/atlas';
import { paintBaLandmark } from './baLandmarks';
import { BA_LANDMARK_SIZE as BA_SIZE } from '../world/baLandmarks';
import { drawGroundCell, groundTex } from './wangGround';
import { HD } from '../art/hdArt';
import './landmarks';
import { buildingPainter, landmarkArt } from './landmarks/registry';
import { RESIDENTIAL, TILE, type BuildingDef, type BuildingKind, type PropDef, type WaterDef, type WaterKind } from '../world/types';
import type { AreaId } from '../config/stages';

/**
 * Baking for places outside Buenos Aires: extra ground chars (water, sand,
 * cliffs, mountains, wavy calçadão, brick plaza, ciclovía), the city building
 * styles and the big landmarks and backdrops. worldBaker.ts calls these
 * hooks; each returns false when it has nothing to draw so the porteño
 * default is used. Everything is drawn with palette rects, pixel by pixel.
 */

type Ctx = CanvasRenderingContext2D;

const STREET = new Set(['#', '-', '|', 'z', 'Z', 'v']);

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, c: PaletteName): void {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function px(ctx: Ctx, x: number, y: number, c: PaletteName): void {
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** Deterministic 0..1 noise. */
function hash(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// =============================================================================
// Ground
// =============================================================================

type Water = WaterKind;
type At = (x: number, y: number) => string;

/**
 * What kind of water this is. Declared by the place (GeneratedArea.waters)
 * wins; else from what lies upstream (above) of it: in Buenos Aires the old
 * rules (lawn above: a lake; sand: the Río de la Plata; else a river).
 * Abroad: a cliff above is the Pacific, a beach the sea, a closed basin at
 * least 5 tiles across a lake, the rest a river.
 */
export function waterKind(x: number, y: number, at: At, waters?: readonly WaterDef[]): { kind: Water; depth: number } {
  let j = y;
  while (at(x, j) === 'W' && j > y - 30) j--;
  let depth = y - j - 1;
  const area = areaOfTile(x, y);
  if (area && !isPorteno(area)) {
    // Abroad, deep water is far from the nearest shore of its own area, above or below
    // (the Caribbean at the top of Cartagena gets deeper away from its beach).
    const shore = (yy: number) => at(x, yy) !== 'M' && areaOfTile(x, yy) === area;
    let k = y;
    while (at(x, k) === 'W' && k < y + 30) k++;
    const up = shore(j) ? depth : Infinity;
    const down = shore(k) ? k - y - 1 : Infinity;
    if (up !== Infinity || down !== Infinity) depth = Math.min(up, down);
  }
  const declared = waters?.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  if (declared) return { kind: declared.kind, depth };
  const above = at(x, j);
  if (above === 'C') return { kind: 'pacific', depth };
  const porteno = !!area && isPorteno(area);
  const abroad = !!area && !porteno;
  // Lakes and ponds with a lawn (or a path) on their shore: Nordelta's bay, Palermo's lakes.
  if (porteno && above !== '' && 'gfp'.includes(above)) return { kind: 'lake', depth };
  if (above === 's') {
    while (at(x, j) === 's') j--;
    // Lima's beach at the foot of the cliff faces the Pacific.
    if (at(x, j) === 'C') return { kind: 'pacific', depth };
    if (abroad) return { kind: 'sea', depth };
    return { kind: at(x, j) === 'w' ? 'sea' : 'plata', depth };
  }
  if (abroad && closedBasin(x, y, at, area)) return { kind: 'lake', depth };
  return { kind: 'river', depth };
}

/** Per baking `at`: whether each water tile's body is a closed basin (memo by tile). */
const basins = new WeakMap<At, Map<string, boolean>>();

/** A body of water that touches no edge of its area and is at least 5 tiles across both ways. */
function closedBasin(x: number, y: number, at: At, area: AreaId): boolean {
  let memo = basins.get(at);
  if (!memo) basins.set(at, (memo = new Map()));
  const hit = memo.get(`${x},${y}`);
  if (hit !== undefined) return hit;
  const r = areaRect(area);
  const seen = new Set<string>([`${x},${y}`]);
  const stack: [number, number][] = [[x, y]];
  let x0 = x, x1 = x, y0 = y, y1 = y;
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy);
    for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]] as const) {
      const k = `${nx},${ny}`;
      if (seen.has(k) || nx < r.x || ny < r.y || nx >= r.x + r.w || ny >= r.y + r.h || at(nx, ny) !== 'W') continue;
      seen.add(k);
      stack.push([nx, ny]);
    }
  }
  const closed = x0 > r.x && y0 > r.y && x1 < r.x + r.w - 1 && y1 < r.y + r.h - 1 && x1 - x0 >= 4 && y1 - y0 >= 4;
  for (const k of seen) memo.set(k, closed);
  return closed;
}

const WATER: Record<Water, { deep: PaletteName; base: PaletteName; light: PaletteName; foam: PaletteName }> = {
  plata: { deep: 'brown', base: 'brown', light: 'sand', foam: 'cream' },
  muddy: { deep: 'brown', base: 'brown', light: 'brownDk', foam: 'sand' },
  river: { deep: 'tileLn', base: 'tileLn', light: 'tile', foam: 'bone' },
  sea: { deep: 'navy', base: 'blue', light: 'celeste', foam: 'paper' },
  pacific: { deep: 'navy', base: 'navy', light: 'blue', foam: 'bone' },
  lake: { deep: 'blue', base: 'blue', light: 'celeste', foam: 'paper' },
};

function paintWater(ctx: Ctx, x: number, y: number, at: At, waters?: readonly WaterDef[]): void {
  const X = x * TILE;
  const Y = y * TILE;
  const { kind, depth } = waterKind(x, y, at, waters);
  const c = WATER[kind];
  // PixelLab water (render/wangGround.ts): the Plata and the Paraná delta are famously brown ('color león'),
  // the Mapocho a grey-brown silt; the matrix fill and ripples stay as the fallback.
  const tex = groundTex(kind === 'muddy' ? 'water-plata' : `water-${kind}`);
  if (tex) ctx.drawImage(tex, X, Y);
  else {
    rect(ctx, X, Y, TILE, TILE, depth >= 2 ? c.deep : c.base);
    if ((kind === 'plata' || kind === 'muddy') && depth >= 3) for (let i = 0; i < 16; i += 2) px(ctx, X + i + (y % 2), Y + (i * 5) % 16, 'brownDk');
    // Ripples: short light dashes, offset per tile.
    for (let k = 0; k < 3; k++) {
      const h = hash(x * 3 + k, y * 7 + k);
      const rx = Math.floor(h * 11);
      const ry = Math.floor(hash(x + k * 13, y) * 14);
      rect(ctx, X + rx, Y + ry, 3 + Math.floor(h * 3), 1, c.light);
    }
  }
  const top = at(x, y - 1);
  if (top === 's' || top === 'C') {
    // Surf on the shore: a scalloped foam line and a fainter second wave.
    for (let i = 0; i < TILE; i++) {
      const gx = X + i;
      const h = 2 + Math.round(1.5 * Math.sin(gx / 5) + Math.sin(gx / 13));
      rect(ctx, gx, Y, 1, Math.max(1, h), c.foam);
      const h2 = 7 + Math.round(1.5 * Math.sin(gx / 7 + 2));
      px(ctx, gx, Y + h2, (gx >> 2) % 2 ? c.light : c.foam);
    }
  } else if (kind === 'river' && top !== 'W') {
    // Mapocho: a concrete channel wall on each bank.
    rect(ctx, X, Y, TILE, 4, 'fog');
    rect(ctx, X, Y + 4, TILE, 1, 'stone');
    rect(ctx, X, Y + 5, TILE, 1, 'slate');
  }
  if (kind === 'lake') {
    // Grassy banks with a muddy rim.
    if (top !== 'W') rect(ctx, X, Y, TILE, 2, 'navy'), rect(ctx, X, Y, TILE, 1, 'tileLn');
    if (at(x, y + 1) !== 'W') rect(ctx, X, Y + 15, TILE, 1, 'tileLn');
    if (at(x - 1, y) !== 'W') rect(ctx, X, Y, 1, TILE, 'tileLn');
    if (at(x + 1, y) !== 'W') rect(ctx, X + 15, Y, 1, TILE, 'tileLn');
    // Round off outer corners so the shore isn't a staircase.
    const insets = [6, 4, 3, 2, 1, 1];
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      if (at(x + sx, y) === 'W' || at(x, y + sy) === 'W') continue;
      insets.forEach((n, j) => {
        const yy = sy < 0 ? Y + j : Y + 15 - j;
        rect(ctx, sx < 0 ? X : X + TILE - n, yy, n, 1, 'grass');
        px(ctx, sx < 0 ? X + n : X + TILE - n - 1, yy, 'tileLn');
      });
    }
  }
  if (kind === 'river' && at(x, y + 1) !== 'W') {
    rect(ctx, X, Y + 11, TILE, 1, 'slate');
    rect(ctx, X, Y + 12, TILE, 4, 'fog');
  }
  // The sea above the land (the Caribbean at the top of the map): surf on a beach below.
  if ((kind === 'sea' || kind === 'pacific' || kind === 'muddy') && at(x, y + 1) === 's') {
    for (let i = 0; i < TILE; i++) {
      const gx = X + i;
      const h = 2 + Math.round(1.5 * Math.sin(gx / 5) + Math.sin(gx / 13));
      rect(ctx, gx, Y + TILE - Math.max(1, h), 1, Math.max(1, h), c.foam);
      const h2 = 7 + Math.round(1.5 * Math.sin(gx / 7 + 2));
      px(ctx, gx, Y + TILE - 1 - h2, (gx >> 2) % 2 ? c.light : c.foam);
    }
  }
}

function paintSand(ctx: Ctx, x: number, y: number, at: (x: number, y: number) => string): void {
  const X = x * TILE;
  const Y = y * TILE;
  rect(ctx, X, Y, TILE, TILE, 'cream');
  for (let k = 0; k < 7; k++) {
    const h = hash(x * 5 + k, y * 11 + k);
    px(ctx, X + Math.floor(h * 16), Y + Math.floor(hash(x + k, y * 3 + k) * 16), h < 0.5 ? 'creamDk' : 'tile');
  }
  // Footprints now and then.
  if (hash(x, y + 99) < 0.25) {
    const fx = X + 3 + Math.floor(hash(x + 1, y) * 8);
    for (let i = 0; i < 3; i++) rect(ctx, fx + i * 3, Y + 5 + (i % 2) * 3, 2, 1, 'creamDk');
  }
  if (at(x, y + 1) === 'W') rect(ctx, X, Y + 11, TILE, 5, 'tileDk');
  if (at(x, y + 1) === 'W') for (let i = 0; i < 16; i += 3) px(ctx, X + i, Y + 12 + (i % 2), 'tile');
}

/** Copacabana: black-and-white waves parallel to the sea. */
function paintWavy(ctx: Ctx, x: number, y: number): void {
  const X = x * TILE;
  const Y = y * TILE;
  for (let i = 0; i < TILE; i++) {
    const gx = X + i;
    const off = Math.round(3 * Math.sin((gx * 2 * Math.PI) / 32));
    for (let j = 0; j < TILE; j++) {
      const band = Math.floor((Y + j + off + 64) / 4) % 2;
      px(ctx, gx, Y + j, band ? 'night' : 'bone');
    }
  }
}

/** Brick plaza: stretcher bond. */
function paintBrick(ctx: Ctx, x: number, y: number): void {
  const X = x * TILE;
  const Y = y * TILE;
  rect(ctx, X, Y, TILE, TILE, 'brick');
  for (let r = 0; r < 4; r++) {
    const ry = Y + r * 4;
    rect(ctx, X, ry + 3, TILE, 1, 'brickDk');
    const off = (r + y * 4) % 2 ? 4 : 0;
    for (let i = off; i < TILE; i += 8) rect(ctx, X + i, ry, 1, 3, 'brickDk');
    if (hash(x * 4 + r, y) < 0.2) rect(ctx, X + ((off + 9) % 16), ry, 3, 3, 'peach');
  }
}

/** A tiny bike painted on the ciclovía. */
const BIKE_MARK = ['.w...w..', 'w.w.w.w.', '.w.w.w..', '...w....'];

/** Single-row cycleway in the median of Avenida Paulista. */
function cycleMedian(ctx: Ctx, x: number, y: number): void {
  const X = x * TILE, Y = y * TILE;
  ctx.fillStyle = '#813e44';
  ctx.fillRect(X, Y, TILE, TILE);
  ctx.fillStyle = '#b75148';
  ctx.fillRect(X, Y + 2, TILE, 12);
  ctx.fillStyle = '#d9b495';
  ctx.fillRect(X, Y, TILE - 1, 1);
  ctx.fillRect(X, Y + 14, TILE - 1, 1);
  if (x % 6 === 0) drawMatrix(ctx, BIKE_MARK, { w: 'paper' }, X + 4, Y + 5);
  else rect(ctx, X + 4, Y + 7, 7, 1, 'yellow');
}

function paintBikeLane(ctx: Ctx, x: number, y: number, at: (x: number, y: number) => string): void {
  const X = x * TILE;
  const Y = y * TILE;
  if (at(x, y - 1) !== 'v' && at(x, y + 1) !== 'v') return cycleMedian(ctx, x, y);
  drawMatrix(ctx, T.ASPHALT, T.ASPHALT_LEGEND, X, Y);
  const up = at(x, y - 1);
  const down = at(x, y + 1);
  if (up === 'v' && down === 'v') {
    // Orange cones down the middle, every other tile.
    if (x % 2 === 0) {
      rect(ctx, X + 7, Y + 4, 2, 2, 'orange');
      rect(ctx, X + 6, Y + 6, 4, 2, 'paper');
      rect(ctx, X + 5, Y + 8, 6, 2, 'orange');
      rect(ctx, X + 4, Y + 10, 8, 1, 'night');
    }
  } else if (up !== 'v' && x % 5 === 0) {
    drawMatrix(ctx, BIKE_MARK, { w: 'paper' }, X + 4, Y + 6);
  } else if (down !== 'v' && x % 5 === 2) {
    drawMatrix(ctx, BIKE_MARK, { w: 'paper' }, X + 4, Y + 4);
  }
  if (up === '.') {
    rect(ctx, X, Y, TILE, 1, 'slate');
  }
  if (down === '.') rect(ctx, X, Y + 15, TILE, 1, 'slate');
}

/** Lima's Costa Verde: crumbly brown conglomerate, railing on top, rubble below. */
function paintCliff(ctx: Ctx, x: number, y: number, at: (x: number, y: number) => string): void {
  const X = x * TILE;
  const Y = y * TILE;
  rect(ctx, X, Y, TILE, TILE, 'brown');
  // Wavy strata of the conglomerate.
  for (let i = 0; i < TILE; i++)
    for (let j = 0; j < TILE; j++) {
      const gx = X + i;
      const gy = Y + j;
      const m = (gy + Math.round(2.5 * Math.sin(gx / 11 + gy / 40) + Math.sin(gx / 4))) % 13;
      if (m === 0 && hash(gx, gy) < 0.85) px(ctx, gx, gy, 'sand');
      else if (m === 1 || (m === 7 && hash(gx, gy) < 0.5)) px(ctx, gx, gy, 'tileLn');
    }
  // Erosion gullies and pebbles.
  for (let k = 0; k < 2; k++) {
    if (hash(x * 7 + k, y * 13) < 0.6) continue;
    const gx = X + Math.floor(hash(x * 3 + k, y) * 16);
    const gy = Y + Math.floor(hash(x, y * 3 + k) * 8);
    rect(ctx, gx, gy, 1, 4 + Math.floor(hash(x + k, y + k) * 8), 'brownDk');
  }
  for (let k = 0; k < 5; k++) {
    const h = hash(x * 9 + k, y * 5 + k);
    px(ctx, X + Math.floor(h * 16), Y + Math.floor(hash(x + k, y + k * 3) * 16), (['stone', 'brownDk', 'tileLn', 'sand'] as const)[Math.floor(h * 4)]!);
  }
  if (at(x, y - 1) !== 'C') {
    // Edge of the Malecón: a lip of grass and a white railing.
    rect(ctx, X, Y, TILE, 3, 'grassDk');
    rect(ctx, X, Y + 3, TILE, 1, 'leaf');
    rect(ctx, X, Y, TILE, 1, 'paper');
    for (let i = 1; i < TILE; i += 4) rect(ctx, X + i, Y, 1, 3, 'paper');
  }
  if (at(x, y + 1) !== 'C') {
    rect(ctx, X, Y + 10, TILE, 6, 'stone');
    for (let i = 0; i < TILE; i += 3) rect(ctx, X + i, Y + 9 + Math.floor(hash(X + i, Y) * 4), 3, 2, hash(i, Y) < 0.5 ? 'fog' : 'slate');
  }
}

// --- Moon and Mars ------------------------------------------------------------

const SPACE = {
  luna: { base: 'fog', dark: 'stone', light: 'bone', pit: 'slate', deep: 'asphalt' },
  marte: { base: 'orange', dark: 'brick', light: 'peach', pit: 'brickDk', deep: 'brownDk' },
} as const satisfies Record<string, Record<string, PaletteName>>;

const spaceOf = (x: number, y: number) => (areaOfTile(x, y) === 'marte' ? SPACE.marte : SPACE.luna);

/** Regolith: dusty ground with pebbles and footprints of nobody. */
function paintRegolith(ctx: Ctx, x: number, y: number): void {
  const p = spaceOf(x, y);
  const X = x * TILE;
  const Y = y * TILE;
  rect(ctx, X, Y, TILE, TILE, p.base);
  for (let k = 0; k < 7; k++) {
    const h = hash(x * 13 + k, y * 7 - k);
    px(ctx, X + Math.floor(h * 16), Y + Math.floor(hash(x - k, y + k * 5) * 16), k < 4 ? p.dark : p.light);
  }
  if (hash(x, y) < 0.12) {
    // A pebble with its shadow.
    const ox = X + 3 + Math.floor(hash(y, x) * 9);
    const oy = Y + 3 + Math.floor(hash(x + 1, y) * 9);
    rect(ctx, ox, oy, 3, 2, p.light);
    rect(ctx, ox + 1, oy + 2, 3, 1, p.pit);
  }
}

/** Crater tiles: a dark bowl, rim lit on top/left and shaded on bottom/right. */
function paintCrater(ctx: Ctx, x: number, y: number, at: (x: number, y: number) => string): void {
  const p = spaceOf(x, y);
  const X = x * TILE;
  const Y = y * TILE;
  rect(ctx, X, Y, TILE, TILE, p.pit);
  for (let k = 0; k < 5; k++) px(ctx, X + Math.floor(hash(x + k, y * 3) * 16), Y + Math.floor(hash(y + k, x * 3) * 16), p.deep);
  if (at(x, y - 1) !== 'o') {
    rect(ctx, X, Y, TILE, 3, p.light);
    rect(ctx, X, Y + 3, TILE, 2, p.deep);
  }
  if (at(x - 1, y) !== 'o') {
    rect(ctx, X, Y, 3, TILE, p.light);
    rect(ctx, X + 3, Y, 2, TILE, p.deep);
  }
  if (at(x, y + 1) !== 'o') rect(ctx, X, Y + TILE - 3, TILE, 3, p.base);
  if (at(x + 1, y) !== 'o') rect(ctx, X + TILE - 3, Y, 3, TILE, p.base);
}

/**
 * HD (art/hdArt.ts): the painted ground as 32px textures and overlays (tools/pixellab/terrain_hd.py), same layout as
 * the 16px painters below. False when a texture is missing: the 16px painter runs (Scale2x'd).
 */
function paintHdGround(ctx: Ctx, c: string, x: number, y: number, at: At, waters?: readonly WaterDef[]): boolean {
  const d = (name: string) => drawGroundCell(ctx, name, x, y);
  const up = at(x, y - 1), down = at(x, y + 1), left = at(x - 1, y), right = at(x + 1, y);
  const body = areaOfTile(x, y) === 'marte' ? 'marte' : 'luna';
  switch (c) {
    case 'W': {
      const { kind } = waterKind(x, y, at, waters);
      if (!d(`water-${kind}`)) return false;
      if (up === 's' || up === 'C') d(`wfoamN-${kind}`);
      else if (kind === 'river' && up !== 'W') d('wwall-N');
      if (kind === 'lake') {
        if (up !== 'W') d('wbank-N');
        if (down !== 'W') d('wbank-S');
        if (left !== 'W') d('wbank-W');
        if (right !== 'W') d('wbank-E');
        for (const [sx, sy, n] of [[-1, -1, 'cNW'], [1, -1, 'cNE'], [-1, 1, 'cSW'], [1, 1, 'cSE']] as const)
          if (at(x + sx, y) !== 'W' && at(x, y + sy) !== 'W') d(`wbank-${n}`);
      }
      if (kind === 'river' && down !== 'W') d('wwall-S');
      if ((kind === 'sea' || kind === 'pacific' || kind === 'muddy') && down === 's') d(`wfoamS-${kind}`);
      return true;
    }
    case 's':
      if (!d('sand')) return false;
      if (down === 'W') d('sand-wet');
      break;
    case 'w':
      if (!d('calcadao')) return false;
      break;
    case 'k':
      if (!d('brick')) return false;
      break;
    case 'v':
      if (up !== 'v' && down !== 'v') {
        cycleMedian(ctx, x, y);
        return true;
      }
      if (!groundTex('mark-bike') || !d('road-plain2')) return false;
      if (up === 'v' && down === 'v') {
        if (x % 2 === 0) d('mark-cone');
      } else if ((up !== 'v' && x % 5 === 0) || (down !== 'v' && x % 5 === 2)) d('mark-bike');
      if (up === '.') d('edge-N');
      if (down === '.') d('edge-S');
      return true;
    case 'x':
      if (!d(`regolith-${body}`)) return false;
      break;
    case 'o':
      if (!d(`crater-${body}`)) return false;
      if (up !== 'o') d(`craterrim-${body}-N`);
      if (left !== 'o') d(`craterrim-${body}-W`);
      if (down !== 'o') d(`craterrim-${body}-S`);
      if (right !== 'o') d(`craterrim-${body}-E`);
      break;
    case 'C':
      if (!d('cliff')) return false;
      if (up !== 'C') d('cliff-top');
      if (down !== 'C') d('cliff-foot');
      return true;
    case 'M':
      // Parkland inside a place or by the city (under backdrops); the void between places stays a flat fill.
      if (!(areaOfTile(x, y) || (x < CABA_RECT.x + CABA_RECT.w && y < CABA_RECT.y + CABA_RECT.h))) return false;
      return d('filler');
    default:
      return false;
  }
  // Curb where a city pavement meets the street.
  if (STREET.has(up)) d('curb-N');
  if (STREET.has(down)) d('curb-S');
  return true;
}

/** Paint ground char `c` at tile (x, y). */
export function paintCityGround(ctx: Ctx, c: string, x: number, y: number, at: At, waters?: readonly WaterDef[]): boolean {
  if (HD && paintHdGround(ctx, c, x, y, at, waters)) return true;
  switch (c) {
    case 'W':
      paintWater(ctx, x, y, at, waters);
      break;
    case 's':
      paintSand(ctx, x, y, at);
      break;
    case 'w':
      paintWavy(ctx, x, y);
      break;
    case 'k':
      paintBrick(ctx, x, y);
      break;
    case 'v':
      paintBikeLane(ctx, x, y, at);
      break;
    case 'x':
      paintRegolith(ctx, x, y);
      break;
    case 'o':
      paintCrater(ctx, x, y, at);
      break;
    case 'C':
      paintCliff(ctx, x, y, at);
      break;
    case 'M':
      // Backdrops (drawn later by their landmark) or the filler between areas.
      // Inside a place, or the park edge of the city: dark green. Between places: the void.
      rect(ctx, x * TILE, y * TILE, TILE, TILE, areaOfTile(x, y) || (x < CABA_RECT.x + CABA_RECT.w && y < CABA_RECT.y + CABA_RECT.h) ? 'leaf' : 'ink');
      return true;
    default:
      return false;
  }
  // Curb where a city pavement meets the street.
  if (c !== 'W' && c !== 'C' && c !== 'v') {
    const X = x * TILE;
    const Y = y * TILE;
    if (STREET.has(at(x, y - 1))) {
      rect(ctx, X, Y, TILE, 1, 'fog');
      rect(ctx, X, Y - 1, TILE, 1, 'slate');
    }
    if (STREET.has(at(x, y + 1))) {
      rect(ctx, X, Y + 14, TILE, 1, 'fog');
      rect(ctx, X, Y + 15, TILE, 1, 'slate');
    }
  }
  return true;
}

// =============================================================================
// Buildings
// =============================================================================

const WALLS: Record<string, [PaletteName, PaletteName]> = {
  cream: ['cream', 'creamDk'],
  rose: ['rose', 'brick'],
  peach: ['peach', 'brick'],
  bone: ['bone', 'fog'],
  celeste: ['celeste', 'blue'],
  sand: ['sand', 'brown'],
  ocre: ['orange', 'brown'],
  white: ['paper', 'fog'],
  gray: ['fog', 'stone'],
  stone: ['stone', 'slate'],
  slate: ['slate', 'night'],
  glass: ['celeste', 'blue'],
  yellow: ['yellow', 'orange'],
  orange: ['orange', 'brick'],
  green: ['grass', 'grassDk'],
  lilac: ['lilac', 'lilacDk'],
  brickRaw: ['brick', 'brickDk'],
  brick: ['brick', 'brickDk'],
  brickDk: ['brickDk', 'brownDk'],
  brickLt: ['peach', 'brick'],
};
const wallOf = (b: BuildingDef): [PaletteName, PaletteName] => WALLS[b.wall] ?? ['cream', 'creamDk'];

const AWNINGS: Partial<Record<BuildingKind, [PaletteName, PaletteName]>> = {
  kiosco: ['red', 'paper'],
  panaderia: ['orange', 'paper'],
  carniceria: ['red', 'paper'],
  verduleria: ['grassDk', 'paper'],
  cafe: ['brownDk', 'cream'],
  veterinaria: ['celeste', 'paper'],
};

/** Local names for the shops, per style. */
const SIGNS: Record<string, Partial<Record<BuildingKind, string>>> = {
  colonial: { kiosco: 'ALMACÉN', panaderia: 'PANADERÍA', verduleria: 'FERIA', cafe: 'BAR', carniceria: 'CARNES', veterinaria: 'VETE' },
  rambla: { kiosco: 'ALMACÉN', panaderia: 'PANADERÍA', verduleria: 'FERIA', cafe: 'BAR', carniceria: 'CARNES', veterinaria: 'VETE' },
  praia: { kiosco: 'BANCA', panaderia: 'PADARIA', verduleria: 'SUCOS', cafe: 'BOTECO', carniceria: 'CARNES', veterinaria: 'PET SHOP' },
  favela: { kiosco: 'BAR', panaderia: 'PADARIA', verduleria: 'FRUTAS', cafe: 'BOTECO', carniceria: 'CARNES', veterinaria: 'PET' },
  rascacielos: { kiosco: 'BANCA', panaderia: 'PADARIA', verduleria: 'SUCOS', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'PET SHOP' },
  moderno: { kiosco: 'BOTILLERÍA', panaderia: 'AMASANDERÍA', verduleria: 'VERDURAS', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'VETE' },
  balcon: { kiosco: 'BODEGA', panaderia: 'PANADERÍA', verduleria: 'JUGUERÍA', cafe: 'CEVICHE', carniceria: 'CARNES', veterinaria: 'VETE' },
  ladrillo: { kiosco: 'TIENDA', panaderia: 'PANADERÍA', verduleria: 'FRUTERÍA', cafe: 'TINTO', carniceria: 'CARNES', veterinaria: 'VETE' },
};

interface Box {
  /** Pixel rect of the building's roof (above the facade). */
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  /** Facade top-left in px, and floors. */
  fy: number;
}

function box(b: BuildingDef, roofY: number, top: number): Box {
  return { rx: b.x * TILE, ry: roofY * TILE, rw: b.w * TILE, rh: (top - roofY) * TILE, fy: top * TILE };
}

/** A flat roof with a parapet so each building reads on its own. */
function flatRoof(ctx: Ctx, k: Box, base: PaletteName, speck: PaletteName, lip: PaletteName, lipDk: PaletteName): void {
  if (k.rh <= 0) return;
  rect(ctx, k.rx, k.ry, k.rw, k.rh, base);
  for (let i = 0; i < (k.rw * k.rh) / 40; i++) {
    const h = hash(k.rx + i * 7, k.ry + i);
    px(ctx, k.rx + Math.floor(h * k.rw), k.ry + Math.floor(hash(k.rx + i, k.ry + i * 3) * k.rh), speck);
  }
  rect(ctx, k.rx, k.ry, k.rw, 2, lip);
  rect(ctx, k.rx, k.ry, 2, k.rh, lip);
  rect(ctx, k.rx + k.rw - 2, k.ry, 2, k.rh, lipDk);
  rect(ctx, k.rx, k.ry + 2, k.rw, 1, lipDk);
}

function waterTank(ctx: Ctx, x: number, y: number, blue = false): void {
  rect(ctx, x, y, 10, 9, blue ? 'blue' : 'slate');
  rect(ctx, x + 1, y, 8, 2, blue ? 'celeste' : 'stone');
  rect(ctx, x + 1, y + 9, 1, 2, 'night');
  rect(ctx, x + 8, y + 9, 1, 2, 'night');
}

function shopFront(ctx: Ctx, b: BuildingDef, bottom: number, top: number, style: string): void {
  const X = b.x * TILE;
  const Y = bottom * TILE;
  const W = b.w * TILE;
  const [a1, a2] = AWNINGS[b.kind] ?? ['red', 'paper'];
  rect(ctx, X + 1, Y + 4, W - 2, 10, 'navy');
  for (let i = 3; i < W - 3; i += 5) rect(ctx, X + i, Y + 9, 3, 3, (i / 5) % 2 ? a1 : 'yellow');
  rect(ctx, X + 1, Y + 8, W - 2, 1, 'celeste');
  rect(ctx, X, Y + 14, W, 2, 'stone');
  // Awning.
  for (let i = 0; i < W; i += 4) rect(ctx, X + i, Y, 2, 4, a1), rect(ctx, X + i + 2, Y, 2, 4, a2);
  for (let i = 1; i < W; i += 4) rect(ctx, X + i, Y + 4, 2, 1, a1);
  // Sign on the floor above.
  const text = SIGNS[style]?.[b.kind];
  if (!text || bottom - 1 < top) return;
  setShopLabel(b, text);
  const tw = measureText(text);
  // A long name (AMASANDERÍA on a 3-bay front) gets the whole front, its frame tight round the letters, never clipped.
  const bw = tw + 6 <= W - 2 ? tw + 6 : Math.max(W, tw + 2);
  const bx = X + Math.floor((W - bw) / 2);
  const by = (bottom - 1) * TILE + 5;
  rect(ctx, bx, by, bw, 11, 'ink');
  rect(ctx, bx + 1, by + 1, bw - 2, 9, 'paper');
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx + 1, by + 1, bw - 2, 9);
  ctx.clip();
  drawText(ctx, text, bx + Math.max(1, Math.floor((bw - tw) / 2)), by + 1, PALETTE[a1 === 'paper' ? 'red' : a1]);
  ctx.restore();
}

const isShop = (b: BuildingDef) => !RESIDENTIAL.includes(b.kind);

// --- colonial (Ciudad Vieja, old Santiago) ---------------------------------------

function colonial(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top);
  const [w, W] = wallOf(b);
  // Azotea with red terrace tiles.
  flatRoof(ctx, k, 'peach', 'rose', 'bone', 'creamDk');
  if (k.rh >= 16) for (let y = k.ry + 3; y < k.ry + k.rh; y += 6) rect(ctx, k.rx + 2, y, k.rw - 4, 1, 'rose');
  if (b.tank && k.rh >= 16) waterTank(ctx, k.rx + k.rw - 14, k.ry + 4);
  rect(ctx, k.rx, k.fy, k.rw, (bottom - top + 1) * TILE, w);
  for (let fy = top; fy <= bottom; fy++) {
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      const Y = fy * TILE;
      if (fy === bottom) {
        if (i === b.door && !isShop(b)) {
          // Tall wooden door under a fanlight, stone frame.
          rect(ctx, X + 3, Y + 1, 10, 15, 'bone');
          rect(ctx, X + 4, Y + 2, 8, 3, 'celeste');
          rect(ctx, X + 4, Y + 5, 8, 11, 'brownDk');
          rect(ctx, X + 5, Y + 6, 3, 9, 'brown');
          rect(ctx, X + 8, Y + 6, 3, 9, 'brown');
          px(ctx, X + 9, Y + 10, 'yellow');
          continue;
        }
        if (isShop(b)) continue;
        // Window with iron bars (reja).
        rect(ctx, X + 4, Y + 2, 8, 10, 'bone');
        rect(ctx, X + 5, Y + 3, 6, 8, 'navy');
        for (let j = 5; j < 12; j += 2) rect(ctx, X + j, Y + 3, 1, 8, 'night');
        rect(ctx, X + 3, Y + 12, 10, 1, W);
      } else if (fy === top && bottom - top >= 1) {
        // Balustrade parapet along the top.
        rect(ctx, X, Y + 1, TILE, 2, 'bone');
        for (let j = 1; j < TILE; j += 3) rect(ctx, X + j, Y + 3, 1, 4, 'bone');
        rect(ctx, X, Y + 7, TILE, 2, 'bone');
        rect(ctx, X, Y + 9, TILE, 1, W);
      } else {
        // Shuttered window with a small iron balcony.
        rect(ctx, X + 5, Y + 2, 6, 10, 'navy');
        rect(ctx, X + 6, Y + 3, 1, 4, 'celeste');
        rect(ctx, X + 2, Y + 2, 3, 10, 'grassDk');
        rect(ctx, X + 11, Y + 2, 3, 10, 'grassDk');
        rect(ctx, X + 2, Y + 12, 12, 1, 'night');
        for (let j = 3; j < 14; j += 2) rect(ctx, X + j, Y + 9, 1, 3, 'night');
        rect(ctx, X + 2, Y + 13, 12, 1, W);
      }
    }
  }
  // Plinth, cornice, pilasters.
  rect(ctx, k.rx, bottom * TILE + 14, k.rw, 2, 'stone');
  rect(ctx, k.rx, k.fy, k.rw, 1, 'bone');
  rect(ctx, k.rx, k.fy, 1, (bottom - top + 1) * TILE, W);
  rect(ctx, k.rx + k.rw - 1, k.fy, 1, (bottom - top + 1) * TILE, W);
  if (isShop(b)) shopFront(ctx, b, bottom, top, b.style ?? 'colonial');
}

// --- rambla / praia: white modernist slabs with balcony bands ---------------------

function rambla(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top);
  const [w, W] = wallOf(b);
  flatRoof(ctx, k, 'fog', 'stone', 'paper', 'stone');
  if (k.rh >= 16 && b.w >= 2) {
    // Rooftop machine room and a railing.
    rect(ctx, k.rx + 5, k.ry + 4, 12, Math.min(9, k.rh - 6), 'bone');
    rect(ctx, k.rx + 5, k.ry + 4, 12, 2, 'paper');
  }
  if (b.tank && k.rh >= 16) waterTank(ctx, k.rx + k.rw - 14, k.ry + 4, b.style === 'praia');
  rect(ctx, k.rx, k.fy, k.rw, (bottom - top + 1) * TILE, w);
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    if (fy === bottom) {
      for (let i = 0; i < b.w; i++) {
        const X = (b.x + i) * TILE;
        if (isShop(b)) continue;
        if (i === b.door) {
          rect(ctx, X + 2, Y + 2, 12, 14, 'night');
          rect(ctx, X + 3, Y + 3, 10, 13, 'navy');
          rect(ctx, X + 8, Y + 3, 1, 13, 'stone');
          rect(ctx, X + 4, Y + 4, 2, 6, 'celeste');
          px(ctx, X + 7, Y + 9, 'yellow');
        } else {
          rect(ctx, X + 2, Y + 3, 12, 8, 'navy');
          rect(ctx, X + 3, Y + 4, 3, 5, 'celeste');
          rect(ctx, X + 2, Y + 11, 12, 1, W);
        }
      }
      continue;
    }
    // A floor: wide glass, then the balcony slab and its glass rail running the whole width.
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      rect(ctx, X + 1, Y + 1, 14, 8, 'navy');
      rect(ctx, X + 2, Y + 2, 2, 5, 'celeste');
      rect(ctx, X + 8, Y + 1, 1, 8, W);
      if (hash(X, Y) < 0.3) rect(ctx, X + 10, Y + 4, 4, 5, (['red', 'orange', 'grassDk'] as const)[Math.floor(hash(Y, X) * 3)]!);
    }
    rect(ctx, k.rx, Y + 9, k.rw, 4, 'celeste');
    rect(ctx, k.rx, Y + 9, k.rw, 1, 'paper');
    rect(ctx, k.rx, Y + 13, k.rw, 2, 'paper');
    rect(ctx, k.rx, Y + 15, k.rw, 1, W);
    if (b.style === 'praia' && hash(k.rx, Y) < 0.4) {
      // A beach towel hung over the rail.
      const tx = k.rx + 3 + Math.floor(hash(Y, k.rx) * (k.rw - 10));
      rect(ctx, tx, Y + 9, 5, 5, (['yellow', 'grass', 'red', 'celeste'] as const)[Math.floor(hash(tx, Y) * 4)]!);
    }
  }
  rect(ctx, k.rx, k.fy, k.rw, 2, 'paper');
  rect(ctx, k.rx, k.fy, 1, (bottom - top + 1) * TILE, W);
  rect(ctx, k.rx, bottom * TILE + 14, k.rw, 2, 'stone');
  if (isShop(b)) shopFront(ctx, b, bottom, top, b.style ?? 'rambla');
}

// --- rascacielos / moderno: glass and concrete towers ------------------------------

/** Pixação: tall angular runes in black, a São Paulo signature. */
function pixacao(ctx: Ctx, x: number, y: number, w: number, seed: number): void {
  let cx = x;
  let n = 0;
  while (cx < x + w - 3 && n < 6) {
    const h = hash(seed, n);
    const tall = 6 + Math.floor(h * 4);
    rect(ctx, cx, y + (9 - tall), 1, tall, 'ink');
    if (h < 0.33) rect(ctx, cx, y + (9 - tall), 3, 1, 'ink');
    else if (h < 0.66) rect(ctx, cx, y + 8, 3, 1, 'ink');
    else rect(ctx, cx + 1, y + 4, 1, 1, 'ink');
    rect(ctx, cx + 2, y + (9 - tall) + 1, 1, tall - 1, h < 0.5 ? 'ink' : 'night');
    cx += 4;
    n++;
  }
}

function helipad(ctx: Ctx, cx: number, cy: number, r: number): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d <= r) px(ctx, cx + x, cy + y, d > r - 1.2 ? 'yellow' : 'slate');
    }
  // The H.
  rect(ctx, cx - 3, cy - 4, 1, 9, 'paper');
  rect(ctx, cx + 3, cy - 4, 1, 9, 'paper');
  rect(ctx, cx - 3, cy, 7, 1, 'paper');
}

function tower(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const sp = b.style === 'rascacielos';
  const k = box(b, roofY, top);
  const [w, W] = wallOf(b);
  const glass = b.wall === 'glass';
  flatRoof(ctx, k, sp ? 'stone' : 'fog', sp ? 'slate' : 'stone', 'fog', 'slate');
  if (k.rh >= 16) {
    // Roof machinery.
    rect(ctx, k.rx + 4, k.ry + 4, 8, 6, 'fog');
    rect(ctx, k.rx + 4, k.ry + 4, 8, 1, 'bone');
    rect(ctx, k.rx + 6, k.ry + 6, 4, 2, 'slate');
  }
  if (sp && b.kind === 'edificio' && b.w >= 3 && k.rh >= 30 && hash(b.x, roofY) < 0.75) {
    helipad(ctx, k.rx + Math.floor(k.rw / 2) + 3, k.ry + Math.floor(k.rh / 2) + 1, Math.min(12, Math.floor(Math.min(k.rw, k.rh) / 2) - 3));
  } else if (b.tank && k.rh >= 16) waterTank(ctx, k.rx + k.rw - 14, k.ry + 4);
  if (sp && k.rh >= 16 && hash(b.x + 5, roofY) < 0.4) {
    // Antenna mast with a red light.
    rect(ctx, k.rx + 3, k.ry + 2, 1, Math.min(14, k.rh - 4), 'night');
    px(ctx, k.rx + 3, k.ry + 1, 'red');
  }
  const fh = (bottom - top + 1) * TILE;
  rect(ctx, k.rx, k.fy, k.rw, fh, glass ? 'blue' : w);
  for (let fy = top; fy < bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (glass) {
        rect(ctx, X + 1, Y + 1, 6, 12, 'navy');
        rect(ctx, X + 9, Y + 1, 6, 12, 'navy');
        // Reflection streak.
        for (let j = 0; j < 5; j++) px(ctx, X + 2 + j, Y + 10 - j * 2, 'celeste');
        if (hash(X, Y) < 0.25) rect(ctx, X + 9, Y + 2, 6, 5, 'yellow');
      } else {
        rect(ctx, X + 2, Y + 2, 5, 9, 'navy');
        rect(ctx, X + 9, Y + 2, 5, 9, 'navy');
        px(ctx, X + 3, Y + 3, 'celeste');
        px(ctx, X + 10, Y + 3, 'celeste');
        if (hash(X, Y) < 0.2) rect(ctx, X + 9, Y + 2, 5, 4, 'yellow');
        rect(ctx, X, Y + 13, TILE, 2, W);
      }
    }
    if (glass) rect(ctx, k.rx, Y + 14, k.rw, 1, 'celeste');
  }
  // Ground floor: lobby glass, concrete walls, pixação.
  const Y = bottom * TILE;
  for (let i = 0; i < b.w; i++) {
    const X = (b.x + i) * TILE;
    if (isShop(b)) break;
    if (i === b.door) {
      rect(ctx, X + 1, Y + 1, 14, 15, 'night');
      rect(ctx, X + 2, Y + 2, 12, 14, 'blue');
      rect(ctx, X + 7, Y + 2, 2, 14, 'night');
      rect(ctx, X + 3, Y + 3, 2, 6, 'celeste');
      continue;
    }
    rect(ctx, X, Y, TILE, TILE, sp ? 'fog' : W);
    rect(ctx, X, Y + 1, TILE, 1, sp ? 'stone' : w);
    if (sp && hash(X, Y + 3) < 0.7) pixacao(ctx, X + 1, Y + 4, TILE, X + Y);
    else {
      rect(ctx, X + 3, Y + 4, 10, 7, 'navy');
      px(ctx, X + 4, Y + 5, 'celeste');
    }
  }
  if (sp && bottom - top >= 3 && hash(b.x, top) < 0.5) {
    // Tags climbing the façade, the trademark of pixadores.
    const ty = (top + 1 + Math.floor(hash(top, b.x) * (bottom - top - 2))) * TILE;
    rect(ctx, k.rx + 2, ty + 2, Math.min(k.rw - 4, 26), 11, 'fog');
    pixacao(ctx, k.rx + 3, ty + 3, Math.min(k.rw - 4, 26), ty + k.rx);
  }
  rect(ctx, k.rx, k.fy, k.rw, 2, sp ? 'bone' : 'paper');
  rect(ctx, k.rx, k.fy, 1, fh, 'night');
  rect(ctx, k.rx + k.rw - 1, k.fy, 1, fh, W);
  rect(ctx, k.rx, Y + 14, k.rw, 2, 'stone');
  if (isShop(b)) shopFront(ctx, b, bottom, top, b.style ?? 'moderno');
}

// --- favela: colourful cubes, bare brick, blue water tanks ------------------------

function favela(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top);
  const [w, W] = wallOf(b);
  // Bare concrete slab with rebar sticking out, waiting for the next floor.
  flatRoof(ctx, k, 'fog', 'stone', 'stone', 'slate');
  if (k.rh >= 8) for (let i = 4; i < k.rw - 2; i += 6) rect(ctx, k.rx + i, k.ry + k.rh - 6, 1, 4, 'brownDk');
  if (k.rh >= 16) waterTank(ctx, k.rx + 3, k.ry + 4, true);
  if (k.rh >= 24 && b.w >= 2) {
    // Laundry line.
    rect(ctx, k.rx + 14, k.ry + 14, k.rw - 18, 1, 'slate');
    for (let i = 0; i < k.rw - 20; i += 4) rect(ctx, k.rx + 15 + i, k.ry + 15, 3, 4, (['red', 'yellow', 'celeste', 'paper'] as const)[i % 4]!);
  }
  const fh = (bottom - top + 1) * TILE;
  rect(ctx, k.rx, k.fy, k.rw, fh, w);
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    const raw = fy < bottom && hash(b.x * 3, fy) < 0.3;
    if (raw) {
      // Unplastered floor: bare brick.
      rect(ctx, k.rx, Y, k.rw, TILE, 'brick');
      for (let r = 0; r < 4; r++) {
        rect(ctx, k.rx, Y + r * 4 + 3, k.rw, 1, 'brickDk');
        for (let i = (r % 2) * 3; i < k.rw; i += 6) rect(ctx, k.rx + i, Y + r * 4, 1, 3, 'brickDk');
      }
    }
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          rect(ctx, X + 4, Y + 3, 8, 13, (['grassDk', 'blue', 'red', 'brownDk'] as const)[Math.floor(hash(b.x, 3) * 4)]!);
          rect(ctx, X + 5, Y + 5, 6, 3, 'night');
          px(ctx, X + 10, Y + 10, 'yellow');
          continue;
        }
      }
      const h = hash(X, Y);
      const wx = X + 3 + Math.floor(h * 5);
      rect(ctx, wx - 1, Y + 3, 7, 7, 'bone');
      rect(ctx, wx, Y + 4, 5, 5, h < 0.3 ? 'yellow' : 'night');
      if (h > 0.7) for (let j = 0; j < 5; j += 2) rect(ctx, wx + j, Y + 4, 1, 5, 'stone');
    }
    // Slab edge between floors.
    rect(ctx, k.rx, Y + 15, k.rw, 1, raw ? 'stone' : W);
  }
  rect(ctx, k.rx, k.fy, k.rw, 2, 'fog');
  rect(ctx, k.rx, k.fy, 1, fh, 'night');
  if (isShop(b)) shopFront(ctx, b, bottom, top, 'favela');
}

// --- balcon: Lima's yellow facades with closed wooden balconies ------------------

function woodenBalcony(ctx: Ctx, x: number, y: number, w: number, shade: PaletteName): void {
  const x0 = x + 2;
  const bw = w - 4;
  // Shadow it casts on the wall, then the box.
  rect(ctx, x0 + bw, y + 3, 2, 13, shade);
  rect(ctx, x0 - 1, y, bw + 2, 2, 'brownDk'); // little roof
  rect(ctx, x0 - 1, y + 2, bw + 2, 1, 'brown');
  rect(ctx, x0, y + 3, bw, 11, 'brownDk');
  // Upper part: lattice windows (celosías) between mullions.
  for (let i = x0 + 1; i < x0 + bw - 1; i++)
    for (let j = y + 4; j < y + 9; j++) {
      const mull = (i - x0) % 5 === 0;
      px(ctx, i, j, mull ? 'brownDk' : (i + j) % 2 === 0 ? 'brown' : 'tileLn');
    }
  rect(ctx, x0, y + 9, bw, 1, 'brown');
  // Lower part: panels.
  for (let i = x0 + 1; i < x0 + bw - 2; i += 5) rect(ctx, i + 1, y + 10, 3, 3, 'brown');
  rect(ctx, x0 - 1, y + 13, bw + 2, 1, 'brownDk');
  // Corbels under it.
  for (let i = x0 + 1; i < x0 + bw - 1; i += 6) rect(ctx, i, y + 14, 2, 2, 'brownDk');
}

function balcon(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top);
  const [w, W] = wallOf(b);
  // Flat dusty roofs: it never rains in Lima.
  flatRoof(ctx, k, 'tileDk', 'tileLn', 'bone', 'tileLn');
  if (b.tank && k.rh >= 16) waterTank(ctx, k.rx + k.rw - 14, k.ry + 4);
  const fh = (bottom - top + 1) * TILE;
  rect(ctx, k.rx, k.fy, k.rw, fh, w);
  for (let fy = top; fy < bottom; fy++) {
    const Y = fy * TILE;
    const withBalcony = b.kind !== 'edificio' || (fy - top) % 2 === 0;
    if (withBalcony) woodenBalcony(ctx, k.rx, Y, k.rw, W);
    else
      for (let i = 0; i < b.w; i++) {
        const X = (b.x + i) * TILE;
        rect(ctx, X + 4, Y + 2, 8, 10, 'paper');
        rect(ctx, X + 5, Y + 3, 6, 9, 'navy');
      }
  }
  const Y = bottom * TILE;
  for (let i = 0; i < b.w; i++) {
    const X = (b.x + i) * TILE;
    if (isShop(b)) break;
    if (i === b.door) {
      rect(ctx, X + 2, Y + 1, 12, 15, 'paper');
      rect(ctx, X + 3, Y + 2, 10, 14, 'brownDk');
      rect(ctx, X + 4, Y + 3, 4, 12, 'brown');
      rect(ctx, X + 8, Y + 3, 4, 12, 'brown');
      px(ctx, X + 8, Y + 9, 'yellow');
      continue;
    }
    rect(ctx, X + 4, Y + 3, 8, 9, 'paper');
    rect(ctx, X + 5, Y + 4, 6, 8, 'navy');
    for (let j = 5; j < 11; j += 2) rect(ctx, X + j, Y + 4, 1, 8, 'ink');
  }
  // White mouldings: cornice and a band at the top.
  rect(ctx, k.rx, k.fy, k.rw, 3, 'paper');
  rect(ctx, k.rx, k.fy + 3, k.rw, 1, W);
  rect(ctx, k.rx, k.fy, 1, fh, W);
  rect(ctx, k.rx, Y + 14, k.rw, 2, 'stone');
  if (isShop(b)) shopFront(ctx, b, bottom, top, 'balcon');
}

// --- ladrillo: Bogotá's red brick -------------------------------------------------

function brickWall(ctx: Ctx, x: number, y: number, w: number, h: number, base: PaletteName, mortar: PaletteName): void {
  rect(ctx, x, y, w, h, base);
  for (let r = 0; r < h; r += 4) {
    rect(ctx, x, y + r + 3, w, 1, mortar);
    for (let i = ((r / 4) % 2) * 4; i < w; i += 8) rect(ctx, x + i, y + r, 1, 3, mortar);
  }
}

function ladrillo(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top);
  const [w, W] = wallOf(b);
  if (k.rh > 0) {
    if (b.kind === 'edificio') {
      flatRoof(ctx, k, 'brickDk', 'brick', 'peach', 'brickDk');
      if (b.tank && k.rh >= 16) waterTank(ctx, k.rx + k.rw - 14, k.ry + 4);
    } else {
      // Clay tile roof (teja de barro): ridged rows.
      rect(ctx, k.rx, k.ry, k.rw, k.rh, 'brick');
      for (let y = k.ry; y < k.ry + k.rh; y += 4) {
        rect(ctx, k.rx, y + 3, k.rw, 1, 'brickDk');
        for (let x = k.rx + ((y / 4) % 2) * 2; x < k.rx + k.rw; x += 4) px(ctx, x, y + 1, 'peach');
      }
      rect(ctx, k.rx, k.ry, k.rw, 2, 'brickDk');
      rect(ctx, k.rx + k.rw - 1, k.ry, 1, k.rh, 'brownDk');
    }
  }
  const fh = (bottom - top + 1) * TILE;
  brickWall(ctx, k.rx, k.fy, k.rw, fh, w, W);
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          rect(ctx, X + 3, Y + 1, 10, 15, 'paper');
          rect(ctx, X + 4, Y + 2, 8, 14, 'brownDk');
          rect(ctx, X + 5, Y + 3, 6, 4, 'navy');
          px(ctx, X + 10, Y + 10, 'yellow');
          continue;
        }
      }
      // White-framed window with a sill.
      rect(ctx, X + 3, Y + 2, 10, 10, 'paper');
      rect(ctx, X + 4, Y + 3, 8, 8, 'navy');
      rect(ctx, X + 8, Y + 3, 1, 8, 'paper');
      px(ctx, X + 5, Y + 4, 'celeste');
      rect(ctx, X + 2, Y + 12, 12, 1, 'fog');
      if (fy < bottom && hash(X, Y) < 0.3) {
        rect(ctx, X + 4, Y + 10, 8, 2, 'grass');
        px(ctx, X + 5, Y + 9, 'red');
        px(ctx, X + 9, Y + 9, 'red');
      }
    }
    if (b.kind === 'edificio' && fy < bottom) rect(ctx, k.rx, Y + 14, k.rw, 2, 'fog');
  }
  rect(ctx, k.rx, k.fy, k.rw, 2, b.kind === 'edificio' ? 'fog' : 'brickDk');
  rect(ctx, k.rx, k.fy, 1, fh, 'brownDk');
  rect(ctx, k.rx, bottom * TILE + 14, k.rw, 2, 'stone');
  if (isShop(b)) shopFront(ctx, b, bottom, top, 'ladrillo');
}

/** Draw a styled building (b.style set). `top`/`bottom`: first and last facade rows, `roofY`: block top row. */
// --- Nordelta, the gate and the domes --------------------------------------------

/** Nordelta: white boxes, dark flat roof, wooden slats and wall-to-wall glass. */
function nordelta(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top);
  flatRoof(ctx, k, 'slate', 'asphaltLt', 'stone', 'asphalt');
  if (k.rh >= 16 && b.w >= 3 && hash(b.x, roofY) < 0.6) {
    // A rooftop deck with a little pool.
    rect(ctx, k.rx + 5, k.ry + 5, 20, Math.min(10, k.rh - 8), 'brown');
    rect(ctx, k.rx + 8, k.ry + 7, 14, Math.min(6, k.rh - 12), 'celeste');
    rect(ctx, k.rx + 8, k.ry + 7, 14, 1, 'paper');
  }
  rect(ctx, k.rx, k.fy, k.rw, (bottom - top + 1) * TILE, 'paper');
  rect(ctx, k.rx, k.fy, k.rw, 2, 'bone');
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      const slats = (i + fy) % 3 === 1;
      if (fy === bottom && i === b.door) {
        rect(ctx, X + 3, Y + 1, 10, 15, 'brownDk');
        rect(ctx, X + 4, Y + 2, 8, 14, 'brown');
        for (let j = 4; j < 16; j += 3) rect(ctx, X + 4, Y + j, 8, 1, 'brownDk');
        px(ctx, X + 10, Y + 9, 'yellow');
        continue;
      }
      if (slats) {
        rect(ctx, X, Y + 1, TILE, 14, 'brown');
        for (let j = 1; j < 16; j += 2) rect(ctx, X + j, Y + 1, 1, 14, 'brownDk');
      } else {
        rect(ctx, X + 1, Y + 2, 14, 12, 'night');
        rect(ctx, X + 2, Y + 3, 12, 10, 'navy');
        rect(ctx, X + 3, Y + 4, 3, 7, 'celeste');
        rect(ctx, X + 8, Y + 2, 1, 12, 'slate');
      }
    }
    if (fy < bottom) rect(ctx, k.rx, Y + 14, k.rw, 2, 'fog');
  }
}

/** The security booth at the gate: tinted glass all round, a boom barrier. */
function garita(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top);
  flatRoof(ctx, k, 'slate', 'asphaltLt', 'fog', 'stone');
  if (k.rh >= 8) {
    rect(ctx, k.rx + 4, k.ry + 3, 4, 3, 'red'); // beacon
    rect(ctx, k.rx + 10, k.ry + 3, 2, 4, 'night'); // camera
  }
  const H = (bottom - top + 1) * TILE;
  rect(ctx, k.rx, k.fy, k.rw, H, 'stone');
  rect(ctx, k.rx + 1, k.fy + 2, k.rw - 2, H - 6, 'night');
  for (let i = 0; i < b.w; i++) {
    const X = (b.x + i) * TILE;
    rect(ctx, X + 2, k.fy + 3, 12, H - 8, 'navy');
    rect(ctx, X + 3, k.fy + 4, 2, H - 12, 'celeste');
  }
  // The guard behind the glass.
  rect(ctx, k.rx + 8, k.fy + H - 12, 5, 3, 'skin');
  rect(ctx, k.rx + 7, k.fy + H - 9, 7, 5, 'blue');
  // Barrier arm, red and white.
  const by = k.fy + H - 9;
  for (let j = 0; j < 24; j += 4) rect(ctx, k.rx + k.rw + j, by, 4, 2, j % 8 ? 'paper' : 'red');
  rect(ctx, k.rx + k.rw, by - 1, 2, 9, 'stone');
}

/** A pressurised dome: glass bubble over the roof, ring wall with portholes and an airlock. */
function domo(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number, mars: boolean): void {
  const k = box(b, roofY, top);
  const p = mars ? SPACE.marte : SPACE.luna;
  const glass: PaletteName = mars ? 'peach' : 'celeste';
  const H = (bottom - top + 1) * TILE;
  // Regolith around the bubble, then the dome: one ellipse spanning the roof area.
  rect(ctx, k.rx, k.ry, k.rw, k.rh, p.base);
  const cx = k.rx + k.rw / 2;
  const ry = Math.max(k.rh, 8);
  for (let y = 0; y < ry; y++) {
    const half = (k.rw / 2) * Math.sqrt(1 - ((ry - y) / ry) ** 2);
    const yy = k.fy - ry + y;
    rect(ctx, cx - half, yy, half * 2, 1, glass);
    rect(ctx, cx - half, yy, 1, 1, 'paper');
    rect(ctx, cx + half - 1, yy, 1, 1, mars ? 'brick' : 'blue');
  }
  // Struts across the glass.
  for (let i = 1; i < b.w * 2; i++) {
    const x = k.rx + (k.rw * i) / (b.w * 2);
    const dx = (x - cx) / (k.rw / 2);
    const h = ry * Math.sqrt(Math.max(0, 1 - dx * dx));
    rect(ctx, x, k.fy - h, 1, h, mars ? 'creamDk' : 'fog');
  }
  if (k.rw >= 32) {
    // Plants inside: it is a greenhouse too.
    for (let i = 0; i < b.w; i++) rect(ctx, k.rx + i * TILE + 5, k.fy - 6, 6, 5, i % 2 ? 'grass' : 'leaf');
  }
  // The ring wall.
  rect(ctx, k.rx, k.fy, k.rw, H, mars ? 'cream' : 'bone');
  rect(ctx, k.rx, k.fy, k.rw, 2, 'paper');
  rect(ctx, k.rx, k.fy + H - 3, k.rw, 3, p.dark);
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom && i === b.door) {
        // Airlock: a rounded hatch with a yellow-black frame.
        rect(ctx, X + 2, Y + 2, 12, 14, 'yellow');
        for (let j = 0; j < 12; j += 3) rect(ctx, X + 2 + j, Y + 2, 1, 2, 'night');
        rect(ctx, X + 4, Y + 4, 8, 12, 'slate');
        rect(ctx, X + 5, Y + 5, 6, 4, 'navy');
        rect(ctx, X + 7, Y + 11, 2, 2, mars ? 'red' : 'grass');
        continue;
      }
      // Porthole.
      rect(ctx, X + 5, Y + 4, 6, 6, 'stone');
      rect(ctx, X + 6, Y + 5, 4, 4, 'navy');
      px(ctx, X + 7, Y + 6, glass);
    }
  }
}

export function paintCityBuilding(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): boolean {
  switch (b.style) {
    case 'colonial':
      colonial(ctx, b, roofY, top, bottom);
      return true;
    case 'rambla':
    case 'praia':
      rambla(ctx, b, roofY, top, bottom);
      return true;
    case 'rascacielos':
    case 'moderno':
      tower(ctx, b, roofY, top, bottom);
      return true;
    case 'favela':
      favela(ctx, b, roofY, top, bottom);
      return true;
    case 'balcon':
      balcon(ctx, b, roofY, top, bottom);
      return true;
    case 'ladrillo':
      ladrillo(ctx, b, roofY, top, bottom);
      return true;
    case 'nordelta':
      nordelta(ctx, b, roofY, top, bottom);
      return true;
    case 'garita':
      garita(ctx, b, roofY, top, bottom);
      return true;
    case 'domo':
    case 'domo-marte':
      domo(ctx, b, roofY, top, bottom, b.style === 'domo-marte');
      return true;
    default: {
      const paint = buildingPainter(b.style);
      if (!paint) return false;
      paint(ctx, b, roofY, top, bottom);
      return true;
    }
  }
}

// =============================================================================
// Landmarks and backdrops
// =============================================================================

/** Fill under a function: for each column, from y(x) down to `bottom`. */
function ridge(ctx: Ctx, x0: number, w: number, bottom: number, f: (x: number) => number, color: (x: number, y: number) => PaletteName): void {
  for (let x = x0; x < x0 + w; x++) {
    const top = Math.round(f(x));
    for (let y = top; y < bottom; y++) px(ctx, x, y, color(x, y));
  }
}

/** Green hillside: lit where the slope faces left, a sparse texture of tree crowns. */
function foliage(f: (x: number) => number, lit: PaletteName = 'grass', shade: PaletteName = 'grassDk', dark: PaletteName = 'leaf') {
  return (x: number, y: number): PaletteName => {
    const facing = f(x + 3) < f(x - 3);
    const h = hash(x >> 1, y >> 1);
    if (h < 0.1) return facing ? shade : dark;
    return facing ? lit : shade;
  };
}

/** Sky bands: a pixel-art gradient. */
function sky(ctx: Ctx, x: number, y: number, w: number, h: number, bands: PaletteName[]): void {
  const bh = Math.ceil(h / bands.length);
  bands.forEach((c, i) => rect(ctx, x, y + i * bh, w, Math.min(bh, h - i * bh), c));
  // Dithered seams.
  for (let i = 1; i < bands.length; i++)
    for (let xx = x; xx < x + w; xx += 2) px(ctx, xx + (i % 2), y + i * bh - 1, bands[i]!);
}

function andes(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
  // Far range: sharp peaks with snow.
  const peaks: { x: number; h: number; s: number }[] = [];
  for (let i = -1; i < W / 70 + 1; i++) {
    const r = hash(i, 77);
    peaks.push({ x: X + i * 70 + Math.floor(r * 40), h: 54 + Math.floor(hash(i, 5) * 34), s: 0.9 + hash(i, 9) * 0.5 });
  }
  for (let x = X; x < X + W; x++) {
    let best = peaks[0]!;
    let hBest = -1;
    for (const p of peaks) {
      const h = p.h - Math.abs(x - p.x) * p.s;
      if (h > hBest) {
        hBest = h;
        best = p;
      }
    }
    const top = Y + H - Math.max(18, Math.round(hBest));
    const lit = x < best.x;
    const snowLine = top + Math.round(best.h * 0.38 + (hash(x, 3) - 0.5) * 6);
    for (let y = top; y < Y + H; y++) {
      const snow = y < snowLine;
      px(ctx, x, y, snow ? (lit ? 'paper' : 'bone') : lit ? 'fog' : 'stone');
    }
    // Snow gullies trickling down.
    if (hash(x, 11) < 0.15)
      for (let y = snowLine; y < Math.min(Y + H, snowLine + 6 + Math.floor(hash(x, 12) * 8)); y++) px(ctx, x, y, lit ? 'bone' : 'fog');
  }
  // Dry foothills of the Precordillera.
  ridge(ctx, X, W, Y + H, (x) => Y + H - 22 - 7 * Math.sin(x / 41) - 4 * Math.sin(x / 13 + 1), (x, y) =>
    y > Y + H - 4 ? 'grassDk' : Math.cos(x / 41) * 7 / 41 + Math.cos(x / 13 + 1) * 4 / 13 > 0 ? 'tileLn' : 'brown',
  );
  // A smog line over the city.
  ctx.save();
  ctx.globalAlpha = 0.25;
  rect(ctx, X, Y + H - 14, W, 8, 'creamDk');
  ctx.restore();
}

function sanCristobal(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const cx = X + Math.round(W * 0.56);
  // Sidewalk behind (the hill's footprint corners).
  rect(ctx, X, Y, W, H, 'tile');
  const top = (x: number) => {
    const d = (x - cx) / (W * 0.55);
    return Y + 14 + (H - 22) * Math.min(1, d * d);
  };
  ridge(ctx, X, W, Y + H - 4, top, foliage(top));
  rect(ctx, X, Y + H - 4, W, 4, 'stone');
  rect(ctx, X, Y + H - 4, W, 1, 'fog');
  // Zigzag path.
  for (let i = 0; i < 4; i++) {
    const y = Y + H - 16 - i * 20;
    const x0 = Math.round(cx) + 20 - i * 6;
    const len = 70 - i * 14;
    for (let t = 0; t < len; t++) if (Math.floor(t / 3) % 2 === 0) px(ctx, x0 + t, y + Math.floor(t / 6), 'tileLn');
  }
  // Funicular: rails, a red car, stations at both ends.
  const fx0 = X + 34;
  const fy0 = Y + H - 6;
  const fx1 = cx - 14;
  const fy1 = Y + 26;
  const n = Math.max(Math.abs(fx1 - fx0), Math.abs(fy1 - fy0));
  for (let i = 0; i <= n; i++) {
    const x = Math.round(fx0 + ((fx1 - fx0) * i) / n);
    const y = Math.round(fy0 + ((fy1 - fy0) * i) / n);
    px(ctx, x, y, 'slate');
    px(ctx, x + 3, y, 'slate');
    if (i % 3 === 0) rect(ctx, x, y, 4, 1, 'brownDk');
  }
  const mid = 0.45;
  const carX = Math.round(fx0 + (fx1 - fx0) * mid) - 3;
  const carY = Math.round(fy0 + (fy1 - fy0) * mid) - 7;
  rect(ctx, carX, carY, 10, 7, 'red');
  rect(ctx, carX + 1, carY + 1, 3, 2, 'celeste');
  rect(ctx, carX + 5, carY + 1, 3, 2, 'celeste');
  rect(ctx, carX, carY + 6, 10, 1, 'brickDk');
  rect(ctx, fx0 - 6, fy0 - 8, 14, 8, 'bone');
  rect(ctx, fx0 - 6, fy0 - 9, 14, 2, 'brick');
  rect(ctx, fx1 - 4, fy1 - 8, 12, 7, 'bone');
  rect(ctx, fx1 - 4, fy1 - 9, 12, 2, 'brick');
  // The white Virgin on her pedestal at the summit.
  const vx = Math.round(cx);
  const vy = Y + 14;
  rect(ctx, vx - 4, vy - 3, 9, 4, 'fog');
  rect(ctx, vx - 3, vy - 5, 7, 2, 'bone');
  rect(ctx, vx - 1, vy - 16, 3, 11, 'paper');
  rect(ctx, vx - 2, vy - 9, 5, 4, 'paper');
  rect(ctx, vx - 3, vy - 13, 2, 1, 'paper');
  rect(ctx, vx + 2, vy - 13, 2, 1, 'paper');
  rect(ctx, vx, vy - 18, 1, 2, 'paper');
  px(ctx, vx + 1, vy - 15, 'fog');
  // Antennas.
  rect(ctx, vx + 30, vy - 8, 1, 12, 'night');
  px(ctx, vx + 30, vy - 9, 'red');
}

function granTorre(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  // Podium: the Costanera mall.
  const podH = 40;
  const py = Y + H - podH;
  rect(ctx, X, py, W, podH, 'fog');
  rect(ctx, X, py, W, 3, 'bone');
  rect(ctx, X + 4, py + 10, W - 8, 12, 'navy');
  for (let i = X + 6; i < X + W - 6; i += 8) rect(ctx, i, py + 11, 2, 10, 'celeste');
  rect(ctx, X + W / 2 - 10, py + 26, 20, 14, 'night');
  rect(ctx, X + W / 2 - 9, py + 27, 18, 13, 'blue');
  rect(ctx, X, Y + H - 2, W, 2, 'stone');
  // The shaft: a tapering glass prism rising into the Andes.
  const baseW = 72;
  const topW = 52;
  const shaftTop = Y - 92;
  const crown = 28;
  for (let y = shaftTop; y < py; y++) {
    const t = (y - shaftTop) / (py - shaftTop);
    const w = Math.round(topW + (baseW - topW) * t);
    const x0 = Math.round(X + (W - w) / 2);
    const inCrown = y < shaftTop + crown;
    for (let i = 0; i < w; i++) {
      const lit = i < w * 0.34;
      const mullion = i % 4 === 0;
      const floorLine = (y - shaftTop) % 6 === 0;
      if (inCrown) {
        // The open lattice crown: only the frame, sky shows through.
        if (i === 0 || i === w - 1 || mullion || (y - shaftTop) % 7 === 0) px(ctx, x0 + i, y, lit ? 'celeste' : 'blue');
        continue;
      }
      px(ctx, x0 + i, y, mullion ? 'navy' : floorLine ? (lit ? 'celeste' : 'navy') : lit ? 'celeste' : (i + y) % 11 === 0 ? 'celeste' : 'blue');
    }
    // Edges.
    px(ctx, x0, y, 'paper');
    px(ctx, x0 + w - 1, y, 'navy');
  }
  // A few lit windows.
  for (let k = 0; k < 18; k++) {
    const y = shaftTop + crown + 4 + Math.floor(hash(k, 1) * (py - shaftTop - crown - 8));
    const x = X + W / 2 - 20 + Math.floor(hash(k, 2) * 40);
    rect(ctx, Math.round(x), y, 3, 2, 'yellow');
  }
}

function salvo(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const cream: PaletteName = 'cream';
  const shade: PaletteName = 'creamDk';
  // Base block.
  const by = Y + H - 62;
  rect(ctx, X, by, W, 62, cream);
  rect(ctx, X + W - 20, by, 20, 62, shade);
  rect(ctx, X, by, W, 3, 'bone');
  rect(ctx, X, by + 28, W, 2, 'bone');
  for (let r = 0; r < 3; r++)
    for (let x = X + 5; x < X + W - 4; x += 10) {
      const y = by + 7 + r * 9 + (r >= 2 ? 6 : 0);
      rect(ctx, x, y, 4, 6, 'night');
      px(ctx, x + 1, y, cream);
      px(ctx, x + 2, y, cream);
    }
  // Ground floor arcade.
  for (let x = X + 4; x < X + W - 6; x += 12) {
    rect(ctx, x, Y + H - 16, 8, 16, 'night');
    rect(ctx, x + 1, Y + H - 17, 6, 1, 'night');
  }
  rect(ctx, X + W / 2 - 8, Y + H - 20, 16, 20, 'brownDk');
  rect(ctx, X + W / 2 - 7, Y + H - 19, 14, 19, 'brown');
  // Corner turrets.
  for (const tx of [X + 2, X + W - 16]) {
    rect(ctx, tx, by - 10, 14, 10, 'fog');
    rect(ctx, tx + 2, by - 14, 10, 4, 'stone');
    rect(ctx, tx + 5, by - 18, 4, 4, 'stone');
  }
  // Central tower.
  const tx = X + 40;
  const tw = W - 80;
  const ty = Y + 26;
  rect(ctx, tx, ty, tw, by - ty, cream);
  rect(ctx, tx + tw - 14, ty, 14, by - ty, shade);
  for (let x = tx + 4; x < tx + tw - 2; x += 8) {
    rect(ctx, x + 5, ty + 2, 1, by - ty - 2, shade);
    for (let y = ty + 4; y < by - 4; y += 8) rect(ctx, x, y, 3, 5, 'night');
  }
  rect(ctx, tx - 2, ty, tw + 4, 3, 'bone');
  // Upper tower with columns.
  const ux = X + W / 2 - 18;
  const uy = Y + 10;
  rect(ctx, ux, uy, 36, ty - uy, 'bone');
  for (let x = ux + 2; x < ux + 34; x += 5) rect(ctx, x, uy + 3, 2, ty - uy - 4, 'night');
  rect(ctx, ux - 2, uy, 40, 2, 'fog');
  // Dome and lantern.
  for (let i = 0; i < 10; i++) rect(ctx, X + W / 2 - 14 + i * 1.4, uy - i, 28 - i * 2.8, 1, i < 5 ? 'stone' : 'fog');
  rect(ctx, X + W / 2 - 2, Y - 6, 4, 8, 'fog');
  rect(ctx, X + W / 2 - 1, Y - 10, 2, 4, 'slate');
}

function ramblaWall(ctx: Ctx, X: number, Y: number, W: number): void {
  const wy = Y + 8;
  rect(ctx, X, wy, W, 2, 'paper');
  rect(ctx, X, wy + 2, W, 6, 'fog');
  for (let x = X; x < X + W; x += 12) rect(ctx, x, wy + 2, 1, 6, 'stone');
  rect(ctx, X, wy + 8, W, 2, 'tileDk');
  // People on the wall: thermos under the arm, mate in hand.
  for (let x = X + 20; x < X + W - 10; x += 34 + Math.floor(hash(x, 1) * 40)) {
    const shirt = (['red', 'celeste', 'yellow', 'grassDk', 'paper', 'orange'] as const)[Math.floor(hash(x, 2) * 6)]!;
    const hair = (['brownDk', 'night', 'sand', 'fog'] as const)[Math.floor(hash(x, 3) * 4)]!;
    rect(ctx, x, wy - 11, 4, 2, hair);
    rect(ctx, x, wy - 9, 4, 3, 'skin');
    rect(ctx, x - 1, wy - 6, 6, 6, shirt);
    rect(ctx, x, wy, 4, 2, 'navy');
    rect(ctx, x, wy + 2, 2, 5, 'navy'); // legs dangling over the river side
    rect(ctx, x + 2, wy + 2, 2, 5, 'navy');
    // Thermos and mate.
    rect(ctx, x + 5, wy - 7, 2, 6, 'stone');
    px(ctx, x + 5, wy - 8, 'night');
    rect(ctx, x - 3, wy - 5, 2, 2, 'brown');
    px(ctx, x - 3, wy - 6, 'fog');
  }
}

function masp(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  // Shadow of the free span underneath.
  ctx.save();
  ctx.globalAlpha = 0.3;
  rect(ctx, X + 8, Y + 72, W - 16, H - 72 + 30, 'ink');
  ctx.restore();
  // The glass box.
  rect(ctx, X + 6, Y + 14, W - 12, 52, 'night');
  for (let y = Y + 18; y < Y + 64; y += 6) rect(ctx, X + 6, y, W - 12, 1, 'slate');
  for (let x = X + 12; x < X + W - 8; x += 12) rect(ctx, x, Y + 14, 1, 52, 'navy');
  for (let k = 0; k < 10; k++) rect(ctx, X + 14 + Math.floor(hash(k, 4) * (W - 30)), Y + 20 + Math.floor(hash(k, 5) * 4) * 12, 4, 3, 'yellow');
  // The red frames: two beams and the four pillars.
  rect(ctx, X, Y + 6, W, 8, 'red');
  rect(ctx, X, Y + 6, W, 2, 'rose');
  rect(ctx, X, Y + 64, W, 8, 'red');
  rect(ctx, X, Y + 70, W, 2, 'brickDk');
  for (const x of [X, X + W - 10]) {
    rect(ctx, x, Y + 6, 10, H - 6, 'red');
    rect(ctx, x + 8, Y + 6, 2, H - 6, 'brickDk');
    rect(ctx, x, Y + 6, 1, H - 6, 'rose');
    rect(ctx, x, Y + H - 2, 10, 2, 'brickDk');
  }
  rect(ctx, X, Y + 4, W, 2, 'brickDk');
}

function favelaHill(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const peak = X + W * 0.42;
  const top = (x: number) => {
    const d = (x - peak) / (W * 0.62);
    return Y + 6 + (H - 6) * Math.min(1, d * d * 1.2);
  };
  ridge(ctx, X, W, Y + H, top, HD ? () => 'leaf' : foliage(top, 'grassDk', 'leaf', 'leaf'));
  const colors: PaletteName[] = ['yellow', 'celeste', 'rose', 'orange', 'peach', 'paper', 'brick', 'grass', 'lilac', 'bone'];
  for (let y = Y + H - 4; y > Y + 6; y -= 4) {
    for (let x = X; x < X + W - 4; x += 5) {
      const h = hash(x, y);
      if (y < top(x + 2) + 2 || h < 0.12) continue;
      const w = 4 + Math.floor(h * 3);
      // HD: mostly bare brick with painted houses in loose clusters (per-pixel confetti turns into noise when smoothed).
      const zone = Math.sin(x / 23 + Math.sin(y / 17)) * Math.sin(y / 13 - x / 41);
      const hc = hash(y, x);
      const wall = !HD ? colors[Math.floor(hc * colors.length)]! : hc < 0.45 - zone * 0.3 ? (hc < 0.12 ? 'brickDk' : 'brick') : colors[Math.floor(((zone + 1) * 2.6 + hc * 3) % colors.length)]!;
      rect(ctx, x, y - 3, w, 4, wall);
      rect(ctx, x, y - 3, w, 1, h < 0.5 ? 'fog' : 'stone');
      if (h > (HD ? 0.7 : 0.4)) px(ctx, x + 1, y - 1, 'night');
      if (h > 0.85) rect(ctx, x + w - 3, y - 5, 2, 2, 'blue');
    }
  }
}

function rioBackdrop(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
  // Guanabara bay behind.
  rect(ctx, X + 420, Y + H - 16, W - 420, 16, 'blue');
  for (let x = X + 424; x < X + W; x += 9) rect(ctx, x, Y + H - 10 + (x % 3), 4, 1, 'celeste');
  // Corcovado and Christ the Redeemer, far away.
  const cx = X + 560;
  ridge(ctx, X + 400, 320, Y + H - 12, (x) => {
    const d = x - cx;
    return Y + 22 + (d < 0 ? -d * 0.3 + 6 * Math.sin(-d / 23) : d * 0.55 - 4 * Math.sin(d / 17)) + Math.round(hash(x >> 2, 1) * 2);
  }, (x, y) => (!HD && hash(x >> 1, y >> 1) < 0.15 ? 'grass' : x < cx ? 'grassDk' : 'leaf'));
  rect(ctx, cx - 1, Y + 9, 3, 13, 'paper');
  rect(ctx, cx - 7, Y + 12, 15, 2, 'paper');
  rect(ctx, cx - 1, Y + 7, 3, 2, 'paper');
  rect(ctx, cx - 2, Y + 20, 5, 2, 'fog');
  // Sugarloaf and Urca with the cable car between them.
  const sx = X + W - 150;
  ridge(ctx, sx - 80, 170, Y + H - 6, (x) => {
    const d = (x - sx) / 78;
    return Y + 6 + 80 * Math.pow(Math.min(1, Math.abs(d)), 3.2) + (d < 0 ? 4 * Math.abs(d) : 0);
  }, (x, y) => {
    if (y > Y + H - 22 + Math.sin(x / 6) * 4) return !HD && hash(x >> 1, y >> 1) < 0.3 ? 'leaf' : 'grassDk';
    if (hash(x, 5) < 0.12) return 'slate';
    return x < sx - 14 ? 'fog' : 'stone';
  });
  const ux = X + W - 300;
  ridge(ctx, ux - 60, 130, Y + H - 6, (x) => Y + 52 + Math.pow(Math.abs(x - ux) / 60, 2) * 30, (x, y) =>
    y < Y + 58 && x > ux - 20 && x < ux + 22 ? 'stone' : !HD && hash(x >> 1, y >> 1) < 0.3 ? 'grass' : 'grassDk',
  );
  // Cable: Urca summit to Sugarloaf summit.
  const ax = ux + 10;
  const ay = Y + 50;
  const bx = sx - 4;
  const by = Y + 7;
  for (let i = 0; i <= bx - ax; i++) {
    const t = i / (bx - ax);
    const y = ay + (by - ay) * t + Math.sin(t * Math.PI) * 6;
    px(ctx, ax + i, Math.round(y), 'night');
  }
  const t = 0.4;
  const gx = Math.round(ax + (bx - ax) * t);
  const gy = Math.round(ay + (by - ay) * t + Math.sin(t * Math.PI) * 6);
  rect(ctx, gx, gy, 1, 3, 'night');
  rect(ctx, gx - 4, gy + 3, 9, 6, 'yellow');
  rect(ctx, gx - 3, gy + 4, 7, 2, 'navy');
  rect(ctx, ux, Y + 48, 12, 4, 'bone');
  rect(ctx, sx - 8, Y + 5, 10, 3, 'bone');
  // The favela hill on the left.
  favelaHill(ctx, X, Y + 4, 400, H - 4);
  // Treeline at the foot.
  for (let x = X; x < X + W; x += 3) rect(ctx, x, Y + H - 4 - Math.floor(hash(x, 8) * 3), 3, 4 + Math.floor(hash(x, 8) * 3), 'leaf');
}

function mosaico(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const colors: PaletteName[] = ['red', 'yellow', 'celeste', 'orange', 'grass', 'paper', 'blue', 'rose', 'lilac'];
  // The serpentine mosaic bench.
  for (let x = X; x < X + W; x++) {
    const cy = Y + H / 2 + 7 * Math.sin(((x - X) / W) * Math.PI * 3);
    const top = Math.round(cy - 5);
    rect(ctx, x, top - 1, 1, 1, 'creamDk');
    for (let y = top; y < top + 10; y++) {
      const gx = Math.floor((x - X) / 3);
      const gy = Math.floor((y - top) / 3);
      const grout = (x - X) % 3 === 2 || (y - top) % 3 === 2;
      px(ctx, x, y, grout ? 'bone' : colors[Math.floor(hash(gx, gy + top) * colors.length)]!);
    }
    rect(ctx, x, top + 10, 1, 2, 'stone');
  }
  // "El Beso": the giant kissing couple, lying on a plinth.
  const sx = X + W / 2 - 18;
  const sy = Y - 18;
  rect(ctx, sx, sy + 14, 36, 6, 'fog');
  rect(ctx, sx, sy + 14, 36, 1, 'bone');
  rect(ctx, sx + 2, sy + 6, 30, 8, 'brown');
  rect(ctx, sx + 4, sy + 3, 10, 6, 'brown');
  rect(ctx, sx + 20, sy + 2, 12, 6, 'brown');
  rect(ctx, sx + 14, sy + 1, 6, 6, 'brownDk');
  rect(ctx, sx + 4, sy + 3, 10, 1, 'sand');
  rect(ctx, sx + 20, sy + 2, 12, 1, 'sand');
}

function garua(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  ctx.save();
  ctx.globalAlpha = 0.16;
  rect(ctx, X, Y, W, H, 'fog');
  ctx.restore();
}

function monserrate(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['fog', 'bone', 'bone']);
  // Far ridge, then the two summits: Guadalupe (left) and Monserrate (right).
  const mx = X + Math.round(W * 0.62);
  const gx = X + Math.round(W * 0.26);
  const ridgeTop = (x: number) =>
    Y + Math.min(
      44 + 8 * Math.sin(x / 50),
      14 + Math.abs(x - mx) * 0.55,
      20 + Math.abs(x - gx) * 0.5,
    );
  ridge(ctx, X, W, Y + H, ridgeTop, foliage(ridgeTop));
  // Mist banks clinging to the hills.
  ctx.save();
  for (let k = 0; k < 26; k++) {
    // Soft mist puffs: stacked, narrowing rows.
    const mx0 = X + Math.floor(hash(k, 31) * W);
    const my = Y + 40 + Math.floor(hash(k, 32) * 56);
    const mw = 50 + Math.floor(hash(k, 33) * 90);
    for (let r = 0; r < 5; r++) {
      ctx.globalAlpha = 0.16 + r * 0.06;
      rect(ctx, mx0 + r * 6, my + r, mw - r * 12, 2, 'bone');
    }
  }
  ctx.restore();
  // The white sanctuary on Monserrate.
  const cy = Y + 14;
  rect(ctx, mx - 10, cy - 8, 20, 9, 'paper');
  rect(ctx, mx - 10, cy - 9, 20, 1, 'fog');
  rect(ctx, mx - 9, cy - 15, 5, 7, 'paper');
  rect(ctx, mx + 4, cy - 15, 5, 7, 'paper');
  rect(ctx, mx - 8, cy - 17, 3, 2, 'brick');
  rect(ctx, mx + 5, cy - 17, 3, 2, 'brick');
  rect(ctx, mx - 2, cy - 5, 4, 6, 'brownDk');
  rect(ctx, mx - 7, cy - 6, 2, 3, 'navy');
  rect(ctx, mx + 5, cy - 6, 2, 3, 'navy');
  // Cable car down the slope.
  for (let i = 0; i < 120; i++) px(ctx, mx - 14 - i, cy + 2 + Math.round(i * 0.7), 'night');
  rect(ctx, mx - 70, cy + 40, 7, 5, 'red');
  rect(ctx, mx - 69, cy + 41, 5, 2, 'celeste');
  // Virgin of Guadalupe.
  rect(ctx, gx - 1, Y + 9, 3, 11, 'paper');
  rect(ctx, gx - 2, Y + 14, 5, 6, 'paper');
  // Brick barrios at the foot of the hills, and eucalyptus.
  for (let x = X; x < X + W; x += 7) {
    const h = hash(x, 3);
    const bh = 4 + Math.floor(h * 6);
    if (h < 0.3) rect(ctx, x, Y + H - bh - 2, 3, bh, 'leaf');
    else {
      rect(ctx, x, Y + H - bh, 6, bh, h < 0.6 ? 'brick' : 'brickDk');
      rect(ctx, x + 1, Y + H - bh + 1, 1, 1, 'paper');
      rect(ctx, x + 4, Y + H - bh + 1, 1, 1, 'paper');
    }
  }
}

function transmilenioLane(ctx: Ctx, X: number, Y: number, W: number): void {
  const inCross = (x: number) => {
    const t = Math.floor((x - X) / TILE);
    return t % 23 <= 2 || t >= 69;
  };
  ctx.save();
  ctx.globalAlpha = 0.28;
  for (let x = X; x < X + W; x += TILE) if (!inCross(x)) rect(ctx, x, Y + 2, TILE, 28, 'tile');
  ctx.restore();
  for (let x = X; x < X + W; x += TILE) {
    if (inCross(x)) continue;
    // Concrete separators with yellow-black reflectors.
    rect(ctx, x, Y, TILE, 3, 'fog');
    rect(ctx, x, Y + 2, TILE, 1, 'stone');
    rect(ctx, x + 6, Y, 4, 2, x % 32 ? 'yellow' : 'night');
    rect(ctx, x, Y + 29, TILE, 3, 'fog');
    rect(ctx, x, Y + 29, TILE, 1, 'stone');
  }
  // "SOLO BUS" painted on the lane.
  for (let t = 5; t < 69; t += 23) {
    const x = X + (t + 4) * TILE;
    drawText(ctx, 'SOLO BUS', x, Y + 10, PALETTE.paper);
    rect(ctx, x - 6, Y + 13, 3, 3, 'red');
  }
}

function plazaBolivar(ctx: Ctx, X: number, Y: number, W: number): void {
  const cx = X + W / 2;
  rect(ctx, cx - 10, Y + 22, 20, 18, 'stone');
  rect(ctx, cx - 10, Y + 22, 20, 2, 'fog');
  rect(ctx, cx - 7, Y + 14, 14, 8, 'fog');
  rect(ctx, cx - 7, Y + 14, 14, 1, 'bone');
  // Bolívar in bronze.
  rect(ctx, cx - 2, Y - 2, 5, 4, 'slate');
  rect(ctx, cx - 3, Y + 2, 7, 8, 'slate');
  rect(ctx, cx - 2, Y + 10, 2, 4, 'slate');
  rect(ctx, cx + 1, Y + 10, 2, 4, 'slate');
  rect(ctx, cx + 4, Y + 3, 1, 6, 'night');
  px(ctx, cx - 1, Y - 1, 'stone');
}

/**
 * Draw a landmark prop (kind 'landmark') into the ground. (p.x, p.y): top-left
 * tile of its footprint. A landmark with `split` only bakes what lies below its
 * split line: what rises above it is a y-sorted sprite (render/Props.ts), so you
 * walk behind its tall part instead of on top of it.
 */
export function paintLandmark(ctx: Ctx, p: PropDef): boolean {
  return paintLandmarkBand(ctx, p, p.split, undefined);
}

/** Draw the rows [top, bottom) of a landmark's art (rows from its top edge; undefined: no limit that way). */
export function paintLandmarkBand(ctx: Ctx, p: PropDef, top: number | undefined, bottom: number | undefined): boolean {
  if (top === undefined && bottom === undefined) return paintLandmarkArt(ctx, p);
  const Y = Math.round(p.y * TILE);
  const y0 = top === undefined ? -1e6 : Y + Math.round(top * TILE);
  const y1 = bottom === undefined ? 1e6 : Y + Math.round(bottom * TILE);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-1e6, y0, 2e6, y1 - y0);
  ctx.clip();
  const ok = paintLandmarkArt(ctx, p);
  ctx.restore();
  return ok;
}

export const UNKNOWN_SIZE = { w: 40, h: 20 } as const;

/** Footprint of a landmark in tiles (for the canvas its upright part is painted on). */
export function landmarkSize(name: string | undefined): { w: number; h: number } {
  const n = name ?? '';
  return landmarkArt(n) ?? (S as Record<string, { w: number; h: number }>)[n] ?? (BA_SIZE as Record<string, { w: number; h: number }>)[n] ?? UNKNOWN_SIZE;
}

function paintLandmarkArt(ctx: Ctx, p: PropDef): boolean {
  const X = Math.round(p.x * TILE);
  const Y = Math.round(p.y * TILE);
  switch (p.landmark) {
    case 'andes':
      andes(ctx, X, Y, S.andes.w * TILE, S.andes.h * TILE);
      return true;
    case 'sancristobal':
      sanCristobal(ctx, X, Y, S.sancristobal.w * TILE, S.sancristobal.h * TILE);
      return true;
    case 'granTorre':
      granTorre(ctx, X, Y, S.granTorre.w * TILE, S.granTorre.h * TILE);
      return true;
    case 'salvo':
      salvo(ctx, X, Y, S.salvo.w * TILE, S.salvo.h * TILE);
      return true;
    case 'rambla':
      ramblaWall(ctx, X, Y, S.rambla.w * TILE);
      return true;
    case 'masp':
      masp(ctx, X, Y, S.masp.w * TILE, S.masp.h * TILE);
      return true;
    case 'rioBackdrop':
      rioBackdrop(ctx, X, Y, S.rioBackdrop.w * TILE, S.rioBackdrop.h * TILE);
      return true;
    case 'mosaico':
      mosaico(ctx, X, Y, S.mosaico.w * TILE, S.mosaico.h * TILE);
      return true;
    case 'garua':
      garua(ctx, X, Y, S.garua.w * TILE, S.garua.h * TILE);
      return true;
    case 'monserrate':
      monserrate(ctx, X, Y, S.monserrate.w * TILE, S.monserrate.h * TILE);
      return true;
    case 'transmilenio':
      transmilenioLane(ctx, X, Y, S.transmilenio.w * TILE);
      return true;
    case 'plazaBolivar':
      plazaBolivar(ctx, X, Y, S.plazaBolivar.w * TILE);
      return true;
    default: {
      // Buenos Aires (Villa del Parque, Palermo, Nordelta), then the per-place art files.
      if (paintBaLandmark(ctx, p.landmark, X, Y)) return true;
      const art = landmarkArt(p.landmark);
      if (!art) return false;
      art.paint(ctx, X, Y, p);
      return true;
    }
  }
}
