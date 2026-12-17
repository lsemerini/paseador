import { drawText, measureText } from '../art/font';
import { PALETTE } from '../art/palette';
import { TILE, type BuildingDef } from '../world/types';

// The regional painters decide the local shop name. Keep it through the facade
// pass so we can typeset it at the HD pixel size without reading back a canvas.
const labels = new WeakMap<BuildingDef, string>();

export function setShopLabel(b: BuildingDef, text: string): void {
  labels.set(b, text);
}

export function drawHdShopSign(ctx: CanvasRenderingContext2D, b: BuildingDef, bottom: number): void {
  const text = labels.get(b);
  if (!text) return;
  const tw = measureText(text);
  const width = Math.min(b.w * TILE * 2 - 2, tw + 18);
  const trim = b.kind === 'verduleria' ? PALETTE.leaf : b.kind === 'kiosco' ? PALETTE.navy : PALETTE.brickDk;
  ctx.save();
  ctx.translate(b.x * TILE, bottom * TILE - 8);
  ctx.scale(0.5, 0.5);
  ctx.translate(Math.floor((b.w * TILE * 2 - width) / 2), 0);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, width, 15);
  ctx.fillStyle = trim;
  ctx.fillRect(1, 1, width - 2, 12);
  ctx.fillStyle = PALETTE.sand;
  ctx.fillRect(2, 1, width - 4, 1);
  ctx.fillRect(2, 12, width - 4, 1);
  if (width >= tw + 14) {
    ctx.fillRect(3, 6, 2, 2);
    ctx.fillRect(width - 5, 6, 2, 2);
  }
  if (tw > width - 4) {
    ctx.translate(2, 0);
    ctx.scale((width - 4) / tw, 1);
    drawText(ctx, text, 0, 4, PALETTE.paper);
  } else {
    drawText(ctx, text, Math.floor((width - tw) / 2), 4, PALETTE.paper);
  }
  ctx.restore();
}
