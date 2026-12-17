import type Phaser from 'phaser';
import '@fontsource/nunito/800.css';
import '@fontsource/barlow-condensed/600.css';
import { sceneZoom } from '../view';

/**
 * Smooth text. Sizes are in art pixels (the cameras zoom them), and every text
 * renders its canvas at the camera's zoom, so on screen it's drawn 1:1 in
 * device pixels: crisp, never pixelated or blurred.
 *
 *   body  Nunito ExtraBold: rounded and warm, readable small.
 *   sign  Barlow Condensed: the narrow capitals of street signs and stamps.
 *
 * Fixed metrics make every line the same box whatever the letters, like the
 * old pixel font: ascent 7, descent 2, ten pixels from one line to the next.
 */

export type FontKind = 'body' | 'sign';

const FONTS: Record<FontKind, { family: string; weight: string; size: number }> = {
  body: { family: 'Nunito', weight: '800', size: 7 },
  sign: { family: 'Barlow Condensed', weight: '600', size: 8.5 },
};

const ASCENT = 7;
const DESCENT = 2;
export const LINE_H = 10;

const css = (kind: FontKind): string => {
  const f = FONTS[kind];
  return `${f.weight} ${f.size}px "${f.family}"`;
};

/** Wait for the web fonts before anything measures or draws text. */
export async function loadFonts(): Promise<void> {
  try {
    await Promise.all((Object.keys(FONTS) as FontKind[]).map((k) => document.fonts.load(css(k), 'AÁñ$0')));
  } catch {
    // Offline or blocked: the fallback font still reads fine.
  }
}

const live = new Set<Phaser.GameObjects.Text>();

/** A white text tinted to `color` (so setTint() recolours it like the old bitmap labels). */
export function smoothText(scene: Phaser.Scene, x: number, y: number, text: string, color: number, kind: FontKind = 'body'): Phaser.GameObjects.Text {
  const f = FONTS[kind];
  const o = scene.add.text(x, y, text, {
    fontFamily: `"${f.family}", sans-serif`,
    fontStyle: f.weight,
    fontSize: `${f.size}px`,
    color: '#ffffff',
    resolution: sceneZoom(scene),
    lineSpacing: LINE_H - ASCENT - DESCENT,
    metrics: { ascent: ASCENT, descent: DESCENT, fontSize: ASCENT + DESCENT },
  });
  o.setTint(color);
  live.add(o);
  o.once('destroy', () => live.delete(o));
  return o;
}

/** The zoom changed (window resized): re-render every text at the new resolution. */
export function setTextResolution(): void {
  for (const o of live) if (o.active) o.setResolution(sceneZoom(o.scene));
}

let ctx: CanvasRenderingContext2D | null = null;

/** Width in art pixels of the widest line. */
export function measureText(text: string, kind: FontKind = 'body'): number {
  ctx ??= document.createElement('canvas').getContext('2d')!;
  ctx.font = css(kind);
  return Math.ceil(Math.max(0, ...text.split('\n').map((l) => ctx!.measureText(l).width)));
}
