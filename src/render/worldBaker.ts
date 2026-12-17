import { launchPlazas } from './launchPlazas';
import { drawHdShopSign } from './hdShopSign';
import { drawText, measureText } from '../art/font';
import { PALETTE, type PaletteName } from '../art/palette';
import type { Legend, Matrix } from '../art/pixelMatrix';
import { matrixToCanvas } from '../art/textureFactory';
import * as E from '../art/sprites/eras';
import * as P from '../art/sprites/props';
import * as T from '../art/sprites/tiles';
import { STAGE } from '../config/stages';
import { blockKeyOf, eraRoll, grownBlock, TORRE } from '../world/eras';
import {
  RESIDENTIAL,
  TILE,
  type AreaDef,
  type BlockDef,
  type BuildingDef,
  type BuildingKind,
  type LocationDef,
  type PropDef,
  type TileRect,
} from '../world/types';
import { landmarkSize, paintCityBuilding, paintCityGround, paintLandmark } from './cityBaker';
import { bakeWangGround, roofTile, wangActive } from './wangGround';
import { HD } from '../art/hdArt';
import { paintSmooth } from '../art/scale2x';
import { drawSmoothPart, paintLayer, smoothDraws } from '../art/hdSmooth';
import { drawHdFacade, hdFacade, hdLandmark, landmarkOffset, hdLettered, hdPool, NAMED_STYLES } from './hdFacades';
import { hdStyledRoof } from './hdRoofs';
import { ATLAS, zoneOf } from '../world/atlas';
import { areaOfTile, zoneRect } from '../world/layout';
import { AUDIT, labelArt, leftoverQuiet, noteLeftover, setLeftoverAreas } from '../art/hdLeftovers';
import { waterKind } from './cityBaker';
import { captureWater, drawGroundCell, drawGroundSprite, fillGroundTex, groundTex, type WaterRect } from './wangGround';

// Dev audit of the 16px art left in HD (art/hdLeftovers.ts): areas by tile.
setLeftoverAreas(areaOfTile);

/**
 * Paints the static neighbourhood (ground, curbs, facades, rooftops, signs)
 * into canvases. The map is far bigger than a texture can be, so it is baked
 * by region (bakeRegion: a chunk of at most 256 x 256 tiles; render/
 * GroundChunks.ts decides which, lazily). Everything is a function of the
 * absolute tile position, so neighbouring chunks meet without a seam.
 * It runs at boot and again whenever the business reaches a
 * new stage: the city evolves with it (see world/eras.ts). Up to "agencia"
 * it is the barrio as it always was; later eras add rooftop gadgets, new
 * signs and, from "franquicia" on, taller buildings. Veredas stay clear so
 * the walker, the dogs and the door markers keep reading well.
 */

const STREET = new Set(['#', '-', '|', 'z', 'Z']);
const GREEN = new Set(['g', 'f', 'p']);

interface ShopStyle {
  sign: string;
  awning: [PaletteName, PaletteName];
  goods: [PaletteName, PaletteName];
  ink: PaletteName;
  /** Sign board fill (default paper). */
  board?: PaletteName;
}

const SHOPS: Partial<Record<BuildingKind, ShopStyle>> = {
  kiosco: { sign: 'KIOSCO', awning: ['red', 'paper'], goods: ['yellow', 'red'], ink: 'red' },
  panaderia: { sign: 'PANADERÍA', awning: ['orange', 'paper'], goods: ['sand', 'brown'], ink: 'brown' },
  carniceria: { sign: 'CARNICERÍA', awning: ['red', 'paper'], goods: ['rose', 'red'], ink: 'red' },
  verduleria: { sign: 'VERDULERÍA', awning: ['grassDk', 'paper'], goods: ['grass', 'orange'], ink: 'leaf' },
  cafe: { sign: 'CAFÉ', awning: ['brownDk', 'cream'], goods: ['brown', 'cream'], ink: 'brownDk' },
  veterinaria: { sign: 'VETERINARIA', awning: ['celeste', 'paper'], goods: ['celeste', 'red'], ink: 'blue' },
};

/** Robots era: the repair shop takes over some storefronts. */
const ROBOT_SHOP: ShopStyle = { sign: 'ROBOTS', awning: ['slate', 'celeste'], goods: ['stone', 'celeste'], ink: 'blue' };
/** Franquicia era: the brand is everywhere. */
const BRAND_SIGN = 'PASEADOR®';
const BRAND_SHOP: ShopStyle = { sign: BRAND_SIGN, awning: ['navy', 'yellow'], goods: ['yellow', 'orange'], ink: 'navy', board: 'yellow' };
/** Shops the sim points at (the butcher, the vet) keep their look. */
const LANDMARK_SHOPS: ReadonlySet<BuildingKind> = new Set(['carniceria', 'veterinaria']);

type Img = (key: string, m: Matrix, legend: Legend) => HTMLCanvasElement;
interface Kit {
  loc: LocationDef;
  img: Img;
  /** A cached canvas painted by hand (text, procedural art). */
  once: (key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => HTMLCanvasElement;
}

/** Sprites and hand-painted bits shared by every bake (their keys are stable). */
const cache = new Map<string, HTMLCanvasElement>();

/** The whole location in one canvas: only for small ones (a city alone in the gallery). */
export function bakeWorld(loc: LocationDef, stage = 0): HTMLCanvasElement {
  return bakeRegion(loc, stage, { x: 0, y: 0, w: loc.ground[0]!.length, h: loc.ground.length });
}

/** Room around a region for things that stick out of their tile (tall towers, landmarks, tree tops). */
const MARGIN = { block: 14, landmark: 80 };

const overlaps = (a: TileRect, b: TileRect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const grow = (r: TileRect, m: number): TileRect => ({ x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m });

/**
 * Bake tile rect `region` of the map (`stage`: the city evolves with the
 * business, see world/eras.ts). The canvas is region.w x region.h tiles; keep
 * it ≤ 256 tiles a side (4096 px, the texture limit).
 */
export function bakeRegion(loc: LocationDef, stage: number, region: TileRect): HTMLCanvasElement {
  const steps = bakeRegionSteps(loc, stage, region);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** Same drawing order as a synchronous bake. Only the finished canvas is published. */
export function* bakeRegionSteps(loc: LocationDef, stage: number, region: TileRect): Generator<void, HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  // HD (art/hdArt.ts): the chunk holds twice the pixels; old art scales up crisp, HD art lands 1:1.
  const res = HD ? 2 : 1;
  canvas.width = region.w * TILE * res;
  canvas.height = region.h * TILE * res;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.scale(res, res);
  // HD: every 16px canvas or PNG drawn below lands Scale2x'd on the HD pixel grid (art/hdSmooth.ts).
  if (HD) smoothDraws(ctx);
  ctx.translate(-region.x * TILE, -region.y * TILE);
  const x0 = Math.max(0, region.x);
  const y0 = Math.max(0, region.y);
  const x1 = Math.min(loc.ground[0]!.length, region.x + region.w);
  const y1 = Math.min(loc.ground.length, region.y + region.h);
  const near = grow(region, 2);
  const nearProp = (p: { x: number; y: number }) => p.x >= near.x && p.x < near.x + near.w && p.y >= near.y && p.y < near.y + near.h;
  const img: Img = (key, m, legend) => {
    let c = cache.get(key);
    if (!c) {
      c = labelArt(matrixToCanvas(m, legend), key);
      cache.set(key, c);
    }
    return c;
  };
  const once: Kit['once'] = (key, w, h, paint) => {
    let c = cache.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      paint(c.getContext('2d')!);
      labelArt(c, key.replace(/-\d+(?=-|$)/g, '-N'));
      cache.set(key, c);
    }
    return c;
  };
  const kit: Kit = { img, once, loc };
  const at = (x: number, y: number): string => loc.ground[y]?.[x] ?? '#';

  // 1. Ground tiles.
  const groundTile: Record<string, () => HTMLCanvasElement> = {
    '#': () => img('asphalt', T.ASPHALT, T.ASPHALT_LEGEND),
    '-': () => img('lineH', T.ASPHALT_LINE_H, T.ASPHALT_LEGEND),
    '|': () => img('lineV', T.ASPHALT_LINE_V, T.ASPHALT_LEGEND),
    z: () => img('zebraH', T.CROSSWALK_H, T.ASPHALT_LEGEND),
    Z: () => img('zebraV', T.CROSSWALK_V, T.ASPHALT_LEGEND),
    '.': () => img('sidewalk', T.SIDEWALK, T.SIDEWALK_LEGEND),
    g: () => img('grass', T.GRASS, T.GRASS_LEGEND),
    f: () => img('flowers', T.GRASS_FLOWERS, T.GRASS_LEGEND),
    p: () => img('path', T.BRICK_PATH, T.BRICK_PATH_LEGEND),
    B: () => img('sidewalk', T.SIDEWALK, T.SIDEWALK_LEGEND),
  };
  const baldosas = Object.entries(T.BALDOSAS);
  const baldosaTotal = baldosas.reduce((a, [, b]) => a + b.weight, 0);
  // HD: the cities' painted ground (sand, calçadão, cliffs...) goes on a 16px layer, Scale2x'd as one (art/hdSmooth.ts).
  const ground: { l?: ReturnType<typeof groundLayer> } = {};
  const gctx = (): CanvasRenderingContext2D => (HD ? (ground.l ??= groundLayer(ctx, region)).g : ctx);
  // Dev audit: the ground is noted cell by cell below (auditGround), not draw by draw (the Wang pass covers most).
  for (let y = y0; y < y1; y++) {
    // Never suspend with the shared art audit muted.
    if (AUDIT) leftoverQuiet(true);
    for (let x = x0; x < x1; x++) {
      const c = at(x, y);
      if (c === '.') {
        // Each 8x8 baldosa picks its own variant, so the vereda never looks stamped.
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) {
            let roll = hash(x * 2 + i, y * 2 + j) * baldosaTotal;
            const [key, b] = baldosas.find(([, v]) => (roll -= v.weight) < 0) ?? baldosas[0]!;
            ctx.drawImage(img(`baldosa-${key}`, b.m, T.SIDEWALK_LEGEND), x * TILE + i * 8, y * TILE + j * 8);
          }
        continue;
      }
      if (c === 'R') {
        bakeRail(ctx, x, y, at(x - 1, y) !== 'R', at(x + 1, y) !== 'R');
        continue;
      }
      if (c === 'r') {
        bakeCrossing(ctx, x, y, img);
        continue;
      }
      if (!groundTile[c] && paintCityGround(gctx(), c, x, y, at, loc.waters)) {
        // Non-HD paints straight onto ctx: no layer to track.
        const u = ground.l?.used;
        if (u) {
          u.x0 = Math.min(u.x0, x);
          u.y0 = Math.min(u.y0, y);
          u.x1 = Math.max(u.x1, x + 1);
          u.y1 = Math.max(u.y1, y + 1);
        }
        continue;
      }
      const tile = groundTile[c] ?? groundTile['#']!;
      ctx.drawImage(tile(), x * TILE, y * TILE);
      if (c === '#') {
        const h = hash(x + 101, y + 37);
        const detail =
          h < 0.008 ? img('manhole', T.MANHOLE, T.STREET_DETAIL_LEGEND)
          : h < 0.011 ? img('pothole', T.POTHOLE, T.STREET_DETAIL_LEGEND)
          : h < 0.025 ? img('apatch', T.ASPHALT_PATCH, T.STREET_DETAIL_LEGEND)
          : null;
        if (detail) {
          const ox = Math.floor(hash(x, y + 7) * (TILE - detail.width));
          const oy = Math.floor(hash(x + 3, y) * (TILE - detail.height));
          ctx.drawImage(detail, x * TILE + ox, y * TILE + oy);
        }
      }
    }
    if (AUDIT) leftoverQuiet(false);
    yield;
  }

