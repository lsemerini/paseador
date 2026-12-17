import type Phaser from 'phaser';
import { HD, isHd } from '../art/hdArt';
import type { Matrix } from '../art/pixelMatrix';
import { matrixToCanvas } from '../art/textureFactory';
import * as T from '../art/sprites/tiles';
import { isPorteno } from '../world/atlas';
import { pavingTile } from './regionalPaving';
import { sectionAt } from '../world/countries/sectionAt';
import { areaOfTile } from '../world/layout';
import type { AreaId } from '../config/stages';
import { TILE } from '../world/types';

/**
 * PixelLab Wang ground (tools/pixellab/tileset.py). A Wang set has 16 tiles,
 * one per combination of 'lower'/'upper' terrain at its four corners. They are
 * laid on a dual grid: each tile is centred on a cell corner and its four
 * corners are the four cells that meet there, so terrain borders fall on cell
 * edges and every join is seamless. PNGs are art/png/wang-<set>-<NW><NE><SW><SE>.png
 * with L/U letters; without them (or with ?nopl) the matrix ground stays.
 */
interface WangSet {
  /** Ground chars that are the set's lower and upper terrain. */
  lower: ReadonlySet<string>;
  upper: ReadonlySet<string>;
  tiles: Map<string, CanvasImageSource>;
}

const SETS: Record<string, { lower: string; upper: string }> = {
  // Street ↔ vereda, curb included.
  street: { lower: '#-|zZ', upper: '.B' },
};

// Kept on globalThis: after hot reloads Vite can hold two copies of this module
// (one registered by art/pngArt.ts, another read by the bakers); they must share it.
interface Shared {
  ready: WangSet[];
  VAR: Map<string, CanvasImageSource>;
}
const g = globalThis as { __paseadorWang?: Shared };
const SHARED: Shared = (g.__paseadorWang ??= { ready: [], VAR: new Map() });
const ready = SHARED.ready;
/** Paving variants (art/png/wangv-<name>.png), drawn whole on each cell; the Wang tiles only add the curb. */
const VAR = SHARED.VAR;
const VAR_NAMES = [
  'walk-plain2', 'walk-crack', 'walk-crack2', 'walk-chip', 'walk-stain', 'walk-meter', 'walk-meter2', 'walk-patch',
  'walk-vainilla', 'walk-vainilla2', 'walk-granite', 'walk-granite2',
  'road-plain2', 'road-patch', 'road-patch2', 'road-crack', 'road-crack2', 'road-cobble', 'road-cobble2', 'road-cobble3', 'road-cobble4',
  'water-plata', 'water-lake', 'water-sea', 'water-pacific', 'water-river',
  'path-ladrillo',
  'mark-lineH', 'mark-lineV', 'mark-zebraH', 'mark-zebraV',
  'grass-0', 'grass-1', 'grass-2', 'grass-3', 'flowers-0', 'flowers-1',
  ...['0', '1', '2', '3', '4', '5', '6'].map((n) => `roof-clay-${n}`),
  ...['0', '1', '2', '3'].flatMap((n) => [`roof-clayDk-${n}`, `roof-mem-${n}`, `roof-cem-${n}`]),
  // HD terrain (tools/pixellab/terrain_hd.py), drawn by render/cityBaker.ts paintHdGround and the worldBaker rail/patios.
  'water-muddy', ...['plata', 'muddy', 'river', 'lake', 'sea', 'pacific'].flatMap((k) => [`wfoamN-${k}`, `wfoamS-${k}`]),
  'wwall-N', 'wwall-S', ...['N', 'S', 'E', 'W', 'cNW', 'cNE', 'cSW', 'cSE'].map((s) => `wbank-${s}`),
  'sand', 'sand-wet', 'calcadao', 'brick', 'cliff', 'cliff-top', 'cliff-foot', 'filler',
  ...['luna', 'marte'].flatMap((b) => [`regolith-${b}`, `crater-${b}`, ...['N', 'W', 'S', 'E'].map((s) => `craterrim-${b}-${s}`)]),
  'rail-bed', 'rail-track', 'rail-fenceW', 'rail-fenceE', 'rail-cross', 'rail-barrier',
  'mark-bike', 'mark-cone', 'curb-N', 'curb-S', 'edge-N', 'edge-S',
  'patio-damero', 'patio-rojo', 'patio-calcareo', 'patio-maceta0', 'patio-maceta1', 'patio-maceta2', 'patio-parra',
  'roof-tar0', 'roof-tar1', 'roof-tar2',
  'era-chargepost', 'era-climber', 'era-tetherbase', 'era-tether',
  'cazuela',
];

