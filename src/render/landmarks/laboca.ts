/**
 * La Boca's art: the chapa conventillos (building style 'chapa': every storey
 * its own colour, ribbed metal, wooden balconies, laundry), the bodegones
 * with fileteado signs ('bodegon'), Caminito's cobbled alley, La Bombonera
 * and the railing of the Vuelta de Rocha. Footprints: world/barrios/laboca.ts.
 */
import { BARCO_KEY, PINTOR_KEY, TANGO_KEY } from '../../art/sprites/laboca';
import { alpha, chapa, ellipse, hash, label, line, measureText, px, rect, shadow, type Ctx, type Shade } from '../../art/sprites/paintKit';
import { BOMBONERA, CAMINITO, RIACHUELO } from '../../world/barrios/laboca';
import { TILE, type BuildingDef } from '../../world/types';
import { registerAmbient } from '../barrioProps';
import { registerBuildingStyle, registerLandmark } from './registry';

/** Wall colours and their rib shade. */
const PAINT: readonly [Shade, Shade][] = [
  ['yellow', 'orange'], ['red', 'brickDk'], ['celeste', 'blue'], ['grass', 'grassDk'],
  ['orange', 'brick'], ['blue', 'navy'], ['rose', 'brick'], ['lilac', 'lilacDk'], ['paper', 'fog'],
];
const SHUTTERS: readonly Shade[] = ['grassDk', 'blue', 'brown', 'red', 'navy'];

/** A fileteado sign: black board, cream letters with a red shadow, coloured scrolls at the ends. */
export function filete(ctx: Ctx, text: string, cx: number, y: number): void {
  const tw = measureText(text);
  const w = tw + 16;
  const x = Math.round(cx - w / 2);
  rect(ctx, x, y, w, 11, 'ink');
  rect(ctx, x + 1, y + 1, w - 2, 9, 'night');
  rect(ctx, x + 2, y + 2, w - 4, 1, 'yellow');
  rect(ctx, x + 2, y + 8, w - 4, 1, 'yellow');
  label(ctx, text, cx + 1, y + 2, 'red');
  label(ctx, text, cx, y + 2, 'paper');
  // Scrolls (rulos): a curl at each end, red and green leaves.
  for (const [sx, dir] of [[x + 4, 1], [x + w - 5, -1]] as const) {
    px(ctx, sx, y + 4, 'red'), px(ctx, sx + dir, y + 3, 'red'), px(ctx, sx + dir * 2, y + 4, 'red'), px(ctx, sx + dir, y + 5, 'yellow');
    px(ctx, sx, y + 6, 'grass'), px(ctx, sx + dir * 2, y + 6, 'celeste');
  }
}

