/**
 * Scale2x (EPX): doubles a pixel-art canvas, rounding the corners of diagonals instead of making 2x2 blocks,
 * so 16px procedural art (sign lettering, fileteado) can sit among the 32px HD art without looking chunky.
 */
export function scale2x(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const a = new Uint32Array(src.getContext('2d')!.getImageData(0, 0, w, h).data.buffer);
  const out = document.createElement('canvas');
  out.width = w * 2;
  out.height = h * 2;
  const octx = out.getContext('2d')!;
  const img = octx.createImageData(w * 2, h * 2);
  const o = new Uint32Array(img.data.buffer);
  const w2 = w * 2;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    const up = (y > 0 ? y - 1 : 0) * w;
    const dn = (y < h - 1 ? y + 1 : y) * w;
    for (let x = 0; x < w; x++) {
      const p = a[row + x]!;
      const A = a[up + x]!;
      const B = a[row + (x < w - 1 ? x + 1 : x)]!;
      const C = a[row + (x > 0 ? x - 1 : 0)]!;
      const D = a[dn + x]!;
      const i = y * 2 * w2 + x * 2;
      if (A === D || B === C) {
        // No edge to round here (the common case: flat colour, straight lines).
        o[i] = o[i + 1] = o[i + w2] = o[i + w2 + 1] = p;
        continue;
      }
      o[i] = C === A ? A : p;
      o[i + 1] = A === B ? B : p;
      o[i + w2] = D === C ? C : p;
      o[i + w2 + 1] = B === D ? D : p;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

/**
 * Paint a region with 16px drawing code and lay it down Scale2x'd (HD bake canvases are scaled 2x, so the
 * doubled canvas lands 1:1 on their pixels). x, y, w, h: world px.
 */
export function paintSmooth(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): void {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.translate(-x, -y);
  paint(g);
  ctx.drawImage(scale2x(c), x, y, w, h);
}
