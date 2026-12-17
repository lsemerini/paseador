/**
 * Pack-feel report: walks the same loop around a block with 1..40 dogs and
 * prints how the walk *feels* in numbers. Run with `bun run report:pack`.
 *
 *   pace     walker speed as % of an unleashed walker (tug slows you down)
 *   loop     seconds to walk around the block
 *   taut     average % of dogs visibly straining their leash (>2 px)
 *   events   distractions (sniff, chase, sit, greet...) per minute, whole pack
 *   overlap  dog pairs overlapping badly per tick (readability; want ~0)
 *   spacing  average distance to the nearest packmate in px
 *   rescues  dogs teleported back (want 0)
 */
import { TUNING } from '../src/config/tuning';
import type { Vec } from '../src/sim/vec';
import { SimWorld } from '../src/sim/world';
import { TILE } from '../src/world/types';
import { WORLD as VILLA_DEL_PARQUE } from '../src/world/map';

const DT = TUNING.sim.dt;
const t = (x: number, y: number): Vec => ({ x: x * TILE, y: y * TILE });
const LOOP = [t(21.5, 11.8), t(21.5, 3.8), t(3.8, 3.8), t(3.8, 11.8), t(12, 11.8)];

function run(n: number, seed: number) {
  const sim = new SimWorld(VILLA_DEL_PARQUE, seed);
  sim.business.capacity = 0; // measure the test pack only: no client pickups on the loop
  for (let i = 0; i < n; i++) sim.addDog();
  for (let i = 0; i < 60; i++) sim.step(DT, { target: null, dir: null });
  let time = 0;
  let ticks = 0;
  let taut = 0;
  let overlaps = 0;
  let spacing = 0;
  let spacingSamples = 0;
  let events = 0;
  let rescues = 0;
  const prev = new Map(sim.dogs.map((d) => [d.id, d.behavior]));
  for (const wp of LOOP) {
    for (let i = 0; i < 60 * 60; i++) {
      sim.step(DT, { target: wp, dir: null });
      time += DT;
      ticks++;
      for (const e of sim.events) if (e.type === 'rescue') rescues++;
      sim.events.length = 0;
      for (const d of sim.dogs) {
        if (d.strain > 2) taut++;
        const before = prev.get(d.id);
        if (before === 'follow' && d.behavior !== 'follow' && d.behavior !== 'look') events++;
        prev.set(d.id, d.behavior);
      }
      if (n > 1) {
        for (let a = 0; a < n; a++) {
          let nearest = Infinity;
          for (let b = 0; b < n; b++) {
            if (a === b) continue;
            const p = sim.dogs[a]!.pos;
            const q = sim.dogs[b]!.pos;
            const nx = (p.x - q.x) / TUNING.dog.spaceX;
            const ny = (p.y - q.y) / TUNING.dog.spaceY;
            if (b > a && Math.hypot(nx, ny) < 0.5) overlaps++;
            nearest = Math.min(nearest, Math.hypot(p.x - q.x, p.y - q.y));
          }
          spacing += nearest;
          spacingSamples++;
        }
      }
      if (Math.hypot(sim.walker.pos.x - wp.x, sim.walker.pos.y - wp.y) < 4) break;
    }
  }
  const pathLength = LOOP.reduce((a, p, i) => a + (i === 0 ? 0 : Math.hypot(p.x - LOOP[i - 1]!.x, p.y - LOOP[i - 1]!.y)), 0) +
    Math.hypot(LOOP[0]!.x - VILLA_DEL_PARQUE.spawn.x * TILE, LOOP[0]!.y - VILLA_DEL_PARQUE.spawn.y * TILE);
  return {
    pace: (pathLength / time / TUNING.walker.speed) * 100,
    loop: time,
    taut: (taut / ticks / n) * 100,
    events: (events / time) * 60,
    overlap: overlaps / ticks,
    spacing: n > 1 ? spacing / spacingSamples : NaN,
    rescues,
  };
}

const sizes = [1, 3, 5, 10, 20, 40];
const seeds = [1, 2, 3];
const rows = sizes.map((n) => {
  const rs = seeds.map((s) => run(n, s));
  const avg = (k: keyof (typeof rs)[number]) => rs.reduce((a, r) => a + r[k], 0) / rs.length;
  return {
    dogs: n,
    'pace %': avg('pace').toFixed(0),
    'loop s': avg('loop').toFixed(1),
    'taut %': avg('taut').toFixed(0),
    'events/min': avg('events').toFixed(1),
    overlap: avg('overlap').toFixed(2),
    'spacing px': Number.isNaN(avg('spacing')) ? '-' : avg('spacing').toFixed(1),
    rescues: avg('rescues').toFixed(1),
  };
});
console.table(rows);
