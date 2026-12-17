import type Phaser from 'phaser';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { STAGE } from '../src/config/stages';
import { landmarkOffset } from '../src/render/hdFacades';
import { CHUNK, GroundChunks } from '../src/render/GroundChunks';
import { TILE, type LocationDef } from '../src/world/types';

const paint = vi.hoisted(() => ({ now: 0, step: 0 }));

vi.mock('../src/render/worldBaker', () => ({
  *bakeRegionSteps() {
    paint.now += paint.step;
    yield;
    return { width: CHUNK * TILE, height: CHUNK * TILE };
  },
  bakeRegion: () => ({ width: CHUNK * TILE, height: CHUNK * TILE }),
}));

beforeEach(() => {
  paint.now = paint.step = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => paint.now);
});

afterEach(() => vi.restoreAllMocks());

function makeGround() {
  const scene = {
    textures: {
      exists: () => false,
      create: () => ({ add: vi.fn() }),
    },
    add: {
      image: (_x: number, _y: number, key: string) => ({
        texture: { key },
        setOrigin() { return this; },
        setDepth() { return this; },
        setTexture(key: string) { this.texture.key = key; },
      }),
    },
  };
  const loc: LocationDef = {
    id: 'test', ground: ['.'.repeat(CHUNK * 5)], spawn: { x: 0, y: 0 },
    blocks: [], props: [], lanes: [], plazas: [], areas: [], districts: [],
  };
  return new GroundChunks(scene as unknown as Phaser.Scene, loc);
}

const view = { x: 8, y: 8, width: 32, height: 32 };
const zone = { x: 0, y: 0, w: CHUNK * 5, h: 1 };

it('loads overlapping starting areas once and limits later prefetch to one chunk per frame', () => {
  const ground = makeGround();
  const near = [{ ...zone, w: CHUNK * 2 }, { ...zone, x: CHUNK, w: CHUNK * 2 }];
  ground.update([view], near, zone);
  expect(ground.stats.baked).toBe(3);
  ground.update([view], near, zone);
  expect(ground.stats.baked).toBe(3);
  ground.update([view], [zone], zone);
  expect(ground.stats.baked).toBe(4);
});

it('keeps the starting artwork through Agencia and replaces it at Nordelta', () => {
  const ground = makeGround();
  for (let stage = STAGE.paseador; stage <= STAGE.agencia; stage++) {
    ground.setStage(stage);
    ground.update([view], [], zone);
  }
  expect(ground.stats.baked).toBe(1);
  ground.setStage(STAGE.nordelta);
  ground.update([view], [], zone);
  expect(ground.stats.baked).toBe(2);
  expect(ground.stats.held).toBe(1);
});

it('keeps visible artwork during a refresh and discards unfinished work when a newer era starts', () => {
  const ground = makeGround();
  ground.update([view], [], zone);
  paint.step = 10;
  for (const stage of [STAGE.nordelta, STAGE.robots]) {
    ground.setStage(stage);
    expect(ground.update([view], [], zone)).toBe(true);
    expect(ground.stats.baked).toBe(1);
  }
  ground.update([view], [], zone);
  expect(ground.stats.baked).toBe(2);
  expect(ground.stats.held).toBe(1);
});

it('prioritises both visible destination chunks over background work and finishes before revealing them', () => {
  const ground = makeGround();
  const destination = { ...view, x: CHUNK * TILE * 3 - 16 };
  ground.update([view], [], zone);
  paint.step = 10;
  ground.update([view], [zone], zone);
  expect(ground.stats.baked).toBe(1);
  for (const ready of [false, false, false, true]) {
    expect(ground.update([destination], [zone], zone, true)).toBe(ready);
  }
  expect(ground.stats.baked).toBe(3);
  expect(ground.update([view], [], zone, true)).toBe(true);
  expect(ground.stats.baked).toBe(3);
});

it('uses measured positions only for matching HD images', () => {
  expect(landmarkOffset('rioBackdrop@144,342/', { width: 2304, height: 192 })).toEqual({ x: 0, y: 0 });
  expect(landmarkOffset('rioBackdrop@144,342/', { width: 2304, height: 194 })).toBeUndefined();
  expect(landmarkOffset('unknown', { width: 2304, height: 192 })).toBeUndefined();
});
