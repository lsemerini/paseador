import { describe, expect, it } from 'vitest';
import { CollisionGrid } from '../src/sim/grid';

const ground = ['.....', '..B..', '.....'];
const grid = CollisionGrid.fromGround(ground, 16);

describe('CollisionGrid', () => {
  it('marks building tiles solid and the outside of the map as solid', () => {
    expect(grid.isSolidTile(2, 1)).toBe(true);
    expect(grid.isSolidTile(0, 0)).toBe(false);
    expect(grid.isSolidTile(-1, 0)).toBe(true);
    expect(grid.isSolidTile(5, 0)).toBe(true);
  });

  it('stops a box flush against a wall instead of entering it', () => {
    const p = { x: 20, y: 24 };
    grid.move(p, 30, 0, 4);
    expect(p.x).toBeLessThanOrEqual(32 - 4);
    expect(grid.boxBlocked(p.x, p.y, 4)).toBe(false);
  });

  it('slides along a wall when moving diagonally into it', () => {
    const p = { x: 20, y: 24 };
    grid.move(p, 10, 10, 4);
    expect(p.y).toBeCloseTo(34);
    expect(grid.boxBlocked(p.x, p.y, 4)).toBe(false);
  });

  it('detects line of sight through buildings', () => {
    expect(grid.clearLine({ x: 8, y: 24 }, { x: 72, y: 24 })).toBe(false);
    expect(grid.clearLine({ x: 8, y: 8 }, { x: 72, y: 8 })).toBe(true);
  });
});
