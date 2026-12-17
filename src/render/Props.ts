import Phaser from 'phaser';
import { VIEW_NAMES } from '../world/countries/country';
import { TEX } from '../art/textures';
import type { Flock } from '../sim/dogs';
import type { Vec } from '../sim/vec';
import { TILE, type LocationDef, type PropDef, type TileRect } from '../world/types';
import type { Fx } from './Fx';
import { DEPTH } from './layers';
import { BARRIO_PROPS } from './barrioProps';
import './landmarks';
import { landmarkArt } from './landmarks/registry';
import { landmarkSize, paintLandmarkBand, UNKNOWN_SIZE } from './cityBaker';
import { flagOf } from './flags';
import { critterArt, critterKey, type CritterMotion } from '../art/critters';
import { isPorteno } from '../world/atlas';
import { landmarkOffset } from './hdFacades';
import { HD, isHd } from '../art/hdArt';
import { smoothTexture } from '../art/hdSmooth';
import { areaOfTile } from '../world/layout';

/** People tend the stands from one side, leaving the goods and front path visible. */
const ATTENDANT: Record<string, number> = {
  flowers: 0, bread: 1, music: 6, easel: 7, repair: 8, adopt: 9, cafe: 10, telescope: 11,
};
const MARKET = new Set([
  'herbs', 'cheese', 'basket', 'produce', 'juice', 'citrus', 'pottery', 'hats', 'books', 'fish', 'coffeeBeans',
  'crafts', 'ice', 'roti', 'frevo', 'lace', 'cholado', 'cacao', 'shells',
]);
const SUNSHADE = new Set(['pottery', 'citrus', 'produce', 'basket', 'herbs', 'fish', 'cheese', 'cacao', 'hats']);

interface Tree {
  sprite: Phaser.GameObjects.Image;
  jacaranda: boolean;
  petalT: number;
}

interface Bird {
  sprite: Phaser.GameObjects.Sprite;
  ox: number;
  oy: number;
  peckT: number;
}

/** The props of one zone (the city, a country...): spawned the first time you are there. */
class Group {
  objects: Phaser.GameObjects.GameObject[] = [];
  trees: Tree[] = [];
  locals: { person: Phaser.GameObjects.Image; phase: number; y: number }[] = [];
  flags: Phaser.GameObjects.Sprite[] = [];
  neighbors: Phaser.GameObjects.Sprite[] = [];
  /** Bird sprites per sim flock, with the flock's index in SimWorld.flocks. */
  flocks: { sim: number; home: Vec; birds: Bird[]; away: boolean }[] = [];
  /** Napping street dogs (breathing) and paragliders (drifting) in the cities abroad. */
  sleepers: { sprite: Phaser.GameObjects.Sprite; phase: number; home: Vec }[] = [];
  gliders: { sprite: Phaser.GameObjects.Image; home: Vec; phase: number }[] = [];
  /** Buenos Aires life: boats drifting, cows grazing, the choripán smoking, the pack walker pacing. */
  drifters: { sprite: Phaser.GameObjects.Sprite; home: Vec; amp: number; speed: number; phase: number; frames: number; fps: number; bob: number }[] = [];
  /** Life abroad (art/critters.ts): boats, cable cars, iguanas, macaws... */
  critters: { sprite: Phaser.GameObjects.Sprite; home: Vec; m: CritterMotion; phase: number; frames: number }[] = [];
}

/**
 * Static and lightly animated props: trees, lamps, flag, neighbour, pigeons.
 * The map is big: only the zone you are in has sprites and animates
 * (focus()); other zones' sprites are hidden, or not made yet.
 */
