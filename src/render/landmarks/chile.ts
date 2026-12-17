import { TILE } from '../../world/types';
import { CL } from '../../world/countries/chile';
import { registerLandmark } from './registry';
import { alpha, clouds, ellipse, hash, line, person, px, rect, sign, sky, text, water, type Ctx, type Paint } from './conoSurPaint';

/**
 * Chile's landmarks (Santiago's stay in cityBaker.ts): Valparaíso's cerros of
 * tin houses, the ladera with its painted stairs, murals and ascensores, the
 * bay with the port's cranes; Viña del Mar's Cerro Castillo, the Reloj de
 * Flores, Castillo Wulff on the rocks over the Pacific.
 */

const HOUSE_COLS: Paint[] = ['yellow', 'magenta', 'teal', 'orange', 'celeste', 'lime', 'red', 'violet', 'blue', 'rose', 'paper', 'lapacho'];
const ROOF_COLS: Paint[] = ['red', 'brickDk', 'slate', 'teal', 'fog'];

/** A little tin house on a hillside: wall, ribs, window, roof (bottom-left corner at x, y). */
function hillHouse(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  const c = HOUSE_COLS[Math.floor(hash(seed, 1) * HOUSE_COLS.length)]!;
  const r = ROOF_COLS[Math.floor(hash(seed, 2) * ROOF_COLS.length)]!;
  rect(ctx, x, y - h, w, h, c);
  for (let i = x + 1; i < x + w; i += 3) rect(ctx, i, y - h, 1, h, 'night'), alpha(ctx, 0.2, () => rect(ctx, i, y - h, 1, h, 'paper'));
  rect(ctx, x + w - 2, y - h, 2, h, 'night');
  alpha(ctx, 0.35, () => rect(ctx, x + w - 2, y - h, 2, h, c));
  for (let wx = x + 2; wx < x + w - 4; wx += 5) {
    rect(ctx, wx, y - h + 3, 3, 4, 'paper');
    px(ctx, wx + 1, y - h + 4, hash(wx, y) < 0.3 ? 'yellow' : 'navy');
    px(ctx, wx + 1, y - h + 5, hash(wx, y) < 0.3 ? 'yellow' : 'navy');
  }
  rect(ctx, x - 1, y - h - 3, w + 2, 3, r);
  rect(ctx, x - 1, y - h, w + 2, 1, 'night');
}

/** Valparaíso's upper cerros, packed with houses up to the sky. */
registerLandmark('valpoCerros', {
  ...CL.cerros,
  paint: (ctx, X, Y) => {
    const W = CL.cerros.w * TILE;
    const H = CL.cerros.h * TILE;
    sky(ctx, X, Y, W, 30, ['celeste', 'lakeLt', 'bone']);
    clouds(ctx, X, Y, W, 16, 5, 5);
    // Three cerros (Alegre, Concepción, Bellavista) as rounded humps.
    const top = (x: number) => Y + 14 + 10 * Math.cos((x - X) / 95) + 6 * Math.sin((x - X) / 37);
    for (let x = X; x < X + W; x++) for (let y = Math.round(top(x)); y < Y + H; y++) px(ctx, x, y, hash(x >> 1, y >> 1) < 0.15 ? 'grassDk' : 'tileLn');
    // Houses, row after row down the hill, hiding each other.
    let k = 0;
    for (let y = Y + 26; y <= Y + H + 6; y += 9) {
      for (let x = X - 4 + ((y >> 3) % 2) * 6; x < X + W; ) {
        const w = 10 + Math.floor(hash(x, y) * 10);
        const h = 9 + Math.floor(hash(y, x) * 8);
        if (y - h > top(x + w / 2) - 4) {
          if (hash(x, y + 5) < 0.12) {
            // A palm or a eucalyptus between houses.
            rect(ctx, x + 4, y - 14, 2, 14, 'brown');
            ellipse(ctx, x + 5, y - 15, 6, 4, 'grassDk');
          } else hillHouse(ctx, x, y, w, h, k++);
        }
        x += w + 1;
      }
    }
    // A church spire (Iglesia Luterana on Cerro Concepción) and the stairs between.
    const sx = X + 400;
    const sy = Math.round(top(sx)) + 6;
    rect(ctx, sx, sy - 30, 12, 34, 'paper');
    for (let i = 0; i < 14; i++) rect(ctx, sx + 6 - Math.floor(i / 2.5), sy - 30 - 14 + i, Math.max(1, Math.floor(i / 1.25)), 1, 'slate');
    rect(ctx, sx + 4, sy - 22, 4, 6, 'navy');
    rect(ctx, sx + 6, sy - 48, 1, 6, 'night');
    // Bottom: the railing of the paseo's houses side.
    rect(ctx, X, Y + H - 2, W, 2, 'slate');
  },
});

