import type Phaser from 'phaser';
import { TILE, type LocationDef, type TileRect } from '../world/types';
import { STAGE } from '../config/stages';
import { DEPTH } from './layers';
import { bakeRegion, bakeRegionSteps } from './worldBaker';
import { HD, halveFrames } from '../art/hdArt';

/**
 * The static map, baked lazily in square chunks of CHUNK tiles (a texture
 * each, far under the 4096 px limit). Load the starting area and its walking
 * neighbours before Play. During play, keep the last complete texture while
 * its replacement is painted in slices. Evict distant chunks first (LRU).
 */

export const CHUNK = 64;

/** A rect in world px (like Phaser's camera worldView). */
export interface PxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** Most chunks kept as textures (64 x 64 tiles = 4 MB each). */
// HD chunks hold 4x the pixels (2048px a side): keep fewer.
const MAX_CHUNKS = HD ? 10 : 24;
/** Soft deadline in ms. An individual drawing operation or upload can run longer. */
const IDLE_BUDGET = 6;

interface Chunk {
  key: string;
  cx: number;
  cy: number;
  stage: number;
  image: Phaser.GameObjects.Image;
  used: number;
}

export interface BakeStats {
  /** Chunks baked so far, and the time it took (ms). */
  baked: number;
  total: number;
  /** Slowest single chunk, and the last synchronous (blocking) bake of a frame. */
  max: number;
  lastSync: number;
  /** Chunks held right now. */
  held: number;
  /** Biggest texture side ever made, px. */
  maxSide: number;
}

