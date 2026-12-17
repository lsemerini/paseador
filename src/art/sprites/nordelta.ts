import type { SheetDef } from './sheet';
import { ellipse, px, rect, type Ctx, type Shade } from './paintKit';
import type { PaintedDef } from './porteno';

/**
 * Life of the Delta and its lagunas (Nordelta, Tigre): carpinchos (adult and
 * baby, with a benteveo that likes to ride on their heads), sauces llorones
 * swaying over the water, and cortaderas (pampas grass) with their plumes.
 * Behaviour: render/PortenoLife.ts (carpinchos), render/landmarks/nordelta.ts
 * (the ambient ones). Drawn facing RIGHT, feet on the bottom row.
 */

export const SPRITES: SheetDef[] = [];

export const CARPINCHO_KEY = 'nd-carpincho';
export const CARPINCHITO_KEY = 'nd-carpinchito';
export const BENTEVEO_KEY = 'nd-benteveo';
export const SAUCE_KEY = 'nd-sauce';
export const CORTADERA_KEY = 'nd-cortadera';

/** Frames of the carpincho sheets. */
export const CARPI = { idle: 0, graze: 1, walkA: 2, walkB: 3, happy: 4, swim: 5, look: 6 } as const;
export const CARPI_FRAMES = 7;

/**
 * A capybara in profile: barrel body, big blunt head, tiny ears, no tail.
 * `s` scales it (baby 0.62). Frame decides the pose.
 */
function carpincho(ctx: Ctx, f: number, W: number, H: number, s: number): void {
  const base = H - 1;
  const swim = f === CARPI.swim;
  const head = f === CARPI.graze ? 2 : f === CARPI.look ? -1 : 0;
  const bob = f === CARPI.walkB ? -1 : 0;
  const k = (v: number) => Math.round(v * s);
  const bx = k(11);
  const by = base - k(6) + bob;
  // Legs (four stubs), walking ones staggered.
  if (!swim) {
    const legs: [number, number][] = [[k(5), 0], [k(8), 1], [k(15), 0], [k(18), 1]];
    legs.forEach(([lx, pair]) => {
      const lift = (f === CARPI.walkA && pair === 0) || (f === CARPI.walkB && pair === 1) ? 1 : 0;
      rect(ctx, lx, base - k(4) - lift, Math.max(1, k(2)), k(4) + 1 - lift, pair ? 'brownDk' : 'brown');
      px(ctx, lx, base - lift, 'night');
    });
  }
  // Body.
  ellipse(ctx, bx, by, k(10), k(5.5), (x, y) => (y < by - k(3) ? 'sand' : y > by + k(2.5) ? 'brownDk' : x < bx - k(6) && y > by ? 'brownDk' : 'brown'));
  // Fur specks.
  for (let i = 0; i < 6 * s; i++) px(ctx, bx - k(7) + ((i * 5) % k(14)), by - k(1) + (i % 3), 'brownDk');
  // Head: a rounded block in front, a bit lower when grazing.
  const hx = k(17);
  const hy = by - k(4) + head;
  rect(ctx, hx, hy + 1, k(7), k(6), 'brown');
  rect(ctx, hx + 1, hy, k(5), 1, 'brown');
  rect(ctx, hx + 1, hy, k(4), 1, 'sand');
  rect(ctx, hx, hy + k(5), k(7), 1, 'brownDk');
  // Snout: darker, square.
  rect(ctx, hx + k(5), hy + k(2), k(3), k(4), 'brownDk');
  px(ctx, hx + k(7), hy + k(2), 'night');
  if (f === CARPI.graze) px(ctx, hx + k(6), hy + k(6), 'grassDk');
  // Ear.
  rect(ctx, hx + 1, hy - 1, Math.max(1, k(2)), 1, 'brownDk');
  // Eye: open, or closed in bliss.
  const ex = hx + k(3);
  const ey = hy + k(2);
  if (f === CARPI.happy) {
    px(ctx, ex - 1, ey, 'night');
    px(ctx, ex, ey - 1, 'night');
    px(ctx, ex + 1, ey, 'night');
    px(ctx, ex + 1, ey + 2, 'rose');
  } else px(ctx, ex, ey, 'night');
  if (swim) {
    // Only the head and the top of the back above the water.
    const wl = by - k(1);
    ctx.clearRect(0, wl, W, H - wl);
    rect(ctx, 0, wl, W, 1, 'celeste');
    for (let x = 1; x < W - 1; x += 3) px(ctx, x, wl + 1, 'paper');
    rect(ctx, k(2), wl + 2, W - k(4), 1, 'celeste');
  }
}

