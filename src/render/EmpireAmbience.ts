import { launchPlazas } from './launchPlazas';
import { STAGE } from '../config/stages';
import Phaser from 'phaser';
import { hdDogCollar } from '../art/hdArt';
import { hexToInt, PALETTE } from '../art/palette';
import { BREED_IDS, COLLAR_COLORS, DOG_ART, dogFrameIndex, type BreedId } from '../art/sprites/dogs';
import { TEX } from '../art/textures';
import type { UnitId } from '../config/empire';
import type { AreaId } from '../config/stages';
import type { Vec } from '../sim/vec';
import type { SimWorld } from '../sim/world';
import { TILE, type BlockDef, type TileRect, type TrafficLane } from '../world/types';
import { DEPTH } from './layers';

/** Ambience sits a touch behind the player's own pack in visual weight. */
const ALPHA = 0.95;
/** Sky band: above every character, below door markers. */
const SKY = DEPTH.marker - 200;
const MAX_DRONES = 3;
const MAX_BALLOONS = 3;
const MAX_LIMOS = 2;
const BANNER_SPEED = 30;
const ROPE = hexToInt(PALETTE.ink);

/** How many representative sprites `count` units are worth (log scale). */
const tier = (count: number): number => (count > 0 ? Math.ceil(Math.log2(Math.floor(count) + 1)) : 0);

interface AmbDog {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  helmet: Phaser.GameObjects.Image | null;
  breed: BreedId;
  collar: number;
  odo: number;
  lastX: number;
}

interface Drone {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  dog: AmbDog;
  x: number;
  y: number;
  vx: number;
  x1: number;
  phase: number;
  alt: number;
}

interface Limo {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  lane: TrafficLane;
  speed: number;
  cruise: number;
  wheel: number;
}

interface Banner {
  tug: Phaser.GameObjects.Sprite;
  cloth: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  x: number;
  y: number;
  end: number;
}

interface Conga {
  dogs: AmbDog[];
  x: number;
  y: number;
  vx: number;
  end: number;
}

interface Balloon {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  x1: number;
  phase: number;
  puffT: number;
  burnUntil: number;
}

interface Rocket {
  sprite: Phaser.GameObjects.Image;
  flame: Phaser.GameObjects.Sprite | null;
  shadow: Phaser.GameObjects.Image;
  x: number;
  ground: number;
  t: number;
  lift: number;
  vy: number;
  puffT: number;
}

/**
 * Render-only life for the irrational layers: drones crossing the sky with dogs dangling, limos, banners,
 * clone conga lines and rockets. A few representative sprites, scaled by how
 * many units the empire owns. Nothing here touches the sim.
 */
