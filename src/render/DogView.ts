import Phaser from 'phaser';
import { hdDogCollar } from '../art/hdArt';
import { DOG_ART, dogFrameIndex, type BreedId, type DogFrame } from '../art/sprites/dogs';
import { TEX } from '../art/textures';
import { TUNING } from '../config/tuning';
import type { DogState, EmoteKind } from '../sim/dogs';
import { DEPTH } from './layers';
import { hexToInt, PALETTE } from '../art/palette';

const BAR_W = 8;
import type { WalkerState } from '../sim/walker';

/** Visual for one dog: picks animation frames from simulation state. */
export class DogView {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  private emoteSprite: Phaser.GameObjects.Image | null = null;
  /** Walk progress: a tiny bar over client dogs, a tick when they are done. */
  private barBg: Phaser.GameObjects.Rectangle;
  private barFill: Phaser.GameObjects.Rectangle;
  private check: Phaser.GameObjects.Image;
  private wasDone = false;
  private emoteUntil = 0;
  private blinkUntil = 0;
  private nextBlink: number;
  private readonly fw: number;
  private readonly fh: number;

  /**
   * `look`: draw it as another breed and collar than it is (a Firulaisear'd
   * country: every dog there looks like the same Firulais, a red-collared mutt).
   */
  constructor(scene: Phaser.Scene, readonly dog: DogState, private readonly look: { breed: BreedId; collar: number } = dog) {
    this.sprite = scene.add.sprite(0, 0, TEX.dog(look.breed, look.collar), 0).setOrigin(0.5, 1);
    this.fw = this.sprite.frame.width;
    // Toy breeds cast a small shadow, the big Nordelta dogs a wider one.
    const [sw, sh] = this.fw <= 14 ? [8, 3] : this.fw <= 17 ? [9, 3] : [12, 4];
    this.shadow = scene.add.image(0, 0, TEX.shadow(sw, sh)).setAlpha(0.32).setDepth(DEPTH.shadow);
    this.fh = this.sprite.frame.height;
    this.nextBlink = 1 + Math.random() * 3;
    this.barBg = scene.add.rectangle(0, 0, BAR_W + 2, 3, hexToInt(PALETTE.ink)).setOrigin(0, 0).setDepth(DEPTH.marker);
    this.barFill = scene.add.rectangle(0, 0, 1, 1, hexToInt(PALETTE.yellow)).setOrigin(0, 0).setDepth(DEPTH.marker);
    this.check = scene.add.image(0, 0, TEX.check).setOrigin(0.5, 1).setDepth(DEPTH.marker).setVisible(false);
    const isClient = dog.clientId !== null;
    this.barBg.setVisible(isClient);
    this.barFill.setVisible(isClient);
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
    this.shadow.setScale(lift > 1 ? 0.75 : 1);

    // Progress over the head; the tick replaces it once the walk is done.
    const head = Math.round(this.sprite.y - this.fh);
    let above = 2;
    if (d.clientId !== null) {
      if (d.done) {
        if (!this.wasDone) {
          this.wasDone = true;
          this.barBg.setVisible(false);
          this.barFill.setVisible(false);
          this.check.setVisible(true).setScale(0.3);
          this.check.scene.tweens.add({ targets: this.check, scale: 1, duration: 220, ease: 'Back.easeOut' });
        }
        this.check.setPosition(x, head - 1 + Math.round(Math.sin(time * 4 + d.id)));
        above = 8;
      } else {
        const p = Math.min(1, d.walked / d.required);
        const bx = x - Math.floor(BAR_W / 2) - 1;
        this.barBg.setPosition(bx, head - 4);
        this.barFill.setPosition(bx + 1, head - 3).setSize(Math.max(1, Math.round(p * BAR_W)), 1);
        above = 5;
      }
    }

    if (this.emoteSprite) {
      if (time > this.emoteUntil) {
        this.emoteSprite.destroy();
        this.emoteSprite = null;
      } else {
        this.emoteSprite.setPosition(x + (d.faceLeft ? -3 : 3), head - above);
      }
    }
  }

  emote(scene: Phaser.Scene, kind: EmoteKind, time: number): void {
    this.emoteSprite?.destroy();
    this.emoteSprite = scene.add.image(0, 0, TEX.emote(kind)).setOrigin(0.5, 1).setDepth(DEPTH.emote);
    this.emoteSprite.setScale(0.4);
    scene.tweens.add({ targets: this.emoteSprite, scale: 1, duration: 140, ease: 'Back.easeOut' });
    this.emoteUntil = time + 1.1;
  }

  /** Where the leash clips on, in world space. */
  collar(): { x: number; y: number } {
    const art = DOG_ART[this.look.breed];
    const hd = hdDogCollar(this.look.breed);
    const cx = hd ? hd.x : art.collar.x + 1;
    const cy = hd ? hd.y : art.collar.y + 1;
    const left = this.sprite.x - this.fw / 2;
    const top = this.sprite.y - this.fh;
    const x = this.sprite.flipX ? left + this.fw - 1 - cx : left + cx;
    return { x: Math.round(x) + 0.5, y: Math.round(top + cy) + 0.5 };
  }

  /** Hide the walk indicators (the dog is going home). */
  hideIndicators(): void {
    this.barBg.setVisible(false);
    this.barFill.setVisible(false);
    this.check.setVisible(false);
    this.emoteSprite?.setVisible(false);
  }

  destroy(): void {
    this.emoteSprite?.destroy();
    this.barBg.destroy();
    this.barFill.destroy();
    this.check.destroy();
    this.sprite.destroy();
    this.shadow.destroy();
  }
}