/** Benteveo: brown back, yellow belly, the black-and-white masked head. */
function benteveo(ctx: Ctx, f: number): void {
  const y = f === 1 ? 1 : 0;
  rect(ctx, 0, 2 + y, 3, 2, 'brown');
  rect(ctx, 1, 2 + y, 4, 3, 'yellow');
  rect(ctx, 1, 1 + y, 4, 1, 'brown');
  rect(ctx, 4, 0 + y, 3, 3, 'night');
  px(ctx, 5, 1 + y, 'paper');
  px(ctx, 7, 1 + y, 'night');
  px(ctx, 2, 5, 'night');
  px(ctx, 4, 5, 'night');
}

/** Sauce llorón: a dome of hanging strands that sway. */
function sauce(ctx: Ctx, f: number): void {
  const W = 40;
  const H = 46;
  const cx = W / 2;
  rect(ctx, cx - 2, H - 16, 4, 16, 'brown');
  rect(ctx, cx - 2, H - 16, 1, 16, 'sand');
  rect(ctx, cx + 1, H - 16, 1, 16, 'brownDk');
  ellipse(ctx, cx, 13, 15, 11, 'leaf');
  ellipse(ctx, cx - 2, 11, 12, 8, 'grassDk');
  ellipse(ctx, cx - 4, 9, 7, 5, 'grass');
  // Hanging strands: from the crown's rim down to near the ground.
  for (let i = 0; i < W - 2; i++) {
    const x = i + 1;
    const d = (x - cx) / 18;
    if (Math.abs(d) > 1) continue;
    const top = 10 + Math.round(8 * d * d);
    const len = 22 + ((i * 7) % 9) - Math.round(Math.abs(d) * 4);
    const sway = f === 1 ? (i % 2) : 0;
    const c: Shade = i % 3 === 0 ? 'grass' : i % 3 === 1 ? 'grassDk' : 'leaf';
    for (let y = top; y < top + len && y < H - 3; y++) px(ctx, x + (y > top + len / 2 ? sway : 0), y, y > top + len - 3 ? 'grass' : c);
  }
  // Light catching the strands.
  for (let i = 0; i < 12; i++) px(ctx, 6 + ((i * 11) % 26), 14 + ((i * 7) % 16), 'grass');
}

/** Cortadera: a fountain of thin leaves and tall cream plumes. */
function cortadera(ctx: Ctx, f: number): void {
  const W = 24;
  const H = 30;
  const cx = W / 2;
  const sw = f === 1 ? 1 : 0;
  for (let i = -9; i <= 9; i += 1) {
    const tipX = cx + i * 1.1 + (i > 0 ? sw : 0);
    const tipY = H - 12 + Math.abs(i) * 0.6;
    const c: Shade = i % 3 === 0 ? 'grass' : i % 2 ? 'grassDk' : 'leaf';
    for (let t = 0; t <= 1; t += 0.08) px(ctx, cx + (tipX - cx) * t, H - 1 - (H - 1 - tipY) * t + t * t * Math.abs(i) * 0.4, c);
  }
  // Plumes.
  for (const [ox, len] of [[-5, 14], [0, 18], [4, 15], [-2, 12], [6, 11]] as const) {
    const x0 = cx + ox;
    const top = H - 10 - len;
    rect(ctx, x0, top + 6, 1, len, 'sand');
    for (let y = top; y < top + 10; y++) {
      const w = y < top + 2 ? 1 : 2;
      rect(ctx, x0 - (w > 1 ? 1 : 0) + (y < top + 5 ? sw : 0), y, w + 1, 1, y % 3 === 0 ? 'bone' : y % 3 === 1 ? 'paper' : 'cream');
    }
  }
}

export const PAINTED: PaintedDef[] = [
  { key: CARPINCHO_KEY, w: 26, h: 16, frames: CARPI_FRAMES, paint: (ctx, f) => carpincho(ctx, f, 26, 16, 1), ink: 'ink' },
  { key: CARPINCHITO_KEY, w: 17, h: 11, frames: CARPI_FRAMES, paint: (ctx, f) => carpincho(ctx, f, 17, 11, 0.62), ink: 'ink' },
  { key: BENTEVEO_KEY, w: 8, h: 6, frames: 2, paint: benteveo },
  { key: SAUCE_KEY, w: 40, h: 46, frames: 2, paint: sauce },
  { key: CORTADERA_KEY, w: 24, h: 30, frames: 2, paint: cortadera },
];