/** A loaded PixelLab ground texture (art/png/wangv-<name>.png), or undefined (old art). */
export const groundTex = (name: string): CanvasImageSource | undefined => VAR.get(name);

/**
 * HD: draw ground cell (x, y) from a texture that may span several cells (32 HD px each, seamless, anchored at
 * world 0,0), or a transparent overlay of the same kind. False when it is not loaded (the caller paints old art).
 * Drawn at two source px per world px, so the HD bake passes it through untouched (art/hdSmooth.ts).
 */
export function drawGroundCell(ctx: CanvasRenderingContext2D, name: string, x: number, y: number): boolean {
  const t = VAR.get(name) as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (!t || !HD) return false;
  const P = TILE * 2;
  const cw = Math.max(1, Math.round(t.width / P));
  const ch = Math.max(1, Math.round(t.height / P));
  ctx.drawImage(t, (((x % cw) + cw) % cw) * P, (((y % ch) + ch) % ch) * P, P, P, x * TILE, y * TILE, TILE, TILE);
  return true;
}

/** HD: draw a loaded HD ground sprite (terrain_hd.py: barrier, macetas, tar...) with its top-left at world (x, y). */
export function drawGroundSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number): boolean {
  const t = VAR.get(name) as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (!t || !HD) return false;
  ctx.drawImage(t, 0, 0, t.width, t.height, x, y, t.width / 2, t.height / 2);
  return true;
}

const ROOF_FAMILIES: Record<string, number> = { 'roof-clay': 7, 'roof-clayDk': 4, 'roof-mem': 4, 'roof-cem': 4 };
const mix = (a: number, b: number) => (Math.imul(Math.imul(a, 0x27d4eb2d) ^ Math.imul(b, 0x165667b1), 0x9e3779b1) >>> 7) / 0x2000000;

/**
 * A rooftop tile (PixelLab, art/png/wangv-roof-*.png), or undefined (old art). Each building keeps one material:
 * clay tejuelas (some older, darker) or, on flat azoteas, silver aluminised membrane or cement. The tiles vary
 * inside the roof (grime in the grout, patches). (bx, by): the building's origin, (x, y): the cell.
 */
export function roofTile(clay: boolean, bx: number, by: number, x: number, y: number): CanvasImageSource | undefined {
  const r = mix(bx, by);
  const fam = clay ? (r < 0.22 ? 'roof-clayDk' : 'roof-clay') : r < 0.5 ? 'roof-mem' : 'roof-cem';
  const n = ROOF_FAMILIES[fam]!;
  const t = mix(x * 31 + 7, y * 17 + 3);
  // Mostly the plain tile, now and then a weathered one.
  const i = t < 0.5 ? 0 : 1 + Math.floor(((t - 0.5) / 0.5) * (n - 1));
  return VAR.get(`${fam}-${Math.min(n - 1, i)}`);
}

/**
 * Fill a rectangle with a PixelLab ground texture, repeated on the world's tile grid
 * (the pattern is anchored at the canvas origin, which the bakers translate to world 0,0).
 * False when the texture is not loaded: the caller paints its old art.
 */
export function fillGroundTex(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number): boolean {
  const tex = VAR.get(name);
  if (!tex) return false;
  // HD textures (2 px per world px, possibly several cells wide) only on an HD canvas. On a 16px layer (landmarks,
  // art/hdSmooth.ts paintLayer) water is left clear, so the HD water baked on the 'W' cells beneath shows through.
  if (HD && ctx.getTransform().a < 1.5) {
    if (!name.startsWith('water-')) return false;
    ctx.clearRect(x, y, w, h);
    WATER_RECTS?.push({ name, x, y, w, h });
    return true;
  }
  const pat = ctx.createPattern(tex, 'repeat');
  if (!pat) return false;
  const s = HD ? 0.5 : TILE / (tex as { width: number }).width;
  if (s !== 1) pat.setTransform(new DOMMatrix().scale(s));
  const prev = ctx.fillStyle;
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = prev;
  return true;
}

/** Water rects a landmark left clear on its 16px layer (world px), collected by captureWater. */
export interface WaterRect { name: string; x: number; y: number; w: number; h: number }
let WATER_RECTS: WaterRect[] | null = null;

/**
 * HD: run a 16px landmark painter and collect the water it left clear (fillGroundTex above), so the baker can lay the
 * HD water texture under the Scale2x'd layer (worldBaker.bakeSmoothLandmark).
 */
