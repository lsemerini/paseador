import { TILE } from '../../world/types';
import { BO_SIZE, CABLE, LADERA, TELEFERICO, ZIGZAG } from '../../world/countries/bolivia';
import { clouds, ellipse, hash, line, person, px, range, rect, ridge, sky, text, type Ctx, type Paint } from './conoSurPaint';
import { registerLandmark } from './registry';

/** Landmarks of Bolivia: the Illimani, La Paz's laderas and Mi Teleférico, Sucre's Catedral, Santa Cruz's Catedral. */

const T = TILE;

/** The Illimani over El Alto: three snowy summits under the deep altiplano sky. */
function illimani(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['blue', 'blue', 'celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y + 4, W * 0.3, 20, 71, 2);
  // Far cordillera.
  range(ctx, X, Y + H - 14, W, { seed: 7, spacing: 60, minH: 20, maxH: 44, snow: 0.45, rock: 'stone', rockSh: 'slate', snowSh: 'snowSh' });
  // The Illimani: a long massif with three summits.
  const base = Y + H - 10;
  const peaks = [
    { x: X + W * 0.47, h: 94 },
    { x: X + W * 0.59, h: 104 },
    { x: X + W * 0.71, h: 97 },
  ];
  const top = (x: number) => {
    let h = 0;
    for (const p of peaks) h = Math.max(h, p.h - Math.abs(x - p.x) * 0.9);
    // Shoulders of the massif.
    h = Math.max(h, 78 - Math.abs(x - (X + W * 0.59)) * 0.22);
    h += Math.sin(x / 9) * 2 + Math.sin(x / 3.3);
    return base - Math.max(0, h);
  };
  ridge(ctx, X, W, base, top, (x, y) => {
    const t = top(x);
    const slope = top(x + 2) - top(x - 2);
    const lit = slope > 0.4 ? true : slope < -0.4 ? false : hash(x >> 3, 1) < 0.5;
    const snowLine = base - 34 + Math.round(7 * Math.sin(x / 19) + 3 * Math.sin(x / 7));
    if (y < snowLine || y < t + 8) {
      // Rocky ribs showing through the ice now and then.
      if (y > t + 16 && hash(x >> 1, y >> 2) < 0.04) return lit ? 'fog' : 'stone';
      return lit ? 'paper' : 'snowSh';
    }
    return hash(x >> 1, y >> 1) < 0.06 ? 'slate' : lit ? 'fog' : 'stone';
  });
  // Altiplano rim and El Alto's brick houses.
  ridge(ctx, X, W, Y + H, (x) => Y + H - 12 + 2 * Math.sin(x / 31), () => 'brown');
  for (let x = X; x < X + W; x += 6) {
    const h = 4 + Math.floor(hash(x, 8) * 6);
    rect(ctx, x, Y + H - h, 5, h, hash(x, 2) < 0.7 ? 'brick' : 'brickDk');
    px(ctx, x + 2, Y + H - h + 2, 'night');
  }
  rect(ctx, X, Y + H - 1, W, 1, 'brownDk');
}

/** La Paz's laderas: brick houses stacked up the slope, the zigzag road, eucalyptus. */
function laderas(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const ox = X;
  const oy = Y - LADERA.y0 * T;
  const onRoad = (x: number, y: number) =>
    ZIGZAG.some((r) => x >= ox + r.x * T && x < ox + (r.x + r.w) * T && y >= oy + r.y * T && y < oy + (r.y + r.h) * T);
  // Bare earth first.
  for (let y = Y; y < Y + H; y++) for (let x = X; x < X + W; x += 1) if (!onRoad(x, y)) px(ctx, x, y, hash(x >> 2, y >> 2) < 0.3 ? 'brownDk' : 'brown');
  // Terraces of houses, back (top) to front (bottom).
  const colours: Paint[] = ['brick', 'brick', 'brickDk', 'terra', 'brick', 'peach', 'brickDk', 'paper', 'celeste', 'yellow', 'terra'];
  for (let row = 0; row < H / 9; row++) {
    const by = Y + 4 + row * 9;
    for (let x = X + ((row % 2) * 5); x < X + W; ) {
      const w = Math.min(8 + Math.floor(hash(x, row * 7) * 9), X + W - x);
      if (w < 4) break;
      const h = 9 + Math.floor(hash(x, row * 3 + 1) * 5);
      const y0 = by + 9 - h;
      if (!onRoad(x, y0) && !onRoad(x + w, y0) && !onRoad(x, by + 8) && !onRoad(x + w, by + 8)) {
        const k = hash(x * 3, row);
        if (k < 0.08) {
          // Eucalyptus.
          rect(ctx, x + 3, y0 + 2, 1, h, 'brownDk');
          ellipse(ctx, x + 4, y0 + 1, 4, 6, (xx, yy) => (hash(xx, yy) < 0.3 ? 'leaf' : 'grassDk'));
        } else {
          const c = colours[Math.floor(hash(x, row + 50) * colours.length)]!;
          rect(ctx, x, y0, w, h, c);
          rect(ctx, x, y0, w, 1, c === 'paper' ? 'bone' : 'peach');
          rect(ctx, x + w - 1, y0, 1, h, 'brickDk');
          // Rebar on unfinished roofs, a water tank now and then.
          if (k < 0.3) for (let i = 1; i < w - 1; i += 3) rect(ctx, x + i, y0 - 2, 1, 2, 'slate');
          else if (k > 0.85) rect(ctx, x + 2, y0 - 3, 4, 3, 'blue');
          for (let i = 2; i < w - 2; i += 4) rect(ctx, x + i, y0 + 3, 2, 3, hash(x + i, y0) < 0.25 ? 'yellow' : 'night');
          if (hash(x, y0) < 0.3) rect(ctx, x + Math.floor(w / 2), y0 + h - 4, 2, 4, 'brownDk');
        }
      }
      x += w + (hash(x, row) < 0.2 ? 2 : 0);
    }
  }
  // Stairs up the slope.
  for (const sx of [X + 6 * T, X + 21 * T, X + 33 * T, X + 47 * T]) {
    for (let y = Y; y < Y + H; y += 2) {
      rect(ctx, sx, y, 6, 1, 'fog');
      rect(ctx, sx, y + 1, 6, 1, 'stone');
    }
    rect(ctx, sx - 1, Y, 1, H, 'slate');
  }
  // Retaining walls along the zigzag.
  for (const r of ZIGZAG) {
    const rx = ox + r.x * T;
    const ry = oy + r.y * T;
    rect(ctx, rx, ry + r.h * T - 2, r.w * T, 2, 'fog');
    if (r.w > 2) rect(ctx, rx, ry, r.w * T, 1, 'slate');
  }
  // The cerro closing the rim on the right (section x 69-71, rows 7-15).
  const cx0 = ox + 69 * T;
  const cy0 = oy + 7 * T;
  for (let y = cy0; y < Y; y++)
    for (let x = cx0; x < cx0 + 3 * T; x++) px(ctx, x, y, hash(x >> 2, y >> 2) < 0.25 ? 'brownDk' : (x - cx0) < (y - cy0) * 0.4 + 6 ? 'tileLn' : 'brown');
  for (let y = cy0 + 6; y < Y; y += 11)
    for (let x = cx0 + 2; x < cx0 + 3 * T - 10; x += 12) {
      rect(ctx, x, y, 10, 8, hash(x, y) < 0.6 ? 'brick' : 'terra');
      rect(ctx, x + 3, y + 3, 2, 2, 'night');
    }
  // The rim's edge.
  rect(ctx, X, Y, W, 2, 'stone');
  rect(ctx, X, Y + 2, W, 1, 'slate');
}

/** A Mi Teleférico station: glass hall under a swooping roof, the line's colour band. */
function estacion(ctx: Ctx, X: number, Y: number, W: number, H: number, name: string): void {
  const roofH = 30;
  // Roof seen from above: a long curved shell.
  rect(ctx, X - 4, Y + 4, W + 8, roofH, 'fog');
  for (let y = Y + 6; y < Y + roofH + 4; y += 4) rect(ctx, X - 4, y, W + 8, 1, 'bone');
  rect(ctx, X - 4, Y + 4, W + 8, 2, 'paper');
  rect(ctx, X - 4, Y + roofH + 2, W + 8, 4, 'red');
  rect(ctx, X - 4, Y + roofH + 6, W + 8, 1, 'brickDk');
  // Cable machinery on the roof: the bull wheel.
  ellipse(ctx, X + W / 2, Y + 16, 14, 7, 'slate');
  ellipse(ctx, X + W / 2, Y + 16, 11, 5, 'stone');
  rect(ctx, X + W / 2 - 1, Y + 9, 2, 14, 'night');
  // Hall.
  const fy = Y + roofH + 7;
  rect(ctx, X, fy, W, Y + H - fy, 'navy');
  for (let x = X + 2; x < X + W; x += 10) rect(ctx, x, fy, 7, Y + H - fy - 2, 'celeste');
  for (let x = X; x < X + W; x += 10) rect(ctx, x, fy, 2, Y + H - fy, 'paper');
  rect(ctx, X, fy + 14, W, 1, 'paper');
  rect(ctx, X + W / 2 - 8, Y + H - 16, 16, 16, 'night');
  rect(ctx, X + W / 2 - 7, Y + H - 15, 14, 15, 'blue');
  // Sign.
  rect(ctx, X + 4, fy - 1, W - 8, 11, 'paper');
  ellipse(ctx, X + 10, fy + 4.5, 4, 4, 'red');
  text(ctx, name, X + W / 2 + 5, fy + 1, 'red');
  rect(ctx, X, Y + H - 2, W, 2, 'stone');
}

/** The red line's cable from station to station (painted with the lower station, last). */
function cable(ctx: Ctx, ox: number, oy: number): void {
  const x0 = ox + CABLE.x0;
  const y0 = oy + CABLE.y0;
  const x1 = ox + CABLE.x1;
  const y1 = oy + CABLE.y1;
  // Two cables, slightly apart, and the pylons along the way.
  line(ctx, x0 - 3, y0, x1 - 3, y1, 'night');
  line(ctx, x0 + 3, y0, x1 + 3, y1, 'night');
  for (const t of [0.33, 0.66]) {
    const px0 = x0 + (x1 - x0) * t;
    const py0 = y0 + (y1 - y0) * t;
    rect(ctx, px0 - 2, py0, 4, 26, 'fog');
    rect(ctx, px0 + 1, py0, 1, 26, 'stone');
    rect(ctx, px0 - 6, py0 - 1, 12, 2, 'paper');
    rect(ctx, px0 - 3, py0 + 26, 6, 2, 'slate');
  }
}

/** Sucre's cerros: Churuquella and Sica Sica, the Recoleta, white houses and red roofs. */
function cerrosSucre(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  sky(ctx, X, Y, W, H, ['celeste', 'celeste', 'bone']);
  clouds(ctx, X, Y, W, 16, 23, 3);
  const hill = (x: number) => Y + 14 + 18 * Math.pow(Math.sin((x - X) / W * Math.PI * 1.6 + 0.4), 2) * 0.6 + 8 * Math.sin((x - X) / 37);
  ridge(ctx, X, W, Y + H, hill, (x, y) => (hash(x >> 1, y >> 1) < 0.15 ? 'leaf' : hill(x + 3) < hill(x - 3) ? 'grass' : 'grassDk'));
  // La Recoleta on the left hill: white convent with its arcade.
  const rx = X + W * 0.12;
  const ry = Math.round(hill(rx)) + 2;
  rect(ctx, rx, ry - 12, 70, 12, 'paper');
  for (let x = rx + 3; x < rx + 66; x += 7) rect(ctx, x, ry - 8, 4, 8, 'navy');
  rect(ctx, rx, ry - 14, 70, 2, 'terra');
  rect(ctx, rx + 60, ry - 26, 10, 14, 'paper');
  rect(ctx, rx + 59, ry - 28, 12, 2, 'terra');
  // The town climbing the hills: white walls, red roofs.
  for (let x = X; x < X + W; x += 9) {
    const base = Y + H;
    const t = Math.max(Math.round(hill(x)) + 10, base - 22);
    for (let y = base - 2; y > t; y -= 7) {
      if (hash(x, y) < 0.25) continue;
      const w = 7 + Math.floor(hash(x, y + 1) * 3);
      rect(ctx, x, y - 6, w, 6, hash(x, y + 2) < 0.85 ? 'paper' : 'cream');
      rect(ctx, x - 1, y - 8, w + 2, 3, hash(x, y + 3) < 0.5 ? 'terra' : 'brickDk');
      px(ctx, x + 2, y - 4, 'navy');
    }
  }
  rect(ctx, X, Y + H - 1, W, 1, 'fog');
}

/** Plaza 25 de Mayo: the Casa de la Libertad and the Catedral's white bell tower. */
function catedralSucre(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const base = Y + H;
  // Casa de la Libertad (left 60%): two storeys, wooden balcony, arcade.
  const cw = Math.round(W * 0.58);
  const fTop = base - 56;
  // Roof: red tiles seen from above.
  rect(ctx, X, Y + 20, cw, fTop - Y - 20, 'terra');
  for (let y = Y + 22; y < fTop; y += 3) for (let x = X + ((y / 3) % 2 ? 0 : 2); x < X + cw; x += 4) px(ctx, x, y, 'brickDk');
  rect(ctx, X, fTop - 3, cw, 3, 'brickDk');
  rect(ctx, X, fTop, cw, base - fTop, 'paper');
  rect(ctx, X + cw - 12, fTop, 12, base - fTop, 'bone');
  // Long wooden balcony along the upper floor.
  rect(ctx, X + 6, fTop + 6, cw - 12, 2, 'brownDk');
  for (let x = X + 10; x < X + cw - 10; x += 16) {
    rect(ctx, x, fTop + 8, 8, 14, 'grassDk');
    rect(ctx, x + 1, fTop + 9, 6, 12, 'navy');
  }
  rect(ctx, X + 6, fTop + 22, cw - 12, 2, 'brownDk');
  for (let x = X + 6; x < X + cw - 6; x += 3) rect(ctx, x, fTop + 18, 1, 4, 'brownDk');
  // Ground floor: stone portal and barred windows.
  rect(ctx, X + cw / 2 - 12, base - 30, 24, 30, 'fog');
  rect(ctx, X + cw / 2 - 8, base - 26, 16, 26, 'brownDk');
  ellipse(ctx, X + cw / 2, base - 26, 8, 5, 'brownDk');
  rect(ctx, X + cw / 2 - 7, base - 25, 6, 25, 'brown');
  rect(ctx, X + cw / 2 + 1, base - 25, 6, 25, 'brown');
  text(ctx, 'CASA DE LA LIBERTAD', X + cw / 2, fTop - 14, 'paper');
  for (const wx of [X + 12, X + 36, X + cw - 44, X + cw - 20]) {
    rect(ctx, wx, base - 24, 10, 14, 'night');
    for (let i = 1; i < 10; i += 2) rect(ctx, wx + i, base - 24, 1, 14, 'slate');
  }
  rect(ctx, X, base - 3, cw, 3, 'stone');
  // Flags on the balcony: Bolivia and the wiphala.
  const fx = X + 20;
  rect(ctx, fx, fTop - 2, 1, 14, 'night');
  rect(ctx, fx + 1, fTop - 2, 10, 2, 'red');
  rect(ctx, fx + 1, fTop, 10, 2, 'yellow');
  rect(ctx, fx + 1, fTop + 2, 10, 2, 'grassDk');
  const wx0 = X + cw - 30;
  rect(ctx, wx0, fTop - 2, 1, 14, 'night');
  const wcol: Paint[] = ['red', 'orange', 'yellow', 'paper', 'grassDk', 'blue', 'violet'];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) rect(ctx, wx0 + 1 + i * 1.5, fTop - 2 + j, 2, 1, wcol[(i + j) % 7]!);
  // The Catedral (right): white facade, the tall baroque bell tower.
  const kx = X + cw + 4;
  const kw = W - cw - 4;
  const kTop = base - 70;
  rect(ctx, kx, kTop, kw, base - kTop, 'paper');
  rect(ctx, kx + kw - 10, kTop, 10, base - kTop, 'bone');
  rect(ctx, kx + kw / 2 - 10, base - 34, 20, 34, 'fog');
  rect(ctx, kx + kw / 2 - 7, base - 30, 14, 30, 'brownDk');
  ellipse(ctx, kx + kw / 2, base - 30, 7, 5, 'brownDk');
  for (const sx of [kx + 6, kx + kw - 14]) {
    rect(ctx, sx, base - 50, 8, 16, 'fog');
    rect(ctx, sx + 2, base - 48, 4, 12, 'bone');
    rect(ctx, sx + 3, base - 47, 2, 3, 'skin');
  }
  // Tower.
  const tw = 48;
  const tx = kx + kw / 2 - tw / 2;
  const stages = [
    { w: tw, h: 30 },
    { w: tw - 10, h: 26 },
    { w: tw - 20, h: 22 },
  ];
  let ty = kTop;
  for (const [i, s] of stages.entries()) {
    const sx = kx + kw / 2 - s.w / 2;
    ty -= s.h;
    rect(ctx, sx, ty, s.w, s.h, 'paper');
    rect(ctx, sx + s.w - 6, ty, 6, s.h, 'bone');
    rect(ctx, sx - 2, ty + s.h - 3, s.w + 4, 3, 'fog');
    // Belfry arches.
    rect(ctx, sx + s.w / 2 - 5, ty + 5, 10, s.h - 12, 'night');
    ellipse(ctx, sx + s.w / 2, ty + 5, 5, 4, 'night');
    if (i === 0) {
      // The clock.
      ellipse(ctx, sx + s.w / 2, ty + 12, 5, 5, 'ink');
      ellipse(ctx, sx + s.w / 2, ty + 12, 4, 4, 'paper');
      rect(ctx, sx + s.w / 2, ty + 9, 1, 3, 'ink');
    } else rect(ctx, sx + s.w / 2 - 2, ty + 12, 4, 5, 'yellow');
    // Pinnacles at the corners.
    for (const cx of [sx + 1, sx + s.w - 3]) rect(ctx, cx, ty - 5, 2, 5, 'paper');
  }
  ellipse(ctx, kx + kw / 2, ty, 9, 9, (x) => (x < kx + kw / 2 ? 'paper' : 'fog'));
  rect(ctx, kx + kw / 2 - 1, ty - 18, 2, 10, 'slate');
  rect(ctx, kx + kw / 2 - 4, ty - 15, 8, 2, 'slate');
  // Statues of the apostles along the tower's top stage.
  for (let i = 0; i < 4; i++) rect(ctx, tx + 4 + i * 10, kTop - 40, 2, 4, 'fog');
  rect(ctx, X, base - 2, W, 2, 'stone');
}

