import { drawText, measureText } from '../art/font';
import { PALETTE, type PaletteName } from '../art/palette';
import type { Legend, Matrix } from '../art/pixelMatrix';
import { matrixToCanvas } from '../art/textureFactory';
import * as P from '../art/sprites/props';
import * as T from '../art/sprites/tiles';
import { TILE, type BlockDef, type BuildingDef, type BuildingKind, type LocationDef } from '../world/types';

/**
 * Paints the static neighbourhood (ground, curbs, facades, rooftops, signs)
 * into one canvas. It runs once at boot; nothing here is redrawn per frame.
 */

const STREET = new Set(['#', '-', '|', 'z', 'Z']);
const GREEN = new Set(['g', 'f', 'p']);

interface ShopStyle {
  sign: string;
  awning: [PaletteName, PaletteName];
  goods: [PaletteName, PaletteName];
  ink: PaletteName;
}

const SHOPS: Partial<Record<BuildingKind, ShopStyle>> = {
  kiosco: { sign: 'KIOSCO', awning: ['red', 'paper'], goods: ['yellow', 'red'], ink: 'red' },
  panaderia: { sign: 'PANADERÍA', awning: ['orange', 'paper'], goods: ['sand', 'brown'], ink: 'brown' },
  carniceria: { sign: 'CARNICERÍA', awning: ['red', 'paper'], goods: ['rose', 'red'], ink: 'red' },
  verduleria: { sign: 'VERDULERÍA', awning: ['grassDk', 'paper'], goods: ['grass', 'orange'], ink: 'leaf' },
};

export function bakeWorld(loc: LocationDef): HTMLCanvasElement {
  const rows = loc.ground.length;
  const cols = loc.ground[0]!.length;
  const canvas = document.createElement('canvas');
  canvas.width = cols * TILE;
  canvas.height = rows * TILE;
  const ctx = canvas.getContext('2d')!;
  const cache = new Map<string, HTMLCanvasElement>();
  const img = (key: string, m: Matrix, legend: Legend): HTMLCanvasElement => {
    let c = cache.get(key);
    if (!c) {
      c = matrixToCanvas(m, legend);
      cache.set(key, c);
    }
    return c;
  };
  const at = (x: number, y: number): string => loc.ground[y]?.[x] ?? '#';

  // 1. Ground tiles.
  const groundTile: Record<string, () => HTMLCanvasElement> = {
    '#': () => img('asphalt', T.ASPHALT, T.ASPHALT_LEGEND),
    '-': () => img('lineH', T.ASPHALT_LINE_H, T.ASPHALT_LEGEND),
    '|': () => img('lineV', T.ASPHALT_LINE_V, T.ASPHALT_LEGEND),
    z: () => img('zebraH', T.CROSSWALK_H, T.ASPHALT_LEGEND),
    Z: () => img('zebraV', T.CROSSWALK_V, T.ASPHALT_LEGEND),
    '.': () => img('sidewalk', T.SIDEWALK, T.SIDEWALK_LEGEND),
    g: () => img('grass', T.GRASS, T.GRASS_LEGEND),
    f: () => img('flowers', T.GRASS_FLOWERS, T.GRASS_LEGEND),
    p: () => img('path', T.BRICK_PATH, T.BRICK_PATH_LEGEND),
    B: () => img('sidewalk', T.SIDEWALK, T.SIDEWALK_LEGEND),
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const tile = groundTile[at(x, y)] ?? groundTile['#']!;
      ctx.drawImage(tile(), x * TILE, y * TILE);
    }
  }

  // 2. Curbs where the vereda meets the street, and a low edge around the plaza.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = at(x, y);
      if (c === '.') {
        const px = x * TILE;
        const py = y * TILE;
        if (STREET.has(at(x, y + 1))) {
          rect(ctx, px, py + 14, TILE, 1, 'fog');
          rect(ctx, px, py + 15, TILE, 1, 'stone');
          rect(ctx, px, py + 16, TILE, 1, 'slate');
        }
        if (STREET.has(at(x, y - 1))) {
          rect(ctx, px, py, TILE, 1, 'fog');
          rect(ctx, px, py - 1, TILE, 1, 'slate');
        }
        if (STREET.has(at(x + 1, y))) {
          rect(ctx, px + 15, py, 1, TILE, 'fog');
          rect(ctx, px + 16, py, 1, TILE, 'slate');
        }
        if (STREET.has(at(x - 1, y))) {
          rect(ctx, px, py, 1, TILE, 'fog');
          rect(ctx, px - 1, py, 1, TILE, 'slate');
        }
      } else if (GREEN.has(c)) {
        const px = x * TILE;
        const py = y * TILE;
        if (at(x, y - 1) === '.') rect(ctx, px, py, TILE, 2, 'creamDk');
        if (at(x, y + 1) === '.') rect(ctx, px, py + 15, TILE, 1, 'creamDk');
        if (at(x - 1, y) === '.') rect(ctx, px, py, 1, TILE, 'creamDk');
        if (at(x + 1, y) === '.') rect(ctx, px + 15, py, 1, TILE, 'creamDk');
      }
    }
  }

  // 3. Tree pits (cazuelas) on the vereda.
  for (const p of loc.props) {
    if ((p.kind === 'tree' || p.kind === 'jacaranda') && at(Math.floor(p.x), Math.floor(p.y)) === '.') {
      const cx = Math.round(p.x * TILE);
      const cy = Math.round(p.y * TILE);
      rect(ctx, cx - 5, cy - 4, 10, 6, 'tileLn');
      rect(ctx, cx - 4, cy - 3, 8, 4, 'brownDk');
    }
  }

  // 4. Blocks: rooftops, facades, signs.
  for (const block of loc.blocks) bakeBlock(ctx, block, img);

  return canvas;
}