  const gl = ground.l;
  if (gl && gl.used.x1 > gl.used.x0) {
    // The ring of cells around the region too, so Scale2x sees the same neighbours either side of a chunk seam.
    for (let y = y0 - 1; y <= y1; y++)
      for (let x = x0 - 1; x <= x1; x++) {
        if (y >= y0 && y < y1 && x >= x0 && x < x1) continue;
        const c = at(x, y);
        if (!groundTile[c] && c !== '.' && c !== 'R' && c !== 'r') paintCityGround(gl.g, c, x, y, at, loc.waters);
      }
    // Only the painted cells' box is doubled (a tile of margin: art spills a little).
    const u = { x0: Math.max(region.x, gl.used.x0 - 1), y0: Math.max(region.y, gl.used.y0 - 1), x1: Math.min(region.x + region.w, gl.used.x1 + 1), y1: Math.min(region.y + region.h, gl.used.y1 + 1) };
    // drawSmoothPart samples a border, so adjacent strips meet without a seam.
    for (let y = u.y0; y < u.y1; y += 8) {
      drawSmoothPart(ctx, gl.c, (region.x - 1) * TILE, (region.y - 1) * TILE, u.x0 * TILE, y * TILE, (u.x1 - u.x0) * TILE, Math.min(8, u.y1 - y) * TILE);
      yield;
    }
  }

  yield;

  // 2. Curbs where the vereda meets the street, and a low edge around the plaza.
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const c = at(x, y);
      if (c === '.') {
        const px = x * TILE;
        const py = y * TILE;
        if (STREET.has(at(x, y + 1))) {
          rect(ctx, px, py + 14, TILE, 1, 'fog');
          rect(ctx, px, py + 15, TILE, 1, 'stone');
          rect(ctx, px, py + 16, TILE, 1, 'slate');
        }
        if (STREET.has(at(x, y - 1))) {
          rect(ctx, px, py, TILE, 1, 'fog');
          rect(ctx, px, py - 1, TILE, 1, 'slate');
        }
        if (STREET.has(at(x + 1, y))) {
          rect(ctx, px + 15, py, 1, TILE, 'fog');
          rect(ctx, px + 16, py, 1, TILE, 'slate');
        }
        if (STREET.has(at(x - 1, y))) {
          rect(ctx, px, py, 1, TILE, 'fog');
          rect(ctx, px - 1, py, 1, TILE, 'slate');
        }
      } else if (GREEN.has(c)) {
        const px = x * TILE;
        const py = y * TILE;
        if (at(x, y - 1) === '.') rect(ctx, px, py, TILE, 2, 'creamDk');
        if (at(x, y + 1) === '.') rect(ctx, px, py + 15, TILE, 1, 'creamDk');
        if (at(x - 1, y) === '.') rect(ctx, px, py, 1, TILE, 'creamDk');
        if (at(x + 1, y) === '.') rect(ctx, px + 15, py, 1, TILE, 'creamDk');
      }
    }
  }

  // 2a. PixelLab Wang ground over the matrix tiles, when its PNGs are loaded (render/wangGround.ts).
  yield;
  if (wangActive()) {
    const paving = bakeWangGround(ctx, at, x0, y0, x1, y1);
    while (true) {
      if (AUDIT) leftoverQuiet(true);
      const step = paving.next();
      if (AUDIT) leftoverQuiet(false);
      if (step.done) break;
      yield;
    }
  }
  if (AUDIT) auditGround(loc, at, x0, y0, x1, y1);

  yield;

  // 2b. Pasos a nivel: a barrier (red-and-white boom, raised) and a cruz de San Andrés on each approach.
  for (let y = y0 - 1; y <= y1; y++)
    for (let x = x0 - 1; x <= x1; x++) {
      if (at(x, y) !== 'r') continue;
      const rail = (c: string) => c === 'r' || c === 'R';
      if (!rail(at(x - 1, y)) && at(x, y - 1) !== 'r') bakeBarrier(ctx, x * TILE + 1, y * TILE + 4);
      if (!rail(at(x + 1, y)) && at(x, y + 1) !== 'r') bakeBarrier(ctx, x * TILE + TILE - 5, y * TILE + TILE - 1);
    }

  // 3. Tree pits (cazuelas) on the vereda.
  const props = loc.props.filter(nearProp);
  for (const p of props) {
    if ((p.kind === 'tree' || p.kind === 'jacaranda') && at(Math.floor(p.x), Math.floor(p.y)) === '.') {
      const cx = Math.round(p.x * TILE);
      const cy = Math.round(p.y * TILE);
      // HD: a 32px cazuela (tools/pixellab/terrain_hd.py: brick rim, soil, leaf litter).
      if (!(HD && drawGroundSprite(ctx, 'cazuela', cx - 5, cy - 4))) {
        rect(ctx, cx - 5, cy - 4, 10, 6, 'tileLn');
        rect(ctx, cx - 4, cy - 3, 8, 4, 'brownDk');
      }
    }
    // Jacarandás in bloom drop a lilac carpet around them (only on open ground).
    if (p.kind === 'jacaranda') {
      const cx = Math.round(p.x * TILE);
      const cy = Math.round(p.y * TILE);
      for (let k = 0; k < 48; k++) {
        const a = hash(cx + k, cy) * Math.PI * 2;
        // Thick under the crown, thinning out further away.
        const r = 4 + hash(cx, cy + k * 7) ** 1.6 * 17;
        const x = Math.round(cx + Math.cos(a) * r);
        const y = Math.round(cy - 3 + Math.sin(a) * r * 0.55);
        if (!'.gfp'.includes(at(Math.floor(x / TILE), Math.floor(y / TILE)))) continue;
        const c: PaletteName = k % 5 === 0 ? 'lilacDk' : k % 3 === 0 ? 'lilacLt' : 'lilac';
        if (HD) {
          // HD: twice the petals at half the size (one or two HD pixels each).
          ctx.fillStyle = PALETTE[c];
          ctx.fillRect(x, y, k % 3 ? 0.5 : 1, 0.5);
          ctx.fillRect(x + (hash(k, cx) < 0.5 ? -1 : 1.5), y + 0.5, 0.5, 0.5);
        } else rect(ctx, x, y, k % 3 ? 1 : 2, 1, c);
      }
    }
    // Plátanos shed a few dry leaves and bark flakes.
    if (p.kind === 'tree') {
      const cx = Math.round(p.x * TILE);
      const cy = Math.round(p.y * TILE);
      for (let k = 0; k < 7; k++) {
        const x = Math.round(cx - 12 + hash(cx + k * 3, cy) * 24);
        const y = Math.round(cy - 5 + hash(cx, cy + k * 5) * 9);
        if (at(Math.floor(x / TILE), Math.floor(y / TILE)) !== '.') continue;
        const c: PaletteName = k % 3 === 0 ? 'olive' : k % 3 === 1 ? 'sand' : 'brown';
        if (HD) {
          // HD: a leaf of two or three HD pixels with its darker vein.
          ctx.fillStyle = PALETTE[c];
          ctx.fillRect(x, y, k % 2 ? 1.5 : 1, 0.5);
          ctx.fillStyle = PALETTE.brownDk;
          ctx.fillRect(x + 0.5, y + 0.5, 0.5, 0.5);
        } else rect(ctx, x, y, k % 2 ? 2 : 1, 1, c);
      }
    }
  }

  // 3b. Robots era: charging posts next to some lamps, tight against the curb.
  if (stage >= STAGE.robots) {
    const post = img('chargePost', E.CHARGE_POST, E.CHARGE_POST_LEGEND);
    for (const p of props) {
      if (p.kind !== 'lamp' || at(Math.floor(p.x), Math.floor(p.y)) !== '.') continue;
      if (hash(Math.round(p.x * 4), Math.round(p.y * 4) + 977) > 0.6) continue;
      // HD sprite (tools/pixellab/terrain_hd.py, 10x18 HD px: the same 5x9 world px).
      if (HD && drawGroundSprite(ctx, 'era-chargepost', Math.round(p.x * TILE) + 4, Math.round(p.y * TILE) - post.height + 1)) continue;
      ctx.drawImage(post, Math.round(p.x * TILE) + 4, Math.round(p.y * TILE) - post.height + 1);
    }
  }

  // 4. Blocks: rooftops, facades, signs (grown to the current era).
  const blockZone = grow(region, MARGIN.block);
  for (const block of loc.blocks) {
    if (!overlaps(block, blockZone)) continue;
    yield;
    bakeBlock(ctx, grownBlock(block, stage), stage, kit, areaTag(loc, block));
  }
  yield;

  // 5. Espacio: launch pads in clear plazas and parks.
  if (stage >= STAGE.espacio) {
    for (const r of launchPlazas(loc)) {
      if (!overlaps(r, near)) continue;
      // Only on park ground (lawn, paths, brick plazas): never on water or sand.
      if ('gfpk'.includes(at(Math.floor(r.x + r.w / 2), Math.floor(r.y + r.h / 2)))) bakeLaunchPad(ctx, r, kit);
    }
  }

  // 6. Landmarks (backdrops can be a whole area wide).
  const far = grow(region, MARGIN.landmark);
  for (const p of loc.props) {
    if (p.kind !== 'landmark' || p.x < far.x || p.x >= far.x + far.w || p.y < far.y || p.y >= far.y + far.h) continue;
    if (HD) bakeSmoothLandmark(ctx, p, region);
    else paintLandmark(ctx, p);
    yield;
  }

  // 7. Espacio: violet dusk over everything, and the space elevator in each area.
  if (stage >= STAGE.espacio) {
    const [rx, ry, rw, rh] = [region.x * TILE, region.y * TILE, canvas.width, canvas.height];
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = PALETTE.lilacDk;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = PALETTE.navy;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.globalAlpha = 1;
    for (const area of loc.areas) {
      // One elevator per zone row: in the city, only the barrios along its top edge have one.
      const known = Object.hasOwn(ATLAS, area.id);
      const top = known ? zoneRect(zoneOf(area.id)).y : area.rect.y;
      if (area.rect.y !== top) continue;
      if (overlaps({ ...area.rect, y: top, h: area.rect.y + area.rect.h - top }, grow(region, 4))) bakeTether(ctx, loc, area, kit);
    }
  }

  return canvas;
}

/** Ground chars painted by 16px code (render/cityBaker.ts paintCityGround and the rail), for the dev audit. */
const GROUND_NAMES: Record<string, string> = {
  s: 'sand', w: 'calcadao-wavy', k: 'brick-paving', v: 'bike-lane', x: 'regolith', o: 'crater', C: 'cliff', M: 'filler-M',
  R: 'rail', r: 'level-crossing',
};
/** Dev audit (art/hdLeftovers.ts): note every ground cell of the region still drawn with 16px art. */
function auditGround(loc: LocationDef, at: (x: number, y: number) => string, x0: number, y0: number, x1: number, y1: number): void {
  const wang = wangActive();
  const hd: Record<string, boolean> = {
    '.': wang, B: wang, '#': wang, '-': wang && !!groundTex('mark-lineH'), '|': wang && !!groundTex('mark-lineV'),
    z: wang && !!groundTex('mark-zebraH'), Z: wang && !!groundTex('mark-zebraV'),
    g: !!groundTex('grass-0'), f: !!groundTex('flowers-0'), p: !!groundTex('path-ladrillo'),
    // HD terrain (tools/pixellab/terrain_hd.py, cityBaker.paintHdGround, bakeRail/bakeCrossing).
    s: !!groundTex('sand'), w: !!groundTex('calcadao'), k: !!groundTex('brick'), v: !!groundTex('mark-bike'),
    x: !!groundTex('regolith-luna'), o: !!groundTex('crater-luna'), C: !!groundTex('cliff'), M: !!groundTex('filler'),
    R: !!groundTex('rail-track'), r: !!groundTex('rail-cross'),
  };
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const c = at(x, y);
      if (hd[c]) continue;
      if (c === 'W') {
        const { kind } = waterKind(x, y, at, loc.waters);
        const tex = groundTex(`water-${kind}`);
        if (tex) continue; // HD water draws its own foam, walls and banks (cityBaker.paintHdGround)
        const edge = at(x, y - 1) !== 'W' || at(x, y + 1) !== 'W' || at(x - 1, y) !== 'W' || at(x + 1, y) !== 'W';
        if (!tex) noteLeftover('ground', `water-${kind}`, x, y);
        else if (edge) noteLeftover('ground', `water-${kind}-shore(16px foam/banks)`, x, y);
        continue;
      }
      noteLeftover('ground', c in hd ? `${c}(no HD texture)` : (GROUND_NAMES[c] ?? `char '${c}' (falls back to asphalt)`), x, y);
    }
}

