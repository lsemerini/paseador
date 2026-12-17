import Phaser from 'phaser';
import { WALKER_FRAME, WALKER_HAND } from '../art/sprites/walker';
import { TEX } from '../art/textures';
import type { Vec } from '../sim/vec';
import type { WalkerState } from '../sim/walker';
import { DEPTH } from './layers';

export class WalkerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, texture: string = TEX.walker) {
    this.sprite = scene.add.sprite(0, 0, texture, 0).setOrigin(0.5, 1);
    this.shadow = scene.add.image(0, 0, TEX.shadow(12, 4)).setAlpha(0.34).setDepth(DEPTH.shadow);
  }

  /** `tug` is the pack's leash pull: a strong pull makes the walker stagger. */
  update(w: WalkerState, tug: Vec = { x: 0, y: 0 }, time = 0): void {
    const moving = w.stillTime === 0 && Math.hypot(w.vel.x, w.vel.y) > 4;
    const base = WALKER_FRAME[w.facing];
    const step = Math.floor(w.odometer / 6) % 2;
    const frame = moving ? base + 1 + step : base;
    const x = Math.round(w.pos.x);
    const y = Math.round(w.pos.y);
    this.sprite.setFrame(frame);
    this.sprite.setFlipX(w.facing === 'side' && w.faceLeft);
    const strain = Math.hypot(tug.x, tug.y);
    const shake = strain > 22 && Math.floor(time * 16) % 2 === 0 ? Math.sign(tug.x || 1) : 0;
    this.sprite.setPosition(x + shake, y + 1 - (moving && step === 1 ? 1 : 0));
    this.sprite.setDepth(w.pos.y);
    this.shadow.setPosition(x, y);
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
  }

  hand(w: WalkerState): { x: number; y: number } {
    const h = WALKER_HAND[w.facing];
    const flip = w.facing === 'side' && w.faceLeft ? -1 : 1;
    return { x: Math.round(w.pos.x) + h.x * flip + 0.5, y: this.sprite.y + h.y + 0.5 };
  }
}
