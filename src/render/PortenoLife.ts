import Phaser from 'phaser';
import { SEMAFORO_KEY } from '../art/sprites/microcentro';
import { BENTEVEO_KEY, CARPI, CARPINCHITO_KEY, CARPINCHO_KEY } from '../art/sprites/nordelta';
import { PALETTE, hexToInt } from '../art/palette';
import { TEX } from '../art/textures';
import type { EmoteKind } from '../sim/dogs';
import type { Vec } from '../sim/vec';
import type { SimWorld } from '../sim/world';
import { zoneOf } from '../world/atlas';
import { NUEVE_DE_JULIO } from '../world/barrios/microcentro';
import { AREA_ORIGIN, areaOfTile, zoneRect } from '../world/layout';
import { TILE, type LocationDef, type PropDef, type TileRect } from '../world/types';
import type { Fx } from './Fx';
import { DEPTH } from './layers';

/**
 * Life of the porteño places that reads the sim (render only; the sim never
 * knows about it):
 *
 *   semáforos   the 9 de Julio's pedestrian lights, from the sim's light
 *               phase (sim/local.ts avenueGreen: the north half and the south
 *               half turn green one after the other; together with the Onda verde).
 *   carpinchos  Nordelta's lagunas and Tigre's islands. They graze, wander a
 *               little round their spot, go for a swim, and babies follow
 *               mum (one wears a benteveo on its head). A dog that comes near
 *               barks ("¡guau!") and lunges towards them for a moment (its
 *               behaviour is set to a short 'chase', like with pigeons): most
 *               carpinchos couldn't care less ("..."), the shy ones waddle
 *               off, into the water if it's close. Stand still beside one and
 *               you pet it: eyes closed, a heart. Nordelta's grown-ups are the
 *               sim's (sim/local.ts carpinchos: petting one is a lake flag):
 *               they stay where the sim has them and are petted when it says.
 *
 * Like Props, only the zone you are in has sprites; the rest are made on the
 * first visit and hidden.
 */

const SOLID_FOR_CARPI = (c: string) => !'gfpsW'.includes(c) || c === '';
const NEAR_DOG = 44;
const PET_RANGE = 16;

interface Carpi {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  bird: Phaser.GameObjects.Sprite | null;
  home: Vec;
  pos: Vec;
  target: Vec | null;
  parent: Carpi | null;
  baby: boolean;
  /** Ignores barking dogs (most of them). */
  calm: boolean;
  state: 'idle' | 'walk' | 'flee' | 'happy';
  t: number;
  face: 1 | -1;
  frame: number;
  frameT: number;
  petT: number;
  petCool: number;
  shrugCool: number;
  /** Index of its twin in sim.local.carpinchos (Nordelta's grown-ups), or -1. */
  twin: number;
}

interface Light {
  sprite: Phaser.GameObjects.Sprite;
  south: boolean;
}

class Group {
  objects: Phaser.GameObjects.GameObject[] = [];
  carpis: Carpi[] = [];
  lights: Light[] = [];
}

