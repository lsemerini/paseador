import { describe, expect, it } from 'vitest';
import { CITIES } from '../src/config/cities';
import { BARRIO_IDS } from '../src/config/stages';
import { AREA_H, AREA_W, BARRIO_SIZE, MAX_AREA_TILES, SOLID_GROUND, type AreaGenerator, type AreaSize } from '../src/world/areaGen';
import { generate as bogota } from '../src/world/cities/bogota';
import { generate as lima } from '../src/world/cities/lima';
import { generate as montevideo } from '../src/world/cities/montevideo';
import { generate as rio } from '../src/world/cities/rio';
import { generate as santiago } from '../src/world/cities/santiago';
import { generate as saopaulo } from '../src/world/cities/saopaulo';
import { PLACES } from '../src/world/places';
import { RESIDENTIAL } from '../src/world/types';

const SECTION: AreaSize = { w: AREA_W, h: AREA_H };
/** The six old city maps, now sections of their countries. */
const OLD_CITIES: Record<string, AreaGenerator> = { montevideo, santiago, saopaulo, rio, lima, bogota };
const COUNTRY_IDS = new Set<string>(CITIES.map((c) => c.id));
const CABA = new Set<string>(BARRIO_IDS);

/** Hand-made places with their own rules (tested in areas/local tests), not street grids. */
const SPECIAL = new Set(['nordelta', 'luna', 'marte']);
/** Countries built around an old city (they bring its landmarks). */
const WITH_CITY = new Set(['uruguay', 'chile', 'brasil', 'peru', 'colombia']);

const cases: [string, AreaGenerator, AreaSize][] = [
  ...Object.entries(OLD_CITIES).map(([id, g]) => [id, g, SECTION] as [string, AreaGenerator, AreaSize]),
  ...Object.entries(PLACES).map(([id, p]) => [id, p.generate, p.size] as [string, AreaGenerator, AreaSize]),
];

describe.each(cases)('%s generator', (id, generate, size) => {
  const W = size.w;
  const H = size.h;
  const a = generate(1234, size);
  const walk = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !SOLID_GROUND.includes(a.ground[y]![x]!);
  // Flood fill from the spawn.
  const seen = new Set<number>();
  const q: [number, number][] = [[Math.floor(a.spawn.x), Math.floor(a.spawn.y)]];
  seen.add(q[0]![1] * W + q[0]![0]);
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (walk(nx, ny) && !seen.has(ny * W + nx)) {
        seen.add(ny * W + nx);
        q.push([nx, ny]);
      }
    }
  }
  const reach = (x: number, y: number) => seen.has(Math.floor(y) * W + Math.floor(x));

  it('is its declared size, no bigger than MAX_AREA_TILES', () => {
    expect(a.ground).toHaveLength(H);
    for (const row of a.ground) expect(row).toHaveLength(W);
    expect(W).toBeLessThanOrEqual(MAX_AREA_TILES);
    expect(H).toBeLessThanOrEqual(MAX_AREA_TILES);
    if (CABA.has(id)) expect(size).toEqual(BARRIO_SIZE);
  });

  it('is deterministic', () => {
    expect(generate(1234, size)).toEqual(a);
  });

  it('has spawn and stop on connected walkable ground', () => {
    expect(walk(Math.floor(a.spawn.x), Math.floor(a.spawn.y))).toBe(true);
    expect(reach(a.stop.x, a.stop.y)).toBe(true);
  });

  it.runIf(!SPECIAL.has(id))('is a street grid: every walkable tile reachable, every door on a reachable vereda', () => {
    let unreached = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (walk(x, y) && !seen.has(y * W + x)) unreached++;
    expect(unreached).toBe(0);
    let doors = 0;
    for (const bl of a.blocks) {
      for (let y = bl.y; y < bl.y + bl.h; y++) for (let x = bl.x; x < bl.x + bl.w; x++) expect(a.ground[y]![x]).toBe('B');
      expect(bl.buildings.reduce((s, b) => s + b.w, 0)).toBe(bl.w);
      for (const b of bl.buildings) {
        expect(b.floors).toBeLessThan(bl.h);
        // The old city maps paint every building in their own style; placeholders use porteño walls.
        if (id in OLD_CITIES) expect(b.style).toBeTruthy();
        if (!RESIDENTIAL.includes(b.kind)) continue;
        doors++;
        expect(reach(b.x + b.door + 0.5, bl.y + bl.h + 0.3)).toBe(true);
      }
    }
    expect(doors).toBeGreaterThanOrEqual(15);
  });

  it.runIf(id in OLD_CITIES || COUNTRY_IDS.has(id))('has lanes and a plaza (and landmarks, where an old city is inside)', () => {
    expect(a.lanes.length).toBeGreaterThan(0);
    expect(a.plazas.length).toBeGreaterThan(0);
    if (id in OLD_CITIES || WITH_CITY.has(id)) expect(a.props.some((p) => p.kind === 'landmark')).toBe(true);
    for (const l of a.lanes) expect(walk(Math.floor((l.x0 + l.x1) / 2), Math.floor(l.y))).toBe(true);
  });

  it.runIf(CABA.has(id))('keeps 3-tile street bands on every edge (so streets meet the next barrio)', () => {
    for (let x = 0; x < W; x++) for (const y of [0, 1, 2, H - 3, H - 2, H - 1]) expect(walk(x, y), `${x},${y}`).toBe(true);
    for (let y = 0; y < H; y++) for (const x of [0, 1, 2, W - 3, W - 2, W - 1]) expect(walk(x, y), `${x},${y}`).toBe(true);
  });

  it.runIf(COUNTRY_IDS.has(id))('names the parts it is made of as districts inside it', () => {
    for (const d of a.districts ?? [])
      for (const r of d.rects) {
        expect(r.x + r.w, d.id).toBeLessThanOrEqual(W);
        expect(r.y + r.h, d.id).toBeLessThanOrEqual(H);
      }
  });
});
