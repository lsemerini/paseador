import Phaser from 'phaser';
import { smoothText } from '../ui/text';
import { TEX } from '../art/textures';
import { DEPTH } from './layers';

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

  /** Coins burst out of a delivery and fly up toward the HUD money counter. */
  coins(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const s = this.scene.add.image(Math.round(x), Math.round(y - 6), TEX.coin).setDepth(DEPTH.popup);
      const dx = (Math.random() - 0.5) * 20;
      this.scene.tweens.add({
        targets: s,
        x: s.x + dx,
        y: s.y - 10 - Math.random() * 6,
        duration: 260,
        delay: i * 40,
        ease: 'Quad.easeOut',
        onComplete: () => {
          // Then off toward the top-left corner of the view (where the money lives).
          const cam = this.scene.cameras.main;
          this.scene.tweens.add({
            targets: s,
            x: cam.worldView.left + 10,
            y: cam.worldView.top + 10,
            alpha: 0.6,
            duration: 420,
            ease: 'Quad.easeIn',
            onComplete: () => s.destroy(),
          });
        },
      });
    }
  }

  /** Rising number or word: "+$10". */
  floatText(x: number, y: number, text: string, color: number, delay = 0): void {
    const label = smoothText(this.scene, Math.round(x), Math.round(y), text, color)
      .setOrigin(0.5, 1)
      .setShadow(1, 1, '#1c1726')
      .setDepth(DEPTH.popup)
      .setAlpha(0);
    this.scene.tweens.add({ targets: label, alpha: 1, delay, duration: 80 });
    this.scene.tweens.add({ targets: label, y: label.y - 14, delay, duration: 900, ease: 'Quad.easeOut' });
    this.scene.tweens.add({ targets: label, alpha: 0, delay: delay + 800, duration: 300, onComplete: () => label.destroy() });
  }

  /** A ring of hearts and sparkles for a delivery. */
  celebrate(x: number, y: number): void {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.55;
      const s = this.scene.add.image(Math.round(x), Math.round(y - 8), TEX.heart).setDepth(DEPTH.popup).setScale(0.6);
      this.scene.tweens.add({
        targets: s,
        x: x + Math.cos(a) * 14,
        y: y - 8 + Math.sin(a) * 12,
        scale: 1,
        duration: 380,
        ease: 'Quad.easeOut',
      });
      this.scene.tweens.add({ targets: s, alpha: 0, delay: 380, duration: 260, onComplete: () => s.destroy() });
    }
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