/** Deterministic 0..1 from a pair of numbers (the same carpincho is shy every visit). */
function h01(a: number, b: number): number {
  let h = (Math.imul(Math.round(a * 16) | 0, 374761393) + Math.imul(Math.round(b * 16) | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class PortenoLife {
  private readonly groups = new Map<string, Group>();
  private g: Group | null = null;
  /** Dog id -> sim time it may bark at a carpincho again. */
  private readonly barkCool = new Map<number, number>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly loc: LocationDef,
    private readonly fx: Fx,
    /** Show an emote over a dog (WorldScene's DogView). */
    private readonly emote: (dogId: number, kind: EmoteKind) => void,
  ) {}

  private tile(x: number, y: number): string {
    return this.loc.ground[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? '';
  }

  private focus(r: TileRect): Group {
    const id = `${r.x},${r.y},${r.w},${r.h}`;
    let g = this.groups.get(id);
    if (!g) {
      g = new Group();
      this.groups.set(id, g);
      const list = this.scene.children.list;
      const before = list.length;
      for (const p of this.loc.props) if (p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) this.spawn(g, p);
      g.objects = list.slice(before);
    }
    if (g !== this.g) for (const [k, grp] of this.groups) for (const o of grp.objects) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(k === id);
    this.g = g;
    return g;
  }

  private spawn(g: Group, p: PropDef): void {
    const x = Math.round(p.x * TILE);
    const y = Math.round(p.y * TILE);
    if (p.kind === 'semaforo') {
      const area = areaOfTile(Math.floor(p.x), Math.floor(p.y));
      const oy = area ? AREA_ORIGIN[area].y : 0;
      const south = p.y - oy > NUEVE_DE_JULIO.refuge.y0 + 1;
      this.scene.add.image(x, y, TEX.shadow(8, 3)).setAlpha(0.25).setDepth(DEPTH.shadow);
      g.lights.push({ sprite: this.scene.add.sprite(x, y + 1, SEMAFORO_KEY, 0).setOrigin(0.5, 1).setDepth(y), south });
      return;
    }
    if (p.kind !== 'carpincho') return;
    // A family: mum (or dad), 0-2 babies; some carry a benteveo.
    const roll = h01(p.x, p.y);
    const mum = this.makeCarpi({ x, y }, false, null, roll < 0.75);
    if (h01(p.y, p.x) < 0.35) mum.bird = this.scene.add.sprite(x, y, BENTEVEO_KEY, 0).setOrigin(0.5, 1).setDepth(y + 1);
    g.carpis.push(mum);
    const babies = roll < 0.4 ? 2 : roll < 0.7 ? 1 : 0;
    for (let i = 0; i < babies; i++) g.carpis.push(this.makeCarpi({ x: x - 14 - i * 10, y: y + 3 + i * 2 }, true, mum, mum.calm));
  }

  private makeCarpi(at: Vec, baby: boolean, parent: Carpi | null, calm: boolean): Carpi {
    const s = this.scene;
    const shadow = s.add.image(at.x, at.y, baby ? TEX.shadow(12, 4) : TEX.shadow(20, 6)).setAlpha(0.22).setDepth(DEPTH.shadow);
    const sprite = s.add.sprite(at.x, at.y + 1, baby ? CARPINCHITO_KEY : CARPINCHO_KEY, 0).setOrigin(0.5, 1).setDepth(at.y);
    const face = h01(at.x, at.y + 3) < 0.5 ? 1 : -1;
    sprite.setFlipX(face < 0);
    return {
      sprite, shadow, bird: null, home: { ...at }, pos: { ...at }, target: null, parent, baby, calm,
      state: 'idle', t: 1 + h01(at.y, at.x) * 4, face, frame: 0, frameT: 0, petT: 0, petCool: 0, shrugCool: 0, twin: -1,
    };
  }

  update(sim: SimWorld, dt: number): void {
    const g = this.focus(zoneRect(zoneOf(sim.area)));
    const time = sim.time;
    for (const l of g.lights) l.sprite.setFrame(sim.local.avenueGreen(l.south) ? 1 : 0);
    if (!g.carpis.length) return;
    const twins = sim.local.carpinchos;
    for (const c of g.carpis)
      if (c.twin < 0 && !c.baby) c.twin = twins.findIndex((x) => Math.abs(x.pos.x - c.home.x) < 2 && Math.abs(x.pos.y - c.home.y) < 2);
    const dogs = sim.allDogs();
    const w = sim.walker;
    const walkerStill = Math.hypot(w.vel.x, w.vel.y) < 12;
    for (const c of g.carpis) {
      c.t -= dt;
      c.petCool -= dt;
      c.shrugCool -= dt;
      // Dogs nearby: they bark and pull; the carpincho shrugs or waddles off.
      if (!c.baby)
        for (const d of dogs) {
          if (Math.hypot(d.pos.x - c.pos.x, d.pos.y - c.pos.y) > NEAR_DOG) continue;
          if ((this.barkCool.get(d.id) ?? 0) > time) continue;
          this.barkCool.set(d.id, time + 6 + Math.random() * 5);
          this.emote(d.id, 'alert');
          this.fx.floatText(d.pos.x, d.pos.y - 16, '¡guau!', hexToInt(PALETTE.paper));
          if (d.behavior === 'follow' && !d.done) {
            d.behavior = 'chase';
            d.behaviorT = 1.1 + Math.random() * 0.6;
            d.goal = { x: c.pos.x, y: c.pos.y + 2 };
            d.flock = null;
          }
          if (c.calm || c.twin >= 0 || this.tile(c.pos.x, c.pos.y) === 'W') {
            if (c.shrugCool <= 0) {
              c.shrugCool = 4;
              this.fx.floatText(c.pos.x, c.pos.y - 16, '...', hexToInt(PALETTE.bone), 250);
              if (c.state === 'idle') c.frame = CARPI.look;
            }
          } else this.flee(c, d.pos);
        }
      const twin = twins[c.twin];
      if (twin) {
        // The sim's carpincho: it grazes where the sim has it, and the sim says when it's petted.
        if (twin.happyUntil > time && c.state !== 'happy') {
          c.state = 'happy';
          c.t = twin.happyUntil - time;
          c.target = null;
          this.fx.heart(c.pos.x, c.pos.y - 18);
          for (const o of this.g!.carpis) if (o.parent === c && o.state !== 'happy') ((o.state = 'happy'), (o.t = 2));
        }
        c.pos.x = twin.pos.x;
        c.pos.y = twin.pos.y;
        if (c.t <= 0 && c.state === 'happy') ((c.state = 'idle'), (c.t = 3));
        this.draw(c, dt, time);
        continue;
      }
      // Petting: stand still right beside one.
      const dw = Math.hypot(w.pos.x - c.pos.x, w.pos.y - c.pos.y);
      if (dw < PET_RANGE && walkerStill && c.state !== 'flee' && this.tile(c.pos.x, c.pos.y) !== 'W') {
        c.petT += dt;
        if (c.petT > 0.6 && c.petCool <= 0) {
          c.petCool = 3.2;
          c.state = 'happy';
          c.t = 2.4;
          c.target = null;
          this.fx.heart(c.pos.x, c.pos.y - (c.baby ? 12 : 18));
          // Its babies come over for their share.
          for (const o of this.g!.carpis) if (o.parent === c && o.state !== 'happy') ((o.state = 'happy'), (o.t = 2));
        }
      } else c.petT = 0;
      this.think(c, dt);
      this.move(c, dt);
      this.draw(c, dt, time);
    }
  }

  /** Pick something to do when the current thing is over. */
  private think(c: Carpi, dt: number): void {
    if (c.parent) {
      // Babies trail mum, a little behind her.
      const p = c.parent;
      const tx = p.pos.x - p.face * (c.home.x === p.home.x ? 12 : 16);
      const ty = p.pos.y + 3;
      const far = Math.hypot(tx - c.pos.x, ty - c.pos.y);
      if (c.state !== 'happy' || c.t <= 0) {
        c.state = far > 6 ? 'walk' : 'idle';
        c.target = far > 6 ? { x: tx, y: ty } : null;
      }
      return;
    }
    if (c.t > 0) return;
    if (c.state === 'happy' || c.state === 'flee' || c.state === 'walk') {
      c.state = 'idle';
      c.target = null;
      c.t = 2 + Math.random() * 5;
      return;
    }
    // Idle over: wander to a spot near home (land or water, never the street).
    for (let k = 0; k < 6; k++) {
      const a = Math.random() * Math.PI * 2;
      const r = 8 + Math.random() * 40;
      const t = { x: c.home.x + Math.cos(a) * r, y: c.home.y + Math.sin(a) * r * 0.6 };
      if (this.clear(c.pos, t)) {
        c.state = 'walk';
        c.target = t;
        c.t = 8;
        return;
      }
    }
    c.t = 2;
    void dt;
  }

  /** Straight path free of streets and buildings? */
  private clear(a: Vec, b: Vec): boolean {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
    for (let i = 1; i <= n; i++) if (SOLID_FOR_CARPI(this.tile(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n))) return false;
    return true;
  }

  private flee(c: Carpi, from: Vec): void {
    if (c.state === 'flee') return;
    // Water nearby is the best hiding place; otherwise just away from the dog.
    let best: Vec | null = null;
    for (let k = 0; k < 16 && !best; k++) {
      const a = (k / 16) * Math.PI * 2;
      const t = { x: c.pos.x + Math.cos(a) * 46, y: c.pos.y + Math.sin(a) * 30 };
      if (this.tile(t.x, t.y) === 'W' && this.clear(c.pos, t)) best = t;
    }
    if (!best) {
      const dx = c.pos.x - from.x;
      const dy = c.pos.y - from.y;
      const n = Math.hypot(dx, dy) || 1;
      const t = { x: c.pos.x + (dx / n) * 36, y: c.pos.y + (dy / n) * 24 };
      if (this.clear(c.pos, t)) best = t;
    }
    if (!best) return;
    c.state = 'flee';
    c.target = best;
    c.t = 4;
    // Move the spot it hangs around, so it doesn't walk straight back.
    c.home = { ...best };
  }

  private move(c: Carpi, dt: number): void {
    if (!c.target || c.state === 'happy') return;
    const dx = c.target.x - c.pos.x;
    const dy = c.target.y - c.pos.y;
    const d = Math.hypot(dx, dy);
    const speed = (c.state === 'flee' ? 18 : c.parent ? 11 : 7) * (this.tile(c.pos.x, c.pos.y) === 'W' ? 0.8 : 1);
    if (d < 1.5) {
      c.target = null;
      if (!c.parent) ((c.state = 'idle'), (c.t = 2 + Math.random() * 4));
      return;
    }
    const step = Math.min(d, speed * dt);
    const nx = c.pos.x + (dx / d) * step;
    const ny = c.pos.y + (dy / d) * step;
    if (SOLID_FOR_CARPI(this.tile(nx, ny))) {
      c.target = null;
      return;
    }
    c.pos.x = nx;
    c.pos.y = ny;
    if (Math.abs(dx) > 0.5) c.face = dx > 0 ? 1 : -1;
  }

  private draw(c: Carpi, dt: number, time: number): void {
    const swim = this.tile(c.pos.x, c.pos.y) === 'W';
    let frame: number;
    if (swim) frame = CARPI.swim;
    else if (c.state === 'happy') frame = CARPI.happy;
    else if (c.target) frame = Math.floor(time * (c.state === 'flee' ? 8 : 4)) % 2 ? CARPI.walkB : CARPI.walkA;
    else {
      // Idle: graze, chew, look up now and then.
      c.frameT -= dt;
      if (c.frameT <= 0) {
        c.frameT = 0.5 + Math.random() * 1.8;
        const r = Math.random();
        c.frame = r < 0.55 ? CARPI.graze : r < 0.85 ? CARPI.idle : CARPI.look;
      }
      frame = c.frame;
    }
    const x = Math.round(c.pos.x);
    const y = Math.round(c.pos.y);
    c.sprite.setPosition(x, y + 1 + (swim ? 2 : 0)).setFrame(frame).setFlipX(c.face < 0).setDepth(y);
    c.shadow.setPosition(x, y).setVisible(!swim);
    if (c.bird) {
      // The benteveo rides on the head; it hops off for a second now and then.
      const off = (time * 0.3 + c.home.x) % 9 > 8.2;
      const hx = x + c.face * (swim ? 7 : 8);
      const hy = y + 1 - (swim ? 9 : frame === CARPI.graze ? 11 : 13) + (off ? -6 : 0);
      c.bird.setPosition(hx, hy).setFlipX(c.face < 0).setDepth(y + 0.5).setFrame(Math.floor(time * 2 + c.home.y) % 5 === 0 ? 1 : 0);
    }
  }
}
