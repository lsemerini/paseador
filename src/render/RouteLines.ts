import type Phaser from 'phaser';
import { hexToInt, PALETTE } from '../art/palette';
import { employeeColor } from '../art/textures';
import type { Vec } from '../sim/vec';
import type { SimWorld } from '../sim/world';
import { DEPTH } from './layers';

/**
 * Employee circuits as subtle marching dashes on the ground, and the route
 * being recorded as a brighter red dashed line with a pulsing start marker.
 */
export class RouteLines {
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(DEPTH.shadow + 1);
  }

  draw(sim: SimWorld, time: number): void {
    const g = this.g;
    g.clear();
    const march = Math.floor(time * 6) % 7;
    sim.employees.forEach((e, i) => {
      if (!e.route) return;
      // The walker's colour: their hoodie, or their robot's paint.
      const color = hexToInt(PALETTE[employeeColor(i)]);
      this.dashed([...e.route, e.route[0]!], color, sim.recording ? 0.25 : 0.45, march);
    });
    const rec = sim.recording;
    if (rec) {
      const red = hexToInt(PALETTE.red);
      this.dashed([...rec.points, sim.walker.pos], red, 0.9, march);
      const s = rec.points[0]!;
      const r = 4 + Math.round((Math.sin(time * 6) + 1) * 1.5);
      g.lineStyle(1, red, 0.9);
      g.strokeCircle(Math.round(s.x) + 0.5, Math.round(s.y) + 0.5, r);
      g.fillStyle(red, 1);
      g.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 3, 3);
    }
  }

  /** 1-pixel dashes along a polyline: 4 on, 3 off, offset by `phase`. */
  private dashed(pts: readonly Vec[], color: number, alpha: number, phase: number): void {
    const g = this.g;
    g.fillStyle(color, alpha);
    let s = phase;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = 0; d < len; d++) {
        if ((s + d) % 7 < 4) g.fillRect(Math.floor(a.x + ((b.x - a.x) * d) / len), Math.floor(a.y + ((b.y - a.y) * d) / len), 1, 1);
      }
      s += Math.floor(len);
    }
  }
}
