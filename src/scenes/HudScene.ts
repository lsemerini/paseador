import Phaser from 'phaser';
import { hexToInt, PALETTE, type PaletteName } from '../art/palette';
import { TEX } from '../art/textures';
import { t } from '../i18n/strings';
import type { WorldScene } from './WorldScene';

const C = (n: PaletteName) => hexToInt(PALETTE[n]);

interface Button {
  bg: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.BitmapText;
  value: number;
}

/** Compact pixel HUD drawn at native resolution on top of the world. */
export class HudScene extends Phaser.Scene {
  private dogCount!: Phaser.GameObjects.BitmapText;
  private hint!: Phaser.GameObjects.BitmapText;
  private hintBg!: Phaser.GameObjects.Rectangle;
  private paw!: Phaser.GameObjects.Image;
  private packButtons: Button[] = [];
  private packLabel!: Phaser.GameObjects.BitmapText;
  private packPanel!: Phaser.GameObjects.Rectangle;
  private hintGone = false;

  constructor() {
    super('hud');
  }

  create(): void {
    // Top-left: active dogs.
    this.add.rectangle(4, 4, 44, 16, C('ink')).setOrigin(0);
    this.add.rectangle(5, 5, 42, 14, C('night')).setOrigin(0);
    this.add.image(8, 17, TEX.dog('firulais', 0), 0).setOrigin(0, 1);
    this.dogCount = this.add.bitmapText(26, 8, TEX.font, '0').setTint(C('bone'));

    // Bottom-left: prototype pack-size selector.
    this.packPanel = this.add.rectangle(0, 0, 92, 32, C('night')).setOrigin(0).setStrokeStyle(1, C('ink'));
    this.packLabel = this.add.bitmapText(6, 0, TEX.font, `${t('hud.pack')} (${t('hud.prototype').toLowerCase()})`).setTint(C('bone'));
    [1, 5, 10, 20].forEach((value) => {
      const bg = this.add.rectangle(0, 0, 18, 12, C('slate')).setOrigin(0).setStrokeStyle(1, C('ink'));
      const label = this.add.bitmapText(0, 0, TEX.font, String(value)).setTint(C('bone'));
      bg.setInteractive({ useHandCursor: false });
      bg.on('pointerdown', () => {
        this.registry.set('uiCapture', true);
        (this.scene.get('world') as WorldScene).setPackSize(value);
      });
      this.packButtons.push({ bg, label, value });
    });
    this.input.on('pointerup', () => this.registry.set('uiCapture', false));
    this.input.on('pointerupoutside', () => this.registry.set('uiCapture', false));

    // First-seconds hint.
    this.hintBg = this.add.rectangle(0, 0, 10, 14, C('ink'), 0.8).setOrigin(0.5, 0);
    this.hint = this.add.bitmapText(0, 0, TEX.font, t('hint.walk')).setTint(C('paper')).setOrigin(0.5, 0);

    this.paw = this.add.image(0, 0, TEX.paw).setDepth(100);
    this.layout();
    this.scale.on('resize', () => this.layout());
  }

  private layout(): void {
    const { width, height } = this.scale;
    const by = height - 18;
    this.packPanel.setPosition(4, by - 14);
    this.packLabel.setPosition(8, by - 11);
    this.packButtons.forEach((b, i) => {
      b.bg.setPosition(8 + i * 21, by);
      b.label.setPosition(8 + i * 21 + Math.floor((18 - b.label.width) / 2), by + 2);
    });
    const hy = Math.round(height * 0.72);
    this.hint.setPosition(Math.round(width / 2), hy);
    this.hintBg.setSize(this.hint.width + 12, 14);
    this.hintBg.setPosition(Math.round(width / 2), hy - 3);
  }

  override update(): void {
    const count = (this.registry.get('dogCount') as number | undefined) ?? 0;
    this.dogCount.setText(`× ${count}`);
    for (const b of this.packButtons) {
      const active = b.value === count;
      b.bg.setFillStyle(active ? C('orange') : C('slate'));
      b.label.setTint(active ? C('ink') : C('bone'));
    }
    const walked = (this.registry.get('walked') as number | undefined) ?? 0;
    if (!this.hintGone && walked > 80) {
      this.hintGone = true;
      this.tweens.add({ targets: [this.hint, this.hintBg], alpha: 0, duration: 600 });
    }
    const p = this.input.activePointer;
    this.paw.setPosition(Math.round(p.x), Math.round(p.y));
    this.paw.setScale(p.isDown ? 0.85 : 1);
  }
}
