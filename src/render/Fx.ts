import Phaser from 'phaser';
import { TEX } from '../art/textures';

/** Tiny tween-driven effects: dust, hearts, puffs, petals. */
export class Fx {
  constructor(private readonly scene: Phaser.Scene) {}

  dust(x: number, y: number, dir = 0): void {
    const s = this.scene.add.image(Math.round(x), Math.round(y), TEX.dust).setDepth(y - 1).setAlpha(0.7);
    this.scene.tweens.add({
      targets: s,
      x: s.x - dir * 4 + (Math.random() - 0.5) * 3,
      y: s.y - 3,
      alpha: 0,
      duration: 380,
      onComplete: () => s.destroy(),
    });
  }

  puff(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const s = this.scene.add.image(x, y - 3, TEX.dust).setDepth(y + 1);
      this.scene.tweens.add({
        targets: s,
        x: x + Math.cos(a) * 8,
        y: y - 3 + Math.sin(a) * 5,
        alpha: 0,
        duration: 420,
        ease: 'Quad.easeOut',
        onComplete: () => s.destroy(),
      });
    }
  }

  heart(x: number, y: number): void {
    const s = this.scene.add.image(Math.round(x), Math.round(y), TEX.heart).setDepth(10000);
    this.scene.tweens.add({
      targets: s,
      y: s.y - 12,
      duration: 700,
      ease: 'Quad.easeOut',
      onComplete: () => s.destroy(),
    });
    this.scene.tweens.add({ targets: s, alpha: 0, delay: 450, duration: 250 });
  }

  petal(x: number, y: number): void {
    const s = this.scene.add.image(Math.round(x), Math.round(y), TEX.petal).setDepth(9000);
    const drift = (Math.random() - 0.3) * 18;
    this.scene.tweens.add({
      targets: s,
      x: s.x + drift,
      y: s.y + 18 + Math.random() * 10,
      duration: 2200,
      ease: 'Sine.easeInOut',
      onComplete: () => s.destroy(),
    });
    this.scene.tweens.add({ targets: s, alpha: 0, delay: 1700, duration: 500 });
  }
}
