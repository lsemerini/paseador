import type Phaser from 'phaser';
import { FONT_CELL_H, FONT_LETTER_SPACING, FONT_LINE_HEIGHT, FONT_SPACE, GLYPHS } from './font';
import type { Matrix } from './pixelMatrix';
import * as P from './sprites/props';
import { BREED_IDS, COLLAR_COLORS, DOG_ART, dogFrames, dogLegend, type BreedId } from './sprites/dogs';
import { WALKER_LEGEND, walkerFrames } from './sprites/walker';
import { registerSheet } from './textureFactory';

/** Texture keys used across the game. */
export const TEX = {
  walker: 'walker',
  dog: (breed: BreedId, collar: number) => `dog-${breed}-${collar}`,
  tree: 'tree',
  jacaranda: 'jacaranda',
  lamp: 'lamp',
  bench: 'bench',
  flagpole: 'flagpole',
  flag: 'flag',
  goal: 'goal',
  ball: 'ball',
  crates: 'crates',
  neighbor: 'neighbor-mate',
  taxi: 'taxi',
  colectivo: (i: number) => `colectivo-${i}`,
  pigeon: 'pigeon',
  poster: 'poster',
  shadowSmall: 'shadow-s',
  shadowLarge: 'shadow-l',
  heart: 'heart',
  dust: 'dust',
  petal: 'petal',
  paw: 'paw',
  world: 'world',
  font: 'baldosa',
} as const;

/** Waving flag: shift column groups up/down by a travelling wave. */
function waveFrames(m: Matrix, frames: number): string[][] {
  const w = m[0]!.length;
  const out: string[][] = [];
  for (let f = 0; f < frames; f++) {
    const rows = Array.from({ length: m.length + 2 }, () => Array<string>(w).fill('.'));
    for (let x = 0; x < w; x++) {
      const off = x < 2 ? 1 : 1 + Math.round(Math.sin((x / 3) - (f * Math.PI) / 2));
      for (let y = 0; y < m.length; y++) rows[y + off]![x] = m[y]![x]!;
    }
    out.push(rows.map((r) => r.join('')));
  }
  return out;
}

export function buildTextures(scene: Phaser.Scene): void {
  const ink = { outline: 'ink' as const };
  for (const breed of BREED_IDS) {
    const art = DOG_ART[breed];
    const frames = dogFrames(art);
    COLLAR_COLORS.forEach((collar, i) => registerSheet(scene, TEX.dog(breed, i), frames, dogLegend(art, collar), ink));
  }
  registerSheet(scene, TEX.walker, walkerFrames(), WALKER_LEGEND, ink);
  registerSheet(scene, TEX.tree, [P.TREE], P.TREE_LEGEND, ink);
  registerSheet(scene, TEX.jacaranda, [P.TREE], P.JACARANDA_LEGEND, ink);
  registerSheet(scene, TEX.lamp, [P.LAMP], P.LAMP_LEGEND);
  registerSheet(scene, TEX.bench, [P.BENCH], P.BENCH_LEGEND, ink);
  registerSheet(scene, TEX.flagpole, [P.FLAGPOLE], P.FLAGPOLE_LEGEND);
  registerSheet(scene, TEX.flag, waveFrames(P.FLAG, 4), P.FLAG_LEGEND);
  registerSheet(scene, TEX.goal, [P.GOAL], P.GOAL_LEGEND);
  registerSheet(scene, TEX.ball, [P.BALL], P.BALL_LEGEND, ink);
  registerSheet(scene, TEX.crates, [P.CRATES], P.CRATES_LEGEND, ink);
  registerSheet(scene, TEX.neighbor, P.NEIGHBOR_MATE, P.NEIGHBOR_LEGEND, ink);
  registerSheet(scene, TEX.taxi, P.TAXI, P.TAXI_LEGEND, ink);
  P.COLECTIVO_LEGENDS.forEach((legend, i) => registerSheet(scene, TEX.colectivo(i), P.COLECTIVO, legend, ink));
  registerSheet(scene, TEX.pigeon, P.PIGEON, P.PIGEON_LEGEND, ink);
  registerSheet(scene, TEX.poster, [P.POSTER], P.POSTER_LEGEND);
  registerSheet(scene, TEX.shadowSmall, [P.SHADOW_SMALL], P.SHADOW_LEGEND);
  registerSheet(scene, TEX.shadowLarge, [P.SHADOW_LARGE], P.SHADOW_LEGEND);
  registerSheet(scene, TEX.heart, [P.HEART], P.HEART_LEGEND, ink);
  registerSheet(scene, TEX.dust, [P.DUST], P.DUST_LEGEND);
  registerSheet(scene, TEX.petal, [P.PETAL], P.PETAL_LEGEND);
  registerSheet(scene, TEX.paw, [P.PAW_CURSOR], P.PAW_LEGEND, ink);
  registerFont(scene);
}

/** Build the pixel font atlas and register it as a Phaser bitmap font. */
function registerFont(scene: Phaser.Scene): void {
  const chars = Object.keys(GLYPHS);
  const cellW = 6;
  const cols = 16;
  const rows = Math.ceil(chars.length / cols);
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * FONT_CELL_H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  const texKey = `${TEX.font}-atlas`;
  const data: {
    font: string;
    size: number;
    lineHeight: number;
    chars: Record<number, unknown>;
  } = { font: TEX.font, size: FONT_CELL_H, lineHeight: FONT_LINE_HEIGHT, chars: {} };
  const texture = scene.textures.addCanvas(texKey, canvas)!;
  const tw = canvas.width;
  const th = canvas.height;

  chars.forEach((ch, i) => {
    const [top, ...glyphRows] = GLYPHS[ch]!;
    const gw = glyphRows[0]!.length;
    const x = (i % cols) * cellW;
    const y = Math.floor(i / cols) * FONT_CELL_H;
    glyphRows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) if (row[rx] === '#') ctx.fillRect(x + rx, y + top + ry, 1, 1);
    });
    const u0 = x / tw;
    const v0 = y / th;
    const u1 = (x + gw) / tw;
    const v1 = (y + FONT_CELL_H) / th;
    data.chars[ch.charCodeAt(0)] = {
      x, y, width: gw, height: FONT_CELL_H,
      centerX: Math.floor(gw / 2), centerY: FONT_CELL_H / 2,
      xOffset: 0, yOffset: 0, xAdvance: gw + FONT_LETTER_SPACING,
      data: {}, kerning: {}, u0, v0, u1, v1,
    };
    const frame = texture.add(ch, 0, x, y, gw, FONT_CELL_H);
    frame?.setUVs(gw, FONT_CELL_H, u0, v0, u1, v1);
  });
  data.chars[32] = {
    x: 0, y: 0, width: 0, height: 0, centerX: 0, centerY: 0, xOffset: 0, yOffset: 0,
    xAdvance: FONT_SPACE, data: {}, kerning: {}, u0: 0, v0: 0, u1: 0, v1: 0,
  };
  texture.refresh();
  scene.cache.bitmapFont.add(TEX.font, { data, texture: texKey, frame: null });
}
