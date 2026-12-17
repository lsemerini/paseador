import Phaser from 'phaser';
import { registerWang } from '../render/wangGround';
import { HD, isHd, preloadHdArt } from './hdArt';
import { landmarkImages, registerHdFacades } from '../render/hdFacades';
import { smoothTexture } from './hdSmooth';

/**
 * Hand-picked PNG art (generated with PixelLab, quantized to the palette and
 * touched up; see tools/pixellab/) that replaces matrix sprites.
 *
 * Every file in ./png/ is named after the texture key it replaces:
 *   png/<key>.png          a single image
 *   png/<key>@<W>x<H>.png  a spritesheet with W x H frames
 * Loading a PNG under a key makes buildTextures skip the generated version.
 * `?nopl` keeps the matrix art, for A/B comparisons.
 */
const FILES = import.meta.glob('./png/*.png', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;

// These images are drawn only into map canvases. Use Phaser's loader for progress
// and errors, but skip creating a second, full-size GPU texture for each panorama.
const LANDMARKS = import.meta.glob('./hd/landmark-*.png', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;

class LandmarkFile extends Phaser.Loader.FileTypes.ImageFile {
  override addToCache(): void {
    landmarkImages.set(this.key.slice('landmark-'.length), this.data);
  }
}

export function preloadPngArt(scene: Phaser.Scene): void {
  landmarkImages.clear();
  if (HD) {
    for (const [path, url] of Object.entries(LANDMARKS)) {
      const key = path.slice('./hd/'.length, -4);
      scene.load.addFile(new LandmarkFile(scene.load, key, url));
    }
  }
  preloadHdArt(scene);
  if (new URLSearchParams(location.search).has('nopl')) return;
  // HD: the 16px PNG sprites left are Scale2x'd onto the HD grid (art/hdSmooth.ts); ground sets, the world map and
  // uprights (render/Props.ts smooths those) keep their pixels.
  const smooth: string[] = [];
  scene.load.once('complete', () => {
    registerWang(scene.textures);
    registerHdFacades(scene.textures);
    for (const k of smooth) smoothTexture(scene.textures, k);
  });
  for (const [path, url] of Object.entries(FILES)) {
    const m = /\/([^/@]+)(?:@(\d+)x(\d+))?\.png$/.exec(path);
    if (!m) continue;
    const [, key, fw, fh] = m;
    // The HD set has its own (art/hdArt.ts), pools included: no 16px tree or car among the 32px ones.
    if (isHd(key!) || (HD && /^ba-(tree|car|bus)-/.test(key!))) continue;
    if (HD && !/^(wang|worldmap-|upright-)/.test(key!)) smooth.push(key!);
    if (fw && fh) scene.load.spritesheet(key!, url, { frameWidth: +fw, frameHeight: +fh });
    else scene.load.image(key!, url);
  }
}
