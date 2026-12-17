import { setShopLabel } from '../hdShopSign';
import { RESIDENTIAL, TILE, type BuildingDef, type BuildingKind } from '../../world/types';
import { registerBuildingStyle } from './registry';
import { hash, px, rect, sign, type Ctx, type Paint } from './conoSurPaint';

/**
 * Building styles shared by the Cono Sur countries (world/countries/conoSur.ts
 * declares the block mixes):
 *
 *   chalet       Bariloche: log and stone, steep shingle roof under snow
 *   marplatense  Mar del Plata: stone-faced chalet, white plaster, red tiles
 *   chapa        Valparaíso: corrugated tin in every colour, tin roofs
 *   fueguina     Ushuaia: the same tin houses, snow on the roofs
 *   salteno      Salta / Sucre / Asunción: whitewashed colonial, red tiles, wooden balconies
 *   galeria      Santa Cruz / Asunción: a shady front gallery on wooden posts
 */

const isShop = (b: BuildingDef) => !RESIDENTIAL.includes(b.kind);

/** Wall keys of these styles: [lit, shade]. */
const WALL: Record<string, [Paint, Paint]> = {
  white: ['paper', 'bone'],
  bone: ['bone', 'fog'],
  cream: ['cream', 'creamDk'],
  ochre: ['ochre', 'brown'],
  yellow: ['yellow', 'orange'],
  terra: ['terra', 'brickDk'],
  rose: ['rose', 'brick'],
  magenta: ['magenta', 'wine'],
  teal: ['teal', 'tealDk'],
  celeste: ['celeste', 'blue'],
  blue: ['blue', 'navy'],
  green: ['grass', 'grassDk'],
  lime: ['lime', 'grassDk'],
  orange: ['orange', 'brick'],
  violet: ['violet', 'lilacDk'],
  red: ['red', 'brickDk'],
  wood: ['brown', 'brownDk'],
  woodLt: ['sand', 'brown'],
  stone: ['fog', 'stone'],
};
const wall = (b: BuildingDef): [Paint, Paint] => WALL[b.wall] ?? ['cream', 'creamDk'];

const AWNING: Partial<Record<BuildingKind, Paint>> = { kiosco: 'red', panaderia: 'orange', verduleria: 'grassDk', cafe: 'brownDk', carniceria: 'red', veterinaria: 'celeste' };
const SIGNS: Record<string, Partial<Record<BuildingKind, string>>> = {
  chalet: { kiosco: 'CHOCOLATES', panaderia: 'PANADERÍA', verduleria: 'AHUMADOS', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'VETE' },
  marplatense: { kiosco: 'ALFAJORES', panaderia: 'PANADERÍA', verduleria: 'VERDULERÍA', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'VETE' },
  chapa: { kiosco: 'ALMACÉN', panaderia: 'AMASANDERÍA', verduleria: 'VERDURAS', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'VETE' },
  fueguina: { kiosco: 'ALMACÉN', panaderia: 'PANADERÍA', verduleria: 'CENTOLLA', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'VETE' },
  salteno: { kiosco: 'ALMACÉN', panaderia: 'EMPANADAS', verduleria: 'VERDURAS', cafe: 'PEÑA', carniceria: 'CARNES', veterinaria: 'VETE' },
  galeria: { kiosco: 'DESPENSA', panaderia: 'CHIPA', verduleria: 'FRUTAS', cafe: 'CAFÉ', carniceria: 'CARNES', veterinaria: 'VETE' },
};

/** Roof box (px) above the facade, and the facade's top. */
function box(b: BuildingDef, roofY: number, top: number) {
  return { rx: b.x * TILE, ry: roofY * TILE, rw: b.w * TILE, rh: (top - roofY) * TILE, fy: top * TILE };
}

/**
 * A pitched roof seen from above and in front: the far slope (dark), the ridge,
 * the near slope (lit) in courses, the eave shadow on the facade.
 */
