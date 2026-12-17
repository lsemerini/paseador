import Phaser from 'phaser';
import { preloadPngArt } from '../art/pngArt';
import { buildTextures } from '../art/textures';
import { loadFonts } from '../ui/text';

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
    // Count the game module, each queued file, the texture build and the first frame.
    this.load.on(Phaser.Loader.Events.PROGRESS, (fraction: number) => {
      const count = this.load.totalToLoad;
      this.game.events.emit('boot-progress', (1 + Math.round(count * fraction)) / (count + 3));
    });
    // Example: this.load.spritesheet('walker', 'sprites/walker.png', { frameWidth: 12, frameHeight: 18 });
    preloadPngArt(this);
  }

  create(): void {
    buildTextures(this);
    const total = this.load.totalToLoad + 3;
    this.game.events.emit('boot-progress', (total - 1) / total);
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('gallery')) {
      void import('../debug/GalleryScene').then(({ GalleryScene }) => {
        this.scene.add('gallery', GalleryScene, true);
        this.scene.stop();
      });
      return;
    }
    // The HUD measures its text to lay itself out: fonts first.
    void loadFonts().then(() => {
      this.scene.start('world');
      this.scene.launch('hud');
    });
  }
}
