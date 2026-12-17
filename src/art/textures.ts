import type Phaser from 'phaser';
import { FONT_CELL_H, FONT_LETTER_SPACING, FONT_LINE_HEIGHT, FONT_SPACE, GLYPHS } from './font';
import type { Matrix } from './pixelMatrix';
import type { PaletteName } from './palette';
import * as P from './sprites/props';
import { FLAG_IDS, FLAG_LEGEND, FLAGS, type FlagId } from './sprites/flags';
import { BREED_IDS, COLLAR_COLORS, DOG_ART, dogFrames, dogLegend, type BreedId } from './sprites/dogs';
import * as E from './sprites/empire';
import * as CT from './sprites/cities';
import * as BA from './sprites/ba';
import * as BARRIO_CABALLITO from './sprites/caballito';
import * as BARRIO_RECOLETA from './sprites/recoleta';
import * as BARRIO_BELGRANO from './sprites/belgrano';
import { allCritters, critterKey } from './critters';
import { registerPorteno } from './sprites/porteno';
import './sprites/sudamerica';
import { EMPLOYEE_LOOKS, WALKER_LEGEND, walkerFrames } from './sprites/walker';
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
  /** A country's flag on the flagpole (art/sprites/flags.ts). */
  flagOf: (id: FlagId) => `flag-${id}`,
  goal: 'goal',
  ball: 'ball',
  crates: 'crates',
  planter: 'planter',
  container: 'container',
  neighbor: 'neighbor-mate',
  taxi: 'taxi',
  colectivo: (i: number) => `colectivo-${i}`,
  pigeon: 'pigeon',
  poster: 'poster',
  busStop: 'bus-stop',
  fence: 'fence',
  shadow: (w: number, h: number) => `shadow-${w}x${h}`,
  emote: (name: string) => `emote-${name}`,
  heart: 'heart',
  check: 'check',
  homeArrow: 'home-arrow',
  hireHome: 'hire-home',
  coin: 'coin',
  icon: (name: string) => `icon-${name}`,
  employee: (i: number) => `employee-${i % EMPLOYEE_LOOKS.length}`,
  speaker: 'speaker',
  speakerOff: 'speaker-off',
  dust: 'dust',
  petal: 'petal',
  paw: 'paw',
  world: 'world',
  // Late game (empire).
  robot: 'robot',
  /** A robot on a recorded circuit: painted in employee i's colour (the hoodie it replaced, and its route line). */
  robotLook: (i: number) => `robot-${i % EMPLOYEE_LOOKS.length}`,
  /** A robot with no circuit yet: switched off, bare steel. */
  robotIdle: 'robot-idle',
  drone: 'drone',
  rocket: 'rocket',
  flame: 'flame',
  limo: 'limo',
  helmet: 'helmet',
  goldBone: 'gold-bone',
  banner: 'banner',
  balloon: 'balloon-0',
  balloonVariant: (i: number) => `balloon-${i % 3}`,
  font: 'baldosa',
  // Franchise cities (keys also used by world/cities/kit.ts VEHICLES).
  palm: 'palm',
  stall: (i: number) => `stall-${i % 3}`,
  coco: 'coco',
  quiltro: (i: number) => `quiltro-${i % 3}`,
  paraglider: (i: number) => `paraglider-${i % 3}`,
  car: (i: number) => `car-${i % 5}`,
  bike: (i: number) => `bike-${i % 3}`,
  transmilenio: 'transmilenio',
  // Buenos Aires life around the landmarks (world/baLandmarks.ts).
  cow: 'cow',
  swan: 'swan',
  sailboat: 'sailboat',
  kayak: 'kayak',
  lancha: 'lancha',
  choripan: 'choripan',
  pack: 'pack-walker',
} as const;

/** Employee i's colour: their hoodie, their circuit's dashed line and, as a robot, its paint. */
export const employeeColor = (i: number): PaletteName => EMPLOYEE_LOOKS[i % EMPLOYEE_LOOKS.length]!.j!;

/**
 * What employee i looks like: a person in their hoodie; from the Robots era a
 * robot, painted in their colour while it walks a recorded circuit, bare and
 * switched off while it has none.
 */
export function employeeTexture(i: number, robot: boolean, routed: boolean): string {
  if (!robot) return TEX.employee(i);
  return routed ? TEX.robotLook(i) : TEX.robotIdle;
}