function bakeBlock(
  ctx: CanvasRenderingContext2D,
  block: BlockDef,
  img: (key: string, m: Matrix, legend: Legend) => HTMLCanvasElement,
): void {
  const bottom = block.y + block.h - 1;
  for (const b of block.buildings) {
    const scheme = T.WALL_SCHEMES[b.wall] ?? T.WALL_SCHEMES.cream!;
    const shop = SHOPS[b.kind];
    const legend = T.facadeLegend(scheme, shop?.goods);
    const lk = `${b.wall}-${b.kind}`;
    const top = bottom - b.floors + 1;

    // Rooftop (azotea) above the facade.
    const roof = b.roof === 'clay' ? img('roofClay', T.ROOF_CLAY, T.ROOF_CLAY_LEGEND) : img('roofGray', T.ROOF_GRAY, T.ROOF_GRAY_LEGEND);
    for (let y = block.y; y < top; y++) for (let x = b.x; x < b.x + b.w; x++) ctx.drawImage(roof, x * TILE, y * TILE);
    const rx = b.x * TILE;
    const ry = block.y * TILE;
    const rw = b.w * TILE;
    const rh = (top - block.y) * TILE;
    if (rh > 0) {
      // Parapet around the roof so each house reads on its own.
      rect(ctx, rx, ry, rw, 2, 'bone');
      rect(ctx, rx, ry, 2, rh, 'bone');
      rect(ctx, rx + rw - 2, ry, 2, rh, 'creamDk');
      rect(ctx, rx, ry + 2, rw, 1, 'creamDk');
      bakeRoofProps(ctx, b, rx, ry, rw, rh, img);
    }

    // Facade, floor by floor.
    for (let fy = top; fy <= bottom; fy++) {
      const ground = fy === bottom;
      for (let i = 0; i < b.w; i++) {
        const m = facadeTile(b, i, fy - top, ground);
        ctx.drawImage(img(`${lk}-${m.key}`, m.matrix, legend), (b.x + i) * TILE, fy * TILE);
      }
    }
    // Medianera: a thin dark seam between neighbouring houses.
    rect(ctx, rx, top * TILE, 1, b.floors * TILE, 'slate');
    // Cornice on top of the facade.
    for (let i = 0; i < b.w; i++) ctx.drawImage(img(`${lk}-cornice`, T.CORNICE, legend), rx + i * TILE, top * TILE);

    if (shop) bakeShop(ctx, b, shop, top, bottom, img);
  }
  // Facade shadow on the vereda.
  rect(ctx, block.x * TILE, (bottom + 1) * TILE, block.w * TILE, 2, 'tileLn');
  // Block outline (party walls).
  rect(ctx, block.x * TILE + block.w * TILE - 1, block.y * TILE, 1, block.h * TILE, 'slate');
}

