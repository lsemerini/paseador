import type Phaser from 'phaser';
import { HD } from './art/hdArt';

/**
 * The canvas renders at the screen's real resolution (device pixels), so text
 * can be smooth and sharp. Pixel art stays exact through the cameras: every
 * scene's camera zooms by the same INTEGER, so one world (or HUD) pixel is an
 * exact block of device pixels.
 *
 * Game code keeps working in those big "pixel art" units: the HUD's logical
 * size is viewSize(scene), not scene.scale (which is in device pixels).
 */

let zoom = 3;
/** The HUD's own zoom: smaller than the world's, so the panels take less of the screen. */
let hudZoom = 2;

/** Device pixels per pixel-art pixel (the world). */
export const pixelZoom = (): number => zoom;
/** Device pixels per HUD art pixel. */
export const hudPixelZoom = (): number => hudZoom;
/** The zoom a scene's camera uses: the HUD has its own. */
export const sceneZoom = (scene: Phaser.Scene): number => (scene.sys.settings.key === 'hud' ? hudZoom : zoom);

export interface Viewport {
  /** Canvas size in device pixels. */
  width: number;
  height: number;
  /** CSS pixels per device pixel (the canvas is shown at this scale). */
  cssScale: number;
  zoom: number;
}

/**
 * One world art pixel ≈ innerHeight / 330 device pixels (about 20 tiles tall), the HUD ~0.7 of that,
 * both whole numbers. In HD (art/hdArt.ts) an odd zoom draws half-pixels 1 and 2 device pixels wide by turns:
 * at 3+ that is invisible, and it keeps 1080p screens from jumping to a too-close 4.
 */
export function computeViewport(): Viewport {
  const dpr = window.devicePixelRatio || 1;
  const base = (window.innerHeight * dpr) / 330;
  zoom = Math.max(2, Math.round(base));
  hudZoom = Math.max(2, Math.round(base * 0.7));
  return { width: Math.round(window.innerWidth * dpr), height: Math.round(window.innerHeight * dpr), cssScale: 1 / dpr, zoom };
}

/** The scene's size in art pixels. */
export function viewSize(scene: Phaser.Scene): { width: number; height: number } {
  const z = sceneZoom(scene);
  return { width: Math.ceil(scene.scale.width / z), height: Math.ceil(scene.scale.height / z) };
}

/** A screen-fixed camera (HUD): art pixel (0, 0) at the top-left corner. */
export function fixCamera(cam: Phaser.Cameras.Scene2D.Camera): void {
  cam.setOrigin(0, 0);
  cam.setZoom(hudZoom);
}

/** A pointer's position in a screen-fixed scene's art pixels. */
export function pointerXY(p: Phaser.Input.Pointer): { x: number; y: number } {
  return { x: p.x / hudZoom, y: p.y / hudZoom };
}