/**
 * HD: a 16px canvas over the region (and a tile around it) for painted ground. HD textures drawn on it (two
 * source pixels per world pixel or more) go straight to the chunk instead, under what is painted after them.
 */
function groundLayer(main: CanvasRenderingContext2D, region: TileRect): { c: HTMLCanvasElement; g: CanvasRenderingContext2D; used: { x0: number; y0: number; x1: number; y1: number } } {
  const c = document.createElement('canvas');
  c.width = (region.w + 2) * TILE;
  c.height = (region.h + 2) * TILE;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.translate(-(region.x - 1) * TILE, -(region.y - 1) * TILE);
  const raw = g.drawImage.bind(g) as (...a: unknown[]) => void;
  (g as { drawImage: unknown }).drawImage = (...a: unknown[]) => {
    const src = a[0] as { width: number; height: number; naturalWidth?: number };
    const w = src.naturalWidth || src.width;
    const dw = a.length === 5 ? (a[3] as number) : a.length === 9 ? (a[7] as number) : w;
    const sw = a.length === 9 ? (a[3] as number) : w;
    if (sw / Math.abs(dw) >= 1.5) return (main.drawImage as (...a: unknown[]) => void)(...a);
    return raw(...a);
  };
  return { c, g, used: { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity } };
}

/** A city's own painted building (render/cityBaker.ts); HD: painted at 16px and Scale2x'd (art/scale2x.ts). */
function paintStyled(ctx: CanvasRenderingContext2D, b: BuildingDef, roofY: number, top: number, bottom: number): boolean {
  if (!HD) return paintCityBuilding(ctx, b, roofY, top, bottom);
  let ok = false;
  const y = roofY * TILE - 6 * TILE;
  paintSmooth(ctx, b.x * TILE - 2 * TILE, y, (b.w + 4) * TILE, (bottom + 2) * TILE - y, (g) => (ok = paintCityBuilding(g, b, roofY, top, bottom)));
  return ok;
}

/** HD: each landmark painted once at 16px (trimmed), drawn Scale2x'd chunk by chunk (the last 96 kept). */
const smoothLandmarks = new Map<string, { c: HTMLCanvasElement; x: number; y: number } | null>();
/** The water each landmark left clear on its layer (render/wangGround.ts captureWater): HD water goes under it. */
const landmarkWater = new Map<string, WaterRect[]>();
function bakeSmoothLandmark(ctx: CanvasRenderingContext2D, p: PropDef, region: TileRect): void {
  const key = `${p.landmark}@${p.x},${p.y}/${p.split ?? ''}`;
  const hd = p.landmark ? hdLandmark(p.landmark) : undefined;
  const off = hd && landmarkOffset(key, hd);
  const X = Math.round(p.x * TILE);
  const Y = Math.round(p.y * TILE);
  const R = { x: region.x * TILE, y: region.y * TILE, w: region.w * TILE, h: region.h * TILE };
  if (hd && off) {
    const x = X + off.x;
    const y = Y + off.y;
    if (overlaps(R, { x, y, w: hd.width / 2, h: hd.height / 2 })) ctx.drawImage(hd, x, y, hd.width / 2, hd.height / 2);
    return;
  }
  let layer = smoothLandmarks.get(key);
  if (layer === undefined) {
    const size = landmarkSize(p.landmark);
    // Skip even the first measurement if the full padded canvas lies outside this chunk.
    if (!overlaps(R, { x: X - 96, y: Y - 384, w: size.w * TILE + 192, h: size.h * TILE + 432 })) return;
    const cap = captureWater(() => paintLayer(X - 96, Y - 384, size.w * TILE + 192, size.h * TILE + 432, (g) => paintLandmark(g, p)));
    layer = cap.result;
    landmarkWater.set(key, cap.water);
    if (smoothLandmarks.size >= 96) {
      const old = smoothLandmarks.keys().next().value!;
      smoothLandmarks.delete(old);
      landmarkWater.delete(old);
    }
  } else smoothLandmarks.delete(key);
  smoothLandmarks.set(key, layer);
  // HD water (tools/pixellab/terrain_hd.py) where the painter asked for its water texture, under the layer.
  for (const w of landmarkWater.get(key) ?? [])
    if (w.x < R.x + R.w && w.x + w.w > R.x && w.y < R.y + R.h && w.y + w.h > R.y) fillGroundTex(ctx, w.name, w.x, w.y, w.w, w.h);
  // A 32px version (art/hd/landmark-<name>.png, exactly twice the trimmed layer) replaces the Scale2x'd painting.
  if (layer && hd && hd.width === layer.c.width * 2 && hd.height === layer.c.height * 2) {
    const draw = (Object.getPrototypeOf(ctx) as CanvasRenderingContext2D).drawImage as (i: CanvasImageSource, x: number, y: number, w: number, h: number) => void; // past smoothDraws
    draw.call(ctx, hd, layer.x, layer.y, layer.c.width, layer.c.height);
    return;
  }
  if (AUDIT && layer) noteLeftover('landmark', `${p.landmark}${p.split !== undefined ? ' (base below split)' : ''}`, p.x, p.y);
  if (layer) drawSmoothPart(ctx, layer.c, layer.x, layer.y, region.x * TILE, region.y * TILE, region.w * TILE, region.h * TILE);
}

/** The area a block stands in (its id tags HD facades: render/hdFacades.ts). */
function areaTag(loc: LocationDef, block: BlockDef): string | undefined {
  const cx = block.x + block.w / 2;
  const cy = block.y + block.h / 2;
  return loc.areas.find((a) => cx >= a.rect.x && cx < a.rect.x + a.rect.w && cy >= a.rect.y && cy < a.rect.y + a.rect.h)?.id;
}

/**
 * HD lot sprite (2x pixels) standing on regolith: bottom-aligned, by the door's side when the door is at an end
 * (PH twin domes have their airlock on the left), centred otherwise, with a soft contact shadow.
 */
