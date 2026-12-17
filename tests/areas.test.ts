import { describe, expect, it } from 'vitest';
import { CITIES } from '../src/config/cities';
import { AREA_IDS, BARRIO_IDS, DISTRICTS, LEGACY_CITY_AREA, PLACE_CHAIN, STAGE, placeCost, type AreaId } from '../src/config/stages';
import { TUNING } from '../src/config/tuning';
import { blockLoop } from '../src/sim/bot';
import { doorSpot } from '../src/sim/clients';
import { checkRoute } from '../src/sim/route';
import { BA_LANDMARKS, stencilRect } from '../src/world/baLandmarks';
import { CollisionGrid } from '../src/sim/grid';
import { SimWorld } from '../src/sim/world';
import { hasRule } from '../src/config/local';
import { earnGoal } from './helpers';
import { CHUNK } from '../src/render/GroundChunks';
import { AREA_H, AREA_W, MAX_AREA_TILES, SOLID_GROUND } from '../src/world/areaGen';
import { ATLAS, vehicleFor, zoneOf } from '../src/world/atlas';
import { AREA_SIZE, CABA_RECT, MAP_COLS, MAP_ROWS, RAIL, areaOfTile, areaRect, zoneRect } from '../src/world/layout';
import { inRect, WORLD } from '../src/world/map';
import { RESIDENTIAL, TILE, type TileRect } from '../src/world/types';

const DT = TUNING.sim.dt;
const areaDef = (id: AreaId) => WORLD.areas.find((a) => a.id === id)!;
const base = CollisionGrid.fromGround(WORLD.ground, TILE);

/** Walkable tiles reachable from (sx, sy), staying inside `rect`. */
function reachable(sx: number, sy: number, rect: TileRect, grid: CollisionGrid = base): Set<number> {
  const seen = new Set<number>();
  const q: [number, number][] = [[sx, sy]];
  if (grid.isSolidTile(sx, sy)) return seen;
  seen.add(sy * MAP_COLS + sx);
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < rect.x || ny < rect.y || nx >= rect.x + rect.w || ny >= rect.y + rect.h) continue;
      const k = ny * MAP_COLS + nx;
      if (seen.has(k) || grid.isSolidTile(nx, ny)) continue;
      seen.add(k);
      q.push([nx, ny]);
    }
  }
  return seen;
}

/** A sim with everything open: every stage, every franchise bought. */
function everythingOpen(): SimWorld {
  const sim = new SimWorld(WORLD, 3);
  sim.business.money = 1e30;
  sim.business.totalWalks = 5;
  sim.openStage(STAGE.espacio);
  sim.openEveryPlace();
  return sim;
}