export class GroundChunks {
  private readonly chunks = new Map<string, Chunk>();
  private pending?: { key: string; steps: ReturnType<typeof bakeRegionSteps>; ms: number };
  private stage = 0;
  private frame = 0;
  readonly stats: BakeStats = { baked: 0, total: 0, max: 0, lastSync: 0, held: 0, maxSide: 0 };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly loc: LocationDef,
  ) {}

  setStage(stage: number): void {
    // The first change to the static artwork in bakeRegion is at Nordelta.
    const art = stage < STAGE.nordelta ? STAGE.paseador : stage;
    if (this.stage !== art) this.pending = undefined;
    this.stage = art;
  }

  /**
   * Return true when every visible chunk has a texture. During travel the
   * arrival screen covers missing tiles. Walking into an uncached chunk
   * still needs an immediate bake to avoid holes in the map.
   */
  update(views: readonly PxRect[], prefetch: readonly TileRect[], keep: TileRect, arriving = false): boolean {
    this.frame++;
    const loading = this.frame === 1;
    const start = performance.now();
    const before = this.stats.baked;
    const deadline = start + IDLE_BUDGET;
    const seen = new Set<string>();
    let missing: [number, number] | undefined;
    let refresh: [number, number] | undefined;
    const visible = views.flatMap((v) => this.cover({ x: v.x / TILE - 1, y: v.y / TILE - 1, w: v.width / TILE + 2, h: v.height / TILE + 2 }));
    for (const coord of visible) {
      const k = key(...coord);
      if (seen.has(k)) continue;
      seen.add(k);
      const c = this.chunks.get(k);
      if (c) {
        c.used = this.frame;
        if (c.stage !== this.stage) refresh ??= coord;
      } else if (arriving && !loading) {
        missing ??= coord;
      } else {
        this.bake(...coord);
      }
    }
    if (this.stats.baked !== before) this.stats.lastSync = performance.now() - start;

    // Prioritise the destination, then visible upgrades, then nearby streets.
    let next = missing ?? refresh;
    if (!next) {
      outer: for (const r of prefetch)
        for (const coord of this.cover(r)) {
          const k = key(...coord);
          if (seen.has(k)) continue;
          if (seen.size >= MAX_CHUNKS) break outer;
          seen.add(k);
          if (this.chunks.get(k)?.stage === this.stage) continue;
          if (loading) this.bake(...coord);
          else {
            next = coord;
            break outer;
          }
        }
    }
    if (!next) this.pending = undefined;
    else if (performance.now() < deadline) this.advance(...next, deadline);
    this.evict(keep);
    return !missing || visible.every((coord) => this.chunks.has(key(...coord)));
  }

  private advance(cx: number, cy: number, deadline: number): void {
    const k = key(cx, cy);
    if (this.pending?.key !== k) {
      const region = { x: cx * CHUNK, y: cy * CHUNK, w: CHUNK, h: CHUNK };
      this.pending = { key: k, steps: bakeRegionSteps(this.loc, this.stage, region), ms: 0 };
    }
    const job = this.pending;
    const start = performance.now();
    do {
      const step = job.steps.next();
      if (step.done) {
        this.pending = undefined;
        this.install(cx, cy, step.value, job.ms + performance.now() - start);
        return;
      }
    } while (performance.now() < deadline);
    job.ms += performance.now() - start;
  }

  /** Bake every chunk of `r` now (tests, the gallery, a forced refresh). */
  bakeAll(r: TileRect): void {
    for (const [cx, cy] of this.cover(r)) this.bake(cx, cy);
  }

  /** Chunk coords covering a tile rect, clipped to the map. */
  private cover(r: TileRect): [number, number][] {
    const cols = Math.ceil(this.loc.ground[0]!.length / CHUNK);
    const rows = Math.ceil(this.loc.ground.length / CHUNK);
    const out: [number, number][] = [];
    const x0 = Math.max(0, Math.floor(r.x / CHUNK));
    const y0 = Math.max(0, Math.floor(r.y / CHUNK));
    const x1 = Math.min(cols - 1, Math.floor((r.x + r.w - 1) / CHUNK));
    const y1 = Math.min(rows - 1, Math.floor((r.y + r.h - 1) / CHUNK));
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) out.push([cx, cy]);
    return out;
  }

  private bake(cx: number, cy: number): void {
    const t0 = performance.now();
    const k = key(cx, cy);
    const region = { x: cx * CHUNK, y: cy * CHUNK, w: CHUNK, h: CHUNK };
    if (this.pending?.key === k) this.pending = undefined;
    const canvas = bakeRegion(this.loc, this.stage, region);
    this.install(cx, cy, canvas, performance.now() - t0);
  }

  private install(cx: number, cy: number, canvas: HTMLCanvasElement, paintMs: number): void {
    const t0 = performance.now();
    const k = key(cx, cy);
    const textures = this.scene.textures;
    const tex = `${k}-${this.stage}`;
    const old = this.chunks.get(k);
    if (textures.exists(tex)) textures.remove(tex);
    // Static chunks never need CanvasTexture's editable ImageData copy (16 MiB in HD).
    const texture = textures.create(tex, canvas)!;
    texture.add('__BASE', 0, 0, 0, canvas.width, canvas.height);
    if (HD) halveFrames(texture);
    if (old) {
      const prev = old.image.texture.key;
      old.image.setTexture(tex);
      if (prev !== tex && textures.exists(prev)) textures.remove(prev);
      old.stage = this.stage;
      old.used = this.frame;
    } else {
      const image = this.scene.add.image(cx * CHUNK * TILE, cy * CHUNK * TILE, tex).setOrigin(0, 0).setDepth(DEPTH.world);
      this.chunks.set(k, { key: k, cx, cy, stage: this.stage, image, used: this.frame });
    }
    const ms = paintMs + performance.now() - t0;
    this.stats.baked++;
    this.stats.total += ms;
    this.stats.max = Math.max(this.stats.max, ms);
    this.stats.held = this.chunks.size;
    this.stats.maxSide = Math.max(this.stats.maxSide, canvas.width, canvas.height);
  }

  /** Over budget: drop the least recently seen chunks outside `keep`. */
  private evict(keep: TileRect): void {
    if (this.chunks.size <= MAX_CHUNKS) return;
    const inKeep = (c: Chunk) => {
      const x = c.cx * CHUNK;
      const y = c.cy * CHUNK;
      return x < keep.x + keep.w && x + CHUNK > keep.x && y < keep.y + keep.h && y + CHUNK > keep.y;
    };
    const victims = [...this.chunks.values()].filter((c) => c.used < this.frame).sort((a, b) => Number(inKeep(a)) - Number(inKeep(b)) || a.used - b.used);
    for (const c of victims) {
      if (this.chunks.size <= MAX_CHUNKS) break;
      const tex = c.image.texture.key;
      c.image.destroy();
      if (this.scene.textures.exists(tex)) this.scene.textures.remove(tex);
      this.chunks.delete(c.key);
    }
    this.stats.held = this.chunks.size;
  }

  destroy(): void {
    this.pending = undefined;
    for (const c of this.chunks.values()) {
      const tex = c.image.texture.key;
      c.image.destroy();
      if (this.scene.textures.exists(tex)) this.scene.textures.remove(tex);
    }
    this.chunks.clear();
  }
}

const key = (cx: number, cy: number) => `ground-${cx}-${cy}`;