function bakeHdLot(ctx: CanvasRenderingContext2D, b: BuildingDef, roofY: number, bottom: number, im: HTMLImageElement): void {
  for (let y = roofY; y <= bottom; y++) for (let x = b.x; x < b.x + b.w; x++) paintCityGround(ctx, 'x', x, y, () => 'x');
  const w = im.width / 2;
  const h = im.height / 2;
  const free = b.w * TILE - w;
  const dx = b.x * TILE + (b.door === 0 ? Math.min(free, 4) : b.door === b.w - 1 ? Math.max(0, free - 4) : free / 2);
  const dy = (bottom + 1) * TILE - h - 1;
  ctx.fillStyle = 'rgba(20, 16, 30, 0.22)';
  ctx.beginPath();
  ctx.ellipse(dx + w / 2, dy + h - 1, w / 2 + 1, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(im, dx, dy, w, h);
}

const NAMED_RANKS = new WeakMap<LocationDef, Map<string, number>>();

/** A named-front building's rank among its style in the location (west to east, then north to south). */
function namedRank(bakingLoc: LocationDef, b: BuildingDef): number {
  if (!b.style) return 0;
  let ranks = NAMED_RANKS.get(bakingLoc);
  if (!ranks) {
    ranks = new Map();
    const all = bakingLoc.blocks.flatMap((bl) => bl.buildings.filter((x) => x.style && NAMED_STYLES.has(x.style)).map((x) => ({ x, y: bl.y })));
    all.sort((p, q) => p.y - q.y || p.x.x - q.x.x);
    const n = new Map<string, number>();
    for (const { x, y } of all) {
      const k = n.get(x.style!) ?? 0;
      ranks.set(`${x.style}@${x.x},${y}`, k);
      n.set(x.style!, k + 1);
    }
    NAMED_RANKS.set(bakingLoc, ranks);
  }
  for (const [k, v] of ranks) if (k.startsWith(`${b.style}@${b.x},`)) return v;
  return 0;
}

function bakeBlock(ctx: CanvasRenderingContext2D, block: BlockDef, stage: number, kit: Kit, area?: string): void {
  const { img } = kit;
  const bottom = block.y + block.h - 1;
  const key = blockKeyOf(block);
  let lots = 0;
  for (const b of block.buildings) {
    const roll = (salt: number): number => eraRoll(key, b.x, salt);
    const top = bottom - b.floors + 1;
    if (b.style === TORRE) {
      if (AUDIT && !(HD && hdFacade(b, 0))) noteLeftover('tower', `torre_${b.kind}-w${b.w}f${b.floors}${area ? ` @${area}` : ''}`, b.x, bottom);
      bakeTower(ctx, b, block.y, top, bottom, stage, roll, kit);
      continue;
    }
    // HD: a free-standing PixelLab sprite for the whole lot (the Moon and Mars domes: art/hd/hdroof-domo<kind>-n.png).
    const lot = HD && b.style?.startsWith('domo') ? hdPool(`${b.style.replace(/-/g, '')}${b.kind}`, roll(37)) : undefined;
    if (AUDIT && b.style?.startsWith('domo') && !lot) noteLeftover('styled', `${b.style}_${b.kind}-w${b.w}f${b.floors}-d${b.door} (no hdroof-domo lot)`, b.x, bottom);
    if (lot) {
      if (AUDIT && !groundTex('regolith-luna')) noteLeftover('ground', 'regolith(under HD lot)', b.x, bottom);
      bakeHdLot(ctx, b, block.y, bottom, lot);
      lots++;
      continue;
    }
    if (b.style && paintStyled(ctx, b, block.y, top, bottom)) {
      // HD: the style's own PixelLab front over the painted one (fac-<style>_<kind>-..., render/hdFacades.ts).
      const f = HD ? hdFacade(b, roll(37), b.style, NAMED_STYLES.has(b.style) ? namedRank(kit.loc, b) : undefined) : null;
      // HD: the style's roof material at 32px over the painted roof, then the HD rooftop props (render/hdRoofs.ts).
      const hr = f ? hdStyledRoof(ctx, b, block.y, top, roll(38)) : null;
      if (hr && !hr.bare) bakeEraRoof(ctx, { ...b, roof: hr.flat ? 'gray' : b.roof }, hr.x, hr.y, hr.w, hr.h, stage, roll, kit);
      if (f) drawHdFacade(ctx, f, b.x * TILE, top * TILE, b.w * TILE, b.floors * TILE);
      // HD shop front: typeset the local shop name, unless the front carries its own lettering.
      if (f && !RESIDENTIAL.includes(b.kind) && !hdLettered(f.img)) drawHdShopSign(ctx, b, bottom);
      // Dev audit: a styled building is painted whole at 16px; an HD front only covers its facade rows.
      if (AUDIT && !hr) noteLeftover('styled', f ? `${b.style} roof+surround (front HD)` : `${b.style}_${b.kind}-w${b.w}f${b.floors}-d${b.door}`, b.x, bottom);
      continue;
    }
    const residential = RESIDENTIAL.includes(b.kind);
    // Nordelta on: money in the air, some facades get a fresh coat of paint.
    const repainted = stage >= STAGE.nordelta && residential && roll(1) < 0.35;
    const wall = repainted ? 'fresh' : b.wall;
    const scheme = T.WALL_SCHEMES[wall] ?? T.WALL_SCHEMES.cream!;
    const shop = shopStyle(b, stage, roll);
    const { deco, id: decoId } = decoOf(roll);
    const legend = T.facadeLegend(scheme, shop?.goods, deco);
    const lk = `${wall}-${b.kind}-${shop?.sign ?? ''}-${decoId}`;
    const rx = b.x * TILE;
    const ry = block.y * TILE;
    const rw = b.w * TILE;
    const rh = (top - block.y) * TILE;
    // HD front (render/hdFacades.ts). Shops only in their own trade: an era's franchise or robot shop keeps the old front.
    // (HD: era shops too, the franchise / robot sign board goes over the trade's front.)
    const hdFront = HD ? hdFacade(b, roll(37), area) : null;
    if (AUDIT) {
      // Dev audit (art/hdLeftovers.ts): porteño fronts still 16px, and HD ones borrowed from the Villa set.
      const tag = `${b.style ?? area ?? '?'}_${b.kind}-w${b.w}f${b.floors}-d${b.door}`;
      if (isChalet(b, rh, roll)) {
        if (!(HD && hdPool(b.w === 2 ? 'chaletdos' : 'chalettres', 0))) noteLeftover('building', `chalet ${area}_casa-w${b.w}f${b.floors} (tejas, gable, garden: all 16px)`, b.x, bottom);
      }
      else if (!hdFront) noteLeftover('building', shop && shop !== SHOPS[b.kind] ? `${tag} [era shop ${shop.sign}]` : tag, b.x, bottom);
      else if (area && area !== 'villa' && !hdFacade({ ...b, style: area }, 0)) noteLeftover('villa-fallback', tag, b.x, bottom);
    }

    if (isChalet(b, rh, roll)) {
      bakeChalet(ctx, b, rx, ry, rw, bottom, stage, roll, kit, deco, decoId);
    } else {
      // Rooftop (azotea) above the facade.
      const roof = b.roof === 'clay' ? img('roofClay', T.ROOF_CLAY, T.ROOF_CLAY_LEGEND) : img('roofGray', T.ROOF_GRAY, T.ROOF_GRAY_LEGEND);
      for (let y = block.y; y < top; y++)
        for (let x = b.x; x < b.x + b.w; x++) ctx.drawImage(roofTile(b.roof === 'clay', b.x, block.y, x, y) ?? roof, x * TILE, y * TILE, TILE, TILE);
      // Casas and PHs are crowned by their own top row (see facadeTile); edificios and shops get a
      // parapet on the roof's edge, and some wide casas a curved frontis over the middle.
      const house = b.kind === 'casa' || b.kind === 'ph';
      // HD: a whole PixelLab front (render/hdFacades.ts) carries its own cornice and details.
      const para = !hdFront && !house && rh >= 16 ? T.BALUSTRADE.length : 0;
      const frontis = !hdFront && house && b.floors >= 2 && b.w >= 3 && rh >= 40 && roll(35) < 0.55 ? 7 : 0;
      if (rh > 0) {
        // Parapet around the roof so each house reads on its own.
        rect(ctx, rx, ry, rw, 2, 'bone');
        rect(ctx, rx, ry, 2, rh, 'bone');
        rect(ctx, rx + rw - 2, ry, 2, rh, 'creamDk');
        rect(ctx, rx, ry + 2, rw, 1, 'creamDk');
        const free = rh - para - frontis;
        const patio = patioSpot(b, rx, ry, free, roll);
        if (patio) bakePatio(ctx, patio, roll, kit);
        else if (b.roof === 'gray') bakeAzotea(ctx, rx, ry, rw, free, roll);
        if (AUDIT && !groundTex('roof-tar0') && !patio && b.roof === 'gray' && free >= 20 && rw >= 24) noteLeftover('roof', 'azotea tar patches (16px rects)', b.x, bottom);
        if (AUDIT && frontis) noteLeftover('roof', 'frontis crest (16px rects)', b.x, bottom);
        // HD: the placer that keeps the sprites apart (they are bigger than the 16px ones), era or not.
        if (stage < STAGE.nordelta && !HD) bakeRoofProps(ctx, b, rx, ry, rw, free, img, patio);
        else bakeEraRoof(ctx, b, rx, ry, rw, free, stage, roll, kit, false, patio);
        if (para || frontis) bakeParapet(ctx, b, rx, top * TILE - para, rw, scheme, legend, lk, para > 0, frontis, kit);
      }

      if (hdFront) drawHdFacade(ctx, hdFront, rx, top * TILE, rw, b.floors * TILE);
      // Facade, floor by floor.
      const win = roll(30);
      if (!hdFront) {
      const crown = roll(32);
      for (let fy = top; fy <= bottom; fy++) {
        const ground = fy === bottom;
        for (let i = 0; i < b.w; i++) {
          const m = facadeTile(b, i, fy - top, ground, win, crown);
          ctx.drawImage(img(`${lk}-${m.key}`, m.matrix, legend), (b.x + i) * TILE, fy * TILE);
        }
      }
      // Repainted houses also get little awnings over the ground-floor windows.
      if (repainted) {
        const colors: [PaletteName, PaletteName] = roll(6) < 0.5 ? ['grassDk', 'paper'] : ['navy', 'bone'];
        const awning = img(`awning-${colors.join('-')}`, T.AWNING, { '1': colors[0], '2': colors[1] });
        for (let i = 0; i < b.w; i++) if (i !== b.door) ctx.drawImage(awning, (b.x + i) * TILE, bottom * TILE + 1);
      }
      if (!para && !(house && b.floors >= 2)) for (let i = 0; i < b.w; i++) ctx.drawImage(img(`${lk}-cornice`, T.CORNICE, legend), rx + i * TILE, top * TILE);
      // Pilasters framing the front of casas, PHs and shops.
      if (b.kind !== 'edificio' && b.w >= 2) {
        rect(ctx, rx + 1, top * TILE, 1, b.floors * TILE - 2, 'bone');
        rect(ctx, rx + rw - 2, top * TILE, 1, b.floors * TILE - 2, scheme.W);
      }
      }
    }
    // Medianera: a thin dark seam between neighbouring houses.
    rect(ctx, rx, top * TILE, 1, b.floors * TILE, 'slate');

    // HD fronts painted with their own name board (render/hdFacades.ts hdLettered) need no sign of the game's.
    if (shop && !(hdFront && shop === SHOPS[b.kind] && hdLettered(hdFront.img))) bakeShop(ctx, b, shop, top, bottom, stage, kit, hdFront !== null);
    else if (stage >= STAGE.nordelta) {
      // HD: the 16px sign, Scale2x'd like the shop signs.
      if (AUDIT && !hdFront) noteLeftover('sign', 'for-sale sign', b.x, bottom);
      if (HD && hdFront) {
        // HD front: the realtor's board at half size (HD pixels), hung over the upper storey.
        const cx = b.x * TILE + (b.w * TILE) / 2;
        ctx.save();
        ctx.translate(cx, top * TILE + 10);
        ctx.scale(0.5, 0.5);
        ctx.translate(-cx, -(top * TILE + 8.5));
        bakeForSale(ctx, b, top, stage, roll);
        ctx.restore();
      } else if (HD) paintSmooth(ctx, b.x * TILE, top * TILE, b.w * TILE, TILE, (g) => bakeForSale(g, b, top, stage, roll));
      else bakeForSale(ctx, b, top, stage, roll);
    }
    if (stage >= STAGE.clones && roll(5) < 0.4) bakeNeon(ctx, rx, top * TILE + 3, rw, roll(8) < 0.5);
  }
  // Free-standing HD lots (domes) need no vereda shadow or party walls.
  if (lots === block.buildings.length) return;
  // Facade shadow on the vereda.
  rect(ctx, block.x * TILE, (bottom + 1) * TILE, block.w * TILE, 2, 'tileLn');
  // Block outline (party walls).
  rect(ctx, block.x * TILE + block.w * TILE - 1, block.y * TILE, 1, block.h * TILE, 'slate');
}

/**
 * Door wood, persianas and geraniums of a house: one of a few bundles, fixed
 * per building (few bundles keep the cache of facade tiles small, so new
 * chunks bake fast). Salts 20-39 are the art's.
 */
function decoOf(roll: (salt: number) => number): { deco: T.FacadeDeco; id: string } {
  const i = Math.floor(roll(36) * T.DECOS.length) % T.DECOS.length;
  return { deco: T.DECOS[i]!, id: String(i) };
}

/** Behind the front slope of a chalet's roof: the back slope and the ridge (px). */
const CHALET_BACK = 12;

/**
 * Some low casas are chalets: their front row (or the roof's last one) is
 * the sunlit slope of a roof of tejas with a timbered gable, behind it the
 * back slope and a garden; the ground floor stands behind a front garden.
 */
function isChalet(b: BuildingDef, rh: number, roll: (salt: number) => number): boolean {
  return b.kind === 'casa' && b.floors <= 2 && b.w >= 2 && rh + (b.floors - 1) * TILE >= TILE + CHALET_BACK && roll(31) < 0.4;
}

/**
 * The pretil over a porteño front: a balustrade (or a solid frieze on
 * edificios and shops) on a dentilled cornice, pedestals at the ends and,
 * on some wide casas, a curved frontis with a medallion.
 */
function bakeParapet(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  x: number,
  y: number,
  w: number,
  scheme: T.WallScheme,
  legend: Legend,
  lk: string,
  edge: boolean,
  frontis: number,
  kit: Kit,
): void {
  const balustrade = b.kind !== 'edificio';
  if (edge) {
    const m = balustrade ? T.BALUSTRADE : T.PRETIL;
    const tile = kit.img(`${lk}-${balustrade ? 'balus' : 'pretil'}`, m, legend);
    for (let i = 0; i < w; i += TILE) ctx.drawImage(tile, x + i, y);
  }
  if (edge && balustrade) {
    // Pedestals at both ends (and in the middle of wide fronts).
    const posts = [x, x + w - 3];
    if (w >= 48) posts.push(x + Math.floor(w / 2) - 1);
    for (const px0 of posts) {
      rect(ctx, px0, y, 3, 5, scheme.w);
      rect(ctx, px0, y, 3, 1, 'bone');
      rect(ctx, px0 + 2, y + 1, 1, 4, scheme.W);
    }
  }
  if (frontis) {
    // A curved crest over the middle of the front, with an oval medallion.
    const cx = x + Math.floor(w / 2);
    const hw = 11;
    for (let j = 0; j < frontis; j++) {
      const k = 1 - (j + 1) / (frontis + 1);
      const half = Math.round(hw * Math.sqrt(1 - (1 - k) * (1 - k)) + (j < 2 ? 0 : 0));
      const yy = y - 1 - j;
      rect(ctx, cx - half, yy, half * 2, 1, scheme.w);
      px(ctx, cx - half, yy, 'bone');
      px(ctx, cx + half - 1, yy, scheme.W);
    }
    rect(ctx, cx - 6, y - frontis, 12, 1, 'bone');
    rect(ctx, cx - 3, y - frontis + 2, 6, 4, 'bone');
    rect(ctx, cx - 2, y - frontis + 3, 4, 2, scheme.W);
    px(ctx, cx - 3, y - frontis + 2, scheme.w);
    px(ctx, cx + 2, y - frontis + 2, scheme.w);
    px(ctx, cx - 3, y - frontis + 5, scheme.w);
    px(ctx, cx + 2, y - frontis + 5, scheme.w);
    // A little flame finial on top.
    rect(ctx, cx - 1, y - frontis - 2, 2, 2, 'bone');
  }
}

/** A flat azotea's own details: tar patches over old leaks, a claraboya, the drain. */
function bakeAzotea(ctx: CanvasRenderingContext2D, rx: number, ry: number, rw: number, rh: number, roll: (salt: number) => number): void {
  if (rh < 20 || rw < 24) return;
  for (let k = 0; k < 3; k++) {
    const w = 4 + Math.floor(roll(20 + k) * 8);
    const x = rx + 4 + Math.floor(roll(23 + k) * (rw - w - 8));
    const y = ry + 5 + Math.floor(roll(26 + k) * (rh - 10));
    // HD: a PixelLab-style tar patch (tools/pixellab/terrain_hd.py).
    if (HD && drawGroundSprite(ctx, `roof-tar${Math.floor(roll(20 + k) * 3)}`, x, y)) continue;
    rect(ctx, x, y, w, 2 + (k % 2), 'stone');
    rect(ctx, x + 1, y + 1, w - 2, 1, 'asphaltLt');
  }
  if (HD) return; // HD: the claraboya is a sprite (bakeEraRoof)
  // Claraboya: a little glass roof over the stairwell.
  const cx = rx + 5 + Math.floor(roll(29) * (rw - 18));
  const cy = ry + 6 + Math.floor(roll(28) * Math.max(1, rh - 18));
  rect(ctx, cx, cy, 8, 7, 'slate');
  rect(ctx, cx, cy, 7, 6, 'bone');
  rect(ctx, cx + 1, cy + 1, 5, 4, 'celeste');
  rect(ctx, cx + 1, cy + 1, 2, 1, 'paper');
  rect(ctx, cx + 3, cy + 1, 1, 4, 'bone');
  // The drain in the corner.
  rect(ctx, rx + rw - 7, ry + rh - 6, 3, 2, 'slate');
}

/**
 * The long patio of a casa chorizo or a PH, open to the sky along the door
 * side: a damero or red-tiled floor, macetas with geraniums, sometimes a parra.
 */
function patioSpot(b: BuildingDef, rx: number, ry: number, free: number, roll: (salt: number) => number): Spot | null {
  if ((b.kind !== 'casa' && b.kind !== 'ph') || b.w < 2 || free < 30 || roll(34) >= 0.65) return null;
  const x = rx + b.door * TILE + 3;
  return { x, y: ry + 6, w: 10, h: free - 8 };
}

function bakePatio(ctx: CanvasRenderingContext2D, s: Spot, roll: (salt: number) => number, kit: Kit): void {
  const style = Math.floor(roll(39) * 3);
  const parra = roll(33) < 0.5;
  if (HD && bakeHdPatio(ctx, s, style, parra)) return;
  const c = kit.once(`patio-${s.h}-${style}-${parra ? 1 : 0}`, s.w, s.h, (g) => {
    for (let y = 0; y < s.h; y++)
      for (let x = 0; x < s.w; x++) {
        const c: PaletteName =
          style === 0 ? (((x >> 1) + (y >> 1)) % 2 ? 'stone' : 'bone')
          : style === 1 ? (x % 4 === 3 || y % 4 === 3 ? 'brick' : 'peach')
          : x % 5 === 4 || y % 5 === 4 ? 'fog' : 'bone';
        rect(g, x, y, 1, 1, c);
      }
    // The walls' shadow on the floor.
    g.globalAlpha = 0.3;
    rect(g, 0, 0, 2, s.h, 'ink');
    rect(g, 0, 0, s.w, 2, 'ink');
    g.globalAlpha = 1;
    // Macetas along the sunny side.
    for (let y = 4; y + 5 < s.h; y += 7) {
      rect(g, s.w - 3, y + 2, 3, 3, 'brick');
      rect(g, s.w - 3, y + 4, 3, 1, 'brickDk');
      rect(g, s.w - 4, y, 4, 2, 'grass');
      px(g, s.w - 4, y + 1, 'leaf');
      px(g, s.w - 3, y, y % 2 ? 'red' : 'pink');
      px(g, s.w - 1, y, 'lime');
    }
    if (parra && s.h > 24) {
      // A grapevine on its wires over part of the patio.
      const py = Math.floor(s.h * 0.3);
      for (let y = py; y < py + 12; y++)
        for (let x = 0; x < s.w; x++) {
          const n = hash(x * 3 + s.h, y * 5);
          if (n < 0.2) continue;
          rect(g, x, y, 1, 1, n < 0.45 ? 'lime' : n < 0.8 ? 'grass' : 'grassDk');
        }
      for (const [gx, gy] of [[2, py + 6], [6, py + 9], [4, py + 3]] as const) {
        rect(g, gx, gy, 2, 2, 'lilacDk');
        px(g, gx, gy, 'lilac');
      }
    }
  });
  ctx.drawImage(c, s.x, s.y);
}

/** HD patio (tools/pixellab/terrain_hd.py): the same layout as bakePatio, from 32px floors, macetas and parra. */
function bakeHdPatio(ctx: CanvasRenderingContext2D, s: Spot, style: number, parra: boolean): boolean {
  const floor = groundTex(['patio-damero', 'patio-rojo', 'patio-calcareo'][style]!);
  const pat = floor && ctx.createPattern(floor, 'repeat');
  if (!pat || !groundTex('patio-maceta0')) return false;
  pat.setTransform(new DOMMatrix().scale(0.5));
  ctx.fillStyle = pat;
  ctx.fillRect(s.x, s.y, s.w, s.h);
  // The walls' shadow on the floor.
  ctx.globalAlpha = 0.3;
  rect(ctx, s.x, s.y, 2, s.h, 'ink');
  rect(ctx, s.x, s.y, s.w, 2, 'ink');
  ctx.globalAlpha = 1;
  if (parra && s.h > 24) drawGroundSprite(ctx, 'patio-parra', s.x, s.y + Math.floor(s.h * 0.3));
  // Macetas along the sunny side.
  for (let y = 4, i = 0; y + 5 < s.h; y += 7, i++) drawGroundSprite(ctx, `patio-maceta${(i + s.h) % 3}`, s.x + s.w - 5, s.y + y - 1);
  return true;
}

/** A chalet: garden at the back, roof of red tejas with a chimney and a timbered gable, a front garden. */
function bakeChalet(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  rx: number,
  ry: number,
  rw: number,
  bottom: number,
  stage: number,
  roll: (salt: number) => number,
  kit: Kit,
  deco: T.FacadeDeco,
  decoId: string,
): void {
  const { img, once } = kit;
  const slope = bottom * TILE - TILE;
  const roofTop = slope - CHALET_BACK;
  const back = roofTop - ry;
  // HD: a whole PixelLab chalet (tejas, timbered gable, chimney, front garden wall: art/hd/hdroof-chaletdos|chalettres-n)
  // standing in an HD lawn, the rooftop life of the era in the back garden.
  const spr = HD ? hdPool(b.w === 2 ? 'chaletdos' : 'chalettres', roll(34)) : undefined;
  if (spr && fillGroundTex(ctx, `grass-${Math.floor(roll(33) * 4) % 4}`, rx, ry, rw, (bottom + 1) * TILE - ry)) {
    if (back >= 12) bakeEraRoof(ctx, { ...b, tank: false, plants: false, roof: 'clay' }, rx, ry, rw, back + 2, stage, roll, kit);
    const w = spr.width / 2;
    const h = spr.height / 2;
    const x = rx + Math.floor((rw - w) / 2);
    const y = (bottom + 1) * TILE - h;
    ctx.globalAlpha = 0.25;
    rect(ctx, x + 2, (bottom + 1) * TILE - 2, w - 2, 2, 'ink');
    ctx.globalAlpha = 1;
    ctx.drawImage(spr, x, y, w, h);
    return;
  }
  // The back garden, behind a hedge.
  if (back > 0) {
    const seed = Math.floor(roll(33) * 3);
    ctx.drawImage(once(`garden-${rw}-${back}-${seed}`, rw, back, (g) => paintGarden(g, rw, back, seed)), rx, ry);
  }
  if (stage < STAGE.nordelta) {
    if (back >= 16 && HD) bakeEraRoof(ctx, { ...b, tank: false, plants: false }, rx, ry, rw, back, stage, roll, kit);
    else if (back >= 16) bakeRoofProps(ctx, { ...b, tank: false, plants: false }, rx, ry, rw, back, img, null);
  } else if (back >= 12) bakeEraRoof(ctx, b, rx, ry, rw, back + 6, stage, roll, kit);
  // Tejas: back slope, ridge, the sunlit front slope down to the eaves.
  const depth = CHALET_BACK + TILE;
  ctx.drawImage(once(`tejas-${rw}`, rw, depth, (g) => paintTejas(g, rw, depth, CHALET_BACK - 2)), rx, roofTop);
  // Chimney astride the ridge.
  const chx = rx + (roll(32) < 0.5 ? Math.floor(rw * 0.2) : Math.floor(rw * 0.72));
  const chy = roofTop + 1;
  ctx.globalAlpha = 0.3;
  rect(ctx, chx + 5, chy + 4, 3, 7, 'ink');
  ctx.globalAlpha = 1;
  rect(ctx, chx, chy, 5, 10, 'brick');
  rect(ctx, chx + 4, chy, 1, 10, 'brickDk');
  for (let j = chy + 3; j < chy + 10; j += 3) rect(ctx, chx, j, 4, 1, 'brickDk');
  rect(ctx, chx - 1, chy - 1, 7, 2, 'stone');
  rect(ctx, chx - 1, chy - 1, 7, 1, 'fog');
  // The front gable, timbered, over the middle of the front slope.
  const wall: [PaletteName, PaletteName] = roll(35) < 0.6 ? ['paper', 'bone'] : ['cream', 'creamDk'];
  const gw = Math.min(rw - 6, 30) & ~1;
  const gh = Math.min(Math.floor(gw / 2) - 1, TILE - 2);
  if (gw >= 14) {
    const gx = rx + Math.floor((rw - gw) / 2);
    ctx.drawImage(once(`gable-${gw}-${gh}-${wall[0]}`, gw + 4, gh + 2, (g) => paintGable(g, gw, gh, wall)), gx - 2, bottom * TILE - gh - 2);
  }
  // The ground floor: white walls, a reja window, the front garden behind its low wall and fence.
  const legend = T.chaletLegend(wall, deco);
  for (let i = 0; i < b.w; i++) {
    const [k, m] = i === b.door ? ['chDoor', T.CHALET_DOOR] : Math.abs(i - b.door) % 2 === 1 ? ['chWin', T.CHALET_WINDOW] : ['chGarden', T.CHALET_GARDEN];
    ctx.drawImage(img(`${k}-${wall[0]}-${decoId}`, m, legend), (b.x + i) * TILE, bottom * TILE);
  }
  // Eaves' shadow on the wall.
  ctx.globalAlpha = 0.3;
  rect(ctx, rx, bottom * TILE, rw, 2, 'ink');
  ctx.globalAlpha = 1;
}

/** Red tejas seen from above: the back slope in shade, the ridge, the sunlit front slope. */
function paintTejas(g: CanvasRenderingContext2D, w: number, h: number, ridge: number): void {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let c: PaletteName;
      if (y < ridge) {
        const k = ridge - 1 - y;
        const col = (x + Math.floor(k / 3) * 2) % 4;
        c = k % 3 === 2 ? 'brownDk' : col === 0 ? 'brick' : 'brickDk';
      } else if (y < ridge + 2) c = y === ridge ? 'teja' : 'brickDk';
      else {
        const k = y - ridge - 2;
        const col = (x + Math.floor(k / 4) * 2) % 4;
        const row = k % 4;
        c = row === 3 ? 'brickDk' : col === 0 ? 'orange' : col === 1 ? 'teja' : 'brick';
        // A few odd tejas, replaced over the years.
        if (row !== 3 && hash(Math.floor((x + Math.floor(k / 4) * 2) / 4), Math.floor(k / 4) + w) < 0.08) c = col === 0 ? 'teja' : 'red';
      }
      if (y >= h - 2) c = y === h - 1 ? 'brownDk' : 'brickDk';
      g.fillStyle = PALETTE[c];
      g.fillRect(x, y, 1, 1);
    }
  rect(g, 0, 0, 1, h, 'brickDk');
  rect(g, w - 1, 0, 1, h, 'brownDk');
}

