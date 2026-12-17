import { expect, it } from 'vitest';
import { STAGE } from '../src/config/stages';
import { standardCircuits } from '../src/sim/circuits';
import { CollisionGrid } from '../src/sim/grid';
import { findPath } from '../src/sim/nav';
import { NO_INPUT } from '../src/sim/walker';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';
import { TILE } from '../src/world/types';

it('keeps door pickup in hire order and updates it when a route changes', () => {
  const sim = new SimWorld(WORLD, 2);
  sim.openStage(STAGE.empleados);
  sim.unlockAllClients();
  sim.business.capacity = 0;
  const lines = standardCircuits(sim, 'villa');
  const first = lines[0]!;
  const next = lines.find(c => first.doors.some(id => !c.doors.includes(id)))!;
  const id = first.doors.find(n => !next.doors.includes(n))!;
  const client = sim.clients[id - 1]!;
  const a = sim.addEmployee(first.points, 'villa');
  const b = sim.addEmployee(first.points, 'villa');
  function collect() {
    sim.placeEmployee(a.id, client.door);
    sim.placeEmployee(b.id, client.door);
    sim.events.length = 0;
    sim.step(1 / 60, NO_INPUT);
    return sim.events.filter(e => e.type === 'pickup' && e.client === id);
  }
  expect(collect()).toMatchObject([{ employee: a.id }]);
  expect(sim.assignRoute(a.id, next.points).ok).toBe(true);
  expect(collect()).toMatchObject([{ employee: b.id }]);
});

it('keeps pigeon events in map order when employees overlap', () => {
  const sim = new SimWorld(WORLD, 3);
  const last = sim.flocks.length - 1;
  for (const i of [last, last, 0]) {
    const e = sim.addEmployee();
    sim.placeEmployee(e.id, sim.flocks[i]!);
  }
  sim.step(1 / 60, NO_INPUT);
  const events = sim.events.filter(e => e.type === 'flockFlee');
  expect(events.map(e => e.flock)).toEqual([0, last]);
  sim.events.length = 0;
  sim.step(1 / 60, NO_INPUT);
  expect(sim.events.some(e => e.type === 'flockFlee')).toBe(false);
});

it('keeps half-open plaza edges across all maps', () => {
  const sim = new SimWorld(WORLD);
  for (const p of WORLD.plazas) {
    const x0 = p.x * TILE;
    const y0 = p.y * TILE;
    const x1 = (p.x + p.w) * TILE;
    const y1 = (p.y + p.h) * TILE;
    for (const x of [x0 - 0.01, x0, x1 - 0.01, x1]) for (const y of [y0 - 0.01, y0, y1 - 0.01, y1]) {
      const hit = WORLD.plazas.some(q => x >= q.x * TILE && x < (q.x + q.w) * TILE && y >= q.y * TILE && y < (q.y + q.h) * TILE);
      expect(sim.inPlaza(x, y)).toBe(hit);
    }
  }
});

it('reuses pathfinding storage across successful and failed searches with changing fences', () => {
  const grid = CollisionGrid.fromGround(['.....', '..B..', '.....'], 16);
  const start = { x: 8, y: 24 };
  const end = { x: 72, y: 24 };
  const fence = { x: 2, y: 0, w: 1, h: 3 };
  const detour = findPath(grid, start, end);
  expect(detour.length).toBeGreaterThan(1);
  grid.setClosed(fence, true);
  expect(findPath(grid, start, end)).toEqual([end]);
  grid.setClosed(fence, false);
  expect(findPath(grid, start, end)).toEqual(detour);
});