function pitched(ctx: Ctx, b: BuildingDef, roofY: number, top: number, lit: Paint, shade: Paint, line: Paint, snow: boolean, course = 4): void {
  const k = box(b, roofY, top);
  if (k.rh <= 0) return;
  const ridgeY = k.ry + Math.max(2, Math.floor(k.rh * 0.35));
  rect(ctx, k.rx, k.ry, k.rw, ridgeY - k.ry, shade);
  rect(ctx, k.rx, ridgeY, k.rw, k.ry + k.rh - ridgeY, lit);
  for (let y = ridgeY + course; y < k.ry + k.rh; y += course) {
    rect(ctx, k.rx, y, k.rw, 1, line);
    for (let x = k.rx + ((y / course) % 2 ? 2 : 0); x < k.rx + k.rw; x += 5) px(ctx, x, y - 1, line);
  }
  for (let y = k.ry + 2; y < ridgeY; y += course) rect(ctx, k.rx, y, k.rw, 1, line);
  rect(ctx, k.rx, ridgeY - 1, k.rw, 2, line);
  // Gable ends.
  rect(ctx, k.rx, k.ry, 1, k.rh, line);
  rect(ctx, k.rx + k.rw - 1, k.ry, 1, k.rh, line);
  if (snow) {
    rect(ctx, k.rx, k.ry, k.rw, ridgeY - k.ry + 1, 'paper');
    for (let x = k.rx; x < k.rx + k.rw; x++) {
      const d = 2 + Math.floor(hash(x >> 1, k.ry) * 5);
      rect(ctx, x, ridgeY + 1, 1, d, hash(x, 7) < 0.5 ? 'paper' : 'ice');
      if (hash(x, k.ry + 3) < 0.12) rect(ctx, x, ridgeY + 1 + d, 1, 2, 'snowSh');
    }
    rect(ctx, k.rx, k.ry, k.rw, 1, 'snowSh');
    // Icicles on the eave.
    for (let x = k.rx + 2; x < k.rx + k.rw - 1; x += 3 + Math.floor(hash(x, 5) * 3)) rect(ctx, x, k.fy, 1, 2 + Math.floor(hash(x, 6) * 2), 'ice');
  }
  // Eave shadow.
  rect(ctx, k.rx, k.fy, k.rw, 1, 'night');
}

function chimney(ctx: Ctx, x: number, y: number, brick: Paint, smoke: boolean): void {
  rect(ctx, x, y, 5, 8, brick);
  rect(ctx, x - 1, y - 1, 7, 2, 'slate');
  if (smoke) for (let i = 0; i < 4; i++) rect(ctx, x + 1 + i, y - 3 - i * 2, 2 + (i % 2), 2, 'fog');
}

function shopFront(ctx: Ctx, b: BuildingDef, bottom: number, top: number): void {
  const X = b.x * TILE;
  const Y = bottom * TILE;
  const W = b.w * TILE;
  const a = AWNING[b.kind] ?? 'red';
  rect(ctx, X + 2, Y + 4, W - 4, 10, 'navy');
  for (let i = 4; i < W - 4; i += 5) rect(ctx, X + i, Y + 9, 3, 3, (i / 5) % 2 ? 'yellow' : a);
  rect(ctx, X + 2, Y + 7, W - 4, 1, 'celeste');
  for (let i = 0; i < W; i += 4) rect(ctx, X + i, Y, 2, 4, a), rect(ctx, X + i + 2, Y, 2, 4, 'paper');
  rect(ctx, X, Y + 14, W, 2, 'stone');
  const t = SIGNS[b.style ?? '']?.[b.kind];
  if (t && bottom - 1 >= top) {
    setShopLabel(b, t);
    sign(ctx, t, X + W / 2, (bottom - 1) * TILE + 4, a === 'paper' ? 'red' : a);
  }
}

/** A wooden door (front tile `X`, row `Y`). */
function door(ctx: Ctx, X: number, Y: number, wood: Paint, frame: Paint, fan = true): void {
  rect(ctx, X + 3, Y + 1, 10, 15, frame);
  if (fan) rect(ctx, X + 4, Y + 2, 8, 3, 'celeste');
  rect(ctx, X + 4, Y + (fan ? 5 : 2), 8, fan ? 11 : 14, 'brownDk');
  rect(ctx, X + 5, Y + (fan ? 6 : 3), 3, fan ? 9 : 12, wood);
  rect(ctx, X + 8, Y + (fan ? 6 : 3), 3, fan ? 9 : 12, wood);
  px(ctx, X + 9, Y + 10, 'yellow');
}