/** Front gable: stucco and dark timbers under two tiled eaves, a round attic vent. */
function paintGable(g: CanvasRenderingContext2D, gw: number, gh: number, wall: [PaletteName, PaletteName]): void {
  const cx = 2 + gw / 2;
  for (let j = 0; j < gh; j++) {
    const half = Math.round((gw / 2) * (1 - j / gh));
    const y = gh + 1 - j;
    if (half <= 0) continue;
    rect(g, cx - half, y, half * 2, 1, wall[0]);
    rect(g, cx, y, half, 1, j % 3 === 0 ? wall[1] : wall[0]);
    // Timbers: a collar beam and three posts.
    if (j === 2) rect(g, cx - half, y, half * 2, 1, 'brownDk');
    for (const dx of [-Math.round(gw / 4), 0, Math.round(gw / 4) - 1]) if (Math.abs(dx) < half - 1) px(g, cx + dx, y, 'brownDk');
    // Eaves: tejas along both rakes.
    px(g, cx - half - 1, y, 'teja');
    px(g, cx - half - 2, y, 'brickDk');
    px(g, cx + half, y, 'brick');
    px(g, cx + half + 1, y, 'brownDk');
  }
  // Attic vent.
  const vy = gh + 1 - Math.floor(gh * 0.55);
  rect(g, cx - 2, vy - 1, 4, 3, 'bone');
  rect(g, cx - 1, vy, 2, 1, 'navy');
  // Apex finial.
  rect(g, cx - 1, 0, 2, 2, 'brickDk');
  rect(g, cx - 2 - gw / 2, gh + 1, gw + 4, 1, 'brownDk');
}

