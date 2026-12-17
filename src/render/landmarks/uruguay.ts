import { TILE } from '../../world/types';
import { UY, puntaShore } from '../../world/countries/uruguay';
import { registerLandmark } from './registry';
import { alpha, ellipse, hash, line, person, px, rect, type Ctx, type Paint } from './conoSurPaint';

/**
 * Uruguay's landmarks: Colonia del Sacramento's lighthouse on the ruins of the
 * Convento de San Francisco, its cobbles and Calle de los Suspiros, the old
 * sea wall; Punta del Este's La Mano (Los Dedos) on Playa Brava, the blue
 * Atlantic meeting the brown river, the yacht port.
 */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Irregular river stones with dark joints (Colonia's empedrado). */
function empedrado(ctx: Ctx, X: number, Y: number, W: number, H: number, gutter: 'h' | 'v' | null): void {
  rect(ctx, X, Y, W, H, 'tileLn');
  const stones: Paint[] = ['tileDk', 'stone', 'fog', 'tileDk', 'tile', 'creamDk'];
  for (let y = Y; y < Y + H; y += 4) {
    let x = X - Math.floor(hash(y, 7) * 4);
    while (x < X + W) {
      const w = 3 + Math.floor(hash(x, y) * 3);
      const c = stones[Math.floor(hash(x * 3, y + 1) * stones.length)]!;
      const x0 = Math.max(X, x);
      const x1 = Math.min(X + W, x + w);
      rect(ctx, x0, y, x1 - x0, Math.min(3, Y + H - y), c);
      if (x0 < x1 && hash(x, y + 3) < 0.4) px(ctx, x0, y, 'bone');
      x += w + 1;
    }
  }
  // A stone channel down the middle (Calle de los Suspiros); the streets get worn wheel tracks.
  if (gutter === 'v') rect(ctx, X + Math.floor(W / 2) - 2, Y, 4, H, 'stone'), rect(ctx, X + Math.floor(W / 2) - 1, Y, 2, H, 'slate');
  if (gutter === 'h') alpha(ctx, 0.25, () => { rect(ctx, X, Y + 12, W, 4, 'bone'); rect(ctx, X, Y + H - 16, W, 4, 'bone'); });
}

registerLandmark('coloniaCalleH', { ...UY.calleH, paint: (ctx, X, Y) => empedrado(ctx, X, Y, UY.calleH.w * TILE, UY.calleH.h * TILE, 'h') });
registerLandmark('coloniaCalleV', { ...UY.calleV, paint: (ctx, X, Y) => empedrado(ctx, X, Y, UY.calleV.w * TILE, UY.calleV.h * TILE, null) });

/** Calle de los Suspiros: a cobbled lane with a gutter down the middle, pots of geraniums. */
registerLandmark('coloniaSuspiros', {
  ...UY.suspiros,
  paint: (ctx, X, Y) => {
    const W = UY.suspiros.w * TILE;
    const H = UY.suspiros.h * TILE;
    empedrado(ctx, X, Y, W, H, 'v');
    for (let y = Y + 52; y < Y + H - 8; y += 22) {
      for (const x of [X + 2, X + W - 8]) {
        rect(ctx, x, y + 4, 6, 4, 'terra');
        rect(ctx, x + 1, y + 1, 4, 3, 'grassDk');
        px(ctx, x + 1, y + 1, 'red');
        px(ctx, x + 4, y + 2, 'red');
      }
    }
  },
});

/** The Portón de Campo: the stone gate in the old wall, its wooden drawbridge over the moat. */
registerLandmark('portonCampo', {
  ...UY.porton,
  paint: (ctx, X, Y) => {
    const W = UY.porton.w * TILE;
    const H = UY.porton.h * TILE;
    // Moat along the front, grass on its banks.
    rect(ctx, X, Y, W, H, 'grass');
    rect(ctx, X, Y + H - 14, W, 10, 'lakeDk');
    for (let x = X + 3; x < X + W; x += 9) rect(ctx, x, Y + H - 10, 4, 1, 'lake');
    rect(ctx, X, Y + H - 4, W, 4, 'grassDk');
    // The wall: big ochre stones, crenellated.
    const wy = Y + 6;
    const wh = H - 22;
    rect(ctx, X, wy, W, wh, 'tileLn');
    for (let y = wy; y < wy + wh; y += 5)
      for (let x = X + ((y / 5) % 2 ? 0 : 5); x < X + W; x += 10) rect(ctx, x, y, 9, 4, hash(x, y) < 0.5 ? 'tile' : 'tileDk');
    for (let x = X; x < X + W; x += 10) rect(ctx, x, wy - 5, 6, 5, 'tileDk');
    // The gate: an arch with a dark passage.
    const gx = X + Math.round(W / 2) - 12;
    rect(ctx, gx - 4, wy - 10, 32, wh + 10, 'tile');
    rect(ctx, gx - 4, wy - 10, 32, 2, 'bone');
    rect(ctx, gx, wy + 8, 24, wh - 8, 'night');
    ellipse(ctx, gx + 12, wy + 8, 12, 7, 'night');
    // Drawbridge planks down over the moat, chains up to the gate.
    rect(ctx, gx + 2, Y + H - 16, 20, 14, 'brown');
    for (let y = Y + H - 15; y < Y + H - 2; y += 3) rect(ctx, gx + 2, y, 20, 1, 'brownDk');
    line(ctx, gx + 2, wy + 10, gx + 2, Y + H - 16, 'night');
    line(ctx, gx + 21, wy + 10, gx + 21, Y + H - 16, 'night');
  },
});

/** The old wall over the river, rough stones, people sitting on it with the mate. */
registerLandmark('coloniaMuralla', {
  ...UY.muralla,
  paint: (ctx, X, Y) => {
    const W = UY.muralla.w * TILE;
    const wy = Y + 6;
    rect(ctx, X, wy, W, 12, 'stone');
    for (let y = wy; y < wy + 12; y += 3)
      for (let x = X + ((y / 3) % 2 ? 0 : 4); x < X + W; x += 8) {
        rect(ctx, x, y, 7, 2, hash(x, y) < 0.5 ? 'fog' : 'tileLn');
        px(ctx, x + 7, y, 'slate');
      }
    rect(ctx, X, wy, W, 2, 'bone');
    rect(ctx, X, wy + 12, W, 2, 'tileDk');
    for (let x = X + 26; x < X + W - 10; x += 60 + Math.floor(hash(x, 1) * 50)) {
      person(ctx, x, wy, x);
      rect(ctx, x + 5, wy - 7, 2, 6, 'stone');
      rect(ctx, x - 3, wy - 5, 2, 2, 'brown');
    }
  },
});

/** The Faro: a white tower with its lantern, rising from the roofless stone walls of the convent. */
registerLandmark('faroColonia', {
  ...UY.faro,
  paint: (ctx, X, Y) => {
    const W = UY.faro.w * TILE;
    const H = UY.faro.h * TILE;
    // Lawn inside the ruins.
    rect(ctx, X, Y, W, H, 'grass');
    for (let k = 0; k < 120; k++) px(ctx, X + Math.floor(hash(k, 1) * W), Y + Math.floor(hash(k, 2) * H), hash(k, 3) < 0.5 ? 'grassDk' : 'leaf');
    // The ruins: back wall, side walls, broken front wall with arches.
    const wall = (x: number, y: number, w: number, h: number) => {
      rect(ctx, x, y, w, h, 'tileLn');
      for (let yy = y; yy < y + h; yy += 3)
        for (let xx = x + ((yy / 3) % 2 ? 0 : 3); xx < x + w; xx += 6) {
          rect(ctx, xx, yy, 5, 2, hash(xx, yy) < 0.4 ? 'tile' : hash(xx, yy) < 0.7 ? 'stone' : 'tileDk');
        }
      rect(ctx, x, y, w, 1, 'tile');
    };
    const tx = X + Math.round(W * 0.58);
    // Back wall (with two window holes) behind the tower.
    wall(X + 8, Y + 18, W - 16, 38);
    for (const ax of [X + 22, X + 52, X + W - 44]) {
      rect(ctx, ax, Y + 28, 12, 20, 'celeste');
      ellipse(ctx, ax + 6, Y + 28, 6, 4, 'celeste');
      rect(ctx, ax, Y + 44, 12, 4, 'grass');
    }
    // Broken tops.
    for (let x = X + 8; x < X + W - 8; x += 4) rect(ctx, x, Y + 18 - Math.floor(hash(x, 9) * 8), 4, 8, hash(x, 4) < 0.5 ? 'tileLn' : 'tile');
    // Side walls in perspective.
    wall(X + 4, Y + 30, 10, H - 40);
    wall(X + W - 14, Y + 30, 10, H - 40);
    // Tower: a slightly tapering white shaft.
    const base = Y + H - 26;
    const top = Y - 6;
    for (let y = top; y < base; y++) {
      const t = (y - top) / (base - top);
      const w = Math.round(30 + 12 * t);
      const x0 = tx - Math.floor(w / 2);
      rect(ctx, x0, y, w, 1, 'paper');
      rect(ctx, x0 + Math.round(w * 0.62), y, w - Math.round(w * 0.62), 1, 'bone');
      px(ctx, x0 + w - 1, y, 'fog');
    }
    // Windows up the shaft and the door.
    for (let y = top + 18; y < base - 30; y += 26) rect(ctx, tx - 3, y, 5, 8, 'navy'), rect(ctx, tx - 3, y, 5, 1, 'fog');
    // A band under the gallery.
    rect(ctx, tx - 17, top + 3, 34, 3, 'fog');
    rect(ctx, tx - 5, base - 16, 10, 16, 'brownDk');
    ellipse(ctx, tx, base - 16, 5, 3, 'brownDk');
    rect(ctx, tx - 4, base - 15, 3, 14, 'brown');
    // Gallery with railing.
    rect(ctx, tx - 22, top - 2, 44, 4, 'slate');
    rect(ctx, tx - 22, top + 2, 44, 1, 'night');
    for (let x = tx - 22; x <= tx + 21; x += 3) rect(ctx, x, top - 9, 1, 7, 'night');
    rect(ctx, tx - 22, top - 10, 44, 1, 'night');
    // Lantern: glass with the light, dark cap, vane.
    rect(ctx, tx - 12, top - 26, 24, 24, 'night');
    rect(ctx, tx - 11, top - 24, 22, 20, 'yellow');
    rect(ctx, tx - 11, top - 24, 7, 20, 'paper');
    for (let x = tx - 11; x < tx + 11; x += 5) rect(ctx, x, top - 24, 1, 20, 'night');
    for (let i = 0; i < 11; i++) rect(ctx, tx - 14 + i, top - 28 - i, 28 - i * 2, 1, i < 3 ? 'red' : 'brickDk');
    rect(ctx, tx, top - 46, 1, 8, 'night');
    rect(ctx, tx - 3, top - 44, 6, 1, 'night');
    // The beam, faint.
    alpha(ctx, 0.18, () => {
      for (let i = 0; i < 70; i++) rect(ctx, tx + 10 + i, top - 14 - Math.floor(i * 0.25), 1, 6 + Math.floor(i * 0.3), 'yellow');
    });
    // Front wall stub and gravel path to the door.
    wall(X + 4, Y + H - 14, 46, 12);
    wall(X + W - 64, Y + H - 14, 60, 12);
    rect(ctx, tx - 8, base, 16, Y + H - base, 'tile');
    // Visitors.
    person(ctx, X + 60, Y + H - 16, 3);
    person(ctx, X + 70, Y + H - 18, 8);
  },
});

/** La Mano (Los Dedos): five giant fingers coming out of the sand of Playa Brava. */
registerLandmark('laMano', {
  ...UY.mano,
  paint: (ctx, X, Y) => {
    const W = UY.mano.w * TILE;
    const H = UY.mano.h * TILE;
    // Sand under the footprint (it's solid ground: you walk around the hand).
    rect(ctx, X, Y, W, H, 'cream');
    for (let k = 0; k < 200; k++) px(ctx, X + Math.floor(hash(k, 5) * W), Y + Math.floor(hash(k, 6) * H), hash(k, 7) < 0.5 ? 'creamDk' : 'tile');
    // [x offset, width, height above the sand line, lean]
    const fingers: [number, number, number, number][] = [
      [18, 20, 54, -3], // thumb, leaning out
      [62, 22, 96, 0],
      [100, 22, 104, 1],
      [138, 21, 92, 1],
      [176, 18, 70, 3],
    ];
    const sandY = Y + H - 12;
    for (const [ox, fw, fh, lean] of fingers) {
      const cx = X + ox + fw / 2;
      const top = sandY - fh;
      for (let y = top; y < sandY + 4; y++) {
        const t = (y - top) / fh;
        const shift = Math.round(lean * (1 - t) * 3);
        // Rounded tip.
        const tip = y - top < fw / 2 ? Math.sqrt(1 - Math.pow((fw / 2 - (y - top)) / (fw / 2), 2)) : 1;
        const w = Math.max(2, Math.round(fw * tip));
        const x0 = Math.round(cx - w / 2 + shift);
        rect(ctx, x0, y, w, 1, 'bone');
        rect(ctx, x0, y, Math.max(1, Math.round(w * 0.3)), 1, 'paper');
        rect(ctx, x0 + Math.round(w * 0.68), y, w - Math.round(w * 0.68), 1, 'fog');
        px(ctx, x0 + w - 1, y, 'stone');
        px(ctx, x0, y, 'fog');
      }
      // Nail on the tip, knuckle creases.
      const nx = Math.round(cx - fw * 0.28 + lean * 3);
      rect(ctx, nx, top + 4, Math.round(fw * 0.56), 9, 'fog');
      rect(ctx, nx + 1, top + 5, Math.round(fw * 0.56) - 2, 7, 'paper');
      for (const k of [0.38, 0.66]) {
        const ky = Math.round(top + fh * k);
        const sh = Math.round(lean * (1 - k) * 3);
        rect(ctx, Math.round(cx - fw / 2 + 4 + sh), ky, fw - 8, 1, 'stone');
        rect(ctx, Math.round(cx - fw / 2 + 6 + sh), ky + 2, fw - 12, 1, 'fog');
      }
      // Sand piled at the base and the shadow to the right.
      alpha(ctx, 0.25, () => ellipse(ctx, cx + fw * 0.7, sandY + 4, fw * 0.8, 3, 'ink'));
      ellipse(ctx, cx, sandY + 3, fw * 0.75, 3, 'cream');
      rect(ctx, Math.round(cx - fw * 0.6), sandY + 2, Math.round(fw * 1.2), 1, 'creamDk');
    }
    // Tourists taking the photo.
    person(ctx, X + 4, Y + H - 2, 11, 'red');
    person(ctx, X + W - 8, Y + H - 1, 12, 'celeste');
    rect(ctx, X + W - 12, Y + H - 9, 3, 2, 'night');
  },
});

/** The water off Punta del Este: the brown river turning into the blue Atlantic, eastwards. */
registerLandmark('puntaMar', {
  ...UY.mar,
  paint: (ctx, X, Y) => {
    const off = Math.round(Y / TILE) - 32; // the section's top row, in map tiles
    const bottom = (off + 32 + UY.mar.h) * TILE;
    for (let x = X; x < X + UY.mar.w * TILE; x++) {
      const i = Math.floor((x - X) / TILE);
      const top = (puntaShore(i) + off) * TILE;
      // East of Montevideo the beach widens in a smooth curve, not in steps.
      const surf = i < 12 ? Math.round((off + 34) * TILE + ((x - X) / (3 * TILE)) * TILE) : top;
      // 0 brown .. 1 blue, dithered across ~18 tiles.
      const t = Math.min(1, Math.max(0, (x - X - 3 * TILE) / (18 * TILE)));
      for (let y = i < 12 ? top - TILE : top; y < bottom; y++) {
        if (y < surf) {
          px(ctx, x, y, hash(x, y) < 0.08 ? 'creamDk' : y > surf - 4 ? 'tileDk' : 'cream');
          continue;
        }
        const d = y - surf;
        const blue = BAYER[((y >> 1) & 3) * 4 + ((x >> 1) & 3)]! / 16 < t;
        const deep = d >= 64 || (d >= 28 && (x + y) % 3 === 0);
        px(ctx, x, y, blue ? (deep ? 'seaDk' : 'sea') : deep ? 'brownDk' : 'brown');
      }
      // Surf: a scalloped foam line and a fainter second wave.
      const h = 2 + Math.round(1.5 * Math.sin(x / 5) + Math.sin(x / 13));
      rect(ctx, x, surf, 1, Math.max(1, h), 'paper');
      px(ctx, x, surf + 7 + Math.round(1.5 * Math.sin(x / 7 + 2)), (x >> 2) % 2 ? (t > 0.5 ? 'lakeLt' : 'sand') : 'paper');
    }
    // Ripples.
    for (let k = 0; k < 160; k++) {
      const x = X + Math.floor(hash(k, 41) * UY.mar.w * TILE);
      const i = Math.floor((x - X) / TILE);
      const y = (puntaShore(i) + off + 1) * TILE + Math.floor(hash(k, 42) * (bottom - (puntaShore(i) + off + 1) * TILE));
      rect(ctx, x, y, 3 + Math.floor(hash(k, 43) * 4), 1, x - X > 12 * TILE ? 'lakeLt' : 'sand');
    }
  },
});

/** The yacht port: stone quay edge, bollards, wooden jetties. */
registerLandmark('puntaPuerto', {
  ...UY.puerto,
  paint: (ctx, X, Y) => {
    const W = UY.puerto.w * TILE;
    const H = UY.puerto.h * TILE;
    rect(ctx, X, Y - 3, W, 3, 'fog');
    rect(ctx, X, Y, W, 3, 'stone');
    rect(ctx, X, Y + 3, W, 1, 'slate');
    for (let x = X + 6; x < X + W; x += 24) {
      rect(ctx, x, Y - 8, 4, 6, 'night');
      rect(ctx, x - 1, Y - 9, 6, 2, 'slate');
    }
    for (const jx of [X + 2 * TILE, X + 9 * TILE, X + 16 * TILE]) {
      rect(ctx, jx, Y + 3, 12, H - 12, 'brown');
      for (let y = Y + 5; y < Y + H - 10; y += 3) rect(ctx, jx, y, 12, 1, 'brownDk');
      for (let y = Y + 10; y < Y + H - 10; y += 20) rect(ctx, jx - 2, y, 2, 6, 'brownDk'), rect(ctx, jx + 12, y, 2, 6, 'brownDk');
    }
  },
});
