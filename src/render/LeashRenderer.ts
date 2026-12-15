import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../art/palette';
import { COLLAR_COLORS } from '../art/sprites/dogs';
import type { DogView } from './DogView';

/**
 * Leashes as 1-pixel lines. A slack leash sags (quadratic curve); a taut one
 * is straight. Pixels are rasterised by hand so they stay crisp at any zoom.
 */
export class LeashRenderer {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly colors = COLLAR_COLORS.map((c) => hexToInt(PALETTE[c]));

  constructor(scene: Phaser.Scene) {
    this.g = scene.add.graphics();
  }

  draw(hand: { x: number; y: number }, dogs: readonly DogView[], depth: number): void {
    const g = this.g;
    g.clear();
    g.setDepth(depth);
    for (const view of dogs) {
      const c = view.collar();
      const dx = c.x - hand.x;
      const dy = c.y - hand.y;
      const d = Math.hypot(dx, dy);
      const slack = Math.max(0, 1 - d / view.dog.leash);
      const sag = slack * 7;
      const mx = (hand.x + c.x) / 2;
      const my = (hand.y + c.y) / 2 + sag;
      g.fillStyle(this.colors[view.dog.collar % this.colors.length]!, 1);
      const n = Math.max(2, Math.ceil(d * 1.2));
      let lx = NaN;
      let ly = NaN;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const u = 1 - t;
        const x = Math.floor(u * u * hand.x + 2 * u * t * mx + t * t * c.x);
        const y = Math.floor(u * u * hand.y + 2 * u * t * my + t * t * c.y);
        if (x === lx && y === ly) continue;
        g.fillRect(x, y, 1, 1);
        lx = x;
        ly = y;
      }
    }
  }

  destroy(): void {
    this.g.destroy();
  }
}
