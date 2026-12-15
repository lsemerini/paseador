import Phaser from 'phaser';
import { TEX } from '../art/textures';
import type { Vec } from '../sim/vec';
import { TILE, type LocationDef, type PropDef } from '../world/types';
import type { Fx } from './Fx';

interface Tree {
  sprite: Phaser.GameObjects.Image;
  jacaranda: boolean;
  petalT: number;
}

interface PigeonFlock {
  home: Vec;
  birds: { sprite: Phaser.GameObjects.Sprite; ox: number; oy: number; peckT: number }[];
  fled: number;
}

/** Static and lightly animated props: trees, lamps, flag, neighbour, pigeons. */
export class Props {
  private trees: Tree[] = [];
  private flag?: Phaser.GameObjects.Sprite;
  private neighbor?: Phaser.GameObjects.Sprite;
  private flocks: PigeonFlock[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    loc: LocationDef,
    private readonly fx: Fx,
  ) {
    for (const p of loc.props) this.spawn(p);
  }

  private spawn(p: PropDef): void {
    const s = this.scene;
    const x = Math.round(p.x * TILE);
    const y = Math.round(p.y * TILE);
    const place = (key: string, depthBias = 0) =>
      s.add.image(x, y + 1, key).setOrigin(0.5, 1).setDepth(y + depthBias);
    switch (p.kind) {
      case 'tree':
      case 'jacaranda': {
        const sprite = place(p.kind === 'tree' ? TEX.tree : TEX.jacaranda);
        this.trees.push({ sprite, jacaranda: p.kind === 'jacaranda', petalT: Math.random() * 2 });
        break;
      }
      case 'lamp':
        place(TEX.lamp);
        if (p.poster) s.add.image(x, y - 9, TEX.poster).setDepth(y + 0.1);
        break;
      case 'bench':
        place(TEX.bench);
        break;
      case 'goal':
        place(TEX.goal);
        break;
      case 'ball':
        place(TEX.ball);
        break;
      case 'crates':
        place(TEX.crates);
        break;
      case 'flagpole': {
        const pole = place(TEX.flagpole);
        const top = y + 1 - pole.height;
        this.flag = s.add.sprite(x + 1, top + 1, TEX.flag, 0).setOrigin(0, 0).setDepth(y + 0.2);
        break;
      }
      case 'neighborMate':
        this.neighbor = s.add.sprite(x, y + 1, TEX.neighbor, 0).setOrigin(0.5, 1).setDepth(y);
        break;
      case 'pigeons': {
        const birds = [0, 1, 2].map((i) => {
          const ox = (i - 1) * 7 + (i === 1 ? 1 : 0);
          const oy = i === 1 ? -3 : 0;
          const sprite = s.add.sprite(x + ox, y + oy, TEX.pigeon, 0).setOrigin(0.5, 1).setDepth(y + oy);
          sprite.setFlipX(i === 2);
          return { sprite, ox, oy, peckT: Math.random() * 2 };
        });
        this.flocks.push({ home: { x, y }, birds, fled: 0 });
        break;
      }
    }
  }

  update(time: number, dt: number, walker: Vec, walkers: readonly Vec[]): void {
    if (this.flag) this.flag.setFrame(Math.floor(time * 5) % 4);
    if (this.neighbor) this.neighbor.setFrame(time % 5 > 3.8 ? 1 : 0);

    for (const tree of this.trees) {
      // See-through canopy when the walker is behind it.
      const sp = tree.sprite;
      const behind =
        walker.y < sp.y - 4 && walker.y > sp.y - sp.height + 2 && Math.abs(walker.x - sp.x) < sp.width / 2;
      sp.setAlpha(behind ? 0.72 : 1);
      if (tree.jacaranda) {
        tree.petalT -= dt;
        if (tree.petalT <= 0) {
          tree.petalT = 1.2 + Math.random() * 2.5;
          this.fx.petal(sp.x + (Math.random() - 0.5) * 16, sp.y - sp.height + 8 + Math.random() * 8);
        }
      }
    }

    for (const flock of this.flocks) this.updateFlock(flock, time, dt, walkers);
  }

  private updateFlock(flock: PigeonFlock, time: number, dt: number, walkers: readonly Vec[]): void {
    const near = walkers.some((w) => Math.hypot(w.x - flock.home.x, w.y - flock.home.y) < 22);
    if (near && flock.fled <= 0) {
      flock.fled = 7;
      flock.birds.forEach((b, i) => {
        b.sprite.setFrame(2);
        this.scene.tweens.add({
          targets: b.sprite,
          x: b.sprite.x + (i - 1) * 30 + 10,
          y: b.sprite.y - 60,
          alpha: 0,
          duration: 900,
          ease: 'Quad.easeIn',
        });
      });
      return;
    }
    if (flock.fled > 0) {
      flock.fled -= dt;
      if (flock.fled <= 0) {
        if (near) {
          flock.fled = 2;
          return;
        }
        for (const b of flock.birds) {
          this.scene.tweens.killTweensOf(b.sprite);
          b.sprite.setPosition(flock.home.x + b.ox, flock.home.y + b.oy).setAlpha(1).setFrame(0);
        }
      }
      return;
    }
    for (const b of flock.birds) {
      b.peckT -= dt;
      if (b.peckT <= 0) {
        b.peckT = 0.4 + Math.random() * 1.6;
        b.sprite.setFrame(b.sprite.frame.name === '1' ? 0 : 1);
        if (Math.random() < 0.2) b.sprite.setFlipX(!b.sprite.flipX);
      }
    }
    void time;
  }
}