export class EmpireAmbience {
  private lastSim: SimWorld | null = null;
  private area: AreaId | null = null;
  private drones: Drone[] = [];
  private limos: Limo[] = [];
  private banners: Banner[] = [];
  private congas: Conga[] = [];
  private rockets: Rocket[] = [];
  private droneT = 2;
  private balloons: Balloon[] = [];
  private balloonT = 3;
  private limoT = 3;
  private bannerT = 8;
  private congaT = 6;
  private rocketT = 5;
  private readonly droneRopes: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly sim: () => SimWorld,
  ) {
    this.droneRopes = scene.add.graphics().setDepth(SKY - 1).setAlpha(ALPHA);
  }

  update(time: number, dt: number): void {
    const sim = this.sim();
    if (sim !== this.lastSim || sim.area !== this.area) {
      this.clearAll();
      this.lastSim = sim;
      this.area = sim.area;
    }
    if (dt <= 0) return;
    const b = sim.business;
    const units = b.empire.units;
    const n = (id: UnitId): number => units[id]?.count ?? 0;
    const lv = (id: keyof typeof b.upgrades): number => b.upgrades[id] ?? 0;
    const clones = lv('clonacion') >= 1;
    // No decorative robot packs: every robot on the street is one of your employees.
    this.updateBalloons(dt, time, tier(n('globo')));
    this.updateDrones(dt, time, tier(n('drone')), clones);
    this.updateLimos(sim, dt, b.stage >= STAGE.nordelta ? 3 : 0);
    this.updateBanners(dt, time, Object.keys(b.cities).length > 0);
    this.updateCongas(sim, dt, time, tier(2 ** lv('clonacion') - 1));
    this.updateRockets(sim, dt, time, tier(lv('cohete') * 3));
  }

  // --- helpers -----------------------------------------------------------------

  /** A texture key from TEX, if that texture has been built. */
  private tex(name: string): string | null {
    const k = (TEX as Record<string, unknown>)[name];
    return typeof k === 'string' && this.scene.textures.exists(k) ? k : null;
  }

  private view(): Phaser.Geom.Rectangle {
    return this.scene.cameras.main.worldView;
  }

  private areaRect(sim: SimWorld): TileRect {
    return sim.location.areas.find((a) => a.id === sim.area)!.rect;
  }

  private makeDog(breed: BreedId, collar: number, helmet: boolean): AmbDog {
    const sprite = this.scene.add.sprite(0, 0, TEX.dog(breed, collar), 0).setOrigin(0.5, 1).setAlpha(ALPHA);
    const shadow = this.scene.add.image(0, 0, TEX.shadow(9, 3)).setAlpha(0.28).setDepth(DEPTH.shadow);
    const hk = helmet ? this.tex('helmet') : null;
    const h = hk ? this.scene.add.image(0, 0, hk).setOrigin(0.5, 1).setAlpha(0.9) : null;
    return { sprite, shadow, helmet: h, breed, collar, odo: 0, lastX: 0 };
  }

  private destroyDog(d: AmbDog): void {
    d.sprite.destroy();
    d.shadow.destroy();
    d.helmet?.destroy();
  }

  /** Place a walking dog with its feet at (x, y). */
  private placeDog(d: AmbDog, x: number, y: number, faceLeft: boolean, moved: number, depth = y): void {
    d.odo += moved;
    const step = Math.floor(d.odo / 4) % 2;
    const rx = Math.round(x);
    const ry = Math.round(y);
    d.sprite.setFrame(dogFrameIndex(moved > 0 ? (step === 0 ? 'walkA' : 'walkB') : 'standA'));
    d.sprite.setFlipX(faceLeft);
    d.sprite.setPosition(rx, ry - step + 1);
    d.sprite.setDepth(depth);
    d.shadow.setPosition(rx, ry);
    if (d.helmet) {
      const art = DOG_ART[d.breed];
      const fw = d.sprite.frame.width;
      const hx = (art.sniff.x0 + art.sniff.x1) / 2 + 1;
      const left = d.sprite.x - fw / 2;
      const x0 = faceLeft ? left + fw - hx : left + hx;
      const top = d.sprite.y - d.sprite.frame.height;
      d.helmet.setPosition(Math.round(x0), Math.round(top + 6)).setDepth(depth + 0.1);
    }
  }

  private collar(d: AmbDog): Vec {
    const art = DOG_ART[d.breed];
    const fw = d.sprite.frame.width;
    const hd = hdDogCollar(d.breed);
    const cx = hd ? hd.x : art.collar.x + 1;
    const cy = hd ? hd.y : art.collar.y + 1;
    const left = d.sprite.x - fw / 2;
    const top = d.sprite.y - d.sprite.frame.height;
    const x = d.sprite.flipX ? left + fw - 1 - cx : left + cx;
    return { x: Math.round(x) + 0.5, y: Math.round(top + cy) + 0.5 };
  }

  /** A crisp 1px line, optionally sagging, drawn as pixels. */
  private line(g: Phaser.GameObjects.Graphics, a: Vec, b: Vec, color: number, sag = 0): void {
    g.fillStyle(color, 1);
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 + sag;
    const n = Math.max(2, Math.ceil(d * 1.2));
    let lx = NaN;
    let ly = NaN;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const x = Math.floor(u * u * a.x + 2 * u * t * mx + t * t * b.x);
      const y = Math.floor(u * u * a.y + 2 * u * t * my + t * t * b.y);
      if (x === lx && y === ly) continue;
      g.fillRect(x, y, 1, 1);
      lx = x;
      ly = y;
    }
  }

  private clearAll(): void {
    for (const d of this.drones) this.destroyDrone(d);
    for (const b of this.balloons) {
      b.sprite.destroy();
      b.shadow.destroy();
    }
    for (const l of this.limos) {
      l.sprite.destroy();
      l.shadow.destroy();
    }
    for (const b of this.banners) this.destroyBanner(b);
    for (const c of this.congas) c.dogs.forEach((d) => this.destroyDog(d));
    for (const r of this.rockets) this.destroyRocket(r);
    this.drones = [];
    this.balloons = [];
    this.limos = [];
    this.banners = [];
    this.congas = [];
    this.rockets = [];
    this.droneRopes.clear();
  }

  // --- blocks --------------------------------------------------------------------

  /** Open blocks in the current area, nearest the camera first. */
  private openBlocks(sim: SimWorld): BlockDef[] {
    const area = this.areaRect(sim);
    const closed = sim.closedRects().map((c) => c.rect);
    const overlaps = (a: TileRect, b: TileRect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const v = this.view();
    const cx = v.centerX / TILE;
    const cy = v.centerY / TILE;
    return sim.location.blocks
      .filter((b) => b.x >= area.x && b.x + b.w <= area.x + area.w && b.y >= area.y && b.y + b.h <= area.y + area.h)
      .filter((b) => !closed.some((c) => overlaps({ x: b.x - 1, y: b.y - 1, w: b.w + 2, h: b.h + 2 }, c)))
      .sort((a, b) => Math.hypot(a.x + a.w / 2 - cx, a.y + a.h / 2 - cy) - Math.hypot(b.x + b.w / 2 - cx, b.y + b.h / 2 - cy));
  }

  // --- drones --------------------------------------------------------------------

  private updateDrones(dt: number, time: number, t: number, clones: boolean): void {
    const key = this.tex('drone');
    const v = this.view();
    if (t > 0 && key) {
      this.droneT -= dt;
      if (this.droneT <= 0 && this.drones.length < Math.min(MAX_DRONES, 1 + Math.floor(t / 2))) {
        this.droneT = Math.max(4.5, 18 / t) * (0.7 + Math.random() * 0.6);
        const dir = Math.random() < 0.5 ? 1 : -1;
        const x = dir > 0 ? v.x - 20 : v.right + 20;
        const y = v.y + v.height * (0.2 + Math.random() * 0.4);
        const sprite = this.scene.add.sprite(x, y, key, 0).setDepth(SKY).setAlpha(ALPHA);
        const alt = 46 + Math.random() * 16;
        const shadow = this.scene.add.image(x, y + alt, TEX.shadow(8, 3)).setAlpha(0.16).setDepth(DEPTH.shadow);
        const breed = clones ? 'mestizo' : BREED_IDS[Math.floor(Math.random() * BREED_IDS.length)]!;
        const dog = this.makeDog(breed as BreedId, clones ? 0 : Math.floor(Math.random() * COLLAR_COLORS.length), false);
        dog.shadow.setVisible(false);
        this.drones.push({ sprite, shadow, dog, x, y, vx: dir * (26 + Math.random() * 12), x1: dir > 0 ? v.right + 30 : v.x - 30, phase: Math.random() * 6, alt });
      }
    }
    const g = this.droneRopes;
    g.clear();
    for (const d of this.drones) {
      const s = d.sprite;
      d.x += d.vx * dt;
      const rx = Math.round(d.x);
      const ry = Math.round(d.y + Math.sin(time * 2.4 + d.phase) * 1.5);
      s.setFrame(Math.floor(time * 18) % Math.max(1, s.texture.frameTotal - 1));
      s.setPosition(rx, ry);
      // The dog swings under the drone, lagging behind like a pendulum.
      const swing = Math.sin(time * 2.1 + d.phase) * 0.28 - Math.sign(d.vx) * 0.15;
      const len = 11;
      const dx = Math.sin(swing) * len;
      const dy = Math.cos(swing) * len;
      const hook = { x: rx + 0.5, y: ry + Math.ceil(s.height / 2) };
      const dogY = hook.y + dy + 8;
      this.placeDog(d.dog, hook.x + dx, dogY, d.vx < 0, 0, SKY - 2);
      d.dog.sprite.setFrame(dogFrameIndex(Math.floor(time * 6 + d.phase) % 2 === 0 ? 'walkA' : 'jump'));
      this.line(g, hook, this.collar(d.dog), ROPE);
      d.shadow.setPosition(rx, ry + d.alt);
    }
    this.drones = this.drones.filter((d) => {
      const out = d.vx > 0 ? d.x > d.x1 : d.x < d.x1;
      if (out) this.destroyDrone(d);
      return !out;
    });
  }

  private destroyDrone(d: Drone): void {
    d.sprite.destroy();
    d.shadow.destroy();
    this.destroyDog(d.dog);
  }

  // --- hot-air balloons (Globos) --------------------------------------------------

  /** A balloon texture: one of the variants if the art has them. */
  private balloonKey(): string | null {
    const variant = (TEX as Record<string, unknown>).balloonVariant;
    if (typeof variant === 'function') {
      const keys = [0, 1, 2].map((i) => String((variant as (i: number) => unknown)(i))).filter((k) => this.scene.textures.exists(k));
      if (keys.length) return keys[Math.floor(Math.random() * keys.length)]!;
    }
    return this.tex('balloon');
  }

  private updateBalloons(dt: number, time: number, t: number): void {
    if (t > 0) {
      this.balloonT -= dt;
      const key = this.balloonT <= 0 && this.balloons.length < Math.min(MAX_BALLOONS, Math.ceil(t / 2)) ? this.balloonKey() : null;
      if (this.balloonT <= 0) this.balloonT = key ? Math.max(10, 36 / t) * (0.7 + Math.random() * 0.6) : 3;
      if (key) {
        const v = this.view();
        const dir = Math.random() < 0.5 ? 1 : -1;
        const sprite = this.scene.add.sprite(0, 0, key, 0).setOrigin(0.5, 1).setAlpha(ALPHA).setDepth(SKY - 20);
        const x = dir > 0 ? v.x - sprite.width : v.right + sprite.width;
        const y = v.y + v.height * (0.35 + Math.random() * 0.35);
        const shadow = this.scene.add.image(x, y, TEX.shadow(16, 4)).setAlpha(0.12).setDepth(DEPTH.shadow);
        this.balloons.push({ sprite, shadow, x, y, vx: dir * (9 + Math.random() * 5), x1: dir > 0 ? v.right + sprite.width : v.x - sprite.width, phase: Math.random() * 6, puffT: 2 + Math.random() * 4, burnUntil: 0 });
      }
    }
    for (const b of this.balloons) {
      b.x += b.vx * dt;
      const x = Math.round(b.x);
      const y = Math.round(b.y + Math.sin(time * 0.9 + b.phase) * 2.5);
      const s = b.sprite;
      // Frame 1 lights the burner: it flickers for a moment now and then.
      const burning = time < b.burnUntil && Math.floor(time * 10) % 3 !== 0;
      s.setPosition(x, y).setFrame(burning && s.texture.frameTotal > 2 ? 1 : 0);
      // The shadow sits well below, as if the basket were high over the street.
      b.shadow.setPosition(x, b.y + 60);
      b.puffT -= dt;
      if (b.puffT <= 0) {
        b.puffT = 3 + Math.random() * 5;
        b.burnUntil = time + 0.7;
        this.burner(x, y - s.height + 4);
      }
    }
    this.balloons = this.balloons.filter((b) => {
      const out = b.vx > 0 ? b.x > b.x1 : b.x < b.x1;
      if (out) {
        b.sprite.destroy();
        b.shadow.destroy();
      }
      return !out;
    });
  }

  /** A wisp of hot air puffing out of the top of the envelope. */
  private burner(x: number, y: number): void {
    const p = this.scene.add.image(x, y, TEX.dust).setDepth(SKY - 19).setAlpha(0.5);
    this.scene.tweens.add({ targets: p, y: y - 7, alpha: 0, scale: 1.5, duration: 900, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
  }

  // --- limousines (Nordelta) ------------------------------------------------------

  private updateLimos(sim: SimWorld, dt: number, t: number): void {
    const key = this.tex('limo');
    if (t > 0 && key) {
      this.limoT -= dt;
      if (this.limoT <= 0 && this.limos.length < MAX_LIMOS) {
        this.limoT = Math.max(7, 50 / t) * (0.7 + Math.random() * 0.6);
        const area = this.areaRect(sim);
        // Not on the river lanes (Tigre's lanchas): a limo needs ground under it.
        const wet = (l: TrafficLane): boolean => {
          const row = sim.location.ground[Math.floor(l.y)] ?? '';
          const x = Math.floor((Math.max(l.x0, area.x) + Math.min(l.x1, area.x + area.w)) / 2);
          return row[x] === 'W' || row[x] === 'w';
        };
        const lanes = sim.location.lanes.filter((l) => l.x0 < area.x + area.w && l.x1 > area.x && !wet(l));
        const v = this.view();
        // Prefer a street the player can see.
        const seen = lanes.filter((l) => l.y * TILE > v.y - 8 && l.y * TILE < v.bottom + 16);
        const pool = seen.length ? seen : lanes;
        const lane = pool[Math.floor(Math.random() * pool.length)];
        if (lane) {
          const x = lane.dir > 0 ? lane.x0 * TILE - 40 : lane.x1 * TILE + 40;
          const y = Math.round(lane.y * TILE) + 2;
          const clear = !this.limos.some((l) => l.lane === lane && Math.abs(l.sprite.x - x) < 80);
          if (clear) {
            const sprite = this.scene.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y).setFlipX(lane.dir < 0).setAlpha(ALPHA);
            const shadow = this.scene.add
              .image(x, y - 1, sprite.width > 32 ? TEX.shadow(40, 6) : TEX.shadow(26, 5))
              .setAlpha(0.28)
              .setDepth(DEPTH.shadow);
            const cruise = 40 + Math.random() * 6;
            this.limos.push({ sprite, shadow, lane, speed: cruise, cruise, wheel: 0 });
          }
        }
      }
    }
    if (this.limos.length === 0) return;
    // Brake for the walker and for the regular traffic ahead (render-only peek).
    const others = this.scene.children.list.filter(
      (o): o is Phaser.GameObjects.Sprite => o instanceof Phaser.GameObjects.Sprite && (o.texture.key === TEX.taxi || /^(colectivo-|ba-car-|ba-bus-)/.test(o.texture.key)),
    );
    const w = sim.walker.pos;
    for (const l of this.limos) {
      const s = l.sprite;
      const dir = l.lane.dir;
      const front = s.x + (dir * s.width) / 2;
      const walker = Math.abs(w.y - (s.y - 3)) < 10 && (w.x - front) * dir > -2 && (w.x - front) * dir < 24;
      const ahead = [...others, ...this.limos.filter((o) => o !== l).map((o) => o.sprite)].some(
        (o) => Math.abs(o.y - s.y) < 4 && (o.x - s.x) * dir > 0 && Math.abs(o.x - s.x) < (o.width + s.width) / 2 + 8,
      );
      const target = walker || ahead ? 0 : l.cruise;
      l.speed += Math.sign(target - l.speed) * Math.min(Math.abs(target - l.speed), (target < l.speed ? 160 : 40) * dt);
      s.x += l.speed * dir * dt;
      l.shadow.x = s.x;
      l.wheel += l.speed * dt;
      s.setFrame(Math.floor(l.wheel / 3) % Math.max(1, s.texture.frameTotal - 1));
    }
    this.limos = this.limos.filter((l) => {
      const out = l.lane.dir > 0 ? l.sprite.x > l.lane.x1 * TILE + 50 : l.sprite.x < l.lane.x0 * TILE - 50;
      if (out) {
        l.sprite.destroy();
        l.shadow.destroy();
      }
      return !out;
    });
  }

  // --- worldwide banner (Franquicia) ----------------------------------------------

  private updateBanners(dt: number, time: number, on: boolean): void {
    if (on) {
      this.bannerT -= dt;
      if (this.bannerT <= 0 && this.banners.length === 0) {
        this.bannerT = 28 + Math.random() * 20;
        this.spawnBanner();
      }
    }
    for (const b of this.banners) {
      // Always right to left: the cloth reads PASEADOR trailing behind the tug.
      b.x -= BANNER_SPEED * dt;
      const x = Math.round(b.x);
      const y = Math.round(b.y + Math.sin(time * 1.6) * 1.5);
      b.tug.setPosition(x, y).setFrame(Math.floor(time * 18) % Math.max(1, b.tug.texture.frameTotal - 1));
      b.cloth.setPosition(x + Math.ceil(b.tug.width / 2) - 1, y + 1).setFrame(Math.floor(time * 4) % 2);
      b.shadow.setPosition(x + 20, y + 70);
    }
    this.banners = this.banners.filter((b) => {
      const out = b.x < b.end;
      if (out) this.destroyBanner(b);
      return !out;
    });
  }

  private spawnBanner(): void {
    const tugKey = this.tex('drone');
    const bk = this.tex('banner');
    if (!tugKey || !bk) return;
    const v = this.view();
    const x = v.right + 16;
    const y = v.y + v.height * (0.2 + Math.random() * 0.1);
    const tug = this.scene.add.sprite(x, y, tugKey, 0).setDepth(SKY + 2).setAlpha(ALPHA);
    const cloth = this.scene.add.sprite(x, y, bk, 0).setOrigin(0, 0.5).setDepth(SKY + 1).setAlpha(ALPHA);
    const shadow = this.scene.add.image(x, y, TEX.shadow(40, 6)).setAlpha(0.1).setDepth(DEPTH.shadow);
    this.banners.push({ tug, cloth, shadow, x, y, end: v.x - cloth.width - 30 });
  }

  private destroyBanner(b: Banner): void {
    b.tug.destroy();
    b.cloth.destroy();
    b.shadow.destroy();
  }

  // --- Firulais conga (Clones) -----------------------------------------------------

  private updateCongas(sim: SimWorld, dt: number, time: number, t: number): void {
    if (t > 0) {
      this.congaT -= dt;
      if (this.congaT <= 0 && this.congas.length === 0) {
        this.congaT = Math.max(14, 45 / t) * (0.7 + Math.random() * 0.6);
        const v = this.view();
        // Along a vereda in view: it crosses the side streets as it goes.
        const block = this.openBlocks(sim).find((b) => {
          const y = (b.y + b.h + 1) * TILE - 5;
          return y > v.y + 20 && y < v.bottom - 6;
        });
        if (block) {
          const y = (block.y + block.h + 1) * TILE - 5;
          const dir = Math.random() < 0.5 ? 1 : -1;
          const k = Math.min(7, 2 + Math.ceil(t / 2) + 1);
          const dogs = Array.from({ length: k }, () => this.makeDog('mestizo', 0, false));
          this.congas.push({ dogs, x: dir > 0 ? v.x - 12 : v.right + 12, y, vx: dir * 22, end: dir > 0 ? v.right + 12 : v.x - 12 });
        }
      }
    }
    for (const c of this.congas) {
      c.x += c.vx * dt;
      const dir = Math.sign(c.vx);
      c.dogs.forEach((d, i) => {
        const hop = Math.max(0, Math.sin(time * 9 - i * 0.9)) * 1.5;
        this.placeDog(d, c.x - dir * i * 12, c.y - hop, dir < 0, Math.abs(c.vx) * dt, c.y);
      });
    }
    this.congas = this.congas.filter((c) => {
      const tail = c.x - Math.sign(c.vx) * (c.dogs.length - 1) * 12;
      const out = c.vx > 0 ? tail > c.end : tail < c.end;
      if (out) c.dogs.forEach((d) => this.destroyDog(d));
      return !out;
    });
  }

  // --- rockets (Espacio) ------------------------------------------------------------

  private updateRockets(sim: SimWorld, dt: number, time: number, t: number): void {
    const key = this.tex('rocket');
    if (t > 0 && key) {
      this.rocketT -= dt;
      if (this.rocketT <= 0 && this.rockets.length === 0) {
        const v = this.view();
        const area = this.areaRect(sim);
        const plazas = launchPlazas(sim.location).filter((p) => p.x >= area.x && p.x < area.x + area.w && p.y >= area.y && p.y < area.y + area.h);
        const visible = plazas.filter((p) => v.contains((p.x + p.w / 2) * TILE, (p.y + p.h / 2) * TILE));
        const plaza = visible[Math.floor(Math.random() * visible.length)];
        if (!plaza) this.rocketT = 3;
        else {
          this.rocketT = Math.max(18, 70 / t) * (0.8 + Math.random() * 0.4);
          const x = Math.round((plaza.x + plaza.w * (0.3 + Math.random() * 0.4)) * TILE);
          const ground = Math.round((plaza.y + plaza.h / 2) * TILE + 4);
          const sprite = this.scene.add.image(x, ground, key).setOrigin(0.5, 1).setDepth(ground).setAlpha(ALPHA);
          const fk = this.tex('flame');
          const flame = fk ? this.scene.add.sprite(x, ground, fk, 0).setOrigin(0.5, 0).setDepth(ground - 0.1).setVisible(false) : null;
          const shadow = this.scene.add.image(x, ground, TEX.shadow(12, 4)).setAlpha(0.3).setDepth(DEPTH.shadow);
          sprite.setScale(1, 0.2);
          this.scene.tweens.add({ targets: sprite, scaleY: 1, duration: 300, ease: 'Back.easeOut' });
          this.rockets.push({ sprite, flame, shadow, x, ground, t: 0, lift: 0, vy: 0, puffT: 0 });
        }
      }
    }
    for (const r of this.rockets) {
      r.t += dt;
      const ignite = r.t > 1.2;
      const launch = r.t > 2.4;
      if (launch) {
        r.vy += 50 * dt;
        r.lift += r.vy * dt;
      }
      const shake = ignite && !launch ? (Math.floor(time * 30) % 2) : 0;
      const y = Math.round(r.ground - r.lift);
      r.sprite.setPosition(r.x + shake, y);
      if (r.lift > 6) r.sprite.setDepth(SKY);
      if (r.flame) {
        r.flame.setVisible(ignite).setPosition(r.x + shake, y - 1).setDepth(r.sprite.depth - 0.1);
        r.flame.setFrame(Math.floor(time * 16) % Math.max(1, r.flame.texture.frameTotal - 1));
      }
      r.shadow.setScale(Math.max(0.3, 1 - r.lift / 80)).setAlpha(Math.max(0, 0.3 - r.lift / 300));
      r.puffT -= dt;
      if (ignite && r.puffT <= 0) {
        r.puffT = launch ? 0.06 : 0.12;
        this.smoke(r.x + (Math.random() - 0.5) * 4, y + (r.flame ? r.flame.height : 3), launch ? r.sprite.depth - 1 : r.ground + 1, !launch);
      }
    }
    this.rockets = this.rockets.filter((r) => {
      const out = r.sprite.y + 10 < this.view().y - 20 || r.lift > 900;
      if (out) this.destroyRocket(r);
      return !out;
    });
  }

  /** A smoke puff: spreads sideways on the pad, lingers behind in flight. */
  private smoke(x: number, y: number, depth: number, pad: boolean): void {
    const s = this.scene.add.image(Math.round(x), Math.round(y), TEX.dust).setDepth(depth).setAlpha(0.8);
    const side = (Math.random() < 0.5 ? -1 : 1) * (pad ? 8 + Math.random() * 8 : Math.random() * 4);
    this.scene.tweens.add({
      targets: s,
      x: s.x + side,
      y: s.y + (pad ? -2 : 3),
      scale: pad ? 1.8 : 2.4,
      alpha: 0,
      duration: pad ? 600 : 900,
      ease: 'Quad.easeOut',
      onComplete: () => s.destroy(),
    });
  }

  private destroyRocket(r: Rocket): void {
    r.sprite.destroy();
    r.flame?.destroy();
    r.shadow.destroy();
  }
}
