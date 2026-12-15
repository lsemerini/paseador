import Phaser from 'phaser';
import { WALKER_FRAME, WALKER_HAND } from '../art/sprites/walker';
import { TEX } from '../art/textures';
import type { WalkerState } from '../sim/walker';

export class WalkerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(0, 0, TEX.walker, 0).setOrigin(0.5, 1);
    this.shadow = scene.add.image(0, 0, TEX.shadowLarge).setAlpha(0.22);
  }

  update(w: WalkerState): void {
    const moving = w.stillTime === 0 && Math.hypot(w.vel.x, w.vel.y) > 4;
    const base = WALKER_FRAME[w.facing];
    const step = Math.floor(w.odometer / 6) % 2;
    const frame = moving ? base + 1 + step : base;
    const x = Math.round(w.pos.x);
    const y = Math.round(w.pos.y);
    this.sprite.setFrame(frame);
    this.sprite.setFlipX(w.facing === 'side' && w.faceLeft);
    this.sprite.setPosition(x, y + 1 - (moving && step === 1 ? 1 : 0));
    this.sprite.setDepth(w.pos.y);
    this.shadow.setPosition(x, y);
    this.shadow.setDepth(w.pos.y - 0.5);
  }

  hand(w: WalkerState): { x: number; y: number } {
    const h = WALKER_HAND[w.facing];
    const flip = w.facing === 'side' && w.faceLeft ? -1 : 1;
    return { x: Math.round(w.pos.x) + h.x * flip + 0.5, y: this.sprite.y + h.y + 0.5 };
  }
}