describe('the map', () => {
  it('holds every area once, in a fixed cell no bigger than MAX_AREA_TILES', () => {
    expect(WORLD.ground).toHaveLength(MAP_ROWS);
    for (const row of WORLD.ground) expect(row).toHaveLength(MAP_COLS);
    expect(WORLD.areas.map((a) => a.id).sort()).toEqual([...AREA_IDS].sort());
    expect(WORLD.districts.map((d) => d.id).sort()).toEqual(Object.keys(DISTRICTS).sort());
    for (const id of AREA_IDS) {
      expect(AREA_SIZE[id].w, id).toBeLessThanOrEqual(MAX_AREA_TILES);
      expect(AREA_SIZE[id].h, id).toBeLessThanOrEqual(MAX_AREA_TILES);
    }
    for (const id of BARRIO_IDS) expect(AREA_SIZE[id], id).toEqual({ w: AREA_W, h: AREA_H });
  });

  it('is baked lazily in chunks that never pass the 4096 px texture limit', () => {
    // The map as a whole is far too big for one texture: render/GroundChunks.ts bakes
    // CHUNK x CHUNK tile squares (bakeRegion), clipped to the map.
    expect(MAP_COLS * TILE).toBeGreaterThan(4096);
    expect(CHUNK * TILE).toBeLessThanOrEqual(4096);
    let chunks = 0;
    for (let cy = 0; cy * CHUNK < MAP_ROWS; cy++)
      for (let cx = 0; cx * CHUNK < MAP_COLS; cx++) {
        const w = Math.min(CHUNK, MAP_COLS - cx * CHUNK);
        const h = Math.min(CHUNK, MAP_ROWS - cy * CHUNK);
        expect(w * TILE).toBeLessThanOrEqual(4096);
        expect(h * TILE).toBeLessThanOrEqual(4096);
        chunks++;
      }
    expect(chunks).toBeGreaterThan(1);
    // A zone (what the camera may show at once) is a handful of chunks.
    for (const id of AREA_IDS) {
      const z = zoneRect(zoneOf(id));
      expect(Math.ceil(z.w / CHUNK) * Math.ceil(z.h / CHUNK), id).toBeLessThanOrEqual(24);
    }
  });

  it('keeps Villa del Parque and Palermo exactly as they were (but for the level crossings)', () => {
    const ba = WORLD.ground.slice(0, 42).map((row) => row.slice(0, 149));
    // FNV-1a of the 149x42 ground. Changed on purpose twice:
    //  - '49d3a350' -> '17d141ae': the Buenos Aires landmarks (world/baLandmarks.ts) repaint the
    //    traffic-free vertical streets between blocks;
    //  - '17d141ae' -> '1b2983ee': the rails strip between Villa and Palermo (x 72-76) got level
    //    crossings ('r', walkable) on the avenue rows 13-15 and 39-41, so you walk from one barrio
    //    into the other. Only rail tiles changed ('r' back to 'R' gives the old hash); no block,
    //    door, lane or district rect moved.
    const hash = (text: string) => {
      let h = 0x811c9dc5;
      for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
      return h.toString(16);
    };
    expect(hash(ba.join('\n'))).toBe('1b2983ee');
    expect(hash(ba.map((r) => r.replace(/r/g, 'R')).join('\n'))).toBe('17d141ae');
    expect(areaDef('villa')).toEqual({ id: 'villa', rect: { x: 0, y: 0, w: 74, h: 42 }, spawn: { x: 14.5, y: 12 }, stop: { x: 21.4, y: 12.6 } });
    expect(areaDef('palermo')).toEqual({
      id: 'palermo', rect: { x: 75, y: 0, w: 74, h: 42 }, spawn: { x: 96.5, y: 12 }, stop: { x: 98.4, y: 12.6 },
    });
    expect(WORLD.districts.slice(0, 3)).toEqual([
      { id: 'villa', rects: [{ x: 0, y: 0, w: 49, h: 29 }] },
      { id: 'cuadra', rects: [{ x: 49, y: 0, w: 23, h: 42 }, { x: 0, y: 29, w: 49, h: 13 }] },
      { id: 'palermo', rects: [{ x: 77, y: 0, w: 72, h: 42 }] },
    ]);
    expect(WORLD.lanes.slice(0, 8).map((l) => [l.y, l.dir, l.x0, l.x1])).toEqual([
      [2.1, 1, 0, 72], [14.6, -1, 0, 72], [27.6, 1, 0, 72], [40.6, -1, 0, 72],
      [2.1, 1, 77, 149], [14.6, -1, 77, 149], [27.6, 1, 77, 149], [40.6, -1, 77, 149],
    ]);
    expect(WORLD.spawn).toEqual({ x: 14.5, y: 12 });
    // Villa's and Palermo's 16 blocks come first, untouched.
    const baBlocks = WORLD.blocks.filter((b) => b.y < 42 && b.x < 149);
    expect(baBlocks.length).toBe(16);
    expect(WORLD.blocks.slice(0, 16)).toEqual(baBlocks);
  });

  it('Buenos Aires landmarks only take street strips, and every block loop stays walkable', () => {
    for (const l of BA_LANDMARKS) {
      const r = stencilRect(l);
      for (const b of WORLD.blocks) {
        const overlap = b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y;
        expect(overlap, `${l.name} over block ${b.x},${b.y}`).toBe(false);
      }
    }
    for (const b of WORLD.blocks.filter((bl) => bl.y < 42 && bl.x < 149)) expect(checkRoute(blockLoop(b), base).ok, `loop ${b.x},${b.y}`).toBe(true);
  });

  it('walls every area off, except CABA barrios that touch (and the rails between them)', () => {
    for (let y = 0; y < MAP_ROWS; y++)
      for (let x = 0; x < MAP_COLS; x++) {
        if (areaOfTile(x, y)) continue;
        const c = WORLD.ground[y]![x]!;
        const rail = x >= RAIL.x && x < RAIL.x + RAIL.w && y >= RAIL.y0 && y < RAIL.y1;
        expect(SOLID_GROUND.includes(c) || (rail && c === 'r'), `${x},${y} '${c}'`).toBe(true);
      }
    for (const id of AREA_IDS) {
      if (id === 'villa' || id === 'palermo') continue;
      expect(areaDef(id).rect, id).toEqual(areaRect(id));
    }
    // Only CABA barrios share the 'caba' zone; everything else is its own island.
    for (const id of AREA_IDS) expect(zoneOf(id) === 'caba', id).toBe((BARRIO_IDS as readonly string[]).includes(id));
  });

  it.each(AREA_IDS.map((id) => [id]))('%s: spawn, stop and every door are reachable from the spawn', (id) => {
    const a = areaDef(id);
    const sx = Math.floor(a.spawn.x);
    const sy = Math.floor(a.spawn.y);
    const seen = reachable(sx, sy, a.rect);
    expect(seen.size, 'spawn is walkable').toBeGreaterThan(0);
    expect(seen.has(Math.floor(a.stop.y) * MAP_COLS + Math.floor(a.stop.x)), 'stop').toBe(true);
    let doors = 0;
    for (const block of WORLD.blocks)
      for (const b of block.buildings) {
        if (!RESIDENTIAL.includes(b.kind)) continue;
        const d = doorSpot(block.y, block.h, b.x, b.door);
        const tx = Math.floor(d.x / TILE);
        const ty = Math.floor(d.y / TILE);
        if (!inRect(a.rect, tx, ty)) continue;
        doors++;
        expect(seen.has(ty * MAP_COLS + tx), `door at ${tx},${ty}`).toBe(true);
      }
    expect(doors, 'clients to walk for').toBeGreaterThan(4);
  });

  it('country districts mirror their CityDef; old cities are districts of their country', () => {
    for (const c of CITIES) {
      expect(DISTRICTS[c.id].stage, c.id).toBe(c.stage);
      expect(DISTRICTS[c.id].payMul, c.id).toBe(c.payMul);
      expect(DISTRICTS[c.id].area).toBe(c.id);
      // Argentina's interior is home (the first world); every other country is Sudamérica.
      expect(ATLAS[c.id].world, c.id).toBe(c.id === 'argentina' ? 'buenosaires' : 'sudamerica');
    }
    for (const [old, country] of Object.entries(LEGACY_CITY_AREA)) {
      expect(DISTRICTS[old as keyof typeof DISTRICTS].area, old).toBe(country);
      const d = WORLD.districts.find((x) => x.id === old)!;
      expect(d.anchor, old).toBeDefined();
      for (const r of d.rects) expect(inRect(areaDef(country).rect, r.x, r.y), old).toBe(true);
    }
  });
});

