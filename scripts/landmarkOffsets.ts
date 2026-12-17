// After Play is available on the HD Vite dev server, run in Chromium DevTools:
// copy((await import('/scripts/landmarkOffsets.ts')).landmarkOffsets())
// Save the output to src/render/landmarkOffsets.json after changing landmark art or placement.
import { HD, isHd } from '../src/art/hdArt';
import { paintLayer } from '../src/art/hdSmooth';
import { landmarkSize, paintLandmark, paintLandmarkBand } from '../src/render/cityBaker';
import { hdLandmark } from '../src/render/hdFacades';
import { paintUpright } from '../src/render/Props';
import { captureWater } from '../src/render/wangGround';
import { WORLD } from '../src/world/map';
import { TILE } from '../src/world/types';

export function landmarkOffsets(): string {
  const textures = window.__paseador?.textures;
  if (!textures || !HD || !window.__paseador?.scene.isActive('world')) throw Error('Load the HD game first');
  const rows = new Map<string, number[]>();
  for (const p of WORLD.props) {
    if (p.kind !== 'landmark' && p.kind !== 'upright') continue;
    const { w, h } = landmarkSize(p.landmark);
    const x = Math.round(p.x * TILE);
    const y = Math.round(p.y * TILE);
    if (p.kind === 'landmark') {
      const hd = hdLandmark(p.landmark!);
      if (hd) {
        const { result: layer, water } = captureWater(() =>
          paintLayer(x - 96, y - 384, w * TILE + 192, h * TILE + 432, (g) => paintLandmark(g, p)));
        // Water needs the full painter to reproduce the underlay.
        if (!water.length && layer && hd.width === layer.c.width * 2 && hd.height === layer.c.height * 2)
          rows.set(`${p.landmark}@${p.x},${p.y}/${p.split ?? ''}`, [layer.x - x, layer.y - y, hd.width, hd.height]);
      }
      if (p.split === undefined) continue;
    }
    const key = p.kind === 'landmark' ? `split-${p.landmark}-${p.x}-${p.y}`
      : p.band ? `upright-${p.landmark}-${p.x}-${p.y}-${p.band.join('-')}` : `upright-${p.landmark}`;
    if (!isHd(key) || !textures.exists(key)) continue;
    const src = textures.get(key).getSourceImage() as HTMLImageElement;
    const t = paintUpright(w, h, (g, X, Y) => {
      g.translate(X - x, Y - y);
      paintLandmarkBand(g, p, p.band?.[0], p.split ?? p.band?.[1]);
    });
    if (src.width === t.canvas.width * 2 && src.height === t.canvas.height * 2)
      rows.set(key, [t.x, t.y, src.width, src.height]);
  }
  return '{\n' + [...rows.keys()].sort().map(k => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(rows.get(k))).join(',\n') + '\n}\n';
}