export function captureWater<T>(paint: () => T): { result: T; water: WaterRect[] } {
  const prev = WATER_RECTS;
  const water: WaterRect[] = [];
  WATER_RECTS = water;
  try {
    return { result: paint(), water };
  } finally {
    WATER_RECTS = prev;
  }
}

/** Called once the PNGs are loaded (art/pngArt.ts). */
export function registerWang(textures: Phaser.Textures.TextureManager): void {
  ready.length = 0;
  VAR.clear();
  // HD (art/hdArt.ts): only the 32px set, never a 16px tile among them (a missing variant falls back to the plain one).
  const ok = (key: string) => textures.exists(key) && (!HD || isHd(key));
  for (const n of VAR_NAMES) if (ok(`wangv-${n}`)) VAR.set(n, textures.get(`wangv-${n}`).getSourceImage() as CanvasImageSource);
  for (const [name, s] of Object.entries(SETS)) {
    const tiles = new Map<string, CanvasImageSource>();
    for (const a of 'LU') for (const b of 'LU') for (const c of 'LU') for (const d of 'LU') {
      const key = `wang-${name}-${a}${b}${c}${d}`;
      if (ok(key)) tiles.set(a + b + c + d, textures.get(key).getSourceImage() as CanvasImageSource);
    }
    if (tiles.size === 16) ready.push({ lower: new Set(s.lower), upper: new Set(s.upper), tiles });
  }
}

export const wangActive = (): boolean => ready.length > 0;

/** Only the paint of a marking tile (white/yellow), so it can go over the new asphalt. */
const paintOnly = (m: Matrix): Matrix => m.map((row) => row.replace(/[^wy]/g, '.'));
let marks: Record<string, HTMLCanvasElement> | null = null;
function markings(): Record<string, CanvasImageSource> {
  // HD: worn paint painted at 32px (tools/pixellab/ground_hd.py).
  const hd = { '-': VAR.get('mark-lineH'), '|': VAR.get('mark-lineV'), z: VAR.get('mark-zebraH'), Z: VAR.get('mark-zebraV') };
  if (hd['-'] && hd['|'] && hd.z && hd.Z) return hd as Record<string, CanvasImageSource>;
  marks ??= {
    '-': matrixToCanvas(paintOnly(T.ASPHALT_LINE_H), T.ASPHALT_LEGEND),
    '|': matrixToCanvas(paintOnly(T.ASPHALT_LINE_V), T.ASPHALT_LEGEND),
    z: matrixToCanvas(paintOnly(T.CROSSWALK_H), T.ASPHALT_LEGEND),
    Z: matrixToCanvas(paintOnly(T.CROSSWALK_V), T.ASPHALT_LEGEND),
  };
  return marks;
}

const hash = (x: number, y: number): number => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const pick = (names: string[], r: number): string => names[Math.floor(r * names.length) % names.length]!;

/**
 * Sidewalk paving. In Buenos Aires each frentista lays their own stretch of vereda,
 * so the tile changes every few metres: mostly calcareo baldosas, some ochre
 * "vainillas", grey 64-pane granitic tiles (the city's spec for new veredas, the
 * norm downtown). Regional walks mix locally selected paving with the shared baldosas.
 */
function sidewalkTile(x: number, y: number, area: AreaId | null, plain: CanvasImageSource): CanvasImageSource {
  const patch = hash(Math.floor(x / 3) + 7, Math.floor(y / 3) - 3);
  const granite = area === 'microcentro' || area === 'puertomadero' ? 0.7 : area === 'recoleta' ? 0.45 : 0.14;
  const vainilla = area && isPorteno(area) && granite < 0.2 ? 0.14 : 0;
  const r = hash(x, y);
  const local = area && sectionAt(area, x, y)?.paving;
  if (local && (local === 'mosaic' ? patch < 0.23 : patch < 0.46)) return pavingTile(local, Math.floor(r * 3));
  let name: string | null;
  if (area && isPorteno(area) && patch < granite) name = pick(['walk-granite', 'walk-granite2'], r);
  else if (patch > 1 - vainilla) name = pick(['walk-vainilla', 'walk-vainilla2'], r);
  else
    name =
      r < 0.02 ? 'walk-crack' : r < 0.035 ? 'walk-crack2' : r < 0.06 ? 'walk-chip' : r < 0.08 ? 'walk-stain'
      : r < 0.1 ? 'walk-meter' : r < 0.12 ? 'walk-meter2' : r < 0.14 ? 'walk-patch' : r < 0.6 ? 'walk-plain2' : null;
  return (name && VAR.get(name)) || plain;
}

