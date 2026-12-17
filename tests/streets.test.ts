import { describe, expect, it } from 'vitest';
import { WORLD } from '../src/world/map';
import { launchPlazas } from '../src/render/launchPlazas';
import { sectionAt } from '../src/world/countries/sectionAt';
import { CITIES } from '../src/config/cities';
import { AREA_H, AREA_W, SOLID_GROUND } from '../src/world/areaGen';
import { PLACES, SEEDS } from '../src/world/places';
import { VIEWS, VIEW_NAMES } from '../src/world/countries/country';
import { STREETS } from '../src/world/countries/streets';

const art = import.meta.glob(['../src/art/hd/street-*.png', '../src/art/hd/view-*.png']);
const hasArt = (key: string) => ('../src/art/hd/' + key + '.png') in art;

describe.each(CITIES)('Street art in $id', ({ id }) => {
  const place = PLACES[id];
  const a = place.generate(SEEDS[id], place.size);
  const cols = Math.floor(place.size.w / AREA_W);
  const doors = a.blocks.flatMap(b => b.buildings.map(d => ({ x: d.x + d.door + 0.5, y: b.y + b.h })));

  it('has art in every section and keeps new objects off streets and doorways', () => {
    for (const [i, plan] of STREETS[id].entries()) {
      const props = a.props.filter(p => Math.floor(p.x / AREA_W) === i % cols && Math.floor(p.y / AREA_H) === Math.floor(i / cols));
      const added = props.filter(p => p.kind === 'street');
      expect(added.length, plan.name).toBeGreaterThan(2);
      expect(new Set(props.map(p => p.detail).filter(Boolean)).size, plan.name).toBeGreaterThanOrEqual(4);
      for (const p of added) {
        expect('.gkfws').toContain(a.ground[Math.floor(p.y)]![Math.floor(p.x)]!);
        expect(doors.some(d => Math.abs(p.x - d.x) < 1.1 && p.y >= d.y && p.y < d.y + 3), plan.name).toBe(false);
      }
    }
    for (const lane of a.lanes) for (const key of lane.vehicles ?? []) {
      if (key.startsWith('street-')) expect(hasArt(key), key).toBe(true);
    }
    for (const p of a.props) {
      if (p.detail && p.kind !== 'overlook') expect(hasArt('street-' + p.detail), p.detail).toBe(true);
    }
  });

  it('can walk from the airport to every labelled viewpoint', () => {
    const images = a.props.filter(p => p.kind === 'overlook');
    expect(images.map(p => p.detail)).toEqual(VIEWS[id] ?? []);
    if (!images.length) return;
    const { w, h } = place.size;
    const start = Math.floor(a.spawn.y) * w + Math.floor(a.spawn.x);
    const reached = new Set([start]);
    for (const i of reached) {
      const col = i % w;
      for (const j of [i-1, i+1, i-w, i+w]) {
        if (j < 0 || j >= w*h || Math.abs(j % w - col) > 1 || reached.has(j)) continue;
        if (!SOLID_GROUND.includes(a.ground[Math.floor(j/w)]![j % w]!)) reached.add(j);
      }
    }
    for (const p of images) {
      expect(reached.has((p.y+1)*w + p.x), p.detail).toBe(true);
      expect(VIEW_NAMES[p.detail!]).toBeTruthy();
      expect(hasArt('view-' + p.detail), p.detail).toBe(true);
    }
  });
});

it('resolves the same named section in the world and the street plans', () => {
  for (const { id } of CITIES) {
    const rect = WORLD.areas.find(a => a.id === id)!.rect;
    const cols = Math.floor(rect.w / AREA_W);
    for (const [i, plan] of STREETS[id].entries()) {
      const x = rect.x + (i % cols) * AREA_W;
      const y = rect.y + Math.floor(i / cols) * AREA_H;
      expect(sectionAt(id, x, y)).toBe(plan);
      expect(sectionAt(id, x + AREA_W - 0.01, y + AREA_H - 0.01)).toBe(plan);
    }
    if (VIEWS[id]) expect(sectionAt(id, rect.x + cols * AREA_W, rect.y + 1)).toBeUndefined();
  }
});

it('keeps launch pads clear of market stalls and promenade displays', () => {
  const sites = launchPlazas(WORLD);
  expect(sites.length).toBeGreaterThan(0);
  for (const p of WORLD.props) {
    if (p.kind !== 'overlook' && p.kind !== 'stall') continue;
    expect(sites.some(r => Math.abs(r.x + r.w/2 - p.x) < 3.5 && Math.abs(r.y + r.h/2 - p.y) <= 2.75)).toBe(false);
  }
});