/** A chalet's back garden: lawn, a hedge, flower beds and sometimes a lemon tree. */
function paintGarden(g: CanvasRenderingContext2D, w: number, h: number, seed: number): void {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const n = hash(x + seed * 97, y * 3 + w);
      rect(g, x, y, 1, 1, n < 0.06 ? 'grassDk' : n < 0.1 ? 'lime' : 'grass');
    }
  // Hedge along the sides and the back.
  rect(g, 0, 0, w, 3, 'leaf');
  rect(g, 0, 0, 2, h, 'leaf');
  rect(g, w - 2, 0, 2, h, 'leaf');
  for (let x = 1; x < w; x += 3) rect(g, x, 2, 1, 1, 'grassDk');
  // Flower beds.
  const beds: PaletteName[] = ['pink', 'red', 'yellow', 'paper', 'lilac'];
  for (let k = 0; k < Math.floor((w * h) / 90); k++) {
    const x = 3 + Math.floor(hash(k + seed, w + 5) * (w - 8));
    const y = 4 + Math.floor(hash(w + seed, k + 9) * Math.max(1, h - 8));
    rect(g, x, y, 3, 2, 'grassDk');
    px(g, x, y, beds[(k + seed) % beds.length]!);
    px(g, x + 2, y + 1, beds[(k + seed + 2) % beds.length]!);
  }
  // A lemon tree in big enough gardens.
  if (h >= 22 && w >= 28) {
    const tx = seed === 1 ? w - 12 : 10;
    const ty = Math.floor(h / 2);
    g.globalAlpha = 0.3;
    rect(g, tx - 4, ty + 4, 11, 3, 'ink');
    g.globalAlpha = 1;
    for (let y = -6; y <= 5; y++)
      for (let x = -6; x <= 6; x++) {
        if (x * x + y * y * 1.2 > 36) continue;
        const v = (x + y) / 9 + hash(x + tx, y + ty) * 0.4;
        rect(g, tx + x, ty + y, 1, 1, v < -0.35 ? 'lime' : v < 0.25 ? 'grass' : 'leaf');
      }
    for (const [dx, dy] of [[-3, -2], [2, 1], [-1, 3], [3, -3]] as const) px(g, tx + dx, ty + dy, 'yellow');
  }
}

/** The sign a shop shows in this era: its own, the robot repair shop, or the franchise. */
function shopStyle(b: BuildingDef, stage: number, roll: (salt: number) => number): ShopStyle | undefined {
  const base = SHOPS[b.kind];
  if (!base || LANDMARK_SHOPS.has(b.kind)) return base;
  if (stage >= STAGE.franquicia && roll(3) < 0.6) return BRAND_SHOP;
  if (stage >= STAGE.robots && roll(4) < 0.4) return ROBOT_SHOP;
  return base;
}

/** `win` (0..1, per building) picks the ground-floor windows: reja and geraniums, closed persianas, or a roller blind. */
function facadeTile(b: BuildingDef, col: number, floorFromTop: number, ground: boolean, win = 0, crown = 0): { key: string; matrix: Matrix } {
  const isShop = b.kind in SHOPS;
  if (ground) {
    if (col === b.door) {
      if (isShop) return { key: 'shopdoor', matrix: T.SHOP_DOOR };
      if (b.kind === 'edificio') return { key: 'aptdoor', matrix: T.DOOR_APT };
      if (b.kind === 'ph') return { key: 'gate', matrix: T.DOOR_GATE };
      return { key: 'door', matrix: T.DOOR };
    }
    if (isShop) return { key: 'shopfront', matrix: T.SHOPFRONT };
    if (b.kind === 'edificio') return { key: 'winRoller', matrix: T.WINDOW_ROLLER };
    // Casas chorizo alternate: the window boxes on one, persianas shut on the next.
    const v = (win * 3 + (b.w >= 3 && col % 2 ? 1 : 0)) % 3;
    return v < 1 ? { key: 'window', matrix: T.WINDOW } : v < 2 ? { key: 'winShut', matrix: T.WINDOW_SHUTTERS } : { key: 'winRoller', matrix: T.WINDOW_ROLLER };
  }
  if (b.kind === 'edificio') {
    return (col + floorFromTop) % 2 === 0
      ? { key: 'balcony', matrix: T.BALCONY }
      : { key: 'upper', matrix: T.WINDOW_UPPER };
  }
  if (isShop) {
    return floorFromTop === 0 && b.floors > 2 ? { key: 'upper', matrix: T.WINDOW_UPPER } : { key: 'wall', matrix: T.WALL_UPPER };
  }
  // Houses: the top row is the pretil (balustrade or solid), rows in between are a planta alta.
  if (floorFromTop === 0) return crown < 0.65 ? { key: 'crownB', matrix: T.PARAPET_BALUS } : { key: 'crownS', matrix: T.PARAPET_SOLID };
  return col % 2 === 0 ? { key: 'upper', matrix: T.WINDOW_UPPER } : { key: 'balcony', matrix: T.BALCONY };
}

function bakeShop(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  shop: ShopStyle,
  top: number,
  bottom: number,
  stage: number,
  kit: Kit,
  hdFront = false,
): void {
  // An HD front has its own awning and display: only the sign board goes over it.
  if (!hdFront) bakeShopFront(ctx, b, shop, bottom, kit);
  // HD: the 16px sign, Scale2x'd (smooth lettering among the 32px art).
  if (AUDIT && !(HD && hdFront)) noteLeftover('sign', `shop sign ${b.style ?? ''}${b.kind} '${shop.sign}'`, b.x, bottom);
  if (HD && hdFront) {
    // HD front: the sign drawn at half size (its pixels are HD pixels), on the front's own name board.
    const cx = b.x * TILE + (b.w * TILE) / 2;
    ctx.save();
    ctx.translate(cx, bottom * TILE + 3);
    ctx.scale(0.5, 0.5);
    ctx.translate(-cx, -((bottom - 1) * TILE + 10.5));
    bakeShopSign(ctx, b, shop, top, bottom, stage);
    ctx.restore();
  } else if (HD) paintSmooth(ctx, b.x * TILE - 32, (bottom - 1) * TILE, b.w * TILE + 64, TILE + 4, (g) => bakeShopSign(g, b, shop, top, bottom, stage));
  else bakeShopSign(ctx, b, shop, top, bottom, stage);
}

function bakeShopFront(ctx: CanvasRenderingContext2D, b: BuildingDef, shop: ShopStyle, bottom: number, kit: Kit): void {
  const awningLegend: Legend = { '1': shop.awning[0], '2': shop.awning[1] };
  const ax = b.x * TILE;
  const ay = bottom * TILE;
  const awning = kit.img(`awning-${shop.awning.join('-')}`, T.AWNING, awningLegend);
  ctx.globalAlpha = 0.28;
  rect(ctx, ax, ay + T.AWNING.length - 1, b.w * TILE, 2, 'ink');
  ctx.globalAlpha = 1;
  for (let i = 0; i < b.w; i++) ctx.drawImage(awning, ax + i * TILE, ay);
  // The verdulería sets out its cajones de fruta under the awning.
  if (b.kind === 'verduleria' && shop === SHOPS.verduleria) {
    for (let i = 0; i < b.w; i++) {
      if (i === b.door) continue;
      const f1 = T.FRUITS[(b.x + i * 2) % T.FRUITS.length]!;
      const f2 = T.FRUITS[(b.x + i * 2 + 1) % T.FRUITS.length]!;
      const legend: Legend = { a: f1[0], A: f1[1], e: f2[0], E: f2[1], d: 'sand', D: 'brown' };
      ctx.drawImage(kit.img(`fruit-${f1[0]}-${f2[0]}`, T.FRUIT_CRATES, legend), ax + i * TILE, ay + TILE - T.FRUIT_CRATES.length);
    }
  }
}

function bakeShopSign(ctx: CanvasRenderingContext2D, b: BuildingDef, shop: ShopStyle, top: number, bottom: number, stage: number): void {
  const ax = b.x * TILE;
  // Sign board on the floor above the shop.
  const signRow = bottom - 1;
  if (signRow < top) return;
  const brand = shop.sign === BRAND_SIGN;
  const room = b.w * TILE - 2;
  const logoOnly = brand && BRAND_W + 6 > room;
  const tw = brand ? (logoOnly ? 11 : BRAND_W) : measureText(shop.sign);
  // A word wider than the front (PANADERÍA on a 2-bay shop) overhangs the neighbours a little rather than lose letters.
  const bw = brand ? Math.min(room, tw + 6) : tw + 6;
  const bx = ax + Math.floor((b.w * TILE - bw) / 2);
  const by = signRow * TILE + 5;
  if (!brand && shop === SHOPS[b.kind] && FILETE.has(b.kind)) {
    fileteSign(ctx, shop.sign, bx, by, bw, stage >= STAGE.clones);
    return;
  }
  // Clones era: neon outlines on the signs.
  rect(ctx, bx, by, bw, 11, stage >= STAGE.clones ? 'lilac' : 'ink');
  rect(ctx, bx + 1, by + 1, bw - 2, 9, shop.board ?? 'paper');
  const tx = bx + Math.floor((bw - tw) / 2);
  if (!brand) drawText(ctx, shop.sign, tx, by + 1, PALETTE[shop.ink]);
  else if (logoOnly) {
    mask(ctx, E.PAW_LOGO, tx, by + 3, shop.ink);
    mask(ctx, E.REGISTERED, tx + 6, by + 2, shop.ink);
  } else drawBrand(ctx, tx, by + 1, shop.ink);
}

/** Porteño shops whose sign is painted in fileteado. */
const FILETE: ReadonlySet<BuildingKind> = new Set(['kiosco', 'cafe', 'panaderia']);

/**
 * Fileteado porteño sign: black board, a double filete border, coloured
 * scrolls in the corners and yellow lettering with a red shadow.
 */
function fileteSign(ctx: CanvasRenderingContext2D, text: string, bx: number, by: number, bw: number, neon: boolean): void {
  const x = bx - 2;
  const y = by - 1;
  const w = bw + 4;
  const h = 13;
  rect(ctx, x, y, w, h, neon ? 'lilac' : 'night');
  rect(ctx, x + 1, y + 1, w - 2, h - 2, 'ink');
  // Filete lines: a red frame with a yellow pinstripe.
  rect(ctx, x + 2, y + 2, w - 4, 1, 'red');
  rect(ctx, x + 2, y + h - 3, w - 4, 1, 'red');
  for (let i = x + 5; i < x + w - 5; i += 2) px(ctx, i, y + 1, 'yellow'), px(ctx, i + 1, y + h - 2, 'yellow');
  // Scrolls (rulos) in the corners: celeste, green and a red bud.
  const curl = (cx: number, cy: number, dir: 1 | -1) => {
    px(ctx, cx, cy, 'celeste');
    px(ctx, cx + dir, cy, 'celeste');
    px(ctx, cx + dir, cy + 1, 'grass');
    px(ctx, cx, cy + 2, 'grass');
    px(ctx, cx + dir * 2, cy + 2, 'red');
  };
  curl(x + 1, y + 1, 1);
  curl(x + w - 2, y + 1, -1);
  curl(x + 1, y + h - 4, 1);
  curl(x + w - 2, y + h - 4, -1);
  const tx = bx + Math.floor((bw - measureText(text)) / 2);
  drawText(ctx, text, tx + 1, by + 2, PALETTE.red);
  drawText(ctx, text, tx, by + 1, PALETTE.yellow);
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, c: PaletteName): void {
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(x, y, 1, 1);
}

/** "PASEADOR®", with the font's text plus a hand-drawn ® mark. */
const BRAND_W = measureText('PASEADOR') + 1 + 5;
function drawBrand(ctx: CanvasRenderingContext2D, x: number, y: number, ink: PaletteName): void {
  drawText(ctx, 'PASEADOR', x, y, PALETTE[ink]);
  mask(ctx, E.REGISTERED, x + BRAND_W - 5, y, ink);
}

/** Paint a '#' mask matrix in one colour. */
function mask(ctx: CanvasRenderingContext2D, m: Matrix, x: number, y: number, c: PaletteName): void {
  ctx.fillStyle = PALETTE[c];
  m.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(x + i, y + j, 1, 1);
  });
}