/** A window with shutters (s) and an optional flower box. */
function window(ctx: Ctx, X: number, Y: number, frame: Paint, glass: Paint, shutter: Paint | null, flowers: boolean): void {
  rect(ctx, X + 4, Y + 2, 8, 10, frame);
  rect(ctx, X + 5, Y + 3, 6, 8, glass);
  rect(ctx, X + 5, Y + 6, 6, 1, frame);
  rect(ctx, X + 8, Y + 3, 1, 8, frame);
  if (shutter) {
    rect(ctx, X + 1, Y + 2, 3, 10, shutter);
    rect(ctx, X + 12, Y + 2, 3, 10, shutter);
  }
  if (flowers) {
    rect(ctx, X + 4, Y + 12, 8, 2, 'brown');
    for (let i = 0; i < 8; i += 2) px(ctx, X + 4 + i, Y + 11, (['red', 'yellow', 'rose', 'paper'] as const)[(i / 2) % 4]!);
  }
}

// --- chalet (Bariloche) and marplatense (Mar del Plata) -----------------------------

function chalet(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number, snow: boolean): void {
  const k = box(b, roofY, top);
  const marpla = !snow;
  const roofLit: Paint = marpla ? 'terra' : b.roof === 'clay' ? 'brickDk' : 'pine';
  const roofSh: Paint = marpla ? 'brickDk' : b.roof === 'clay' ? 'wine' : 'pineDk';
  const fh = (bottom - top + 1) * TILE;
  // Walls: logs (Bariloche) or white plaster over a stone base (Mar del Plata).
  const [w, W] = marpla ? (['paper', 'bone'] as [Paint, Paint]) : wall(b);
  rect(ctx, k.rx, k.fy, k.rw, fh, w);
  if (!marpla) for (let y = k.fy + 3; y < k.fy + fh; y += 4) rect(ctx, k.rx, y, k.rw, 1, W);
  // Stone: the whole ground floor (Bariloche: base course only).
  const stoneTop = marpla ? bottom * TILE + (b.floors > 1 ? 0 : 6) : bottom * TILE + 10;
  for (let y = stoneTop; y < (bottom + 1) * TILE; y += 3)
    for (let x = k.rx + ((y / 3) % 2 ? 0 : 3); x < k.rx + k.rw; x += 6) {
      rect(ctx, x, y, 5, 2, hash(x, y) < 0.5 ? 'fog' : 'stone');
      px(ctx, x + 5, y, 'slate');
    }
  // Half-timbering on the gable floor (both styles).
  if (bottom > top) {
    const Y = top * TILE;
    for (let x = k.rx + 3; x < k.rx + k.rw - 2; x += 8) rect(ctx, x, Y, 2, TILE, 'brownDk');
    rect(ctx, k.rx, Y + 13, k.rw, 2, 'brownDk');
  }
  for (let fy = top; fy <= bottom; fy++)
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      const Y = fy * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          door(ctx, X, Y, marpla ? 'brown' : 'sand', marpla ? 'brownDk' : 'brownDk', false);
          continue;
        }
      }
      window(ctx, X, Y, marpla ? 'brownDk' : 'paper', hash(X, Y) < 0.25 ? 'yellow' : 'navy', marpla ? 'grassDk' : hash(b.x, 17) < 0.5 ? 'grassDk' : hash(b.x, 19) < 0.5 ? 'red' : 'pineDk', !marpla || fy === bottom);
    }
  pitched(ctx, b, roofY, top, roofLit, roofSh, marpla ? 'brickDk' : 'night', snow, 3);
  if (k.rh >= 10 && hash(b.x, roofY) < 0.6) chimney(ctx, k.rx + Math.floor(k.rw * 0.65), k.ry + 1, marpla ? 'stone' : 'brick', snow);
  rect(ctx, k.rx, (bottom + 1) * TILE - 1, k.rw, 1, 'slate');
  if (isShop(b)) shopFront(ctx, b, bottom, top);
}