export class Props {
  private readonly groups = new Map<string, Group>();
  /** The zone being shown (and the one spawn() fills). */
  private g = new Group();
  /** Index of each pigeons prop in SimWorld.flocks (same order as the location's props). */
  private readonly flockIndex = new Map<PropDef, number>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly loc: LocationDef,
    private readonly fx: Fx,
  ) {
    let k = 0;
    for (const p of loc.props) if (p.kind === 'pigeons') this.flockIndex.set(p, k++);
  }

  /** Show the props inside tile rect `r` (spawning them the first time), hide the rest. */
  focus(r: TileRect): void {
    const id = `${r.x},${r.y},${r.w},${r.h}`;
    let g = this.groups.get(id);
    if (!g) {
      g = new Group();
      this.groups.set(id, g);
      this.g = g;
      const list = this.scene.children.list;
      const before = list.length;
      for (const p of this.loc.props) if (p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) this.spawn(p);
      g.objects = list.slice(before);
    }
    this.g = g;
    for (const [k, grp] of this.groups) for (const o of grp.objects) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(k === id);
  }

  /**
   * A y-sorted sprite of (a band of rows of) landmark p's art, sorting `base`
   * rows below its top. `png`: a PixelLab PNG preloaded under `key`
   * (art/pngArt.ts) replaces the painting when it is the same size.
   */
  private upright(p: PropDef, key: string, top: number | undefined, bottom: number | undefined, base: number, png: boolean): void {
    const s = this.scene;
    const x = Math.round(p.x * TILE);
    const y = Math.round(p.y * TILE);
    let off = UPRIGHT_OFFSETS.get(key);
    if (!off && HD && isHd(key) && s.textures.exists(key)) {
      off = landmarkOffset(key, s.textures.get(key).getSourceImage() as HTMLImageElement);
      if (off) UPRIGHT_OFFSETS.set(key, off);
    }
    if (!off || !s.textures.exists(key)) {
      const size = landmarkSize(p.landmark);
      const t = paintUpright(size.w, size.h, (g, X, Y) => {
        g.translate(X - x, Y - y);
        paintLandmarkBand(g, p, top, bottom);
      });
      off = { x: t.x, y: t.y };
      UPRIGHT_OFFSETS.set(key, off);
      // Bands and split tops have no 16px PNG, but may have an HD one (art/hd/split-<name>-<x>-<y>.png).
      const img = (png || (HD && isHd(key))) && s.textures.exists(key) ? (s.textures.get(key).getSourceImage() as { width: number; height: number }) : null;
      // HD: a 32px upright (art/hd, twice the size) stays; the 16px art (PNG or painted) is Scale2x'd (art/hdSmooth.ts).
      const hdPng = HD && img && isHd(key) && img.width === t.canvas.width * 2 && img.height === t.canvas.height * 2;
      if (!hdPng && (!img || img.width !== t.canvas.width || img.height !== t.canvas.height)) {
        if (s.textures.exists(key)) s.textures.remove(key);
        s.textures.addCanvas(key, t.canvas);
      }
      if (HD && !hdPng) smoothTexture(s.textures, key);
    }
    s.add.image(x + off.x, y + off.y, key).setOrigin(0, 0).setDepth(y + base * TILE);
  }

  private shadow(x: number, y: number, w: number, h: number, alpha = 0.22, dx = 0): void {
    this.scene.add.image(x + dx, y, TEX.shadow(w, h)).setAlpha(alpha).setDepth(DEPTH.shadow);
  }

  /** A panoramic, labelled display on the promenade. The masonry base follows
   * the solid footprint, leaving a clear walk and seating in front. */
  private overlook(x: number, y: number, name: string): void {
    const s = this.scene;
    const base = s.add.graphics().setDepth(y - 2);
    const frame = (dx: number, dy: number, w: number, h: number, color: number) =>
      base.fillStyle(color).fillRect(x + dx, y + dy, w, h);
    frame(-96, -96, 192, 96, 0x332d40);
    frame(-94, -94, 188, 92, 0x956750);
    for (let j = 0; j < 8; j++) {
      for (const left of [-94, 83]) {
        frame(left, -93 + 11*j, 11, 10, j % 2 ? 0xe5b982 : 0xcf9a69);
        frame(left, -93 + 11*j, 11, 2, 0xffdd9f);
        frame(left + 8, -91 + 11*j, 3, 8, 0xad7655);
      }
    }
    frame(-96, -96, 192, 3, 0xffda92);
    frame(-82, -93, 164, 84, 0x252337);
    frame(-95, -8, 190, 2, 0xe5b982);
    s.add.image(x, y - 51, 'view-' + name).setDisplaySize(160, 80).setDepth(y - 1);
    const plaque = s.add.bitmapText(x, y - 6, TEX.font, VIEW_NAMES[name]!, 8).setOrigin(0.5).setDepth(y);
    const w = Math.ceil(plaque.width / 2) + 8;
    frame(-w, -12, 2*w, 12, 0xffd28d);
    // Cover the lower edge of the print behind the lettering.
    s.add.rectangle(x, y - 6, 2*w - 2, 10, 0x343044).setDepth(y - 0.5);
  }

  private attendant(key: string, x: number, y: number, stall: boolean): void {
    const phase = hash01(x * 67 + y * 13);
    const look = ATTENDANT[key] ?? (MARKET.has(key) ? Math.floor(phase * 6) : undefined);
    if (look === undefined) return;
    const side = phase < 0.5 ? -1 : 1;
    const px = x + side * (key === 'telescope' ? 7 : 11);
    const person = this.scene.add.image(px, y, 'street-vendor' + look).setOrigin(0.5, 1).setDepth(y - 0.1);
    this.shadow(px, y, 12, 4, 0.17);
    this.g.locals.push({ person, phase: phase * 6.28, y });
    if (stall && SUNSHADE.has(key)) {
      const colors = [0x2c837e, 0xc55745, 0xde942e, 0x496299];
      const cloth = colors[Math.floor(phase * colors.length)]!;
      const canopy = this.scene.add.graphics().setDepth(y - 0.2);
      canopy.fillStyle(0x4e3943).fillRect(x - 10, y - 20, 1, 18).fillRect(x + 9, y - 20, 1, 18);
      canopy.fillStyle(0x402b3a).fillRect(x - 12, y - 24, 24, 7);
      for (let i = 0; i < 7; i++) {
        const dx = x - 10 + 3*i;
        canopy.fillStyle(i % 2 ? 0xffefc0 : cloth).fillRect(dx, y - 23, 3, 6);
        canopy.fillStyle(0xffffff, 0.28).fillRect(dx, y - 23, 3, 1);
        canopy.fillStyle(0x332d40, 0.24).fillRect(dx, y - 19, 3, 1);
      }
    }
  }

  private baTrees: string[] | undefined;

  private spawn(p: PropDef): void {
    const s = this.scene;
    const x = Math.round(p.x * TILE);
    const y = Math.round(p.y * TILE);
    const place = (key: string, depthBias = 0) =>
      s.add.image(x, y + 1, key).setOrigin(0.5, 1).setDepth(y + depthBias);
    if (p.detail && p.kind !== 'overlook') {
      const key = 'street-' + p.detail;
      const sprite = place(key);
      this.attendant(p.detail, x, y, p.kind === 'stall');
      const canopy = p.kind === 'tree' || p.kind === 'palm';
      this.shadow(x, y, canopy ? 26 : sprite.width > 16 ? 20 : 14, canopy ? 5 : sprite.width > 16 ? 6 : 4, 0.18, 1);
      // Use the same occlusion treatment as the original trees on tall stalls.
      if (canopy || sprite.height > 16) this.g.trees.push({ sprite, jacaranda: p.detail === 'jacaranda', petalT: hash01(x + y) * 3 });
      return;
    }
    switch (p.kind) {
      case 'overlook':
        this.overlook(x, y, p.detail!);
        break;
      case 'tree':
      case 'jacaranda': {
        this.shadow(x, y, 26, 5, 0.22, 2);
        // Porteño streets: fresnos, plátanos and tipas, now and then a palo borracho or a ceibo (PixelLab pool ba-tree-N).
        const area = areaOfTile(Math.floor(p.x), Math.floor(p.y));
        this.baTrees ??= s.textures.getTextureKeys().filter((k) => k.startsWith('ba-tree-')).sort();
        const species =
          p.kind === 'tree' && area && isPorteno(area) && this.baTrees.length
            ? this.baTrees[(Math.imul(Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1), 0x9e3779b1) >>> 7) % this.baTrees.length]!
            : null;
        const sprite = place(species ?? (p.kind === 'tree' ? TEX.tree : TEX.jacaranda));
        this.g.trees.push({ sprite, jacaranda: p.kind === 'jacaranda', petalT: Math.random() * 2 });
        break;
      }
      case 'lamp':
        this.shadow(x, y, 8, 3, 0.25);
        place(TEX.lamp);
        if (p.poster) s.add.image(x, y - 9, TEX.poster).setDepth(y + 0.1);
        break;
      case 'busStop':
        this.shadow(x, y, 9, 3, 0.25);
        place(TEX.busStop);
        break;
      case 'bench':
        this.shadow(x, y, 20, 6, 0.2);
        place(TEX.bench);
        break;
      case 'goal':
        this.shadow(x, y, 16, 4, 0.15);
        place(TEX.goal);
        break;
      case 'ball':
        this.shadow(x, y, 8, 3, 0.25);
        place(TEX.ball);
        break;
      case 'crates':
        this.shadow(x, y, 16, 4, 0.22);
        place(TEX.crates);
        break;
      case 'planter':
        this.shadow(x, y, 16, 4, 0.22);
        place(TEX.planter);
        break;
      case 'container':
        this.shadow(x, y, 26, 5, 0.25);
        // CABA: black containers (household waste) on most corners, green ones (recyclables) on about one in four.
        const green = (Math.imul(Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1), 0x9e3779b1) >>> 8) % 4 === 0;
        place(!green && s.textures.exists('container-black') ? 'container-black' : TEX.container);
        break;
      case 'flagpole': {
        this.shadow(x, y, 14, 4, 0.22);
        const pole = place(TEX.flagpole);
        const top = y + 1 - pole.height;
        this.g.flags.push(s.add.sprite(x + 1, top + 1, TEX.flagOf(flagOf(p)), 0).setOrigin(0, 0).setDepth(y + 0.2));
        break;
      }
      case 'neighborMate':
        this.shadow(x, y, 14, 4, 0.25);
        this.g.neighbors.push(s.add.sprite(x, y + 1, TEX.neighbor, 0).setOrigin(0.5, 1).setDepth(y));
        break;
      case 'palm': {
        this.shadow(x, y, 16, 4, 0.2, 2);
        const sprite = place(TEX.palm);
        this.g.trees.push({ sprite, jacaranda: false, petalT: 0 });
        break;
      }
      case 'stall':
        this.shadow(x, y, 22, 5, 0.22);
        place(TEX.stall(Math.floor(p.x * 7 + p.y * 3)));
        break;
      case 'coco':
        this.shadow(x, y, 20, 6, 0.22);
        place(TEX.coco);
        break;
      case 'quiltro': {
        this.shadow(x, y, 16, 4, 0.25);
        const sprite = s.add.sprite(x, y + 1, TEX.quiltro(Math.floor(p.x + p.y)), 0).setOrigin(0.5, 1).setDepth(y);
        this.g.sleepers.push({ sprite, phase: Math.random() * 3, home: { x, y } });
        break;
      }
      case 'paraglider': {
        const sprite = s.add.image(x, y, TEX.paraglider(Math.floor(p.x))).setOrigin(0.5, 1).setDepth(DEPTH.marker - 10);
        this.g.gliders.push({ sprite, home: { x, y }, phase: Math.random() * 6 });
        break;
      }
      case 'cow':
        this.shadow(x, y, 20, 6, 0.22);
        this.drifter(TEX.cow, x, y, 0, 0, 2, 0, 0);
        break;
      case 'choripan':
        this.shadow(x, y, 20, 6, 0.25);
        this.drifter(TEX.choripan, x, y, 0, 0, 2, 3, 0);
        break;
      case 'swan':
        this.drifter(TEX.swan, x, y, 10, 0.25, 2, 2, 1);
        break;
      case 'sailboat':
        this.drifter(TEX.sailboat, x, y, 40, 0.05, 1, 0, 1);
        break;
      case 'kayak':
        this.drifter(TEX.kayak, x, y, 48, 0.1, 2, 3, 0);
        break;
      case 'lancha':
        this.drifter(TEX.lancha, x, y, 27 * TILE, 0.02, 1, 0, 1);
        break;
      case 'packWalker':
        this.drifter(TEX.pack, x, y, 6 * TILE, 0.12, 2, 5, 0);
        this.packWalkers.push(this.g.drifters[this.g.drifters.length - 1]!.sprite);
        break;
      case 'pigeons': {
        const birds = [0, 1, 2].map((i) => {
          const ox = (i - 1) * 7 + (i === 1 ? 1 : 0);
          const oy = i === 1 ? -3 : 0;
          const sprite = s.add.sprite(x + ox, y + oy, TEX.pigeon, 0).setOrigin(0.5, 1).setDepth(y + oy);
          sprite.setFlipX(i === 2);
          return { sprite, ox, oy, peckT: Math.random() * 2 };
        });
        this.g.flocks.push({ sim: this.flockIndex.get(p) ?? -1, home: { x, y }, birds, away: false });
        break;
      }
      case 'upright': {
        // A landmark you walk under or behind (Belgrano's arch, a tower): a y-sorted sprite, painted once.
        // With a `band`, only that slice of the art (the rest is baked, or another upright).
        const size = landmarkSize(p.landmark);
        if (!landmarkArt(p.landmark) && size === UNKNOWN_SIZE) break;
        const key = p.band ? `upright-${p.landmark}-${p.x}-${p.y}-${p.band.join('-')}` : `upright-${p.landmark}`;
        this.upright(p, key, p.band?.[0], p.band?.[1], p.base ?? size.h, !p.band);
        break;
      }
      case 'landmark':
        // Baked into the ground (render/cityBaker.ts), except the tall part of a split one: it rises here, y-sorted.
        if (p.split !== undefined) this.upright(p, `split-${p.landmark}-${p.x}-${p.y}`, undefined, p.split, p.base ?? p.split, false);
        break;
      case 'critter': {
        const art = critterArt(p.critter);
        if (!art) break;
        const m = art.motion ?? {};
        if (art.shadow) this.shadow(x, y, art.shadow[0], art.shadow[1]);
        const sprite = s.add.sprite(x, y + 1, critterKey(p.critter!), 0).setOrigin(0.5, 1).setDepth(m.air ? DEPTH.marker - 10 : y);
        this.g.critters.push({ sprite, home: { x, y: y + 1 }, m, phase: hash01(p.x * 13 + p.y * 7) * 6.28, frames: art.frames.length });
        break;
      }
      default: {
        // The barrios' own life (render/barrioProps.ts).
        const a = BARRIO_PROPS[p.kind];
        if (!a) break;
        if (a.shadow) this.shadow(x, y, a.shadow[0], a.shadow[1], a.shadow[2] ?? 0.22);
        const key = a.vary ? `${a.tex}-${Math.abs(Math.floor(p.x * 7 + p.y * 3)) % a.vary}` : a.tex;
        if (a.tree) {
          this.g.trees.push({ sprite: place(key), jacaranda: false, petalT: 0 });
          break;
        }
        this.drifter(key, x, y, a.amp ?? 0, a.speed ?? 0, a.frames ?? 1, a.fps ?? 0, a.bob ?? 0);
      }
    }
  }

  /** Hide / show the napping quiltro whose home is at (x, y) (Santiago: it is following you, or adopted). */
  setSleeperVisible(x: number, y: number, visible: boolean): void {
    for (const g of this.groups.values())
      for (const z of g.sleepers) if (Math.abs(z.home.x - x) < 2 && Math.abs(z.home.y - y) < 2) z.sprite.setVisible(visible);
  }

  /** The rival human paseador with a huge pack (Palermo, Caballito). */
  private readonly packWalkers: Phaser.GameObjects.Sprite[] = [];

  /**
   * In the Robots era your robots have taken the street: the human rival with
   * the big pack retires, so every walker you see is one of yours.
   */
  setRivalsRetired(retired: boolean): void {
    for (const s of this.packWalkers) s.setVisible(!retired);
  }

  private drifter(key: string, x: number, y: number, amp: number, speed: number, frames: number, fps: number, bob: number): void {
    const sprite = this.scene.add.sprite(x, y + 1, key, 0).setOrigin(0.5, 1).setDepth(y);
    this.g.drifters.push({ sprite, home: { x, y: y + 1 }, amp, speed, phase: Math.random() * 6, frames, fps, bob });
  }

  update(time: number, dt: number, walker: Vec, simFlocks: readonly Flock[]): void {
    const g = this.g;
    for (const d of g.drifters) {
      const t = time * d.speed + d.phase;
      if (d.amp > 0) {
        d.sprite.setX(Math.round(d.home.x + Math.sin(t) * d.amp));
        d.sprite.setFlipX(Math.cos(t) < 0);
      }
      if (d.bob) d.sprite.setY(d.home.y + Math.round(Math.sin(time * 1.7 + d.phase) * d.bob));
      // Cows (fps 0, two frames): graze, look up now and then.
      const frame = d.fps > 0 ? Math.floor(time * d.fps + d.phase) % d.frames : d.frames > 1 && (time + d.phase * 3) % 7 > 5.6 ? 1 : 0;
      d.sprite.setFrame(frame);
    }
    for (const c of g.critters) {
      const m = c.m;
      const t = time * (m.speed ?? 0) + c.phase;
      // 'linear': a triangle wave (constant speed, cable cars); 'circle': a loop; 'sine': ease back and forth.
      const u = m.path === 'linear' ? (2 / Math.PI) * Math.asin(Math.sin(t)) : Math.sin(t);
      const v = m.path === 'circle' ? Math.cos(t) : u;
      const dir = m.path === 'circle' ? -Math.sin(t) : Math.cos(t);
      const bob = m.bob ? Math.round(Math.sin(time * 1.7 + c.phase) * m.bob) : 0;
      c.sprite.setPosition(Math.round(c.home.x + u * (m.ax ?? 0)), Math.round(c.home.y + v * (m.ay ?? 0)) + bob);
      if ((m.ax ?? 0) > 0 && m.flip !== false) c.sprite.setFlipX(dir < 0);
      if (!m.air) c.sprite.setDepth(c.sprite.y - 1);
      if (c.frames > 1) c.sprite.setFrame(m.fps ? Math.floor(time * m.fps + c.phase) % c.frames : (time + c.phase * 3) % 7 > 5.6 ? 1 : 0);
    }
    g.flags.forEach((f, i) => f.setFrame(Math.floor(time * 5 + i * 1.3) % 4));
    g.neighbors.forEach((n, i) => n.setFrame((time + i * 1.7) % 5 > 3.8 ? 1 : 0));
    for (const z of g.sleepers) z.sprite.setFrame(Math.floor((time + z.phase) / 1.4) % 2);
    for (const gl of g.gliders) {
      const t = time * 0.12 + gl.phase;
      gl.sprite.setPosition(Math.round(gl.home.x + Math.sin(t) * 56), Math.round(gl.home.y + Math.sin(t * 2.3) * 5));
      gl.sprite.setFlipX(Math.cos(t) < 0);
    }

    for (const { person, phase, y } of g.locals) {
      const dx = walker.x - person.x;
      const near = Math.abs(dx) < 44 && Math.abs(walker.y - y) < 36;
      person.setFlipX(near ? dx < 0 : Math.sin(time * 0.65 + phase) < 0);
      person.setY(y - (near && Math.sin(time * 4 + phase) > 0.6 ? 1 : 0));
    }
    for (const tree of g.trees) {
      // See-through canopy when the walker is behind it.
      const sp = tree.sprite;
      const behind =
        walker.y < sp.y - 4 && walker.y > sp.y - sp.height + 2 && Math.abs(walker.x - sp.x) < sp.width / 2;
      sp.setAlpha(behind ? 0.72 : 1);
      if (tree.jacaranda) {
        tree.petalT -= dt;
        if (tree.petalT <= 0) {
          tree.petalT = 1.2 + Math.random() * 2.5;
          this.fx.petal(sp.x + (Math.random() - 0.5) * 16, sp.y - sp.height + 8 + Math.random() * 8);
        }
      }
    }

    g.flocks.forEach((flock) => {
      const away = time < (simFlocks[flock.sim]?.awayUntil ?? 0);
      if (away && !flock.away) this.flyAway(flock.birds);
      if (!away && flock.away) this.land(flock.home, flock.birds);
      flock.away = away;
      if (!away) this.peck(flock.birds, dt);
    });
  }

  private flyAway(birds: Bird[]): void {
    birds.forEach((b, i) => {
      b.sprite.setFrame(2).setDepth(DEPTH.emote - 1);
      this.scene.tweens.add({
        targets: b.sprite,
        x: b.sprite.x + (i - 1) * 30 + 10,
        y: b.sprite.y - 60,
        alpha: 0,
        duration: 900,
        ease: 'Quad.easeIn',
      });
    });
  }

  private land(home: Vec, birds: Bird[]): void {
    for (const b of birds) {
      this.scene.tweens.killTweensOf(b.sprite);
      b.sprite.setPosition(home.x + b.ox, home.y + b.oy).setFrame(0).setDepth(home.y + b.oy).setAlpha(0);
      this.scene.tweens.add({ targets: b.sprite, alpha: 1, duration: 400 });
    }
  }

  private peck(birds: Bird[], dt: number): void {
    for (const b of birds) {
      b.peckT -= dt;
      if (b.peckT <= 0) {
        b.peckT = 0.4 + Math.random() * 1.6;
        b.sprite.setFrame(b.sprite.frame.name === '1' ? 0 : 1);
        if (Math.random() < 0.2) b.sprite.setFlipX(!b.sprite.flipX);
      }
    }
  }
}