/** Nordelta on: "VENDE" / "VENDIDO" boards on some houses' parapet walls. */
function bakeForSale(ctx: CanvasRenderingContext2D, b: BuildingDef, top: number, stage: number, roll: (salt: number) => number): void {
  if ((b.kind !== 'casa' && b.kind !== 'ph') || b.floors < 2) return;
  const r = roll(2);
  const sold = r >= 0.1 || stage >= STAGE.franquicia;
  if (r >= 0.2 || (sold && b.w < 3)) return;
  const text = sold ? 'VENDIDO' : 'VENDE';
  const tw = measureText(text);
  const bw = tw + 4;
  if (bw > b.w * TILE - 2) return;
  const bx = b.x * TILE + Math.floor((b.w * TILE - bw) / 2);
  const by = top * TILE + 4;
  rect(ctx, bx, by, bw, 9, 'ink');
  rect(ctx, bx + 1, by + 1, bw - 2, 7, sold ? 'yellow' : 'paper');
  drawText(ctx, text, bx + 2, by, PALETTE[sold ? 'ink' : 'red']);
}

/** Clones era: a neon tube under the cornice. */
function bakeNeon(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, warm: boolean): void {
  rect(ctx, x + 1, y, w - 2, 1, warm ? 'rose' : 'lilac');
  rect(ctx, x + 1, y + 1, w - 2, 1, warm ? 'brick' : 'lilacDk');
  for (let i = x + 2; i < x + w - 2; i += 3) rect(ctx, i, y, 1, 1, 'paper');
}

/** A canvas, or an HD sprite with its size in world px (half its pixels). */
type Spr = HTMLCanvasElement | { src: CanvasImageSource; width: number; height: number };
const blit = (ctx: CanvasRenderingContext2D, c: Spr, x: number, y: number): void => {
  if (c instanceof HTMLCanvasElement) ctx.drawImage(c, x, y);
  else ctx.drawImage(c.src, x, y, c.width, c.height);
};
/** HD: a PixelLab rooftop sprite of this kind in place of the 16px one (kept when there is none). */
const hdRoof = (c: HTMLCanvasElement, kind: string, r: number): Spr => {
  const im = HD ? hdPool(kind, r) : undefined;
  if (AUDIT && !im) noteLeftover('roof', `hdroof-${kind} pool missing`);
  return im ? { src: im, width: im.width / 2, height: im.height / 2 } : c;
};

function bakeRoofProps(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  img: Img,
  avoid: Spot | null = null,
): void {
  const draw = (c: HTMLCanvasElement, x: number, y: number) => {
    if (avoid && x < avoid.x + avoid.w && x + c.width > avoid.x && y < avoid.y + avoid.h && y + c.height > avoid.y) return;
    ctx.drawImage(c, x, y);
  };
  if (b.tank && rh >= 12) {
    const tank = img('tank', P.WATER_TANK, P.WATER_TANK_LEGEND);
    draw(tank, rx + rw - tank.width - 4, ry + 4);
  }
  if (b.laundry && rh >= 10 && rw >= 20) {
    const line = img('laundry', P.LAUNDRY, P.LAUNDRY_LEGEND);
    draw(line, rx + 4, ry + Math.min(rh - line.height - 2, 8));
  }
  if (b.grill && rh >= 16) {
    const grill = img('parrilla', P.PARRILLA, P.PARRILLA_LEGEND);
    draw(grill, rx + 5, ry + rh - grill.height - 4);
  }
  if (b.plants && rh >= 12) {
    const plants = img('plants', P.PLANTS, P.PLANTS_LEGEND);
    draw(plants, rx + Math.floor((rw - plants.width) / 2), ry + rh - plants.height - 3);
  }
}

interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Rooftops from Nordelta on. The newest era's gadgets claim space first, then
 * the classic tank / laundry / parrilla / plants fill what is left, so each
 * era reads on the roofs without losing the barrio.
 */
function bakeEraRoof(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  stage: number,
  roll: (salt: number) => number,
  kit: Kit,
  tower = false,
  avoid: Spot | null = null,
): void {
  const { img } = kit;
  const x0 = rx + 3;
  const x1 = rx + rw - 3;
  const y0 = ry + 4;
  const y1 = ry + rh - 1;
  // The patio (if any) is kept clear; with no room left the gadgets just do not fit.
  const used: Spot[] = avoid ? [avoid] : [];
  const fits = (x: number, y: number, w: number, h: number): boolean =>
    x >= x0 && y >= y0 && x + w <= x1 && y + h <= y1 &&
    used.every((u) => x >= u.x + u.w + 1 || x + w + 1 <= u.x || y >= u.y + u.h + 1 || y + h + 1 <= u.y);
  const placed: { c: Spr; s: Spot }[] = [];
  let n = 0;
  /** Place `c` at `prefer`, else at the free spot nearest a seeded point of the roof. */
  const put = (c: Spr, prefer?: [number, number]): Spot | null => {
    const w = c.width;
    const h = c.height;
    let at: [number, number] | null = prefer && fits(prefer[0], prefer[1], w, h) ? prefer : null;
    if (!at) {
      const tx = x0 + roll(40 + n) * (x1 - x0 - w);
      const ty = y0 + roll(60 + n) * (y1 - y0 - h);
      let best = Infinity;
      for (let y = y0; y + h <= y1; y += 2) {
        for (let x = x0; x + w <= x1; x += 2) {
          const d = Math.abs(x - tx) + Math.abs(y - ty);
          if (d < best && fits(x, y, w, h)) {
            best = d;
            at = [x, y];
          }
        }
      }
    }
    n++;
    if (!at) return null;
    const s = { x: at[0], y: at[1], w, h };
    used.push(s);
    placed.push({ c, s });
    return s;
  };
  const flat = b.roof === 'gray';
  const tall = b.kind === 'edificio';

  // Newest era first.
  if (stage >= STAGE.clones) {
    const r = roll(16);
    if (r < 0.3) put(hdRoof(img('dome', E.DOME, E.DOME_LEGEND), 'dome', roll(91)));
    else if (r < 0.55) put(hdRoof(img('vat', E.VAT, E.VAT_LEGEND), 'vat', roll(92)));
  }
  if (stage >= STAGE.franquicia && roll(15) < 0.3) put(billboard(kit, rw >= 48));
  if (stage >= STAGE.drones && flat && roll(13) < 0.55) put(hdRoof(img('helipad', E.HELIPAD, E.HELIPAD_LEGEND), 'helipad', roll(88)));
  if (tower || (stage >= STAGE.drones && roll(14) < 0.45)) {
    const ant = hdRoof(img('antenna', E.ANTENNA, E.ANTENNA_LEGEND), 'antenna', roll(93));
    put(ant, [x1 - ant.width, y0]);
  }
  if (stage >= STAGE.globos && flat && b.kind !== 'casa' && roll(12) < 0.45) put(hdRoof(img('mast', E.MAST, E.MAST_LEGEND), 'mast', roll(94)));
  const solar: Spot[] = [];
  if (stage >= STAGE.robots && roll(11) < 0.55) {
    const panel = img('solar', E.SOLAR, E.SOLAR_LEGEND);
    for (let i = rw >= 48 && rh >= 32 ? 2 : 1; i > 0; i--) {
      const s = put(hdRoof(panel, 'solar', roll(89 + i)));
      if (s) solar.push(s);
    }
  }
  if (stage >= STAGE.nordelta && !tall && roll(10) < 0.2) put(hdRoof(img('pool', E.POOL, E.POOL_LEGEND), 'pool', roll(95)));

  // The barrio's own rooftop life, where it still fits (HD: PixelLab sprites, art/hd/hdroof-*).
  if (b.tank && rh >= 12) {
    const tank = hdRoof(img('tank', P.WATER_TANK, P.WATER_TANK_LEGEND), 'tank', roll(71));
    put(tank, [rx + rw - tank.width - 4, ry + 4]);
  }
  if (HD && flat && rh >= 20 && rw >= 24) put(hdRoof(img('tank', P.WATER_TANK, P.WATER_TANK_LEGEND), 'sky', roll(72)));
  if (b.laundry && rh >= 10 && rw >= 20) {
    const line = hdRoof(img('laundry', P.LAUNDRY, P.LAUNDRY_LEGEND), 'laundry', roll(73));
    put(line, [rx + 4, ry + Math.min(rh - line.height - 2, 8)]);
  }
  if (b.grill && rh >= 16) {
    const grill = hdRoof(img('parrilla', P.PARRILLA, P.PARRILLA_LEGEND), 'grill', roll(74));
    put(grill, [rx + 5, ry + rh - grill.height - 4]);
  }
  if ((b.plants || (stage >= STAGE.nordelta && roll(9) < 0.3)) && rh >= 12) {
    const plants = hdRoof(img('plants', P.PLANTS, P.PLANTS_LEGEND), 'plants', roll(75));
    put(plants, [rx + Math.floor((rw - plants.width) / 2), ry + rh - plants.height - 3]);
  }
  // HD: split-unit condensers, the azotea's newest crop (more on apartment blocks).
  if (HD && rh >= 12) {
    const units = (tall ? 2 : 0) + (roll(76) < 0.6 ? 1 : 0) + (flat && roll(77) < 0.4 ? 1 : 0);
    for (let k = 0; k < units; k++) put(hdRoof(img('tank', P.WATER_TANK, P.WATER_TANK_LEGEND), 'ac', roll(78 + k)));
  }

  // Robots era: the panels are wired across the roofs, next door and down the facade.
  solar.forEach((s, i) => {
    if (i === 0 && roll(17) < 0.5) rect(ctx, s.x + s.w, s.y + 4, rx + rw - s.x - s.w, 1, 'night');
    rect(ctx, s.x + 7, s.y + s.h, 1, Math.max(0, ry + rh - s.y - s.h), 'night');
  });
  for (const { c, s } of placed) blit(ctx, c, s.x, s.y);
  // Drones era: beacon lights on the corners of tall buildings.
  if ((stage >= STAGE.drones && tall) || tower) {
    const beacon = hdRoof(img('beacon', E.BEACON, E.BEACON_LEGEND), 'beacon', 0);
    blit(ctx, beacon, rx, ry);
    blit(ctx, beacon, rx + rw - beacon.width, ry);
  }
}

/** Franquicia era: a rooftop billboard on legs. */
function billboard(kit: Kit, wide: boolean): Spr {
  const w = wide ? BRAND_W + 6 : 17;
  // HD: painted at twice the resolution (thin frame, shaded panel, the brand at half size in HD pixels).
  if (HD) {
    const W = w * 2;
    const c = kit.once(`hdbillboard-${wide ? 'w' : 'n'}`, W, 30, (g) => {
      // Steel legs with a lit edge and a cross brace.
      for (const lx of [5, W - 8]) {
        rect(g, lx, 21, 3, 9, 'slate');
        rect(g, lx, 21, 1, 9, 'fog');
      }
      g.fillStyle = 'rgba(40, 36, 48, 0.7)';
      g.fillRect(8, 25, W - 16, 1);
      // Catwalk under the panel.
      rect(g, 2, 21, W - 4, 2, 'ink');
      g.fillStyle = 'rgba(200, 196, 190, 0.5)';
      g.fillRect(3, 21, W - 6, 1);
      // Panel: thin dark frame, lit top, warm shade towards the bottom.
      rect(g, 0, 0, W, 21, 'ink');
      rect(g, 1, 1, W - 2, 19, 'yellow');
      g.fillStyle = 'rgba(255, 255, 235, 0.35)';
      g.fillRect(1, 1, W - 2, 2);
      g.fillStyle = 'rgba(200, 110, 30, 0.18)';
      g.fillRect(1, 12, W - 2, 6);
      rect(g, 1, 18, W - 2, 2, 'orange');
      if (wide) drawBrand(g, Math.floor((W - BRAND_W) / 2), 7, 'navy');
      else {
        mask(g, E.PAW_LOGO, Math.floor(W / 2) - 6, 7, 'navy');
        mask(g, E.REGISTERED, Math.floor(W / 2) + 1, 6, 'navy');
      }
      // Two spotlights on the catwalk.
      for (const lx of [Math.floor(W / 4), Math.floor((3 * W) / 4)]) rect(g, lx, 20, 2, 1, 'paper');
    });
    return { src: c, width: w, height: 15 };
  }
  return kit.once(`billboard-${wide ? 'w' : 'n'}`, w, 15, (c) => {
    rect(c, 3, 10, 1, 5, 'slate');
    rect(c, w - 4, 10, 1, 5, 'slate');
    rect(c, 0, 0, w, 11, 'ink');
    rect(c, 1, 1, w - 2, 9, 'yellow');
    rect(c, 1, 9, w - 2, 1, 'orange');
    if (wide) drawBrand(c, 3, 1, 'navy');
    else {
      mask(c, E.PAW_LOGO, 3, 3, 'navy');
      mask(c, E.REGISTERED, 9, 2, 'navy');
    }
  });
}