describe('Buenos Aires is one city', () => {
  it('every CABA barrio is walkable from Villa del Parque once open (and only once open)', () => {
    const sim = everythingOpen();
    const v = areaDef('villa');
    const seen = reachable(Math.floor(v.spawn.x), Math.floor(v.spawn.y), CABA_RECT, sim.grid);
    for (const id of BARRIO_IDS) {
      const a = areaDef(id);
      expect(seen.has(Math.floor(a.spawn.y) * MAP_COLS + Math.floor(a.spawn.x)), id).toBe(true);
    }
    // Early on, the fences hold: from Villa you can't walk into Palermo or Caballito.
    const early = new SimWorld(WORLD, 3);
    early.openStage(STAGE.cuadra);
    const near = reachable(Math.floor(v.spawn.x), Math.floor(v.spawn.y), CABA_RECT, early.grid);
    for (const id of ['palermo', 'caballito'] as const) {
      const a = areaDef(id);
      expect(near.has(Math.floor(a.spawn.y) * MAP_COLS + Math.floor(a.spawn.x)), id).toBe(false);
    }
  });

  it('walks from Villa over the level crossing into Palermo, and down into Caballito', () => {
    const sim = everythingOpen();
    sim.events.length = 0;
    // Avenue row 14, west of the rails, heading east.
    sim.placeWalker({ x: 64.5 * TILE, y: 14.5 * TILE });
    expect(sim.area).toBe('villa');
    for (let s = 0; s < 8 && sim.area === 'villa'; s += DT) sim.step(DT, { target: null, dir: { x: 1, y: 0 } });
    expect(sim.area).toBe('palermo');
    expect(sim.events.find((e) => e.type === 'enterArea')).toMatchObject({ area: 'palermo', from: 'villa' });
    expect(sim.events.some((e) => e.type === 'travel')).toBe(false);
    // A street column of Villa that runs on south into Caballito.
    let col = -1;
    for (let x = 2; x < 70 && col < 0; x++) {
      let ok = true;
      for (let y = 36; y < 50 && ok; y++) ok = !sim.grid.isSolidTile(x, y);
      if (ok) col = x;
    }
    expect(col).toBeGreaterThanOrEqual(0);
    sim.placeWalker({ x: (col + 0.5) * TILE, y: 36.5 * TILE });
    expect(sim.area).toBe('villa');
    for (let s = 0; s < 8 && sim.area === 'villa'; s += DT) sim.step(DT, { target: null, dir: { x: 0, y: 1 } });
    expect(sim.area).toBe('caballito');
  });

  it('picks the vehicle by distance: walk or colectivo in CABA, tren/remís north, plane abroad, rocket to space', () => {
    expect(vehicleFor('villa', 'palermo')).toBe('colectivo');
    expect(['tren', 'remis']).toContain(vehicleFor('villa', 'tigre'));
    expect(vehicleFor('villa', 'brasil')).toBe('plane');
    expect(vehicleFor('brasil', 'chile')).toBe('plane');
    expect(vehicleFor('villa', 'luna')).toBe('rocket');
  });
});

