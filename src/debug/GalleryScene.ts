import Phaser from 'phaser';
import { BREED_IDS, COLLAR_COLORS, DOG_FRAMES } from '../art/sprites/dogs';
import { PALETTE } from '../art/palette';
import { breedName } from '../config/breeds';
import { ICON_NAMES } from '../art/sprites/props';
import { TEX } from '../art/textures';
import { bakeRegion, bakeWorld } from '../render/worldBaker';
import { landmarkSize, paintLandmarkBand } from '../render/cityBaker';
import type { AreaGenerator } from '../world/areaGen';
import { WORLD } from '../world/map';
import { TILE, type PropDef } from '../world/types';
import { generate as montevideo } from '../world/cities/montevideo';
import { generate as santiago } from '../world/cities/santiago';
import { generate as saopaulo } from '../world/cities/saopaulo';
import { generate as rio } from '../world/cities/rio';
import { generate as lima } from '../world/cities/lima';
import { generate as bogota } from '../world/cities/bogota';
import { BARRIO_PROPS } from '../render/barrioProps';
import { flagOf } from '../render/flags';
import { landmarkArt } from '../render/landmarks/registry';
import { critterArt, critterKey } from '../art/critters';
import { SEMAFORO_KEY } from '../art/sprites/microcentro';
import { CARPINCHO_KEY } from '../art/sprites/nordelta';

const CITY_GENERATORS: Record<string, AreaGenerator> = { montevideo, santiago, saopaulo, rio, lima, bogota };

/** Dev-only: every generated sprite frame, magnified. Open with ?gallery */
export class GalleryScene extends Phaser.Scene {
  constructor() {
    super('gallery');
  }