/** Where each upright's trimmed texture sits relative to its prop's top-left, in px. */
const UPRIGHT_OFFSETS = new Map<string, { x: number; y: number }>();
/** Room an upright's art may use around its footprint (towers rise far above it). */
const UPRIGHT_PAD = { side: 96, top: 384, bottom: 48 };

/**
 * Paint an upright landmark on a roomy canvas and trim it to what was painted:
 * art may rise well above its footprint (a 170 px tower) or spill a little
 * below and to the sides. (x, y): the trimmed canvas's offset from the prop.
 */
export function paintUpright(w: number, h: number, paint: (g: CanvasRenderingContext2D, X: number, Y: number) => void): { canvas: HTMLCanvasElement; x: number; y: number } {
  const P = UPRIGHT_PAD;
  const c = document.createElement('canvas');
  c.width = w * TILE + P.side * 2;
  c.height = h * TILE + P.top + P.bottom;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  paint(g, P.side, P.top);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (d[(y * c.width + x) * 4 + 3]! > 0) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        y1 = y;
      }
  if (x1 < 0) return { canvas: c, x: -P.side, y: -P.top };
  const t = document.createElement('canvas');
  t.width = x1 - x0 + 1;
  t.height = y1 - y0 + 1;
  t.getContext('2d')!.drawImage(c, -x0, -y0);
  return { canvas: t, x: x0 - P.side, y: y0 - P.top };
}

/** Deterministic 0..1 from a number (critter phases stay put between visits). */
function hash01(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