/** Conventillo of corrugated metal: patchwork colours by storey, shutters, balconies, laundry. */
function chapaHouse(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  const X = b.x * TILE;
  const W = b.w * TILE;
  const ry = roofY * TILE;
  const fy = top * TILE;
  const by = (bottom + 1) * TILE;
  // Roof: corrugated sheets, grey or rusty, a patch here and there.
  const rust = hash(b.x, roofY) < 0.45;
  chapa(ctx, X, ry, W, fy - ry, rust ? 'brick' : 'stone', rust ? 'brickDk' : 'slate', rust ? 'peach' : 'fog');
  if (fy - ry >= 12) {
    const pxp = X + 2 + Math.floor(hash(b.x, 7) * (W - 12));
    chapa(ctx, pxp, ry + 3, 9, 7, rust ? 'stone' : 'brick', rust ? 'slate' : 'brickDk');
    if (b.tank) rect(ctx, X + W - 12, ry + 2, 9, 8, 'night'), rect(ctx, X + W - 11, ry + 2, 7, 2, 'slate');
  }
  rect(ctx, X, fy - 2, W, 2, 'night');
  // Facade: each storey (and sometimes each half) its own colour.
  const seed = Math.floor(hash(b.x * 3, roofY) * PAINT.length);
  for (let fl = top; fl <= bottom; fl++) {
    const Y = fl * TILE;
    const k = (seed + (fl - top) * 3 + b.x) % PAINT.length;
    const [c, d] = PAINT[k]!;
    chapa(ctx, X, Y, W, TILE, c, d);
    if (b.w >= 3 && hash(b.x, fl) < 0.35) {
      const [c2, d2] = PAINT[(k + 4) % PAINT.length]!;
      chapa(ctx, X + TILE * Math.floor(b.w / 2), Y, W - TILE * Math.floor(b.w / 2), TILE, c2, d2);
    }
    const shutter = SHUTTERS[(k + b.x) % SHUTTERS.length]!;
    for (let i = 0; i < b.w; i++) {
      const wx = X + i * TILE;
      if (fl === bottom && i === b.door) {
        rect(ctx, wx + 4, Y + 2, 8, 14, 'brownDk');
        rect(ctx, wx + 5, Y + 3, 6, 5, 'navy');
        rect(ctx, wx + 5, Y + 9, 6, 6, 'brown');
        px(ctx, wx + 10, Y + 11, 'yellow');
        continue;
      }
      // Window with open shutters.
      rect(ctx, wx + 5, Y + 3, 6, 8, 'night');
      rect(ctx, wx + 6, Y + 4, 2, 3, 'blue');
      rect(ctx, wx + 3, Y + 3, 2, 8, shutter);
      rect(ctx, wx + 11, Y + 3, 2, 8, shutter);
      rect(ctx, wx + 4, Y + 11, 8, 1, 'paper');
      if (hash(wx, Y) < 0.3) rect(ctx, wx + 5, Y + 10, 6, 2, 'grass'), px(ctx, wx + 6, Y + 9, 'red'), px(ctx, wx + 9, Y + 9, 'yellow');
    }
    if (fl < bottom) {
      // Wooden balcony along the storey, with railings.
      if (hash(b.x + 1, fl) < 0.6) {
        rect(ctx, X, Y + 13, W, 2, 'brown');
        rect(ctx, X, Y + 15, W, 1, 'brownDk');
        for (let x = X + 1; x < X + W; x += 3) rect(ctx, x, Y + 10, 1, 3, 'brownDk');
        rect(ctx, X, Y + 10, W, 1, 'brown');
      }
      // Laundry hung across.
      if (hash(b.x + 2, fl) < 0.35 && W >= 32) {
        line(ctx, X + 2, Y + 1, X + W - 2, Y + 2, 1, 'stone');
        const cols: Shade[] = ['paper', 'red', 'celeste', 'yellow', 'grass'];
        for (let x = X + 5; x < X + W - 5; x += 6) rect(ctx, x, Y + 2, 3, 3 + (x % 2), cols[(x >> 2) % cols.length]!);
      }
    }
  }
  // External staircase up the side of some PHs.
  if (b.kind === 'ph' && bottom > top) {
    const sx = X + W - 6;
    for (let i = 0; i < 12; i++) rect(ctx, sx - i * 0.4, by - 2 - i * 1.3, 5, 1, i % 2 ? 'night' : 'slate');
  }
  rect(ctx, X, fy, W, 1, 'paper');
  rect(ctx, X, by - 1, W, 1, 'slate');
  rect(ctx, X + W - 1, fy, 1, by - fy, 'night');
}