/** Escalera de colores: steps painted like a piano or a rainbow. */
function stairs(ctx: Ctx, x: number, y: number, w: number, h: number, kind: number): void {
  rect(ctx, x, y, w, h, 'fog');
  const rainbow: Paint[] = ['red', 'orange', 'yellow', 'lime', 'teal', 'blue', 'violet', 'magenta'];
  for (let s = 0, yy = y; yy < y + h; s++, yy += 4) {
    if (kind === 0) {
      // Piano: white keys, black keys.
      rect(ctx, x, yy, w, 3, 'paper');
      rect(ctx, x + 4, yy, w - 8, 3, s % 2 ? 'paper' : 'paper');
      if (s % 7 !== 2 && s % 7 !== 6) rect(ctx, x + Math.round(w * 0.35), yy, Math.round(w * 0.3), 2, 'night');
    } else rect(ctx, x, yy, w, 3, rainbow[s % rainbow.length]!);
    rect(ctx, x, yy + 3, w, 1, 'stone');
  }
  rect(ctx, x - 2, y, 2, h, 'slate');
  rect(ctx, x + w, y, 2, h, 'slate');
  for (let yy = y; yy < y + h; yy += 8) rect(ctx, x - 2, yy, 1, 6, 'paper'), rect(ctx, x + w + 1, yy, 1, 6, 'paper');
}

/** A mural on a retaining wall: a face, a bird, waves, flowers... */
function mural(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  const bg: Paint[] = ['teal', 'yellow', 'magenta', 'blue', 'orange', 'violet'];
  rect(ctx, x, y, w, h, bg[seed % bg.length]!);
  const kind = seed % 4;
  if (kind === 0) {
    // A big face with a hat.
    ellipse(ctx, x + w / 2, y + h / 2 + 2, h * 0.35, h * 0.4, 'skin');
    rect(ctx, x + w / 2 - 6, y + h / 2 - 1, 3, 2, 'night');
    rect(ctx, x + w / 2 + 3, y + h / 2 - 1, 3, 2, 'night');
    rect(ctx, x + w / 2 - 3, y + h / 2 + 6, 6, 1, 'red');
    rect(ctx, x + w / 2 - h * 0.5, y + 3, h, 3, 'night');
  } else if (kind === 1) {
    // Waves and a boat.
    for (let i = 0; i < w; i++) px(ctx, x + i, y + h - 6 + Math.round(2 * Math.sin(i / 4)), 'paper');
    rect(ctx, x + w / 2 - 6, y + h - 12, 12, 4, 'red');
    rect(ctx, x + w / 2, y + 4, 1, h - 16, 'night');
    rect(ctx, x + w / 2 + 1, y + 5, 6, 8, 'paper');
  } else if (kind === 2) {
    // A huge bird (a pelican) in flight.
    line(ctx, x + 4, y + h / 2, x + w / 2, y + h / 2 - 6, 'paper', 3);
    line(ctx, x + w / 2, y + h / 2 - 6, x + w - 4, y + h / 2 + 2, 'paper', 3);
    rect(ctx, x + w / 2 - 2, y + h / 2 - 8, 5, 4, 'orange');
  } else
    for (let i = 0; i < 6; i++) {
      // Flowers.
      const fx = x + 6 + Math.floor(hash(seed, i) * (w - 12));
      const fy = y + 6 + Math.floor(hash(i, seed) * (h - 12));
      rect(ctx, fx, fy + 3, 1, h - (fy - y) - 3, 'grassDk');
      ellipse(ctx, fx, fy, 4, 4, (['red', 'yellow', 'paper', 'lapacho'] as const)[i % 4]!);
      px(ctx, fx, fy, 'orange');
    }
  rect(ctx, x, y, w, 1, 'paper');
  // A tag in the corner.
  rect(ctx, x + w - 10, y + h - 4, 7, 2, 'night');
}