/** Santa Cruz's Catedral: brick basilica, two towers with white trims. */
function catedralSantaCruz(ctx: Ctx, X: number, Y: number, W: number, H: number): void {
  const base = Y + H;
  const cx = X + W / 2;
  const fTop = base - 96;
  const brick = (x0: number, y0: number, w: number, h: number) => {
    rect(ctx, x0, y0, w, h, 'brick');
    for (let y = y0 + 3; y < y0 + h; y += 3) {
      rect(ctx, x0, y, w, 1, 'brickDk');
      for (let x = x0 + ((y / 3) % 2 ? 0 : 3); x < x0 + w; x += 6) px(ctx, x, y - 1, 'brickDk');
    }
  };
  // Nave roof seen from above.
  rect(ctx, X + 50, Y, W - 100, fTop - Y, 'terra');
  for (let y = Y + 2; y < fTop; y += 3) rect(ctx, X + 50, y, W - 100, 1, 'brickDk');
  // Facade.
  brick(X + 50, fTop, W - 100, base - fTop);
  for (let i = 0; i < 16; i++) rect(ctx, cx - 64 + i * 4, fTop - 4 - i * 2, 128 - i * 8, 2, i % 3 ? 'brick' : 'paper');
  rect(ctx, cx - 66, fTop - 2, 132, 3, 'paper');
  ellipse(ctx, cx, fTop + 22, 12, 12, 'paper');
  ellipse(ctx, cx, fTop + 22, 10, 10, (x, y) => ((Math.atan2(y - fTop - 22, x - cx) * 4) % 1.6 > 0.8 ? 'celeste' : 'blue'));
  // Portal: white arches, wooden doors.
  rect(ctx, cx - 18, base - 44, 36, 44, 'paper');
  ellipse(ctx, cx, base - 44, 18, 12, 'paper');
  rect(ctx, cx - 12, base - 38, 24, 38, 'brownDk');
  ellipse(ctx, cx, base - 38, 12, 8, 'brownDk');
  rect(ctx, cx - 11, base - 36, 10, 36, 'brown');
  rect(ctx, cx + 1, base - 36, 10, 36, 'brown');
  for (const sx of [cx - 40, cx + 30]) {
    rect(ctx, sx, base - 34, 10, 34, 'paper');
    rect(ctx, sx + 2, base - 30, 6, 30, 'brownDk');
    ellipse(ctx, sx + 5, base - 34, 5, 4, 'paper');
  }
  for (const y of [fTop + 46, base - 50]) rect(ctx, X + 50, y, W - 100, 2, 'paper');
  // The two towers.
  for (const tx of [X + 4, X + W - 50]) {
    const tw = 46;
    const tTop = Y - 40;
    brick(tx, tTop + 40, tw, base - tTop - 40);
    rect(ctx, tx, tTop + 40, 2, base - tTop - 40, 'paper');
    rect(ctx, tx + tw - 2, tTop + 40, 2, base - tTop - 40, 'paper');
    for (const y of [fTop + 46, base - 50, tTop + 90]) rect(ctx, tx - 2, y, tw + 4, 3, 'paper');
    rect(ctx, tx + 16, base - 40, 14, 22, 'night');
    ellipse(ctx, tx + 23, base - 40, 7, 5, 'night');
    // Belfry.
    brick(tx + 4, tTop + 6, tw - 8, 36);
    rect(ctx, tx + 12, tTop + 12, 8, 22, 'night');
    rect(ctx, tx + 26, tTop + 12, 8, 22, 'night');
    ellipse(ctx, tx + 16, tTop + 12, 4, 3, 'night');
    ellipse(ctx, tx + 30, tTop + 12, 4, 3, 'night');
    rect(ctx, tx + 2, tTop + 38, tw - 4, 3, 'paper');
    rect(ctx, tx + 2, tTop + 4, tw - 4, 3, 'paper');
    // Cupola and cross.
    ellipse(ctx, tx + tw / 2, tTop + 4, 15, 14, (x) => (x < tx + tw / 2 - 3 ? 'paper' : 'fog'));
    rect(ctx, tx + tw / 2 - 1, tTop - 22, 2, 12, 'slate');
    rect(ctx, tx + tw / 2 - 4, tTop - 18, 8, 2, 'slate');
  }
  // Clock between the towers.
  ellipse(ctx, cx, fTop - 14, 6, 6, 'paper');
  rect(ctx, cx, fTop - 18, 1, 4, 'ink');
  rect(ctx, cx, fTop - 14, 3, 1, 'ink');
  rect(ctx, X, base - 2, W, 2, 'stone');
  for (let k = 0; k < 5; k++) person(ctx, X + 20 + k * 64 + Math.floor(hash(k, 1) * 12), base + 2, k + 70);
}

