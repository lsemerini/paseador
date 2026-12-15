import Phaser from 'phaser';
import { TEX } from '../art/textures';
import type { Vec } from '../sim/vec';
import { TILE, type TrafficLane } from '../world/types';

interface Vehicle {
  sprite: Phaser.GameObjects.Sprite;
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
    private readonly worldWidth: number,
  ) {
    this.spawnT = lanes.map((_, i) => 1 + i * 2.5);
  }

  update(dt: number, blockers: readonly Vec[]): void {
    this.lanes.forEach((lane, i) => {
      this.spawnT[i]! -= dt;
      if (this.spawnT[i]! <= 0) {
        this.spawnT[i] = 6 + Math.random() * 9;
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
      v.wheel += v.speed * dt;
      s.setFrame(Math.floor(v.wheel / 3) % 2);
    }
    this.vehicles = this.vehicles.filter((v) => {
      const out = v.lane.dir > 0 ? v.sprite.x > this.worldWidth + 40 : v.sprite.x < -40;
      if (out) v.sprite.destroy();
      return !out;
    });
  }

  private spawn(lane: TrafficLane): void {
    const bus = Math.random() < 0.35;
    const key = bus ? TEX.colectivo(Math.random() < 0.5 ? 0 : 1) : TEX.taxi;
    const x = lane.dir > 0 ? -30 : this.worldWidth + 30;
    const y = Math.round(lane.y * TILE) + (bus ? 3 : 2);
    const sprite = this.scene.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y).setFlipX(lane.dir < 0);
    const cruise = bus ? 34 : 46 + Math.random() * 10;
    this.vehicles.push({ sprite, lane, speed: cruise, cruise, wheel: 0 });
  }
}