/** A grown glass tower: curtain-wall facade, sleek parapet, spire with beacons. */
function bakeTower(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  roofY: number,
  top: number,
  bottom: number,
  stage: number,
  roll: (salt: number) => number,
  kit: Kit,
): void {
  const { img } = kit;
  const roof = img('roofGray', T.ROOF_GRAY, T.ROOF_GRAY_LEGEND);
  for (let y = roofY; y < top; y++) for (let x = b.x; x < b.x + b.w; x++) ctx.drawImage(roofTile(false, b.x, roofY, x, y) ?? roof, x * TILE, y * TILE, TILE, TILE);
  const rx = b.x * TILE;
  const ry = roofY * TILE;
  const rw = b.w * TILE;
  const rh = (top - roofY) * TILE;
  if (rh > 0) {
    rect(ctx, rx, ry, rw, 2, 'paper');
    rect(ctx, rx, ry, 2, rh, 'paper');
    rect(ctx, rx + rw - 2, ry, 2, rh, 'stone');
    rect(ctx, rx, ry + 2, rw, 1, 'fog');
    bakeEraRoof(ctx, b, rx, ry, rw, rh, stage, roll, kit, true);
  }
  // HD: a whole PixelLab tower front (fac-torre_edificio-..., render/hdFacades.ts) instead of the glass tiles.
  const hdFront = HD ? hdFacade(b, roll(37)) : null;
  if (hdFront) drawHdFacade(ctx, hdFront, rx, top * TILE, rw, b.floors * TILE);
  else for (let fy = top; fy <= bottom; fy++) {
    for (let i = 0; i < b.w; i++) {
      let key: string;
      let m: Matrix;
      if (fy === bottom) [key, m] = i === b.door ? ['glassDoor', E.GLASS_DOOR] : ['glassLobby', E.GLASS_LOBBY];
      else {
        const v = (i + fy * 2) % E.GLASS.length;
        [key, m] = [`glass${v}`, E.GLASS[v]!];
      }
      ctx.drawImage(img(key, m, E.GLASS_LEGEND), (b.x + i) * TILE, fy * TILE);
    }
  }
  rect(ctx, rx, top * TILE, 1, b.floors * TILE, 'ink');
  if (!hdFront) for (let i = 0; i < b.w; i++) ctx.drawImage(img('glassCornice', E.GLASS_CORNICE, E.GLASS_LEGEND), rx + i * TILE, top * TILE);
  if (stage >= STAGE.clones && roll(5) < 0.5) bakeNeon(ctx, rx, top * TILE + 3, rw, roll(8) < 0.5);
}

/** Espacio era: a launch pad in the middle of a plaza or park. */
function bakeLaunchPad(ctx: CanvasRenderingContext2D, r: TileRect, kit: Kit): void {
  const rx = Math.min(r.w * 8 - 16, 40);
  const ry = Math.min(r.h * 8 - 14, 30);
  if (rx < 8 || ry < 8) return;
  const cx = Math.round((r.x + r.w / 2) * TILE);
  const cy = Math.round((r.y + r.h / 2) * TILE);
  if (HD) {
    // HD: the same pad drawn at twice the resolution (a smooth rim, fine hazard stripes), at the same world size.
    const big = kit.img(`hdpad-${rx}-${ry}`, E.launchPadMatrix(rx * 2, ry * 2), E.LAUNCH_PAD_LEGEND);
    ctx.drawImage(big, cx - rx, cy - ry, big.width / 2, big.height / 2);
  } else ctx.drawImage(kit.img(`pad-${rx}-${ry}`, E.launchPadMatrix(rx, ry), E.LAUNCH_PAD_LEGEND), cx - rx, cy - ry);
  const beacon = hdRoof(kit.img('beacon', E.BEACON, E.BEACON_LEGEND), 'beacon', 0);
  for (const [dx, dy] of [[-rx, 0], [rx, 0], [0, -ry], [0, ry]] as const) blit(ctx, beacon, cx + dx - 1, cy + dy - 1);
}

/**
 * Espacio era: the space elevator. Its ground station sits on the rooftop of
 * the area's northernmost central block, and the tether climbs straight off
 * the top of the map.
 */
function bakeTether(ctx: CanvasRenderingContext2D, loc: LocationDef, area: AreaDef, kit: Kit): void {
  const a = area.rect;
  const acx = a.x + a.w / 2;
  let best: BlockDef | null = null;
  let bestScore = Infinity;
  for (const block of loc.blocks) {
    const cx = block.x + block.w / 2;
    if (cx < a.x || cx >= a.x + a.w || block.y < a.y || block.y >= a.y + a.h) continue;
    if (block.buildings.every((b) => b.style && b.style !== TORRE)) continue;
    const score = block.y * 1000 + Math.abs(cx - acx);
    if (score < bestScore) {
      bestScore = score;
      best = block;
    }
  }
  if (!best) return;
  const x = Math.round((best.x + best.w / 2) * TILE);
  const yTop = a.y * TILE;
  const yBase = best.y * TILE + 14;
  const len = yBase - yTop;
  // HD (tools/pixellab/terrain_hd.py): the ribbon, its climbers and the ground station as 32px art.
  const rib = HD ? groundTex('era-tether') : undefined;
  const ribPat = rib && groundTex('era-climber') && groundTex('era-tetherbase') && ctx.createPattern(rib, 'repeat-y');
  if (ribPat) {
    ribPat.setTransform(new DOMMatrix().translate(x - 3.5, yTop).scale(0.5));
    ctx.fillStyle = ribPat;
    ctx.fillRect(x - 3.5, yTop, 7, len);
    for (const f of [0.25, 0.65]) if (len > 40) drawGroundSprite(ctx, 'era-climber', x - 4, yTop + Math.round(len * f));
    drawGroundSprite(ctx, 'era-tetherbase', x - 11.5, yBase - 6.5);
    return;
  }
  rect(ctx, x - 3, yTop, 7, len, 'night');
  rect(ctx, x - 2, yTop, 5, len, 'fog');
  rect(ctx, x - 1, yTop, 2, len, 'paper');
  rect(ctx, x + 1, yTop, 1, len, 'celeste');
  for (let y = yBase - 10; y > yTop; y -= 8) rect(ctx, x - 2, y, 5, 1, 'stone');
  const climber = kit.img('climber', E.CLIMBER, E.CLIMBER_LEGEND);
  for (const f of [0.25, 0.65]) if (len > 40) ctx.drawImage(climber, x - 3, yTop + Math.round(len * f));
  const base = kit.img('tetherBase', E.TETHER_BASE, E.TETHER_BASE_LEGEND);
  ctx.drawImage(base, x - Math.floor(base.width / 2), yBase - Math.floor(base.height / 2));
  rect(ctx, x - 1, yBase - 6, 3, 6, 'fog');
  rect(ctx, x, yBase - 6, 1, 6, 'paper');
}

/**
 * The railway between neighbourhoods: gravel, sleepers and two rails running
 * north-south in the middle tile, with a wire fence on both edges.
 */
function bakeRail(ctx: CanvasRenderingContext2D, x: number, y: number, westEdge: boolean, eastEdge: boolean): void {
  const px = x * TILE;
  const py = y * TILE;
  // HD (tools/pixellab/terrain_hd.py): ballast, the track on its sleepers, the wire fences.
  if (HD && drawGroundCell(ctx, x % 5 === 2 || x % 5 === 4 ? 'rail-track' : 'rail-bed', x, y)) {
    if (westEdge) drawGroundCell(ctx, 'rail-fenceW', x, y);
    if (eastEdge) drawGroundCell(ctx, 'rail-fenceE', x, y);
    return;
  }
  rect(ctx, px, py, TILE, TILE, 'stone');
  for (let i = 0; i < 6; i++) {
    const h = hash(x * 7 + i, y * 13 + i);
    rect(ctx, px + Math.floor(h * 15), py + Math.floor(hash(x + i, y * 3) * 15), 1, 1, h < 0.5 ? 'fog' : 'slate');
  }
  if (x % 5 === 2 || x % 5 === 4) {
    // Sleepers every 4 px, rails on top.
    for (let j = 0; j < TILE; j += 4) rect(ctx, px, py + j, TILE, 2, 'brownDk');
    rect(ctx, px + 3, py, 1, TILE, 'fog');
    rect(ctx, px + 4, py, 1, TILE, 'slate');
    rect(ctx, px + 11, py, 1, TILE, 'fog');
    rect(ctx, px + 12, py, 1, TILE, 'slate');
  }
  if (westEdge) {
    rect(ctx, px, py, 1, TILE, 'slate');
    for (let j = 0; j < TILE; j += 4) rect(ctx, px + 1, py + j, 1, 2, 'fog');
  }
  if (eastEdge) {
    rect(ctx, px + TILE - 1, py, 1, TILE, 'slate');
    for (let j = 0; j < TILE; j += 4) rect(ctx, px + TILE - 2, py + j, 1, 2, 'fog');
  }
}

/**
 * A paso a nivel: asphalt across the tracks, the two rails flush with it, a
 * yellow-and-black stripe where the barrier comes down.
 */
function bakeCrossing(ctx: CanvasRenderingContext2D, x: number, y: number, img: Img): void {
  const px = x * TILE;
  const py = y * TILE;
  // HD: the HD asphalt with the rails set flush in it.
  if (HD && groundTex('rail-cross') && drawGroundCell(ctx, 'road-plain2', x, y)) {
    if (x % 5 === 2 || x % 5 === 4) drawGroundCell(ctx, 'rail-cross', x, y);
    return;
  }
  ctx.drawImage(img('asphalt', T.ASPHALT, T.ASPHALT_LEGEND), px, py);
  if (x % 5 === 2 || x % 5 === 4) {
    rect(ctx, px + 3, py, 2, TILE, 'slate');
    rect(ctx, px + 3, py, 1, TILE, 'fog');
    rect(ctx, px + 11, py, 2, TILE, 'slate');
    rect(ctx, px + 11, py, 1, TILE, 'fog');
  }
}

/** Paso a nivel barrier, foot at (x, y): post with its light and cross, the boom raised beside it. */
function bakeBarrier(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  // HD sprite (16x44 HD px, foot at 4,43).
  if (HD && drawGroundSprite(ctx, 'rail-barrier', x - 2, y - 21.5)) return;
  ctx.globalAlpha = 0.25;
  rect(ctx, x - 1, y - 1, 7, 2, 'ink');
  ctx.globalAlpha = 1;
  // Post with a red light and the cruz de San Andrés on top.
  rect(ctx, x, y - 12, 2, 12, 'night');
  rect(ctx, x + 1, y - 12, 1, 12, 'slate');
  px(ctx, x - 1, y - 9, 'red');
  for (let i = 0; i < 5; i++) {
    px(ctx, x - 1 + i, y - 18 + i, 'paper');
    px(ctx, x + 3 - i, y - 18 + i, 'paper');
  }
  px(ctx, x + 1, y - 16, 'red');
  // The boom, raised: red and white bands, a counterweight at the pivot.
  rect(ctx, x + 2, y - 6, 3, 3, 'slate');
  for (let j = 0; j < 22; j++) px(ctx, x + 3, y - 7 - j, Math.floor(j / 3) % 2 ? 'paper' : 'red');
  px(ctx, x + 4, y - 7, 'night');
}

/** Deterministic 0..1 noise per tile, so the map looks the same every time. */
function hash(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: PaletteName): void {
  ctx.fillStyle = PALETTE[c];
  ctx.fillRect(x, y, w, h);
}