registerLandmark('illimani', { ...BO_SIZE.illimani, paint: (ctx, X, Y) => illimani(ctx, X, Y, BO_SIZE.illimani.w * T, BO_SIZE.illimani.h * T) });
registerLandmark('laderas', { ...BO_SIZE.laderas, paint: (ctx, X, Y) => laderas(ctx, X, Y, BO_SIZE.laderas.w * T, BO_SIZE.laderas.h * T) });
registerLandmark('estacionAlto', { ...BO_SIZE.estacion, paint: (ctx, X, Y) => estacion(ctx, X, Y, BO_SIZE.estacion.w * T, BO_SIZE.estacion.h * T, 'EL ALTO') });
registerLandmark('estacionBajo', {
  ...BO_SIZE.estacion,
  paint: (ctx, X, Y) => {
    estacion(ctx, X, Y, BO_SIZE.estacion.w * T, BO_SIZE.estacion.h * T, 'LA PAZ');
    // The section's origin, from where this station sits in it.
    const ox = X - TELEFERICO.bottom.x * T;
    const oy = Y - (TELEFERICO.bottom.y - BO_SIZE.estacion.h) * T;
    cable(ctx, ox, oy);
  },
});
registerLandmark('cerrosSucre', { ...BO_SIZE.cerrosSucre, paint: (ctx, X, Y) => cerrosSucre(ctx, X, Y, BO_SIZE.cerrosSucre.w * T, BO_SIZE.cerrosSucre.h * T) });
registerLandmark('catedralSucre', { ...BO_SIZE.catedralSucre, paint: (ctx, X, Y) => catedralSucre(ctx, X, Y, BO_SIZE.catedralSucre.w * T, BO_SIZE.catedralSucre.h * T) });
registerLandmark('catedralSantaCruz', { ...BO_SIZE.catedralSantaCruz, paint: (ctx, X, Y) => catedralSantaCruz(ctx, X, Y, BO_SIZE.catedralSantaCruz.w * T, BO_SIZE.catedralSantaCruz.h * T) });
