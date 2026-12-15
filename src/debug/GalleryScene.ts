import Phaser from 'phaser';
import { BREED_IDS, DOG_FRAMES } from '../art/sprites/dogs';
import { TEX } from '../art/textures';

/** Dev-only: every generated sprite frame, magnified. Open with ?gallery */
export class GalleryScene extends Phaser.Scene {
  constructor() {
    super('gallery');
  }

  create(): void {
    const s = 2;
    let y = 4;
    const row = (key: string, frames: number, label: string) => {
      this.add.bitmapText(4, y, TEX.font, label).setTint(0xf2c94c);
      y += 10;
      let x = 4;
      let h = 0;
      for (let f = 0; f < frames; f++) {
        const img = this.add.image(x, y, key, f).setOrigin(0).setScale(s);
        x += img.width * s + 4;
        h = Math.max(h, img.height * s);
      }
      y += h + 4;
    };
    for (const b of BREED_IDS) row(TEX.dog(b, 1), DOG_FRAMES.length, b);
    row(TEX.walker, 9, 'walker');
    row(TEX.neighbor, 2, 'neighbor');
    let x = 4;
    for (const k of [TEX.tree, TEX.jacaranda, TEX.bench, TEX.taxi, TEX.lamp, TEX.flag, TEX.heart, TEX.paw, TEX.pigeon]) {
      const img = this.add.image(x, y, k, 0).setOrigin(0).setScale(2);
      x += img.width * 2 + 6;
    }
    this.add.bitmapText(220, 4, TEX.font, 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ\nabcdefghijklmnñopqrstuvwxyz\náéíóú ¿¡?! 0123456789 $%:+-').setTint(0xe9e1d3);
  }
}
