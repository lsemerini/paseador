import Phaser from 'phaser';
import { PALETTE } from './art/palette';
import { BootScene } from './scenes/BootScene';
import { HudScene } from './scenes/HudScene';
import { WorldScene } from './scenes/WorldScene';

/** Integer zoom so every world pixel is an exact block of screen pixels. */
function viewport(): { zoom: number; width: number; height: number } {
  const zoom = Math.max(2, Math.round(window.innerHeight / 280));
  return { zoom, width: Math.ceil(window.innerWidth / zoom), height: Math.ceil(window.innerHeight / zoom) };
}

const vp = viewport();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  pixelArt: true,
  roundPixels: true,
  backgroundColor: PALETTE.night,
  disableContextMenu: true,
  scale: { mode: Phaser.Scale.NONE, width: vp.width, height: vp.height, zoom: vp.zoom },
  scene: [BootScene, WorldScene, HudScene],
});

window.addEventListener('resize', () => {
  const next = viewport();
  game.scale.setZoom(next.zoom);
  game.scale.resize(next.width, next.height);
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
