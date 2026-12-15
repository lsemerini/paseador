import Phaser from 'phaser';
import { DOG_ART, dogFrameIndex, type DogFrame } from '../art/sprites/dogs';
import { TEX } from '../art/textures';
import { TUNING } from '../config/tuning';
import type { DogState } from '../sim/dogs';
import type { WalkerState } from '../sim/walker';

/** Visual for one dog: picks animation frames from simulation state. */
export class DogView {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  private blinkUntil = 0;
  private nextBlink: number;
  private readonly fw: number;
  private readonly fh: number;

  constructor(scene: Phaser.Scene, readonly dog: DogState) {
    this.sprite = scene.add.sprite(0, 0, TEX.dog(dog.breed, dog.collar), 0).setOrigin(0.5, 1);
    this.shadow = scene.add.image(0, 0, TEX.shadowSmall).setAlpha(0.22).setOrigin(0.5, 0.5);
    this.fw = this.sprite.frame.width;
    this.fh = this.sprite.frame.height;
    this.nextBlink = 1 + Math.random() * 3;
  }

  update(walker: WalkerState, time: number): void {
    const d = this.dog;
    let frame: DogFrame;
    let lift = 0;
    switch (d.anim) {
      case 'jump': {
        frame = 'jump';
        const t = 1 - d.hopT / TUNING.dog.hopTime;
        lift = Math.round(Math.sin(t * Math.PI) * TUNING.dog.hopHeight);
        break;
      }
      case 'walk': {
        const step = Math.floor(d.odometer / 4) % 2;
        frame = step === 0 ? 'walkA' : 'walkB';
        lift = step;
        break;
      }
      case 'sniff':
        frame = Math.floor(time * 5) % 2 === 0 ? 'sniffA' : 'sniffB';
        break;
      default: {
        const near = Math.hypot(walker.pos.x - d.pos.x, walker.pos.y - d.pos.y) < 34;
        const wagRate = near && walker.stillTime > 0.3 ? 9 : 2.5;
        frame = Math.floor(time * wagRate + d.id) % 2 === 0 ? 'standA' : 'standB';
        if (time > this.nextBlink) {
          this.blinkUntil = time + 0.12;
          this.nextBlink = time + 2 + Math.random() * 4;
        }
        if (time < this.blinkUntil) frame = 'blink';
      }
    }
    const x = Math.round(d.pos.x);
    const y = Math.round(d.pos.y);
    this.sprite.setFrame(dogFrameIndex(frame));
    this.sprite.setFlipX(d.faceLeft);
    this.sprite.setPosition(x, y - lift + 1);
    this.sprite.setDepth(d.pos.y);
    this.shadow.setPosition(x, y);
    this.shadow.setDepth(d.pos.y - 0.5);
  }

  /** Where the leash clips on, in world space. */
  collar(): { x: number; y: number } {
    const art = DOG_ART[this.dog.breed];
    const cx = art.collar.x + 1;
    const left = this.sprite.x - this.fw / 2;
    const top = this.sprite.y - this.fh;
    const x = this.sprite.flipX ? left + this.fw - 1 - cx : left + cx;
    return { x: Math.round(x) + 0.5, y: Math.round(top + art.collar.y + 1) + 0.5 };
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
  }
}