function facadeTile(b: BuildingDef, col: number, floorFromTop: number, ground: boolean): { key: string; matrix: Matrix } {
  const isShop = b.kind in SHOPS;
  if (ground) {
    if (col === b.door) {
      if (isShop) return { key: 'shopdoor', matrix: T.SHOP_DOOR };
      if (b.kind === 'edificio') return { key: 'aptdoor', matrix: T.DOOR_APT };
      if (b.kind === 'ph') return { key: 'gate', matrix: T.DOOR_GATE };
      return { key: 'door', matrix: T.DOOR };
    }
    if (isShop) return { key: 'shopfront', matrix: T.SHOPFRONT };
    return { key: 'window', matrix: T.WINDOW };
  }
  if (b.kind === 'edificio') {
    return (col + floorFromTop) % 2 === 0
      ? { key: 'balcony', matrix: T.BALCONY }
      : { key: 'upper', matrix: T.WINDOW_UPPER };
  }
  if (isShop) {
    return floorFromTop === 0 && b.floors > 2 ? { key: 'upper', matrix: T.WINDOW_UPPER } : { key: 'wall', matrix: T.WALL_UPPER };
  }
  // Houses: the top row is the parapet wall, rows in between are a planta alta.
  if (floorFromTop === 0) return { key: 'wall', matrix: T.WALL_UPPER };
  return col % 2 === 0 ? { key: 'upper', matrix: T.WINDOW_UPPER } : { key: 'balcony', matrix: T.BALCONY };
}

function bakeShop(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  shop: ShopStyle,
  top: number,
  bottom: number,
  img: (key: string, m: Matrix, legend: Legend) => HTMLCanvasElement,
): void {
  const awningLegend: Legend = { '1': shop.awning[0], '2': shop.awning[1] };
  const ax = b.x * TILE;
  const ay = bottom * TILE;
  for (let i = 0; i < b.w; i++) ctx.drawImage(img(`awning-${b.kind}`, T.AWNING, awningLegend), ax + i * TILE, ay);
  // Sign board on the floor above the shop.
  const signRow = bottom - 1;
  if (signRow < top) return;
  const tw = measureText(shop.sign);
  const bw = Math.min(b.w * TILE - 2, tw + 6);
  const bx = ax + Math.floor((b.w * TILE - bw) / 2);
  const by = signRow * TILE + 5;
  rect(ctx, bx, by, bw, 11, 'ink');
  rect(ctx, bx + 1, by + 1, bw - 2, 9, 'paper');
  drawText(ctx, shop.sign, bx + Math.floor((bw - tw) / 2), by + 1, PALETTE[shop.ink]);
}

function bakeRoofProps(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  img: (key: string, m: Matrix, legend: Legend) => HTMLCanvasElement,
): void {
  if (b.tank && rh >= 12) {
    const tank = img('tank', P.WATER_TANK, P.WATER_TANK_LEGEND);
    ctx.drawImage(tank, rx + rw - tank.width - 4, ry + 4);
  }
  if (b.laundry && rh >= 10 && rw >= 20) {
    const line = img('laundry', P.LAUNDRY, P.LAUNDRY_LEGEND);
    ctx.drawImage(line, rx + 4, ry + Math.min(rh - line.height - 2, 8));
  }
  if (b.grill && rh >= 16) {
    const grill = img('parrilla', P.PARRILLA, P.PARRILLA_LEGEND);
    ctx.drawImage(grill, rx + 5, ry + rh - grill.height - 4);
  }
  if (b.plants && rh >= 12) {
    const plants = img('plants', P.PLANTS, P.PLANTS_LEGEND);
    ctx.drawImage(plants, rx + Math.floor((rw - plants.width) / 2), ry + rh - plants.height - 3);
  }
}

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: PaletteName): void {
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(x, y, w, h);
}