// --- chapa (Valparaíso) and fueguina (Ushuaia) --------------------------------------

function chapa(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number, snow: boolean): void {
  const k = box(b, roofY, top);
  const [w, W] = wall(b);
  const fh = (bottom - top + 1) * TILE;
  rect(ctx, k.rx, k.fy, k.rw, fh, w);
  // Corrugated sheets: vertical ribs.
  for (let x = k.rx + 1; x < k.rx + k.rw; x += 3) rect(ctx, x, k.fy, 1, fh, W);
  // White trims at corners and between floors.
  rect(ctx, k.rx, k.fy, 2, fh, 'paper');
  rect(ctx, k.rx + k.rw - 2, k.fy, 2, fh, 'bone');
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    if (fy > top) rect(ctx, k.rx, Y, k.rw, 1, 'paper');
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          rect(ctx, X + 4, Y + 2, 8, 14, 'paper');
          rect(ctx, X + 5, Y + 3, 6, 13, (['blue', 'red', 'grassDk', 'brownDk'] as const)[Math.floor(hash(b.x, 9) * 4)]!);
          rect(ctx, X + 6, Y + 4, 4, 3, 'celeste');
          px(ctx, X + 10, Y + 10, 'yellow');
          continue;
        }
      }
      // Tall sash windows with white frames, curtains.
      rect(ctx, X + 4, Y + 2, 8, 11, 'paper');
      rect(ctx, X + 5, Y + 3, 6, 9, hash(X, Y) < 0.2 ? 'yellow' : 'navy');
      rect(ctx, X + 5, Y + 7, 6, 1, 'paper');
      px(ctx, X + 5, Y + 3, 'rose');
      px(ctx, X + 10, Y + 3, 'rose');
    }
  }
  // Tin roof.
  if (k.rh > 0) {
    const roofC: Paint = (['red', 'brickDk', 'teal', 'slate', 'blue'] as const)[Math.floor(hash(b.x, roofY) * 5)]!;
    pitched(ctx, b, roofY, top, roofC, 'night', 'slate', snow, 3);
    if (!snow) for (let x = k.rx + 2; x < k.rx + k.rw; x += 3) rect(ctx, x, k.ry + Math.floor(k.rh * 0.35) + 1, 1, k.rh - Math.floor(k.rh * 0.35) - 1, hash(x, 2) < 0.5 ? 'fog' : roofC);
    if (k.rh >= 10 && hash(b.x, roofY + 1) < 0.5) chimney(ctx, k.rx + 4, k.ry + 1, 'slate', snow);
  }
  if (isShop(b)) shopFront(ctx, b, bottom, top);
}

// --- salteno (Salta, Sucre, Asunción) -----------------------------------------------

function salteno(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top);
  const [w, W] = wall(b);
  const fh = (bottom - top + 1) * TILE;
  rect(ctx, k.rx, k.fy, k.rw, fh, w);
  for (let fy = top; fy <= bottom; fy++) {
    const Y = fy * TILE;
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      if (fy === bottom) {
        if (isShop(b)) continue;
        if (i === b.door) {
          // Big carved wooden door (zaguán) in a stone frame.
          door(ctx, X, Y, 'brown', 'fog', true);
          continue;
        }
        // Barred window, deep in the thick wall.
        rect(ctx, X + 4, Y + 2, 8, 11, W);
        rect(ctx, X + 5, Y + 3, 6, 9, 'night');
        for (let j = 5; j < 12; j += 2) rect(ctx, X + j, Y + 3, 1, 9, 'slate');
        rect(ctx, X + 3, Y + 13, 10, 1, 'fog');
      } else {
        // Closed wooden balcony (Salta) or balcony with a railing.
        const closed = hash(b.x * 3 + i, fy) < 0.5;
        if (closed) {
          rect(ctx, X + 2, Y + 2, 12, 12, 'brownDk');
          rect(ctx, X + 3, Y + 3, 10, 6, 'brown');
          for (let j = 4; j < 13; j += 3) rect(ctx, X + j, Y + 3, 1, 6, 'brownDk');
          rect(ctx, X + 3, Y + 10, 10, 3, 'brown');
          rect(ctx, X + 1, Y + 1, 14, 1, 'brownDk');
          rect(ctx, X + 2, Y + 14, 12, 1, 'night');
        } else {
          rect(ctx, X + 5, Y + 2, 6, 10, 'navy');
          rect(ctx, X + 5, Y + 2, 6, 1, W);
          rect(ctx, X + 6, Y + 3, 1, 4, 'celeste');
          rect(ctx, X + 3, Y + 10, 10, 1, 'brownDk');
          for (let j = 3; j < 13; j += 2) rect(ctx, X + j, Y + 10, 1, 4, 'brownDk');
          rect(ctx, X + 2, Y + 14, 12, 1, 'brownDk');
        }
      }
    }
  }
  // Red tiles: a short pitched eave over a whitewashed parapet.
  pitched(ctx, b, roofY, top, 'terra', 'brickDk', 'brickDk', false, 3);
  rect(ctx, k.rx, k.fy + 1, k.rw, 1, 'brickDk');
  for (let x = k.rx; x < k.rx + k.rw; x += 3) px(ctx, x, k.fy + 2, 'brickDk');
  // Plinth.
  rect(ctx, k.rx, (bottom + 1) * TILE - 3, k.rw, 3, w === 'paper' ? 'ochre' : 'fog');
  rect(ctx, k.rx, k.fy, 1, fh, W);
  if (isShop(b)) shopFront(ctx, b, bottom, top);
}