/** Contact shadow sizes in use (width x height). */
export const SHADOW_SIZES = [
  [9, 3], [12, 4], [14, 4], [20, 6], [22, 5], [26, 5], [40, 6], [8, 3], [16, 4], [66, 6],
] as const;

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
  EMPLOYEE_LOOKS.forEach((look, i) => registerSheet(scene, TEX.employee(i), walkerFrames(), { ...WALKER_LEGEND, ...look }, ink));
  // Environment props are left without outlines so characters stay the most prominent thing.
  registerSheet(scene, TEX.tree, [P.TREE], P.TREE_LEGEND);
  registerSheet(scene, TEX.jacaranda, [P.JACARANDA], P.JACARANDA_LEGEND);
  registerSheet(scene, TEX.lamp, [P.LAMP], P.LAMP_LEGEND);
  registerSheet(scene, TEX.bench, [P.BENCH], P.BENCH_LEGEND);
  registerSheet(scene, TEX.flagpole, [P.FLAGPOLE], P.FLAGPOLE_LEGEND);
  registerSheet(scene, TEX.flag, waveFrames(P.FLAG, 4), P.FLAG_LEGEND);
  for (const id of FLAG_IDS) registerSheet(scene, TEX.flagOf(id), waveFrames(FLAGS[id], 4), FLAG_LEGEND);
  registerSheet(scene, TEX.goal, [P.GOAL], P.GOAL_LEGEND);
  registerSheet(scene, TEX.ball, [P.BALL], P.BALL_LEGEND, ink);
  registerSheet(scene, TEX.crates, [P.CRATES], P.CRATES_LEGEND);
  registerSheet(scene, TEX.planter, [P.PLANTER], P.PLANTER_LEGEND);
  registerSheet(scene, TEX.container, [P.CONTAINER], P.CONTAINER_LEGEND);
  registerSheet(scene, TEX.neighbor, P.NEIGHBOR_MATE, P.NEIGHBOR_LEGEND, ink);
  registerSheet(scene, TEX.taxi, P.TAXI, P.TAXI_LEGEND, ink);
  P.COLECTIVO_LEGENDS.forEach((legend, i) => registerSheet(scene, TEX.colectivo(i), P.COLECTIVO, legend, ink));
  // colectivo-2: fileteado porteño (Buenos Aires lanes only pick it).
  registerSheet(scene, TEX.colectivo(P.COLECTIVO_LEGENDS.length), BA.COLECTIVO_FILETE, BA.COLECTIVO_FILETE_LEGEND, ink);
  registerSheet(scene, TEX.pigeon, P.PIGEON, P.PIGEON_LEGEND, ink);
  registerSheet(scene, TEX.poster, [P.POSTER], P.POSTER_LEGEND);
  registerSheet(scene, TEX.busStop, [P.BUS_STOP], P.BUS_STOP_LEGEND);
  registerSheet(scene, TEX.fence, [P.FENCE], P.FENCE_LEGEND);
  for (const [w, h] of SHADOW_SIZES) registerSheet(scene, TEX.shadow(w, h), [P.ellipseMatrix(w, h)], P.SHADOW_LEGEND);
  for (const e of P.EMOTE_NAMES) registerSheet(scene, TEX.emote(e), [P.emoteMatrix(e)], P.EMOTE_LEGEND, ink);
  registerSheet(scene, TEX.heart, [P.HEART], P.HEART_LEGEND, ink);
  registerSheet(scene, TEX.check, [P.CHECK], P.CHECK_LEGEND, ink);
  registerSheet(scene, TEX.homeArrow, [P.HOME_ARROW], P.WHITE_LEGEND, ink);
  registerSheet(scene, TEX.hireHome, [P.HIRE_HOME], P.WHITE_LEGEND, ink);
  registerSheet(scene, TEX.coin, [P.COIN], P.COIN_LEGEND, ink);
  for (const name of P.ICON_NAMES) registerSheet(scene, TEX.icon(name), [[...P.ICONS[name]]], P.ICON_LEGEND, ink);
  registerSheet(scene, TEX.speaker, [P.SPEAKER], P.WHITE_LEGEND);
  registerSheet(scene, TEX.speakerOff, [P.SPEAKER_OFF], P.WHITE_LEGEND);
  registerSheet(scene, TEX.dust, [P.DUST], P.DUST_LEGEND);
  registerSheet(scene, TEX.petal, [P.PETAL], P.PETAL_LEGEND);
  registerSheet(scene, TEX.paw, [P.PAW_CURSOR], P.PAW_LEGEND, ink);
  registerSheet(scene, TEX.robot, E.robotFrames(), E.ROBOT_LEGEND, ink);
  registerSheet(scene, TEX.robotIdle, E.robotFrames(), E.ROBOT_IDLE_LEGEND, ink);
  // Helmet and chest in the hoodie colour of employee i (the colour of its circuit's line).
  EMPLOYEE_LOOKS.forEach((look, i) =>
    registerSheet(scene, TEX.robotLook(i), E.robotFrames(), E.robotWorkingLegend(look.j!, look.J!), ink),
  );
  registerSheet(scene, TEX.drone, E.DRONE, E.DRONE_LEGEND);
  registerSheet(scene, TEX.rocket, [E.ROCKET], E.ROCKET_LEGEND, ink);
  registerSheet(scene, TEX.flame, E.FLAME, E.FLAME_LEGEND);
  registerSheet(scene, TEX.limo, E.LIMO, E.LIMO_LEGEND, ink);
  registerSheet(scene, TEX.helmet, [E.HELMET], E.HELMET_LEGEND);
  registerSheet(scene, TEX.goldBone, [E.GOLD_BONE], E.GOLD_BONE_LEGEND, ink);
  registerSheet(scene, TEX.banner, E.BANNER, E.BANNER_LEGEND);
  E.BALLOON_LEGENDS.forEach((legend, i) => registerSheet(scene, TEX.balloonVariant(i), E.BALLOON, legend));
  registerSheet(scene, TEX.palm, [CT.PALM], CT.PALM_LEGEND);
  CT.STALL_LEGENDS.forEach((l, i) => registerSheet(scene, TEX.stall(i), [CT.STALL], l));
  registerSheet(scene, TEX.coco, [CT.COCO], CT.COCO_LEGEND);
  CT.QUILTRO_LEGENDS.forEach((l, i) => registerSheet(scene, TEX.quiltro(i), CT.QUILTRO, l, ink));
  CT.PARAGLIDER_LEGENDS.forEach((l, i) => registerSheet(scene, TEX.paraglider(i), [CT.PARAGLIDER], l));
  CT.CAR_LEGENDS.forEach((l, i) => registerSheet(scene, TEX.car(i), CT.CAR, l, ink));
  CT.BIKE_LEGENDS.forEach((l, i) => registerSheet(scene, TEX.bike(i), CT.BIKE, l));
  registerSheet(scene, TEX.transmilenio, CT.TRANSMILENIO, CT.TRANSMILENIO_LEGEND, ink);
  registerSheet(scene, TEX.cow, BA.COW, BA.COW_LEGEND);
  registerSheet(scene, TEX.swan, BA.SWAN, BA.SWAN_LEGEND);
  registerSheet(scene, TEX.sailboat, [BA.SAILBOAT], BA.SAILBOAT_LEGEND);
  registerSheet(scene, TEX.kayak, BA.KAYAK, BA.KAYAK_LEGEND);
  registerSheet(scene, TEX.lancha, [BA.LANCHA], BA.LANCHA_LEGEND, ink);
  registerSheet(scene, TEX.choripan, BA.CHORIPAN, BA.CHORIPAN_LEGEND);
  registerSheet(scene, TEX.pack, BA.PACK, BA.PACK_LEGEND);
  // Barrios' own sprites (keys are their own strings: see render/barrioProps.ts).
  for (const s of [...BARRIO_CABALLITO.SPRITES, ...BARRIO_RECOLETA.SPRITES, ...BARRIO_BELGRANO.SPRITES])
    registerSheet(scene, s.key, s.frames, s.legend, s.outline ? ink : {});
  // Microcentro, La Boca, Puerto Madero, Tigre, Nordelta's carpinchos (art/sprites/porteno.ts).
  registerPorteno(scene);
  // Life abroad (art/critters.ts): every registered critter.
  for (const [name, c] of allCritters()) registerSheet(scene, critterKey(name), c.frames, c.legend, c.outline ? ink : {});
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
