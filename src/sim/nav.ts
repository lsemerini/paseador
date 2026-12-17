import type { CollisionGrid } from './grid';
import type { Vec } from './vec';

// Searches run synchronously. Reuse storage per grid and reset just the
// visited cells, so even short detours cost only the tiles they explore.
const searches = new WeakMap<CollisionGrid, { prev: Int32Array; queue: number[] }>();
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/**
 * Breadth-first path over walkable tiles, smoothed with line-of-sight.
 * Used by employees to get onto their route, and by the economy simulator's bot.
 */
export function findPath(grid: CollisionGrid, from: Vec, to: Vec, radius = 4): Vec[] {
  const t = grid.tile;
  const cols = grid.cols;
  const sx = Math.floor(from.x / t);
  const sy = Math.floor(from.y / t);
  const gx = Math.floor(to.x / t);
  const gy = Math.floor(to.y / t);
  const start = sy * cols + sx;
  const goal = gy * cols + gx;
  if (sx < 0 || sx >= cols || sy < 0 || sy >= grid.rows || gx < 0 || gx >= cols || gy < 0 || gy >= grid.rows) return [to];
  let scratch = searches.get(grid);
  if (!scratch) {
    scratch = { prev: new Int32Array(cols * grid.rows).fill(-1), queue: [] };
    searches.set(grid, scratch);
  }
  const { prev, queue } = scratch;
  for (const cell of queue) prev[cell] = -1;
  queue.length = 0;
  prev[start] = start;
  queue.push(start);
  for (let qi = 0; qi < queue.length; qi++) {
    const cur = queue[qi]!;
    if (cur === goal) break;
    const cx = cur % cols;
    const cy = (cur - cx) / cols;
    for (const [dx, dy] of directions) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= grid.rows || grid.isSolidTile(nx, ny)) continue;
      const n = ny * cols + nx;
      if (prev[n] !== -1) continue;
      prev[n] = cur;
      queue.push(n);
    }
  }
  if (prev[goal] === -1) return [to];
  const cells: Vec[] = [];
  for (let c = goal; c !== start; c = prev[c]!) cells.push({ x: ((c % cols) + 0.5) * t, y: (Math.floor(c / cols) + 0.5) * t });
  cells.reverse();
  cells.push(to);
  // String-pull: skip cells while the straight line stays clear.
  const out: Vec[] = [];
  let anchor = from;
  for (let i = 0; i < cells.length; i++) {
    const next = cells[i + 1];
    if (next && grid.clearLine(anchor, next, radius)) continue;
    out.push(cells[i]!);
    anchor = cells[i]!;
  }
  return out;
}
