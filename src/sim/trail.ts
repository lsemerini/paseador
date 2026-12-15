import type { Vec } from './vec';

interface TrailPoint {
  x: number;
  y: number;
  /** Cumulative arc length when this point was recorded. */
  s: number;
}

/**
 * Breadcrumbs of where the walker has been. Dogs follow points on this path,
 * so they naturally go around corners instead of cutting through buildings.
 */
export class Trail {
  private pts: TrailPoint[] = [];
  private total = 0;

  constructor(
    private readonly spacing = 2,
    private readonly maxPoints = 500,
  ) {}

  reset(p: Vec): void {
    this.pts = [{ x: p.x, y: p.y, s: 0 }];
    this.total = 0;
  }

  /** Record the walker's position; only adds a point after moving `spacing` pixels. */
  record(p: Vec): void {
    const last = this.pts[this.pts.length - 1];
    if (!last) return this.reset(p);
    const d = Math.hypot(p.x - last.x, p.y - last.y);
    if (d < this.spacing) return;
    this.total += d;
    this.pts.push({ x: p.x, y: p.y, s: this.total });
    if (this.pts.length > this.maxPoints) this.pts.shift();
  }

  get length(): number {
    const first = this.pts[0];
    return first ? this.total - first.s : 0;
  }

  get points(): readonly Vec[] {
    return this.pts;
  }

  /**
   * Point `back` pixels behind `head` along the trail, plus the forward
   * direction of the trail at that point.
   */
  sampleBack(head: Vec, back: number): { p: Vec; dir: Vec } {
    const pts = this.pts;
    const last = pts[pts.length - 1];
    if (!last) return { p: { ...head }, dir: { x: 1, y: 0 } };
    const headGap = Math.hypot(head.x - last.x, head.y - last.y);
    if (back <= headGap) {
      const t = headGap > 0 ? back / headGap : 0;
      const dx = head.x - last.x;
      const dy = head.y - last.y;
      const l = headGap || 1;
      return { p: { x: head.x - dx * t, y: head.y - dy * t }, dir: { x: dx / l, y: dy / l } };
    }
    const target = last.s - (back - headGap);
    const first = pts[0]!;
    if (target <= first.s || pts.length < 2) {
      const second = pts[1] ?? last;
      return { p: { x: first.x, y: first.y }, dir: unit(second.x - first.x, second.y - first.y) };
    }
    // Binary search for the segment containing `target`.
    let lo = 0;
    let hi = pts.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (pts[mid]!.s < target) lo = mid;
      else hi = mid;
    }
    const a = pts[lo]!;
    const b = pts[hi]!;
    const t = (target - a.s) / (b.s - a.s || 1);
    return { p: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, dir: unit(b.x - a.x, b.y - a.y) };
  }
}

function unit(x: number, y: number): Vec {
  const l = Math.hypot(x, y);
  return l > 0 ? { x: x / l, y: y / l } : { x: 1, y: 0 };
}