/** A bodegón / cantina: chapa above, a warm-lit window below and a fileteado sign. */
function bodegon(ctx: Ctx, b: BuildingDef, roofY: number, top: number, bottom: number): void {
  chapaHouse(ctx, { ...b, kind: 'casa', door: -1 }, roofY, top, bottom);
  const X = b.x * TILE;
  const W = b.w * TILE;
  const by = (bottom + 1) * TILE;
  rect(ctx, X + 1, by - 15, W - 2, 14, 'brownDk');
  rect(ctx, X + 3, by - 13, W - 6, 9, 'orange');
  rect(ctx, X + 3, by - 13, W - 6, 2, 'yellow');
  for (let x = X + 6; x < X + W - 6; x += 10) rect(ctx, x, by - 8, 6, 2, 'red'), rect(ctx, x + 2, by - 6, 2, 3, 'brown');
  const dx = X + b.door * TILE + 4;
  rect(ctx, dx, by - 15, 8, 15, 'night');
  rect(ctx, dx + 1, by - 14, 6, 5, 'yellow');
  const names = ['CANTINA', 'BODEGÓN', 'EL TANGO', 'LA VUELTA'];
  filete(ctx, names[Math.floor(hash(b.x, roofY) * names.length)]!, X + W / 2, by - 29);
}

/** La Bombonera: the blue-and-gold bowl with its flat side of boxes, the pitch inside. */
function bombonera(ctx: Ctx, X: number, Y: number): void {
  const W = BOMBONERA.w * TILE;
  const cx = X + W / 2 - 18;
  const cy = Y + 62;
  shadow(ctx, cx + 10, Y + 132, 150, 12, 0.25);
  // Outer wall (seen from the street): blue with the gold band and murals.
  ellipse(ctx, cx, cy + 8, 148, 62, 'navy');
  ellipse(ctx, cx, cy + 6, 146, 60, (x, y) => (y > cy + 44 ? (Math.floor((x - X) / 22) % 2 ? 'blue' : 'navy') : 'blue'));
  // Murals on the outer wall: patches of colour along the bottom curve.
  for (let k = 0; k < 9; k++) {
    const a = Math.PI * (0.18 + k * 0.08);
    const mx = cx + Math.cos(a) * 140;
    const my = cy + 6 + Math.sin(a) * 52;
    const cols: Shade[] = ['yellow', 'red', 'celeste', 'grass', 'orange', 'lilac'];
    rect(ctx, mx - 5, my - 2, 10, 8, cols[k % cols.length]!);
    px(ctx, mx - 2, my, 'night'), px(ctx, mx + 2, my + 2, 'paper');
  }
  ellipse(ctx, cx, cy + 4, 146, 58, (x, y) => (Math.abs(y - (cy + 4 + Math.sqrt(Math.max(0, 1 - ((x - cx) / 146) ** 2)) * 58) + 8) < 2 ? 'yellow' : null));
  // Stands: three tiers, gold and blue, the crowd in specks.
  const tiers: [number, number, Shade][] = [[138, 54, 'yellow'], [124, 47, 'blue'], [108, 40, 'yellow'], [94, 33, 'navy']];
  for (const [rx, ry, c] of tiers) ellipse(ctx, cx, cy, rx, ry, c);
  ellipse(ctx, cx, cy, 136, 52, (x, y) => {
    const d = ((x - cx) / 136) ** 2 + ((y - cy) / 52) ** 2;
    if (d < 0.47) return null;
    const h = hash(x, y);
    return h < 0.18 ? (h < 0.06 ? 'paper' : h < 0.12 ? 'skin' : 'yellow') : null;
  });
  for (const [rx, ry] of [[124, 47], [108, 40]] as const) ellipse(ctx, cx, cy - 1, rx, ry, (x, y) => (Math.abs(((x - cx) / rx) ** 2 + ((y - cy + 1) / ry) ** 2 - 1) < 0.04 ? 'night' : null));
  // The pitch.
  ellipse(ctx, cx, cy, 86, 30, 'grassDk');
  rect(ctx, cx - 70, cy - 20, 140, 40, 'grass');
  for (let x = cx - 70; x < cx + 70; x += 20) rect(ctx, x, cy - 20, 10, 40, 'grassDk');
  rect(ctx, cx - 68, cy - 18, 136, 1, 'paper');
  rect(ctx, cx - 68, cy + 18, 136, 1, 'paper');
  rect(ctx, cx - 68, cy - 18, 1, 37, 'paper');
  rect(ctx, cx + 67, cy - 18, 1, 37, 'paper');
  rect(ctx, cx, cy - 18, 1, 37, 'paper');
  ellipse(ctx, cx, cy, 9, 7, (x, y) => (Math.abs(((x - cx) / 9) ** 2 + ((y - cy) / 7) ** 2 - 1) < 0.25 ? 'paper' : null));
  for (const gx of [cx - 68, cx + 60]) rect(ctx, gx, cy - 8, 8, 16, 'grass'), rect(ctx, gx + (gx < cx ? 7 : 0), cy - 8, 1, 16, 'paper');
  rect(ctx, cx - 72, cy - 3, 3, 6, 'paper');
  rect(ctx, cx + 69, cy - 3, 3, 6, 'paper');
  // The flat side: a tall slab of boxes (palcos), floor upon floor of windows.
  const fx = X + W - 74;
  rect(ctx, fx, Y - 22, 62, 150, 'navy');
  rect(ctx, fx, Y - 22, 62, 4, 'yellow');
  rect(ctx, fx + 56, Y - 18, 6, 146, 'night');
  for (let y = Y - 14; y < Y + 118; y += 9) {
    rect(ctx, fx + 3, y, 52, 1, 'yellow');
    for (let x = fx + 4; x < fx + 54; x += 6) rect(ctx, x, y + 2, 4, 5, hash(x, y) < 0.3 ? 'yellow' : 'celeste');
  }
  rect(ctx, fx - 2, Y + 120, 66, 8, 'stone');
  // The name over the gate, and the floodlights.
  const gy = Y + 112;
  rect(ctx, cx - 44, gy, 88, 13, 'ink');
  rect(ctx, cx - 43, gy + 1, 86, 11, 'yellow');
  label(ctx, 'LA BOMBONERA', cx, gy + 3, 'navy');
  for (const lx of [cx - 120, cx + 100]) {
    rect(ctx, lx, Y - 30, 2, 40, 'slate');
    rect(ctx, lx - 5, Y - 36, 12, 7, 'night');
    for (let i = 0; i < 4; i++) px(ctx, lx - 4 + i * 3, Y - 34, 'paper');
  }
}

