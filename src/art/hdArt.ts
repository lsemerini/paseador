import type Phaser from 'phaser';

/**
 * HD art (the 32px style, art bible and pipeline: tools/pixellab/README.md). The world keeps its 16px units; HD textures
 * hold twice the pixels and their frames report half the size, so a sprite draws at the same world size with
 * double the detail. The renderer takes vertex sizes from frame.cutWidth/realWidth and the pixels from the UVs,
 * which are computed before halving and left alone.
 *
 * The default since 2026-12-16; `?nohd` shows the old 16px art.
 * The camera zoom may be odd (view.ts): HD pixels then alternate 1 and 2 device pixels wide, invisible from 3 up.
 */
/** On by default; ?nohd shows the old 16px art. */
export const HD = typeof location !== 'undefined' && !new URLSearchParams(location.search).has('nohd');

const META = import.meta.glob('./hd/meta.json', { eager: true, import: 'default' }) as Record<string, Record<string, { collar: [number, number] }>>;

/**
 * Where an HD dog's leash clips on (tools/pixellab/hdchar.py writes art/hd/meta.json): world px from the
 * top-left of the right-facing frame; null when the breed has no HD sheet loaded (keep the 16px art's point).
 */
export function hdDogCollar(breed: string): { x: number; y: number } | null {
  if (!HD_KEYS.has(`dog-${breed}-0`)) return null;
  const m = Object.values(META)[0]?.[`dog-${breed}`];
  return m ? { x: m.collar[0], y: m.collar[1] } : null;
}

const FILES = import.meta.glob(['./hd/*.png', '!./hd/landmark-*.png'], { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const HD_KEYS = new Set<string>();

/** Is this texture a 2x one (its source pixels are half a world pixel)? */
export const isHd = (key: string): boolean => HD_KEYS.has(key);

/** Halve every frame of a 2x texture (sizes only: the UVs keep sampling the full-resolution pixels). */
export function halveFrames(tex: Phaser.Textures.Texture): void {
  for (const name of tex.getFrameNames(true)) {
    const f = tex.get(name) as Phaser.Textures.Frame & {
      halved?: boolean;
      data: { sourceSize: { w: number; h: number }; spriteSourceSize: { x: number; y: number; w: number; h: number } };
    };
    if (f.halved) continue;
    f.halved = true;
    f.cutWidth /= 2;
    f.cutHeight /= 2;
    f.width /= 2;
    f.height /= 2;
    f.data.sourceSize.w /= 2; // realWidth / realHeight
    f.data.sourceSize.h /= 2;
    f.data.spriteSourceSize.x /= 2;
    f.data.spriteSourceSize.y /= 2;
    f.data.spriteSourceSize.w /= 2;
    f.data.spriteSourceSize.h /= 2;
    f.halfWidth = f.width / 2;
    f.halfHeight = f.height / 2;
    f.centerX = Math.floor(f.width / 2);
    f.centerY = Math.floor(f.height / 2);
    f.x /= 2;
    f.y /= 2;
  }
}

/**
 * Baked landmarks are loaded separately in pngArt.ts.
 * Load art/hd/<key>.png and art/hd/<key>@<W>x<H>.png (W, H: the 2x frame size). They load before the generated
 * textures, which then skip their keys, exactly like art/png (pngArt.ts); an HD file wins over a png one.
 */
export function preloadHdArt(scene: Phaser.Scene): void {
  for (const [path, url] of Object.entries(FILES)) {
    // The regional objects are authored once, in half-world-pixel units, in both modes.
    if (!HD && !path.startsWith('./hd/street-') && !path.startsWith('./hd/view-')) continue;
    const m = /\/([^/@]+)(?:@(\d+)x(\d+))?\.png$/.exec(path);
    if (!m) continue;
    const [, key, fw, fh] = m;
    HD_KEYS.add(key!);
    const k = `${key}`;
    if (fw && fh) scene.load.spritesheet(k, url, { frameWidth: +fw, frameHeight: +fh });
    else scene.load.image(k, url);
  }
  scene.load.on('filecomplete', (key: string) => {
    if (HD_KEYS.has(key)) halveFrames(scene.textures.get(key));
  });
}
