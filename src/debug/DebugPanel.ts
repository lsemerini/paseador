import { cratersNeedingInfra } from '../sim/local';
import type Phaser from 'phaser';
import { BREED_IDS } from '../art/sprites/dogs';
import { breedName } from '../config/breeds';
import { UPGRADES } from '../config/upgrades';
import type { WorldScene } from '../scenes/WorldScene';

/**
 * Development-only panel (imported behind `import.meta.env.DEV`, so it is
 * tree-shaken out of production builds). Toggle with F2.
 */
export function mountDebugPanel(game: Phaser.Game): void {
  const el = document.createElement('div');
  el.style.cssText = [
    'position:fixed', 'top:56px', 'right:8px', 'z-index:10', 'background:#1c1726ee', 'color:#e9e1d3',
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

  const biz = section('Business');
  button(biz, '+$100', () => {
    const w = world();
    if (w) w.sim.business.money += 100;
  });
  for (const n of [1, 3, 5, 10, 20]) button(biz, `cap ${n}`, () => {
    const w = world();
    if (w) w.sim.business.capacity = n;
  });
  button(biz, '+$1000', () => {
    const w = world();
    if (w) w.sim.business.money += 1000;
  });
  button(biz, 'unlock clients', () => world()?.sim.unlockAllClients());
  button(biz, 'max upgrades', () => {
    const w = world();
    if (!w) return;
    w.sim.business.money += 1e7;
    for (const u of UPGRADES) while (w.sim.buy(u.id) === 'ok');
  });
  button(biz, '+$1M', () => {
    const w = world();
    if (w) w.sim.business.money += 1e6;
  });
  button(biz, 'next stage', () => {
    const w = world();
    if (!w) return;
    w.sim.business.money += w.sim.nextStageCost() ?? 0;
    w.sim.advance();
  });
  // M2: complete the pioneer goal of the place you are in (or the Moon's crater base being pioneered).
  button(biz, 'goal', () => {
    const w = world();
    if (!w) return;
    const sim = w.sim;
    if (sim.area === 'villa') return;
    const crater = sim.area === 'luna' && sim.local.goalDone('luna') ? cratersNeedingInfra(sim).find((c) => !sim.local.goalDone(c)) : undefined;
    sim.local.addGoal(crater ?? (sim.area as Exclude<typeof sim.area, 'villa'>), 999);
  });
  button(biz, 'hire here', () => {
    const w = world();
    if (!w) return;
    w.sim.business.money += w.sim.hireCost();
    w.sim.hire();
  });
  button(biz, 'colectivo', () => world()?.sim.travel());
  button(biz, 'x1000 money', () => {
    const w = world();
    if (w) w.sim.business.money = Math.max(1e6, w.sim.business.money * 1000);
  });
  button(biz, '+10 each unit', () => {
    const w = world();
    if (!w) return;
    for (const id of w.sim.unitsOpen()) {
      w.sim.business.empire.units[id].count += 10;
      w.sim.business.empire.units[id].bought += 10;
    }
  });
  button(biz, 'finish walks', () => {
    const w = world();
    if (w) for (const d of w.sim.dogs) if (d.clientId !== null) d.walked = d.required;
  });

  const pack = section('Test dogs (no capacity)');
  for (const n of [0, 1, 5, 10, 20, 40]) button(pack, String(n), () => world()?.setPackSize(n));

  const spawn = section('Spawn dog');
  for (const b of BREED_IDS) button(spawn, breedName(b), () => world()?.addDog(b));

  const view = section('View');
  button(view, 'collision', () => {
    const w = world();
    if (w) w.showCollision = !w.showCollision;
  });
  button(view, 'paths', () => {
    const w = world();
    if (w) w.showPaths = !w.showPaths;
  });
  button(view, 'labels', () => {
    const w = world();
    if (w) w.showLabels = !w.showLabels;
  });

  const speed = section('Sim speed');
  for (const n of [0.25, 1, 2, 4, 8]) button(speed, `${n}×`, () => {
    const w = world();
    if (w) w.simSpeed = n;
  });

  const misc = section('Progress');
  button(misc, 'save now', () => world()?.save());
  button(misc, 'reset', () => {
    if (confirm('Reset progression?')) world()?.resetProgress();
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
    const b = sim.business;
    const statuses = sim.clients.reduce<Record<string, number>>((a, c) => ((a[c.status] = (a[c.status] ?? 0) + 1), a), {});
    const statusText = Object.entries(statuses).map(([k, n]) => `${k[0]}${n}`).join(' ');
    const behaviors = sim.dogs.reduce<Record<string, number>>((a, d) => ((a[d.behavior] = (a[d.behavior] ?? 0) + 1), a), {});
    stats.textContent = [
      `fps ${game.loop.actualFps.toFixed(0)}  speed ${w.simSpeed}×`,
      `walker ${sim.walker.pos.x.toFixed(0)},${sim.walker.pos.y.toFixed(0)}`,
      `dogs ${sim.dogs.length}  avg walked ${walked.toFixed(0)}px`,
      `walker odometer ${sim.walker.odometer.toFixed(0)}px`,
      `leash tug ${Math.hypot(sim.tug.x, sim.tug.y).toFixed(0)} px/s`,
      `$${Math.round(b.money)}  walks ${b.totalWalks}  tips $${b.totalTips}  cap ${b.capacity}`,
      `empire ${w.sim.unitsOpen().map((id) => `${id}:${Math.floor(b.empire.units[id].count)}`).join(' ')}  bones ${b.legacy.bones}`,
      `stage ${b.stage}  area ${sim.area}  auto $${Math.round(b.stats.autoEarned)}  employees ${sim.employees.length}  objective #${b.objective}`,
      `clients ${statusText}`,
      `plaza: ${sim.inPlaza(sim.walker.pos.x, sim.walker.pos.y) ? 'yes (x1.35)' : 'no'}`,
      Object.entries(behaviors).map(([k, n]) => `${k}:${n}`).join(' '),
    ].join('\n');
  }, 250);
}