  create(): void {
    const s = 2;
    let y = 4;
    const row = (key: string, frames: number, label: string) => {
      this.add.bitmapText(4, y, TEX.font, label).setTint(0xf2c94c);
      y += 10;
      let x = 4;
      let h = 0;
      for (let f = 0; f < frames; f++) {
        const img = this.add.image(x, y, key, f).setOrigin(0).setScale(s);
        x += img.width * s + 4;
        h = Math.max(h, img.height * s);
      }
      y += h + 4;
    };
    const mode = new URLSearchParams(location.search).get('gallery');
    if (mode === 'dogs') {
      this.dogsPreview(new URLSearchParams(location.search).get('frames') !== null);
      return;
    }
    if (mode === 'cities') {
      this.cityPreview();
      return;
    }
    if (new URLSearchParams(location.search).get('gallery') === 'empire') {
      this.cameras.main.setBackgroundColor(0x4a4555);
      row(TEX.robot, 9, 'robot');
      row(TEX.drone, 2, 'drone');
      row(TEX.limo, 2, 'limo');
      row(TEX.flame, 3, 'flame');
      row(TEX.banner, 2, 'banner');
      row(TEX.balloon, 2, 'balloon');
      let ex = 4;
      for (const k of [TEX.rocket, TEX.helmet, TEX.goldBone, TEX.taxi, TEX.walker, TEX.balloonVariant(1), TEX.balloonVariant(2)]) {
        const img = this.add.image(ex, y, k, 0).setOrigin(0).setScale(s);
        ex += img.width * s + 6;
      }
      ICON_NAMES.forEach((n, i) => this.add.image(360 + (i % 10) * 24, 4 + Math.floor(i / 10) * 24, TEX.icon(n)).setOrigin(0).setScale(s));
      return;
    }
    // Every breed side by side: ?gallery=dogs (and &frames for every animation frame).
    for (const b of BREED_IDS.slice(0, 3)) row(TEX.dog(b, 1), DOG_FRAMES.length, b);
    row(TEX.walker, 9, 'walker');
    row(TEX.neighbor, 2, 'neighbor');
    let x = 4;
    for (const k of [TEX.tree, TEX.jacaranda, TEX.bench, TEX.taxi, TEX.lamp, TEX.flag, TEX.heart, TEX.paw, TEX.pigeon]) {
      const img = this.add.image(x, y, k, 0).setOrigin(0).setScale(2);
      x += img.width * 2 + 6;
    }
    this.add.bitmapText(220, 4, TEX.font, 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ\nabcdefghijklmnñopqrstuvwxyz\náéíóú ¿¡?! 0123456789 $%:+-').setTint(0xe9e1d3);
  }

  /**
   * ?gallery=dogs: every breed on a vereda-coloured sheet, at 1x and 2x with its
   * name, to judge silhouettes at game size. &frames: every animation frame.
   */
  private dogsPreview(frames: boolean): void {
    this.cameras.main.setBackgroundColor(PALETTE.tile);
    const page = new URLSearchParams(location.search).get('page');
    if (page !== null) {
      // &page=N: twelve breeds at 4x, stand frame and walk frame.
      BREED_IDS.slice(Number(page) * 12, Number(page) * 12 + 12).forEach((b, i) => {
        const x = 4 + (i % 4) * Math.floor((this.scale.width - 4) / 4);
        const y = 4 + Math.floor(i / 4) * 78;
        this.add.image(x + 40, y + 64, TEX.dog(b, i % COLLAR_COLORS.length), 0).setOrigin(0.5, 1).setScale(4);
        this.add.image(x + 86, y + 64, TEX.dog(b, i % COLLAR_COLORS.length), 2).setOrigin(0.5, 1).setScale(1);
        this.add.image(x + 86, y + 40, TEX.dog(b, i % COLLAR_COLORS.length), 4).setOrigin(0.5, 1).setScale(1);
        this.add.bitmapText(x, y + 66, TEX.font, breedName(b)).setTint(0x1c1726);
      });
      return;
    }
    const cols = frames ? 2 : 5;
    const cw = Math.floor((this.scale.width - 4) / cols);
    const ch = Math.floor((this.scale.height - 4) / Math.ceil(BREED_IDS.length / cols));
    BREED_IDS.forEach((b, i) => {
      const x = 4 + (i % cols) * cw;
      const y = 4 + Math.floor(i / cols) * ch;
      const collar = i % COLLAR_COLORS.length;
      if (frames) {
        this.add.bitmapText(x, y + 2, TEX.font, b).setTint(0x1c1726);
        DOG_FRAMES.forEach((_, f) => this.add.image(x + 46 + f * 20, y + ch - 1, TEX.dog(b, collar), f).setOrigin(0, 1));
        return;
      }
      this.add.image(x + 11, y + ch - 10, TEX.dog(b, collar), 0).setOrigin(0.5, 1);
      this.add.image(x + 46, y + ch - 10, TEX.dog(b, collar), 0).setOrigin(0.5, 1).setScale(2);
      this.add.bitmapText(x + 2, y + ch - 9, TEX.font, breedName(b)).setTint(0x1c1726);
    });
  }

  /**
   * ?gallery=cities&city=rio: bake one generated city alone and show it as a
   * plain DOM canvas at 1:1, with its live props stamped on top (first frame).
   * city=<any area id> (villa, caballito, nordelta, brasil, luna...): that area
   * baked out of the whole map (add &stage=N to see an era).
   */
  private cityPreview(): void {
    const q = new URLSearchParams(location.search);
    const id = q.get('city') ?? 'montevideo';
    const ba = WORLD.areas.find((a) => a.id === id);
    const area = ba ? null : (CITY_GENERATORS[id] ?? montevideo)(1, { w: 72, h: 42 });
    let canvas: HTMLCanvasElement;
    let props: PropDef[];
    let lanes = area?.lanes ?? [];
    if (ba) {
      // Bake just this area out of the map (props and lanes shifted to match).
      const r = ba.rect;
      canvas = bakeRegion(WORLD, Number(q.get('stage') ?? 0), r);
      const inside = (x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
      props = WORLD.props.filter((p) => inside(p.x, p.y)).map((p) => ({ ...p, x: p.x - r.x, y: p.y - r.y, flag: p.kind === 'flagpole' ? flagOf(p) : p.flag }));
      lanes = WORLD.lanes.filter((l) => inside(l.x0, l.y)).map((l) => ({ ...l, y: l.y - r.y, x0: Math.max(0, l.x0 - r.x), x1: l.x1 - r.x }));
    } else {
      canvas = bakeWorld({
        id, ground: area!.ground, blocks: area!.blocks, props: area!.props, lanes: area!.lanes,
        spawn: area!.spawn, plazas: area!.plazas, areas: [], districts: [], waters: area!.waters,
      });
      props = area!.props;
    }
    const ctx = canvas.getContext('2d')!;
    // bakeRegion leaves its context translated to the region's origin: stamp in canvas pixels.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const key = (p: PropDef): string | null => {
      switch (p.kind) {
        case 'tree': return TEX.tree;
        case 'jacaranda': return TEX.jacaranda;
        case 'lamp': return TEX.lamp;
        case 'bench': return TEX.bench;
        case 'neighborMate': return TEX.neighbor;
        case 'pigeons': return TEX.pigeon;
        case 'palm': return TEX.palm;
        case 'stall': return TEX.stall(Math.floor(p.x * 7 + p.y * 3));
        case 'coco': return TEX.coco;
        case 'quiltro': return TEX.quiltro(Math.floor(p.x + p.y));
        case 'paraglider': return TEX.paraglider(Math.floor(p.x));
        case 'cow': return TEX.cow;
        case 'swan': return TEX.swan;
        case 'sailboat': return TEX.sailboat;
        case 'kayak': return TEX.kayak;
        case 'lancha': return TEX.lancha;
        case 'choripan': return TEX.choripan;
        case 'packWalker': return TEX.pack;
        case 'flagpole': return TEX.flagpole;
        case 'busStop': return TEX.busStop;
        case 'critter': return critterArt(p.critter) ? critterKey(p.critter!) : null;
        case 'semaforo': return SEMAFORO_KEY;
        case 'carpincho': return CARPINCHO_KEY;
        default: {
          // The barrios' ambient life (render/barrioProps.ts).
          const a = BARRIO_PROPS[p.kind];
          if (!a) return null;
          return a.vary ? `${a.tex}-${Math.abs(Math.floor(p.x * 7 + p.y * 3)) % a.vary}` : a.tex;
        }
      }
    };
    const stamp = (k: string, x: number, y: number) => {
      const f = this.textures.getFrame(k, 0);
      if (!f) return;
      ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, Math.round(x - f.cutWidth / 2), Math.round(y - f.cutHeight), f.cutWidth, f.cutHeight);
    };
    // Y-sorted like the game: uprights (render/Props.ts) sort by their footprint's bottom edge.
    const sortY = (p: PropDef) =>
      p.kind === 'upright' ? p.y + (p.base ?? landmarkSize(p.landmark).h) : p.kind === 'landmark' && p.split !== undefined ? p.y + (p.base ?? p.split) : p.y;
    for (const p of [...props].sort((a, b) => sortY(a) - sortY(b))) {
      if (p.kind === 'upright') {
        paintLandmarkBand(ctx, p, p.band?.[0], p.band?.[1]);
        continue;
      }
      if (p.kind === 'landmark') {
        // The tall part of a split landmark (its ground part is baked with the floor).
        if (p.split !== undefined) paintLandmarkBand(ctx, p, undefined, p.split);
        continue;
      }
      const k = key(p);
      if (k) stamp(k, p.x * 16, p.y * 16 + 1);
      if (p.kind === 'flagpole') {
        const pole = this.textures.getFrame(TEX.flagpole, 0);
        const f = this.textures.getFrame(TEX.flagOf(flagOf(p)), 0);
        if (pole && f) ctx.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, Math.round(p.x * 16) + 1, Math.round(p.y * 16) + 2 - pole.cutHeight, f.cutWidth, f.cutHeight);
      }
    }
    lanes.forEach((l, i) => {
      for (let n = 0; n < 4; n++) {
        const v = l.vehicles?.[(n + i) % l.vehicles.length] ?? (n % 2 ? TEX.colectivo((n + i) % 3) : TEX.taxi);
        stamp(v, (l.x0 + 6 + n * 16 + i * 3) * 16, Math.round(l.y * 16) + 2);
      }
    });
    this.game.canvas.style.display = 'none';
    canvas.style.cssText = 'position:absolute;left:0;top:0;image-rendering:pixelated';
    canvas.id = 'city-preview';
    document.body.appendChild(canvas);
  }
}
