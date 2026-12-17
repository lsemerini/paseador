import Phaser from 'phaser';
import { PALETTE } from './art/palette';
import { setLang } from './i18n/strings';
import { loadSettings } from './save/storage';
import { BootScene } from './scenes/BootScene';
import { HudScene } from './scenes/HudScene';
import { WorldScene } from './scenes/WorldScene';
import { mountStartScreen } from './startScreen';
import { setTextResolution } from './ui/text';
import { computeViewport, hudPixelZoom, pixelZoom, sceneZoom } from './view';

setLang(loadSettings().lang);

/**
 * The canvas is as big as the screen in device pixels (smooth, sharp text);
 * each scene's camera zooms the pixel art by a whole number (src/view.ts).
 */
const vp = computeViewport();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  pixelArt: true,
  roundPixels: true,
  backgroundColor: PALETTE.night,
  disableContextMenu: true,
  scale: { mode: Phaser.Scale.NONE, width: vp.width, height: vp.height, zoom: vp.cssScale },
  scene: [BootScene, WorldScene, HudScene],
});

mountStartScreen(game, () => (game.scene.getScene('world') as WorldScene).save());

window.addEventListener('resize', () => {
  const before = `${pixelZoom()}/${hudPixelZoom()}`;
  const next = computeViewport();
  if (`${pixelZoom()}/${hudPixelZoom()}` !== before) {
    // Cameras first: the scenes lay themselves out again on the resize event below.
    for (const s of game.scene.getScenes(false)) s.cameras?.main?.setZoom(sceneZoom(s));
    setTextResolution();
  }
  game.scale.resize(next.width, next.height);
  // After the resize: setZoom refreshes the canvas's CSS size even when the zoom didn't change.
  game.scale.setZoom(next.cssScale);
});

if (import.meta.env.DEV) {
  void import('./debug/DebugPanel').then((m) => m.mountDebugPanel(game));
}

declare global {
  interface Window {
    __paseador?: Phaser.Game;
  }
}
window.__paseador = game;
