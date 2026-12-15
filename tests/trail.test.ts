import { describe, expect, it } from 'vitest';
import { Trail } from '../src/sim/trail';
import { FixedStepper } from '../src/sim/world';

describe('Trail', () => {
  it('samples points by arc length behind the head, around corners', () => {
    const t = new Trail(1, 1000);
    t.reset({ x: 0, y: 0 });
    for (let x = 1; x <= 50; x++) t.record({ x, y: 0 });
    for (let y = 1; y <= 50; y++) t.record({ x: 50, y });
    const head = { x: 50, y: 50 };
    const a = t.sampleBack(head, 20);
    expect(a.p.x).toBeCloseTo(50);
    expect(a.p.y).toBeCloseTo(30);
    expect(a.dir.y).toBeCloseTo(1);
    const b = t.sampleBack(head, 70);
    expect(b.p.x).toBeCloseTo(30);
    expect(b.p.y).toBeCloseTo(0);
  });

  it('clamps to the oldest point when asked for more than it remembers', () => {
    const t = new Trail(2, 5);
    t.reset({ x: 0, y: 0 });
    for (let x = 2; x <= 40; x += 2) t.record({ x, y: 0 });
    const p = t.sampleBack({ x: 40, y: 0 }, 500).p;
    expect(p.x).toBeGreaterThan(0);
    expect(t.length).toBeLessThanOrEqual(10);
  });
});

describe('FixedStepper', () => {
  it('runs a whole number of fixed steps independent of frame rate', () => {
    const s30 = new FixedStepper(1 / 60);
    const s144 = new FixedStepper(1 / 60);
    let n30 = 0;
    let n144 = 0;
    for (let i = 0; i < 30; i++) n30 += s30.steps(1 / 30);
    for (let i = 0; i < 144; i++) n144 += s144.steps(1 / 144);
    expect(n30).toBeGreaterThanOrEqual(59);
    expect(n144).toBeGreaterThanOrEqual(59);
    expect(Math.abs(n30 - n144)).toBeLessThanOrEqual(1);
  });

  it('scales with simulation speed', () => {
    const s = new FixedStepper(1 / 60);
    expect(s.steps(1 / 60 + 1e-9, 4)).toBe(4);
  });
});