/** Caminito: cobbled alley with the old rails, the street sign, laundry across, a painted wall. */
function caminito(ctx: Ctx, X: number, Y: number): void {
  const W = CAMINITO.w * TILE;
  const ay = Y + (CAMINITO.y - 16) * TILE;
  const ah = CAMINITO.h * TILE;
  // Adoquines.
  for (let y = ay; y < ay + ah; y += 4)
    for (let x = X + ((y / 4) % 2) * 3; x < X + W; x += 6) {
      const h = hash(x, y);
      rect(ctx, x, y, 5, 3, h < 0.3 ? 'stone' : h < 0.7 ? 'asphaltLt' : 'fog');
      px(ctx, x, y, 'fog');
    }
  for (let x = X; x < X + W; x += 6) rect(ctx, x, ay, 6, 1, 'slate');
  // The old railway that gave the alley its curve: two rails and sleepers.
  for (let x = X; x < X + W; x++) {
    const y = ay + 18 + Math.round(Math.sin((x - X) / 60) * 6);
    if ((x - X) % 7 === 0) rect(ctx, x, y - 2, 2, 12, 'brownDk');
    px(ctx, x, y, 'fog'), px(ctx, x, y + 1, 'slate');
    px(ctx, x, y + 7, 'fog'), px(ctx, x, y + 8, 'slate');
  }
  // Painted low wall at the south side, with flowerpots.
  const wy = Y + 10 * TILE - 6;
  const cols: Shade[] = ['red', 'yellow', 'celeste', 'grass', 'orange', 'blue', 'rose'];
  for (let x = X; x < X + W; x += 12) rect(ctx, x, wy, 12, 6, cols[(x >> 4) % cols.length]!);
  rect(ctx, X, wy, W, 1, 'paper');
  for (let x = X + 8; x < X + W; x += 24) rect(ctx, x, wy - 4, 5, 4, 'brick'), rect(ctx, x, wy - 7, 5, 3, 'grass'), px(ctx, x + 2, wy - 8, 'red');
  // Laundry strung across the house fronts.
  for (const [x0, x1, y] of [[X + 8, X + 120, Y + 26], [X + 150, X + 290, Y + 40]] as const) {
    line(ctx, x0, y, x1, y + 3, 1, 'stone');
    const clothes: Shade[] = ['paper', 'red', 'celeste', 'yellow', 'grass', 'rose'];
    for (let x = x0 + 6; x < x1 - 4; x += 9) rect(ctx, x, y + 1 + Math.round(((x - x0) / (x1 - x0)) * 3), 4, 5, clothes[(x >> 3) % clothes.length]!);
  }
  // The street sign on its post, at the west end.
  rect(ctx, X + 6, ay - 2, 2, 26, 'night');
  filete(ctx, 'CAMINITO', X + 7, ay - 14);
}

