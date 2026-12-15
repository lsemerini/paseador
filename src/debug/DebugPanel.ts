import type Phaser from 'phaser';
import { BREED_IDS } from '../art/sprites/dogs';
import { BREED_NAMES } from '../config/breeds';
import type { WorldScene } from '../scenes/WorldScene';

/**
 * Development-only panel (imported behind `import.meta.env.DEV`, so it is
 * tree-shaken out of production builds). Toggle with F2.
 */
export function mountDebugPanel(game: Phaser.Game): void {
  const el = document.createElement('div');
  el.style.cssText = [
    'position:fixed', 'top:8px', 'right:8px', 'z-index:10', 'background:#1c1726ee', 'color:#e9e1d3',
    'font:11px/1.4 monospace', 'padding:8px', 'border:2px solid #4a4555', 'width:220px', 'user-select:none',
  ].join(';');
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(el);

  const world = (): WorldScene | null => {
    const s = game.scene.getScene('world') as WorldScene | null;
    return s && s.sim ? s : null;
  };

  const section = (title: string) => {
    const h = document.createElement('div');
    h.textContent = title;
    h.style.cssText = 'margin:6px 0 2px;color:#f2c94c';
    el.appendChild(h);
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:3px';
    el.appendChild(row);
    return row;
  };
  const button = (row: HTMLElement, label: string, fn: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'font:11px monospace;background:#4a4555;color:#e9e1d3;border:1px solid #1c1726;padding:2px 5px;cursor:pointer';
    b.onclick = fn;
    row.appendChild(b);
  };

  const title = document.createElement('div');
  title.textContent = 'DEBUG (F2)';
  title.style.cssText = 'font-weight:bold';
  el.appendChild(title);

  const pack = section('Pack size');
  for (const n of [0, 1, 5, 10, 20, 40]) button(pack, String(n), () => world()?.setPackSize(n));

  const spawn = section('Spawn dog');
  for (const b of BREED_IDS) button(spawn, BREED_NAMES[b], () => world()?.addDog(b));

  const view = section('View');
  button(view, 'collision', () => {
    const w = world();
    if (w) w.showCollision = !w.showCollision;
  });
  button(view, 'paths', () => {
    const w = world();
    if (w) w.showPaths = !w.showPaths;
  });

  const speed = section('Sim speed');
  for (const n of [0.25, 1, 2, 4, 8]) button(speed, `${n}×`, () => {
    const w = world();
    if (w) w.simSpeed = n;
  });

  const misc = section('Progress');
  button(misc, 'reset', () => {
    if (confirm('Reset progression?')) {
      localStorage.clear();
      location.reload();
    }
  });

  const stats = document.createElement('pre');
  stats.style.cssText = 'margin:6px 0 0;white-space:pre-wrap';
  el.appendChild(stats);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'F2') {
      e.preventDefault();
      el.style.display = el.style.display === 'none' ? '' : 'none';
    }
  });

  setInterval(() => {
    const w = world();
    if (!w) return;
    const sim = w.sim;
    const walked = sim.dogs.reduce((a, d) => a + d.walked, 0) / Math.max(1, sim.dogs.length);
    const behaviors = sim.dogs.reduce<Record<string, number>>((a, d) => ((a[d.behavior] = (a[d.behavior] ?? 0) + 1), a), {});
    stats.textContent = [
      `fps ${game.loop.actualFps.toFixed(0)}  speed ${w.simSpeed}×`,
      `walker ${sim.walker.pos.x.toFixed(0)},${sim.walker.pos.y.toFixed(0)}`,
      `dogs ${sim.dogs.length}  avg walked ${walked.toFixed(0)}px`,
      `walker odometer ${sim.walker.odometer.toFixed(0)}px`,
      Object.entries(behaviors).map(([k, n]) => `${k}:${n}`).join(' '),
    ].join('\n');
  }, 250);
}