/** The ladera between the paseo and the plan: slope, walls with murals, painted stairs, ascensores. */
registerLandmark('valpoLadera', {
  ...CL.ladera,
  paint: (ctx, X, Y) => {
    const W = CL.ladera.w * TILE;
    const H = CL.ladera.h * TILE;
    // Scrubby slope with houses on stilts, then the retaining wall at the foot.
    for (let y = Y; y < Y + H; y++) for (let x = X; x < X + W; x++) px(ctx, x, y, hash(x >> 1, y >> 1) < 0.2 ? 'grassDk' : hash(x >> 2, y >> 2) < 0.5 ? 'tileLn' : 'brown');
    rect(ctx, X, Y, W, 3, 'slate');
    for (let x = X; x < X + W; x += 6) rect(ctx, x, Y, 1, 3, 'paper');
    let k = 0;
    for (let x = X + 4; x < X + W - 20; x += 22 + Math.floor(hash(x, 4) * 20)) {
      const hx = x;
      const hy = Y + 26 + Math.floor(hash(x, 5) * 20);
      // Stilts down to the slope.
      rect(ctx, hx + 2, hy, 1, 12, 'brownDk');
      rect(ctx, hx + 11, hy, 1, 12, 'brownDk');
      hillHouse(ctx, hx, hy, 14, 11, 100 + k++);
    }
    // Retaining wall with murals.
    const wy = Y + H - 34;
    rect(ctx, X, wy, W, 34, 'fog');
    rect(ctx, X, wy, W, 2, 'bone');
    for (let x = X + 6, s = 0; x < X + W - 40; x += 70 + Math.floor(hash(x, 8) * 30), s++) mural(ctx, x, wy + 4, 44 + Math.floor(hash(s, 9) * 16), 26, s + 3);
    // The painted stairs (walkable).
    CL.stairs.forEach((sx, i) => stairs(ctx, X + sx * TILE + 2, Y, 3 * TILE - 4, H, i));
    // Ascensores: rails on a trestle, a station at each end.
    for (const a of CL.ascensores) {
      const cx = X + a.x * TILE;
      const cy = Math.round(a.y * TILE) + Y - 13 * TILE + 1;
      const x0 = cx - 24 * a.dir;
      const y0 = cy - 30 - 4;
      const x1 = cx + 24 * a.dir;
      const y1 = cy + 30 + 4;
      for (let i = 0; i <= 40; i++) {
        const tx = Math.round(x0 + ((x1 - x0) * i) / 40);
        const ty = Math.round(y0 + ((y1 - y0) * i) / 40);
        if (i % 5 === 0) rect(ctx, tx - 1, ty, 2, Y + H - ty, 'brownDk');
      }
      line(ctx, x0 - 5, y0, x1 - 5, y1, 'night', 2);
      line(ctx, x0 + 5, y0, x1 + 5, y1, 'night', 2);
      for (let i = 0; i <= 24; i++) rect(ctx, Math.round(x0 + ((x1 - x0) * i) / 24) - 6, Math.round(y0 + ((y1 - y0) * i) / 24), 12, 1, 'brown');
      // Upper station at the paseo, lower station by the street, with the name.
      for (const [sx, sy] of [[x0, y0 + 2], [x1, Math.min(Y + H, y1 + 6)]] as const) {
        rect(ctx, sx - 12, sy - 14, 24, 14, 'bone');
        rect(ctx, sx - 13, sy - 17, 26, 3, 'red');
        rect(ctx, sx - 5, sy - 10, 10, 10, 'night');
      }
      sign(ctx, a.dir > 0 ? 'ASCENSOR CONCEPCIÓN' : 'ASCENSOR REINA VICTORIA', x1, Y + H - 30, 'red', 'paper', 'night');
    }
  },
});