describe('travel between places', () => {
  it('opens each place with its rule: Palermo with its gate, the rest bought one at a time', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.business.money = 1e30;
    expect(sim.openAreas()).toEqual(['villa']);
    expect(sim.canTravel()).toBe(false);
    // Stages alone open only Villa and Palermo now; every other place is bought.
    for (const stage of [STAGE.cuadra, STAGE.empleados, STAGE.palermo, STAGE.agencia, STAGE.nordelta]) {
      sim.openStage(stage);
      expect(sim.openAreas(), `stage ${stage}`).toEqual(stage >= STAGE.palermo ? ['villa', 'palermo'] : ['villa']);
    }
    // The original order remains a valid path through the network.
    sim.openStage(STAGE.clones);
    for (const a of PLACE_CHAIN) {
      if (a === 'palermo') {
        if (hasRule(a)) earnGoal(sim, a);
        expect(sim.buyInfra(a)).toBe('ok');
        continue;
      }
      expect(sim.canBuyPlace(a), a).toBe('ok');
      expect(sim.buyPlace(a), a).toBe('ok');
      expect(sim.areaOpen(a), a).toBe(true);
      expect(sim.buyPlace(a), a).toBe('max');
      // Its pioneer goal first (M2), then the inauguration.
      expect(sim.buyInfra(a), a).toBe('locked');
      if (hasRule(a)) earnGoal(sim, a);
      expect(sim.buyInfra(a), a).toBe('ok');
    }
    expect(sim.areaOpen('luna')).toBe(false);
    sim.openStage(STAGE.espacio);
    expect(sim.areaOpen('luna')).toBe(true);
    // Mars: with a rocket.
    expect(sim.areaOpen('marte')).toBe(false);
    (sim.business.upgrades as Record<string, number>)['cohete'] = 1;
    expect(sim.areaOpen('marte')).toBe(true);
  });

  it('a place is locked until its stage, and costs its price', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.palermo);
    expect(sim.canBuyPlace('caballito')).toBe('money');
    expect(sim.canBuyPlace('recoleta')).toBe('locked');
    expect(sim.placeLock('recoleta')).toEqual({ stage: STAGE.agencia });
    sim.business.money = placeCost('caballito');
    expect(sim.buyPlace('caballito')).toBe('ok');
    expect(sim.business.money).toBe(0);
    expect(sim.events.some((e) => e.type === 'city' && e.city === 'caballito')).toBe(true);
    expect(sim.closedRects().some((c) => c.district === 'caballito')).toBe(false);
  });

  it('takes either line to Microcentro and protects the other pioneer goals at the gate', () => {
    for (const via of ['palermo', 'caballito'] as const) {
      const s = new SimWorld(WORLD, 1);
      s.openStage(STAGE.agencia);
      s.business.money = 1e25;
      expect(s.canBuyPlace('microcentro')).toBe('locked');
      if (via === 'caballito') expect(s.buyPlace(via)).toBe('ok');
      earnGoal(s, via);
      expect(s.buyInfra(via)).toBe('ok');
      expect(s.buyPlace('microcentro')).toBe('ok');
      expect(s.gateMissing()).toEqual(expect.arrayContaining(['infra:belgrano','infra:recoleta']));
    }
  });

  it('needs a destination once there is more than one place to go', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.empleados);
    sim.business.money = 1e9;
    expect(sim.buyPlace('caballito')).toBe('ok');
    expect(sim.openAreas()).toEqual(['villa', 'caballito']);
    expect(sim.travel()).toBe(true);
    expect(sim.area).toBe('caballito');
    sim.openStage(STAGE.palermo);
    expect(sim.travel()).toBe(false);
    expect(sim.travel('caballito')).toBe(false);
    expect(sim.travel('uruguay')).toBe(false);
    expect(sim.travel('palermo')).toBe(true);
    expect(sim.area).toBe('palermo');
  });

  it('goes to every open place and back', () => {
    const sim = everythingOpen();
    for (const id of sim.openAreas()) {
      if (id === 'villa') continue;
      expect(sim.travel(id), id).toBe(true);
      expect(sim.area).toBe(id);
      const a = areaDef(id);
      expect(sim.walker.pos).toEqual({ x: a.spawn.x * TILE, y: a.spawn.y * TILE });
      const ev = sim.events.filter((e) => e.type === 'travel').pop();
      expect(ev).toMatchObject({ type: 'travel', area: id, lostDogs: 0 });
      expect(sim.travel('villa')).toBe(true);
      expect(sim.area).toBe('villa');
    }
  });

  it('dogs on the leash go home unpaid when you fly off', () => {
    const sim = everythingOpen();
    sim.unlockAllClients();
    const c = sim.clients.find((cl) => cl.area === 'villa' && cl.status === 'available')!;
    for (let i = 0; i < 60 * 30 && sim.dogs.length === 0; i++) sim.step(DT, { target: c.door, dir: null });
    expect(sim.dogs.length).toBeGreaterThan(0);
    for (const d of sim.dogs) d.walked = d.required;
    const money = sim.business.money;
    sim.events.length = 0;
    expect(sim.travel('brasil')).toBe(true);
    expect(sim.business.money).toBe(money);
    expect(sim.dogs).toHaveLength(0);
    const ev = sim.events.find((e) => e.type === 'travel');
    expect(ev).toMatchObject({ area: 'brasil' });
    expect(ev && ev.type === 'travel' && ev.lostDogs).toBeGreaterThan(0);
    expect(ev && ev.type === 'travel' && ev.lostPay).toBeGreaterThan(0);
    expect(sim.clients.filter((cl) => cl.status === 'walking')).toHaveLength(0);
  });

  it('gives every place clients of its own district, with contiguous ids', () => {
    const sim = new SimWorld(WORLD, 1);
    for (const id of AREA_IDS) expect(sim.clients.some((c) => c.area === id), id).toBe(true);
    sim.clients.forEach((c, i) => expect(c.id).toBe(i + 1));
    // Villa del Parque's clients keep their ids (saves store walks by client id).
    const villa = sim.clients.filter((c) => c.district === 'villa');
    expect(villa[0]!.id).toBe(1);
  });
});
