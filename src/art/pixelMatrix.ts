import { PALETTE, type PaletteName } from './palette';

/**
 * A sprite is an array of equal-length strings. Each character is looked up
 * in a legend that maps it to a palette colour; '.' is always transparent.
 */
export type Matrix = readonly string[];
export type Legend = Readonly<Record<string, PaletteName>>;

export function matrixSize(m: Matrix): { w: number; h: number } {
  return { w: m.reduce((a, r) => Math.max(a, r.length), 0), h: m.length };
}

/** Draw a matrix into a 2D context at (ox, oy). Unknown chars throw, to catch typos early. */
export function drawMatrix(
  ctx: CanvasRenderingContext2D,
  m: Matrix,
  legend: Legend,
  ox = 0,
  oy = 0,
): void {
  for (let y = 0; y < m.length; y++) {
    const row = m[y]!;
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]!;
      if (ch === '.' || ch === ' ') continue;
      const name = legend[ch];
      if (!name) throw new Error(`pixelMatrix: no legend entry for '${ch}'`);
      ctx.fillStyle = PALETTE[name];
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

/** Repeat a matrix horizontally / vertically (handy for 16x16 tiles built from 8x8 motifs). */
export function tileMatrix(m: Matrix, nx: number, ny: number): string[] {
  const out: string[] = [];
  for (let j = 0; j < ny; j++) for (const row of m) out.push(row.repeat(nx));
  return out;
}

/** Replace characters (e.g. swap a tail pose or close an eye) without touching layout. */
export function remap(m: Matrix, map: Readonly<Record<string, string>>): string[] {
  return m.map((row) => [...row].map((c) => map[c] ?? c).join(''));
}

/** Replace the last rows of a matrix (used for leg animation frames). */
export function withBottomRows(m: Matrix, rows: readonly string[]): string[] {
  return [...m.slice(0, m.length - rows.length), ...rows];
}

/** Shift a column range down by `dy` pixels above `maxRow` (used for a "sniffing" head-down pose). */
export function shiftColumnsDown(m: Matrix, x0: number, x1: number, maxRow: number, dy = 1): string[] {
  const grid = m.map((r) => [...r]);
  for (let x = x0; x <= x1; x++) {
    for (let y = maxRow; y >= 0; y--) {
      const src = y - dy;
      grid[y]![x] = src >= 0 ? m[src]![x]! : '.';
    }
  }
  return grid.map((r) => r.join(''));
}

/** Overlay `top` onto `base` at (ox, oy); '.' in `top` keeps the base pixel. */
export function overlay(base: Matrix, top: Matrix, ox: number, oy: number): string[] {
  const grid = base.map((r) => [...r]);
  top.forEach((row, y) => {
    [...row].forEach((c, x) => {
      const gy = oy + y;
      const gx = ox + x;
      if (c !== '.' && grid[gy] && gx >= 0 && gx < grid[gy]!.length) grid[gy]![gx] = c;
    });
  });
  return grid.map((r) => r.join(''));
}

/** Mirror horizontally. */
export function mirror(m: Matrix): string[] {
  return m.map((r) => [...r].reverse().join(''));
}