/** Plaza Sotomayor's monument: a stone plinth, a crypt, the column with the bronze sailor on top. */
registerLandmark('heroesIquique', {
  ...CL.heroes,
  paint: (ctx, X, Y) => {
    const W = CL.heroes.w * TILE;
    const H = CL.heroes.h * TILE;
    const cx = X + W / 2;
    rect(ctx, X + 2, Y + H - 14, W - 4, 14, 'stone');
    rect(ctx, X + 2, Y + H - 14, W - 4, 2, 'fog');
    rect(ctx, X + 8, Y + H - 28, W - 16, 14, 'fog');
    rect(ctx, X + 8, Y + H - 28, W - 16, 2, 'bone');
    // Bronze figures around the base.
    for (const fx of [X + 10, X + W - 16]) rect(ctx, fx, Y + H - 38, 6, 10, 'tealDk'), rect(ctx, fx + 1, Y + H - 41, 4, 3, 'tealDk');
    rect(ctx, cx - 4, Y - 14, 8, H - 28 + 14, 'bone');
    rect(ctx, cx + 1, Y - 14, 3, H - 28 + 14, 'fog');
    rect(ctx, cx - 6, Y - 16, 12, 3, 'stone');
    // Arturo Prat, sword raised, in bronze.
    rect(ctx, cx - 3, Y - 30, 6, 14, 'tealDk');
    rect(ctx, cx - 2, Y - 34, 4, 4, 'tealDk');
    line(ctx, cx + 3, Y - 28, cx + 8, Y - 38, 'teal', 1);
    sign(ctx, 'IQUIQUE 1879', cx, Y + H - 12, 'night', 'bone', 'stone');
  },
});

/** The bay: the Pacific, a container ship at the pier, the gantry cranes of the port. */
registerLandmark('valpoBahia', {
  ...CL.bahia,
  paint: (ctx, X, Y) => {
    const W = CL.bahia.w * TILE;
    const H = CL.bahia.h * TILE;
    water(ctx, X, Y, W, H, 'navy', 'seaDk', 'blue', 3);
    // The quay's stone edge.
    rect(ctx, X, Y, W, 4, 'stone');
    rect(ctx, X, Y + 4, W, 1, 'night');
    for (let x = X + 2; x < X + W; x += 4) px(ctx, x, Y + 6 + (x % 3), 'celeste');
    // Pier on the right, containers, the ship alongside.
    const px0 = X + 50 * TILE;
    rect(ctx, px0, Y + 4, W - 50 * TILE, 14, 'fog');
    rect(ctx, px0, Y + 18, W - 50 * TILE, 2, 'slate');
    const box: Paint[] = ['red', 'blue', 'orange', 'teal', 'yellow', 'grassDk', 'paper'];
    for (let x = px0 + 4; x < X + W - 8; x += 14) rect(ctx, x, Y + 6, 12, 7, box[Math.floor(hash(x, 1) * box.length)]!), rect(ctx, x, Y + 9, 12, 1, 'night');
    const sy = Y + 30;
    rect(ctx, px0 + 10, sy, W - 50 * TILE - 20, 24, 'red');
    rect(ctx, px0 + 10, sy + 18, W - 50 * TILE - 20, 6, 'night');
    rect(ctx, px0 + 10, sy, W - 50 * TILE - 20, 2, 'paper');
    for (let x = px0 + 20; x < X + W - 50; x += 10)
      for (let j = 0; j < 2; j++) rect(ctx, x, sy - 8 - j * 7, 9, 6, box[Math.floor(hash(x, j + 3) * box.length)]!);
    rect(ctx, X + W - 46, sy - 26, 20, 26, 'paper');
    for (let x = X + W - 44; x < X + W - 28; x += 4) rect(ctx, x, sy - 22, 2, 2, 'navy');
    rect(ctx, X + W - 40, sy - 34, 6, 8, 'red');
    // Two gantry cranes rising over the quay.
    for (const cx of [px0 + 40, px0 + 150]) {
      rect(ctx, cx, Y - 60, 4, 64, 'brickDk');
      rect(ctx, cx + 30, Y - 60, 4, 64, 'brickDk');
      for (let y = Y - 56; y < Y; y += 10) line(ctx, cx + 4, y, cx + 30, y + 10, 'red');
      rect(ctx, cx - 30, Y - 66, 96, 6, 'red');
      rect(ctx, cx - 30, Y - 66, 96, 1, 'orange');
      rect(ctx, cx + 4, Y - 74, 26, 8, 'paper');
      rect(ctx, cx + 8, Y - 72, 6, 3, 'navy');
      line(ctx, cx - 24, Y - 60, cx - 24, sy - 20, 'night');
      rect(ctx, cx - 28, sy - 22, 9, 4, 'slate');
    }
    // A pelican or two.
    for (const [bx, by] of [[X + 100, Y + 40], [X + 380, Y + 52]] as const) {
      rect(ctx, bx, by, 8, 3, 'fog');
      rect(ctx, bx + 6, by - 3, 2, 3, 'fog');
      rect(ctx, bx + 8, by - 3, 4, 1, 'orange');
    }
  },
});