// --- galeria (Santa Cruz, Asunción) --------------------------------------------------

function galeria(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const k = box(b, roofY, top);
  const [w, W] = wall(b);
  const fh = (bottom - top + 1) * TILE;
  rect(ctx, k.rx, k.fy, k.rw, fh, w);
  for (let fy = top; fy < bottom; fy++)
    for (let i = 0; i < b.w; i++) {
      const X = (b.x + i) * TILE;
      window(ctx, X, fy * TILE, 'paper', 'navy', 'grassDk', false);
    }
  // Ground floor in the gallery's shade.
  const Y = bottom * TILE;
  rect(ctx, k.rx, Y, k.rw, TILE, W);
  for (let i = 0; i < b.w; i++) {
    const X = (b.x + i) * TILE;
    if (isShop(b)) break;
    if (i === b.door) {
      rect(ctx, X + 4, Y + 4, 8, 12, 'brownDk');
      rect(ctx, X + 5, Y + 5, 3, 10, 'brown');
      rect(ctx, X + 8, Y + 5, 3, 10, 'brown');
    } else {
      rect(ctx, X + 4, Y + 5, 8, 7, 'navy');
      rect(ctx, X + 3, Y + 5, 1, 7, 'grassDk');
      rect(ctx, X + 12, Y + 5, 1, 7, 'grassDk');
    }
  }
  // The gallery roof (red tiles) and its posts.
  rect(ctx, k.rx, Y, k.rw, 3, 'terra');
  for (let x = k.rx; x < k.rx + k.rw; x += 3) px(ctx, x, Y + 2, 'brickDk');
  rect(ctx, k.rx, Y + 3, k.rw, 1, 'night');
  for (let x = k.rx + 1; x < k.rx + k.rw; x += 8) {
    rect(ctx, x, Y + 3, 2, 13, 'brown');
    px(ctx, x, Y + 3, 'brownDk');
  }
  pitched(ctx, b, roofY, top, 'terra', 'brickDk', 'brickDk', false, 3);
  if (isShop(b)) shopFront(ctx, b, bottom, top);
}

registerBuildingStyle('chalet', (ctx, b, roofY, top, bottom) => chalet(ctx, b, roofY, top, bottom, true));
registerBuildingStyle('marplatense', (ctx, b, roofY, top, bottom) => chalet(ctx, b, roofY, top, bottom, false));
registerBuildingStyle('chapa', (ctx, b, roofY, top, bottom) => chapa(ctx, b, roofY, top, bottom, false));
registerBuildingStyle('fueguina', (ctx, b, roofY, top, bottom) => chapa(ctx, b, roofY, top, bottom, true));
registerBuildingStyle('salteno', salteno);
registerBuildingStyle('galeria', galeria);
