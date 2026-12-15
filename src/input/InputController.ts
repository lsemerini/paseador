import Phaser from 'phaser';
import type { MoveInput } from '../sim/walker';

/**
 * Turns raw input into a MoveInput. Hold the primary button (or a finger:
 * Phaser pointers already cover touch) to walk toward the cursor; WASD /
 * arrows also work. UI elements set the `uiCapture` registry flag so clicks
 * on buttons don't make the walker move.
 */
export class InputController {
  private readonly keys: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

  constructor(private readonly scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      up: kb.addKey(K.UP),
      down: kb.addKey(K.DOWN),
      left: kb.addKey(K.LEFT),
      right: kb.addKey(K.RIGHT),
      w: kb.addKey(K.W),
      a: kb.addKey(K.A),
      s: kb.addKey(K.S),
      d: kb.addKey(K.D),
    };
  }

  read(): MoveInput {
    const k = this.keys;
    const dx = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
    const dy = (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0);
    if (dx !== 0 || dy !== 0) return { target: null, dir: { x: dx, y: dy } };

    const p = this.scene.input.activePointer;
    if (p.isDown && p.leftButtonDown() !== false && !this.scene.registry.get('uiCapture')) {
      const wp = p.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
      return { target: { x: wp.x, y: wp.y }, dir: null };
    }
    return { target: null, dir: null };
  }
}