/** Cerro Castillo over Viña: a green hill of gardens, mansions and palms, the presidential summer palace. */
registerLandmark('cerroCastillo', {
  ...CL.cerroCastillo,
  paint: (ctx, X, Y) => {
    const W = CL.cerroCastillo.w * TILE;
    const H = CL.cerroCastillo.h * TILE;
    sky(ctx, X, Y, W, 34, ['celeste', 'lakeLt', 'bone']);
    clouds(ctx, X, Y, W, 18, 21, 5);
    const top = (x: number) => Y + 18 + 8 * Math.cos((x - X) / 80 + 1) + 4 * Math.sin((x - X) / 23);
    for (let x = X; x < X + W; x++)
      for (let y = Math.round(top(x)); y < Y + H; y++) px(ctx, x, y, hash(x >> 1, y >> 1) < 0.18 ? 'leaf' : top(x + 3) < top(x - 3) ? 'grass' : 'grassDk');
    for (let x = X + 8; x < X + W; x += 18 + Math.floor(hash(x, 3) * 22)) {
      const y = Math.round(top(x)) + 14 + Math.floor(hash(x, 4) * 20);
      if (hash(x, 5) < 0.45) {
        // A palm.
        rect(ctx, x, y - 18, 2, 18, 'brown');
        for (const d of [-1, 1]) for (let i = 0; i < 7; i++) px(ctx, x + d * i, y - 19 + Math.floor(i * i / 10), 'grassDk'), px(ctx, x + d * i, y - 20 + Math.floor(i * i / 10), 'grass');
      } else {
        // A white mansion with a red roof.
        rect(ctx, x, y - 12, 20, 12, 'paper');
        rect(ctx, x + 14, y - 12, 6, 12, 'bone');
        rect(ctx, x - 1, y - 16, 22, 4, 'terra');
        for (let wx = x + 3; wx < x + 18; wx += 5) rect(ctx, wx, y - 9, 2, 4, 'navy');
      }
    }
    // The Palacio Presidencial de Cerro Castillo.
    const cx = X + 420;
    const cy = Math.round(top(cx)) + 22;
    rect(ctx, cx - 40, cy - 18, 80, 18, 'paper');
    rect(ctx, cx - 40, cy - 22, 80, 4, 'terra');
    rect(ctx, cx - 12, cy - 34, 24, 16, 'paper');
    rect(ctx, cx - 13, cy - 38, 26, 4, 'terra');
    for (let x = cx - 36; x < cx + 36; x += 8) rect(ctx, x, cy - 14, 3, 6, 'navy');
    rect(ctx, cx, cy - 50, 1, 12, 'night');
    rect(ctx, cx + 1, cy - 50, 7, 2, 'blue'), rect(ctx, cx + 1, cy - 48, 7, 2, 'red'), rect(ctx, cx + 1, cy - 50, 2, 2, 'paper');
    rect(ctx, X, Y + H - 3, W, 3, 'stone');
  },
});

