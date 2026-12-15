import Phaser from 'phaser';
import { buildTextures } from '../art/textures';

/**
 * Generates every texture from pixel matrices. To swap in hand-drawn art,
 * load a PNG spritesheet here with the same key (see TEX in art/textures.ts)
 * and the generated version is skipped automatically.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    // Example: this.load.spritesheet('walker', 'sprites/walker.png', { frameWidth: 12, frameHeight: 18 });
  }

  create(): void {
    buildTextures(this);
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('gallery')) {
      void import('../debug/GalleryScene').then(({ GalleryScene }) => {
        this.scene.add('gallery', GalleryScene, true);
        this.scene.stop();
      });
      return;
    }
    this.scene.start('world');
    this.scene.launch('hud');
  }
}
