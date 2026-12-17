import Phaser from 'phaser';
import { TEX } from '../art/textures';
import type { Vec } from '../sim/vec';
import { TILE, type TrafficLane } from '../world/types';
import { DEPTH } from './layers';

interface Vehicle {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  lane: TrafficLane;
  speed: number;
  cruise: number;
  wheel: number;
}

/**
 * Ambient one-way traffic: taxis and colectivos. Purely decorative; they
 * brake for anyone standing in their lane.
 */
export class Traffic {
  private vehicles: Vehicle[] = [];
  private spawnT: number[];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly lanes: readonly TrafficLane[],
  ) {
    // Staggered first arrivals, but never more than ~10 s away (a zone has dozens of lanes).
    this.spawnT = lanes.map((_, i) => 1 + (i % 4) * 2.5 + Math.random() * 2);
  }

  update(dt: number, blockers: readonly Vec[]): void {
    this.lanes.forEach((lane, i) => {
      this.spawnT[i]! -= dt;
      if (this.spawnT[i]! <= 0) {
        this.spawnT[i] = lane.jam ? 1.4 + Math.random() * 1.6 : 6 + Math.random() * 9;
        this.spawn(lane);
      }
    });

    for (const v of this.vehicles) {
      const s = v.sprite;
      const front = s.x + (v.lane.dir * s.width) / 2;
      const blocked = blockers.some(
        (b) => Math.abs(b.y - (s.y - 3)) < 10 && (b.x - front) * v.lane.dir > -2 && (b.x - front) * v.lane.dir < 22,
      );
      const ahead = this.vehicles.some(
        (o) => o !== v && o.lane === v.lane && (o.sprite.x - s.x) * v.lane.dir > 0 && Math.abs(o.sprite.x - s.x) < (o.sprite.width + s.width) / 2 + 8,
      );
      const target = blocked || ahead ? 0 : v.cruise;
      v.speed += Math.sign(target - v.speed) * Math.min(Math.abs(target - v.speed), (target < v.speed ? 160 : 40) * dt);
      s.x += v.speed * v.lane.dir * dt;
      v.shadow.x = s.x;
      v.wheel += v.speed * dt;
      if (s.texture.has('1')) s.setFrame(Math.floor(v.wheel / 3) % 2);
    }
    this.vehicles = this.vehicles.filter((v) => {
      const out = v.lane.dir > 0 ? v.sprite.x > v.lane.x1 * TILE + 40 : v.sprite.x < v.lane.x0 * TILE - 40;
      if (out) {
        v.sprite.destroy();
        v.shadow.destroy();
      }
      return !out;
    });
  }

  /** Remove every vehicle (leaving the area). */
  destroy(): void {
    for (const v of this.vehicles) {
      v.sprite.destroy();
      v.shadow.destroy();
    }
    this.vehicles = [];
  }

  private baCars: string[] | undefined;
  private baBuses: string[] | undefined;

  /** Is (x, y) (feet, world px) inside a vehicle's body on the road? The walker can't walk through one. */
  blocks(x: number, y: number, r = 3): boolean {
    return this.vehicles.some((v) => {
      const s = v.sprite;
      const hw = s.width / 2;
      return x > s.x - hw - r && x < s.x + hw + r && y > s.y - 9 - r && y < s.y + 1 + r;
    });
  }

  private spawn(lane: TrafficLane): void {
    const custom = lane.vehicles?.length ? lane.vehicles[Math.floor(Math.random() * lane.vehicles.length)]! : null;
    const width = custom ? this.scene.textures.getFrame(custom, custom.startsWith('street-') ? undefined : 0)?.width ?? 26 : 0;
    const bus = custom ? width > 34 : Math.random() < 0.35;
    const small = custom !== null && width < 20;
    // Porteño lanes: one colectivo in three wears fileteado (colectivo-2).
    // Porteño traffic is mostly private cars (PixelLab pool ba-car-N, art/png) among the taxis.
    this.baCars ??= this.scene.textures.getTextureKeys().filter((k) => k.startsWith('ba-car-'));
    const car = this.baCars.length && Math.random() < 0.55 ? this.baCars[Math.floor(Math.random() * this.baCars.length)]! : TEX.taxi;
    // Each colectivo line has its own livery (PixelLab pool ba-bus-N); one in three keeps the fileteado one.
    this.baBuses ??= this.scene.textures.getTextureKeys().filter((k) => k.startsWith('ba-bus-'));
    const colectivo =
      this.baBuses.length && Math.random() < 0.67 ? this.baBuses[Math.floor(Math.random() * this.baBuses.length)]! : TEX.colectivo(Math.floor(Math.random() * 3));
    const key = custom ?? (bus ? colectivo : car);
    const x = lane.dir > 0 ? lane.x0 * TILE - 30 : lane.x1 * TILE + 30;
    const y = Math.round(lane.y * TILE) + (bus ? 3 : 2);
    if (lane.jam && this.vehicles.some((v) => v.lane === lane && Math.abs(v.sprite.x - x) < 44)) return;
    const reversed = key === 'street-redBus' || key === 'street-azul' || key === 'street-estate';
    const sprite = this.scene.add.sprite(x, y, key, key.startsWith('street-') ? undefined : 0)
      .setOrigin(0.5, 1).setDepth(y).setFlipX((lane.dir < 0) !== reversed);
    const cruise = lane.jam ? 12 + Math.random() * 8 : small ? 30 + Math.random() * 12 : bus ? 34 : 46 + Math.random() * 10;
    // By the drawn size (HD cars are ~30 px, bigger than the 16px ones).
    const sw = sprite.width;
    const shadowKey = sw > 50 ? TEX.shadow(66, 6) : sw > 30 || bus ? TEX.shadow(40, 6) : small ? TEX.shadow(12, 4) : TEX.shadow(26, 5);
    const shadow = this.scene.add
      .image(x, y - 1, shadowKey)
      .setAlpha(0.28)
      .setDepth(DEPTH.shadow);
    this.vehicles.push({ sprite, shadow, lane, speed: cruise, cruise, wheel: 0 });
  }
}