/** The Reloj de Flores: a giant clock face of flowers on its sloped lawn, ticking for real. */
registerLandmark('relojFlores', {
  ...CL.reloj,
  paint: (ctx, X, Y) => {
    const W = CL.reloj.w * TILE;
    const H = CL.reloj.h * TILE;
    // Mown lawn in stripes, a hedge around.
    for (let y = Y; y < Y + H; y++) rect(ctx, X, y, W, 1, Math.floor((y - Y) / 6) % 2 ? 'grass' : 'lime');
    rect(ctx, X, Y, W, 4, 'leaf');
    rect(ctx, X, Y, 4, H, 'leaf');
    rect(ctx, X + W - 4, Y, 4, H, 'leaf');
    const cx = X + W / 2;
    const cy = Y + H / 2 - 4;
    const rx = 118;
    const ry = 62;
    // Rings: white stones, red flowers, the face of yellow and white flowers.
    ellipse(ctx, cx + 4, cy + 5, rx + 4, ry + 4, 'grassDk');
    ellipse(ctx, cx, cy, rx + 4, ry + 4, 'paper');
    ellipse(ctx, cx, cy, rx, ry, (x, y) => (hash(x, y) < 0.3 ? 'brickDk' : 'red'));
    ellipse(ctx, cx, cy, rx - 12, ry - 8, (x, y) => {
      const a = Math.atan2((y - cy) / ry, (x - cx) / rx);
      const band = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 24) % 2;
      const h = hash(x, y);
      return h < 0.12 ? 'grassDk' : band ? (h < 0.5 ? 'yellow' : 'gold') : h < 0.5 ? 'paper' : 'bone';
    });
    ellipse(ctx, cx, cy, rx - 40, ry - 24, (x, y) => (hash(x, y) < 0.2 ? 'lilacDk' : 'lilac'));
    // Hour marks and the numerals.
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
      const mx = cx + Math.cos(a) * (rx - 20);
      const my = cy + Math.sin(a) * (ry - 12);
      if (h % 3 === 0) text(ctx, ['XII', 'III', 'VI', 'IX'][h / 3]!, mx, my - 4, 'night');
      else ellipse(ctx, mx, my, 3, 2, 'night');
    }
    // The hands (ten past ten, like every clock in a photo) and the hub.
    line(ctx, cx, cy, cx + Math.cos(-Math.PI / 6) * (rx - 30), cy + Math.sin(-Math.PI / 6) * (ry - 16), 'night', 4);
    line(ctx, cx, cy, cx + Math.cos(-Math.PI * 0.83) * (rx - 52), cy + Math.sin(-Math.PI * 0.83) * (ry - 26), 'night', 5);
    ellipse(ctx, cx, cy, 6, 4, 'night');
    ellipse(ctx, cx, cy, 3, 2, 'gold');
    // The name in white stones along the bottom, photographers.
    sign(ctx, 'RELOJ DE FLORES', cx, Y + H - 14, 'red', 'paper', 'grassDk');
    person(ctx, X + 30, Y + H - 2, 31, 'red');
    person(ctx, X + W - 30, Y + H - 2, 33, 'yellow');
  },
});