/** Street paving: asphalt with patches and cracks; granite adoquines in La Boca. */
function streetTile(x: number, y: number, area: AreaId | null, plain: CanvasImageSource): CanvasImageSource {
  const r = hash(x + 911, y - 57);
  const name =
    area === 'laboca' ? pick(['road-cobble', 'road-cobble2', 'road-cobble3', 'road-cobble4'], r)
    : r < 0.004 ? 'road-patch' : r < 0.007 ? 'road-patch2' : r < 0.014 ? 'road-crack' : r < 0.02 ? 'road-crack2' : r < 0.55 ? 'road-plain2' : null;
  return (name && VAR.get(name)) || plain;
}

/**
 * Repaint the region's ground wherever a Wang set covers all four cells around
 * a corner. Run after the matrix ground and curbs, before buildings and props.
 */
export function* bakeWangGround(
  ctx: CanvasRenderingContext2D,
  at: (x: number, y: number) => string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Generator<void> {
  // Plaza paths: Buenos Aires plazas are laced with red polvo de ladrillo (brick dust), not laid brick.
  // Lawns: a grass tile per cell (four takes, flower beds now and then on 'f').
  if (VAR.has('grass-0'))
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const c = at(x, y);
        if (c !== 'g' && c !== 'f') continue;
        const r = hash(x + 911, y - 377);
        const t = c === 'f' ? VAR.get(r < 0.5 ? 'flowers-0' : 'flowers-1') : VAR.get(`grass-${Math.floor(r * 4) % 4}`);
        if (t) ctx.drawImage(t, x * TILE, y * TILE, TILE, TILE);
      }
  const dust = VAR.get('path-ladrillo');
  if (dust)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (at(x, y) === 'p') ctx.drawImage(dust, x * TILE, y * TILE, TILE, TILE);
  for (const set of ready) {
    // Every cell of the set gets its own paving first, also where another terrain
    // (grass, rails) meets it; the corner pass below only adds the curb.
    const plainU = set.tiles.get('UUUU')!;
    const plainL = set.tiles.get('LLLL')!;
    for (let y = y0; y < y1; y++) {
      if ((y - y0) % 8 === 0) yield;
      for (let x = x0; x < x1; x++) {
        const c = at(x, y);
        if (set.upper.has(c)) ctx.drawImage(sidewalkTile(x, y, areaOfTile(x, y), plainU), x * TILE, y * TILE, TILE, TILE);
        else if (set.lower.has(c)) ctx.drawImage(streetTile(x, y, areaOfTile(x, y), plainL), x * TILE, y * TILE, TILE, TILE);
      }
    }
    const side = (c: string) => (set.upper.has(c) ? 'U' : set.lower.has(c) ? 'L' : null);
    const H = TILE / 2;
    const B = 4; // the curb and its shadow reach 4px either side of the border
    for (let vy = y0; vy <= y1; vy++) {
      if ((vy - y0) % 8 === 0) yield;
      for (let vx = x0; vx <= x1; vx++) {
        const q = [side(at(vx - 1, vy - 1)), side(at(vx, vy - 1)), side(at(vx - 1, vy)), side(at(vx, vy))];
        if (q.some((v) => !v) || q.every((v) => v === q[0])) continue;
        const tile = set.tiles.get(q.join(''))!;
        const ox = vx * TILE - H;
        const oy = vy * TILE - H;
        // Draw only the band of each quadrant that touches a quadrant of the other terrain.
        // (s: source pixels per world pixel, 2 for the HD set)
        const s = (tile as { width: number }).width / TILE;
        const blit = (sx: number, sy: number, w: number, h: number) => ctx.drawImage(tile, sx * s, sy * s, w * s, h * s, ox + sx, oy + sy, w, h);
        for (let k = 0; k < 4; k++) {
          const i = k % 2;
          const j = k >> 1;
          const across = q[k] !== q[(1 - i) + j * 2]; // the quadrant beside it
          const below = q[k] !== q[i + (1 - j) * 2]; // the quadrant above/below it
          const diag = q[k] !== q[(1 - i) + (1 - j) * 2];
          const bx = i ? H : H - B; // the band's column next to the centre line
          const by = j ? H : H - B;
          if (across) blit(bx, j * H, B, H);
          if (below) blit(i * H, by, H, B);
          if (diag && !across && !below) blit(bx, by, B, B);
        }
      }
    }
  }
  // Lane lines and zebras are paint: put them back on top.
  const m = markings();
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const k = m[at(x, y)];
      if (k) ctx.drawImage(k, x * TILE, y * TILE, TILE, TILE);
    }
}
