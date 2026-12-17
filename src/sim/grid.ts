import { SOLID_GROUND } from '../world/areaGen';
import type { Vec } from './vec';

/**
 * Tile collision grid. Entities are treated as small axis-aligned boxes
 * (half-size `r`) and slide along walls one axis at a time.
 */
export class CollisionGrid {
  readonly solid: Uint8Array;
  readonly widthPx: number;
  readonly heightPx: number;

  constructor(
    readonly cols: number,
    readonly rows: number,
    readonly tile: number,
    solidAt: (cx: number, cy: number) => boolean,
  ) {
    this.solid = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) this.solid[y * cols + x] = solidAt(x, y) ? 1 : 0;
    this.widthPx = cols * tile;
    this.heightPx = rows * tile;
  }

  static fromGround(ground: readonly string[], tile: number, solidChars = SOLID_GROUND): CollisionGrid {
    const rows = ground.length;
    const cols = ground[0]!.length;
    const grid = new CollisionGrid(cols, rows, tile, (x, y) => solidChars.includes(ground[y]![x]!));
    grid.base = grid.solid.slice();
    return grid;
  }

  /** The map's own solidity, before any area was fenced off. */
  private base: Uint8Array | null = null;

  /** Fence off a tile rectangle (closed), or give it back its own solidity (open). */
  setClosed(rect: { x: number; y: number; w: number; h: number }, closed: boolean): void {
    for (let y = Math.max(0, rect.y); y < Math.min(this.rows, rect.y + rect.h); y++)
      for (let x = Math.max(0, rect.x); x < Math.min(this.cols, rect.x + rect.w); x++) {
        const i = y * this.cols + x;
        this.solid[i] = closed ? 1 : (this.base?.[i] ?? 0);
      }
  }

  isSolidTile(cx: number, cy: number): boolean {
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return true;
    return this.solid[cy * this.cols + cx] === 1;
  }

  isSolidAt(px: number, py: number): boolean {
    return this.isSolidTile(Math.floor(px / this.tile), Math.floor(py / this.tile));
  }

  /** True if a box of half-size r centred on (px,py) touches a solid tile or leaves the map. */
  boxBlocked(px: number, py: number, r: number): boolean {
    const t = this.tile;
    const x0 = Math.floor((px - r) / t);
    const x1 = Math.floor((px + r - 1e-6) / t);
    const y0 = Math.floor((py - r) / t);
    const y1 = Math.floor((py + r - 1e-6) / t);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.isSolidTile(x, y)) return true;
    return false;
  }

  /**
   * Move a box by (dx,dy), sliding along walls. Mutates and returns `pos`.
   * Large moves are split into sub-steps smaller than a tile so nothing can
   * tunnel through a wall.
   */
  move(pos: Vec, dx: number, dy: number, r: number): Vec {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
    const sx = dx / n;
    const sy = dy / n;
    for (let i = 0; i < n; i++) {
      pos.x = this.moveAxis(pos.x, pos.y, sx, r, true);
      pos.y = this.moveAxis(pos.y, pos.x, sy, r, false);
    }
    return pos;
  }

  private moveAxis(along: number, across: number, d: number, r: number, horizontal: boolean): number {
    if (d === 0) return along;
    const target = along + d;
    const blocked = horizontal ? this.boxBlocked(target, across, r) : this.boxBlocked(across, target, r);
    if (!blocked) return target;
    // Snap flush against the tile edge we ran into.
    const t = this.tile;
    if (d > 0) {
      const edge = Math.floor((target + r) / t) * t;
      return Math.max(along, edge - r - 0.001);
    }
    const edge = (Math.floor((target - r) / t) + 1) * t;
    return Math.min(along, edge + r + 0.001);
  }

  /** Line of sight between two points, sampled every few pixels with a small box. */
  clearLine(a: Vec, b: Vec, r = 1.5, step = 4): boolean {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / step));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (this.boxBlocked(a.x + dx * t, a.y + dy * t, r)) return false;
    }
    return true;
  }
}