/** Castillo Wulff: the stone castle on the rocks, its tower over the sea. */
registerLandmark('castilloWulff', {
  ...CL.wulff,
  paint: (ctx, X, Y) => {
    const W = CL.wulff.w * TILE;
    const H = CL.wulff.h * TILE;
    // Rocks with the surf at their foot.
    ellipse(ctx, X + W / 2, Y + H - 14, W / 2 + 6, 22, (x, y) => (hash(x >> 1, y >> 1) < 0.3 ? 'rockDk' : hash(x >> 2, y) < 0.5 ? 'slate' : 'stone'));
    for (let x = X - 6; x < X + W + 6; x++) px(ctx, x, Y + H - 2 + Math.round(Math.sin(x / 4)), 'paper');
    const stone = (x: number, y: number, w: number, h: number) => {
      rect(ctx, x, y, w, h, 'fog');
      for (let yy = y; yy < y + h; yy += 4) for (let xx = x + ((yy >> 2) % 2) * 3; xx < x + w; xx += 6) rect(ctx, xx, yy, 5, 3, hash(xx, yy) < 0.5 ? 'stone' : 'bone');
      rect(ctx, x + w - 3, y, 3, h, 'stone');
    };
    const crenels = (x: number, y: number, w: number) => {
      for (let xx = x; xx < x + w; xx += 6) rect(ctx, xx, y - 4, 4, 4, 'fog');
    };
    // Main house: stone, wooden upper floor, a slate roof.
    stone(X + 10, Y + 22, 66, 38);
    rect(ctx, X + 10, Y + 14, 66, 10, 'brown');
    for (let x = X + 12; x < X + 74; x += 8) rect(ctx, x, Y + 16, 4, 5, 'navy');
    rect(ctx, X + 8, Y + 8, 70, 6, 'slate');
    for (let x = X + 16; x < X + 72; x += 12) {
      rect(ctx, x, Y + 32, 5, 9, 'night');
      ellipse(ctx, x + 2.5, Y + 32, 2.5, 2, 'night');
    }
    rect(ctx, X + 40, Y + 46, 10, 14, 'brownDk');
    // The square tower with its crenellations.
    stone(X + 4, Y - 18, 22, 78);
    crenels(X + 4, Y - 18, 22);
    rect(ctx, X + 11, Y - 6, 7, 10, 'night');
    rect(ctx, X + 11, Y + 14, 7, 10, 'night');
    rect(ctx, X + 14, Y - 30, 1, 12, 'night');
    rect(ctx, X + 15, Y - 30, 8, 3, 'red'), rect(ctx, X + 15, Y - 27, 8, 2, 'paper');
    // The round turret over the water, the bridge to it.
    rect(ctx, X + 76, Y + 36, 22, 4, 'brown');
    for (let x = X + 78; x < X + 98; x += 4) rect(ctx, x, Y + 32, 1, 4, 'brownDk');
    stone(X + 96, Y + 10, 24, 50);
    crenels(X + 96, Y + 10, 24);
    rect(ctx, X + 104, Y + 22, 7, 9, 'night');
    alpha(ctx, 0.3, () => rect(ctx, X + 120, Y + 14, 4, 46, 'ink'));
  },
});

/** Viña's coast: granite rocks at the castle, the blue Pacific with its rollers. */
registerLandmark('vinaMar', {
  ...CL.vinaMar,
  paint: (ctx, X, Y) => {
    const W = CL.vinaMar.w * TILE;
    const H = CL.vinaMar.h * TILE;
    const rocks = X + 44 * TILE;
    // Rocks (rows 34-35 east of x 44): boulders, not the Costa Verde's cliff.
    rect(ctx, rocks, Y, X + W - rocks, 2 * TILE, 'slate');
    for (let k = 0; k < 90; k++) {
      const bx = rocks + Math.floor(hash(k, 1) * (X + W - rocks));
      const by = Y + 4 + Math.floor(hash(k, 2) * 24);
      const r = 4 + Math.floor(hash(k, 3) * 6);
      ellipse(ctx, bx, by, r, r * 0.7, (x, y) => (y < by - r * 0.2 && x < bx ? 'fog' : hash(x, y) < 0.2 ? 'rockDk' : 'stone'));
    }
    // The water from row 36.
    const wy = Y + 2 * TILE;
    water(ctx, X, wy, W, H - 2 * TILE, 'navy', 'seaDk', 'sea', 9);
    for (let x = X; x < X + W; x++) {
      const h = 3 + Math.round(1.5 * Math.sin(x / 5) + Math.sin(x / 13));
      rect(ctx, x, wy, 1, h, 'paper');
      px(ctx, x, wy + 8 + Math.round(1.5 * Math.sin(x / 7 + 2)), (x >> 2) % 2 ? 'lakeLt' : 'paper');
      // A roller coming in.
      px(ctx, x, wy + 40 + Math.round(2 * Math.sin(x / 11)), (x >> 3) % 3 ? 'paper' : 'lakeLt');
    }
  },
});