/** The Vuelta de Rocha: railing along the promenade, bollards, the bridges' parapets. */
function vueltaDeRocha(ctx: Ctx, X: number, Y: number): void {
  const W = BOMBONERA.x + BOMBONERA.w + 3;
  const ry = Y + 2 * TILE - 4;
  rect(ctx, X + 3 * TILE, ry, (W - 6) * TILE, 1, 'grassDk');
  rect(ctx, X + 3 * TILE, ry + 3, (W - 6) * TILE, 1, 'leaf');
  for (let x = X + 3 * TILE; x < X + (W - 3) * TILE; x += 8) rect(ctx, x, ry, 1, 5, 'leaf');
  for (let x = X + 3 * TILE + 20; x < X + (W - 3) * TILE; x += 64) rect(ctx, x, ry + 2, 3, 3, 'night');
  // Parapets on the edge streets where they cross the Riachuelo.
  const y0 = Y + (RIACHUELO.y0 - 29) * TILE;
  const h = (RIACHUELO.y1 - RIACHUELO.y0 + 1) * TILE;
  for (const bx of [X, X + (W - 3) * TILE]) {
    alpha(ctx, 0.35, () => rect(ctx, bx - 2, y0, 3 * TILE + 4, h, 'ink'));
    rect(ctx, bx, y0, 3 * TILE, h, 'asphalt');
    for (let y = y0; y < y0 + h; y += 6) px(ctx, bx + 24, y, 'paper'), px(ctx, bx + 24, y + 1, 'paper');
    for (const sx of [bx, bx + 3 * TILE - 3]) {
      rect(ctx, sx, y0, 3, h, 'grassDk');
      for (let y = y0; y < y0 + h; y += 5) px(ctx, sx + 1, y, 'leaf');
    }
  }
}

registerLandmark('bombonera', { w: BOMBONERA.w, h: BOMBONERA.h, paint: bombonera });
registerLandmark('caminito', { w: CAMINITO.w, h: 10, paint: caminito });
registerLandmark('vueltaDeRocha', { w: 72, h: 10, paint: vueltaDeRocha });
registerBuildingStyle('lb-conventillo', chapaHouse);
registerBuildingStyle('lb-bodegon', bodegon);
registerAmbient('tango', { tex: TANGO_KEY, vary: 2, shadow: [20, 6], frames: 4, fps: 1.2 });
registerAmbient('pintor', { tex: PINTOR_KEY, vary: 2, shadow: [20, 6], frames: 2, fps: 1.5 });
registerAmbient('barco', { tex: BARCO_KEY, vary: 3, bob: 1 });
