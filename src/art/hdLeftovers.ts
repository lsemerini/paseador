import { HD } from './hdArt';

/**
 * Dev-only audit of the HD conversion (art/hdArt.ts): every piece of 16px art still drawn in HD (Scale2x'd or not)
 * is noted here with a key and the area it was seen in, so fixers and verifiers can measure what is left instead
 * of guessing. Exposed as window.__hdLeftovers (dev builds with HD on; a no-op otherwise):
 *   __hdLeftovers.scan(all?) record the 16px sprites on screen now (world scene: inside the camera, or anywhere with
 *                           all; other scenes: by scene key)
 *   __hdLeftovers.dump()   [{ domain, key, n, areas: { area: n } }], most frequent first
 *   __hdLeftovers.reset()
 * Baked art (render/worldBaker.ts) is noted while chunks bake: n counts distinct places (tile positions).
 * Domains: ground, building, styled, tower, landmark, roof, sign, draw (any other 16px canvas or PNG the bake
 * swapped for its Scale2x copy, labelled by its cache key), sprite:<source> (textures Scale2x'd at load).
 */
export const AUDIT = HD && import.meta.env.DEV;

interface Rec {
  domain: string;
  key: string;
  n: number;
  areas: Record<string, number>;
}

// Kept on globalThis: after hot reloads Vite can hold two copies of this module; they must share the registry.
interface Shared {
  REG: Map<string, Rec>;
  SEEN: Set<string>;
  /** Texture key -> where its 16px art came from (sheet, painted, png, upright). */
  SMOOTHED: Map<string, string>;
  LABELS: WeakMap<object, string>;
  areaOf: (tx: number, ty: number) => string | null;
}
const G = globalThis as { __paseadorHdLeft?: Shared };
const S: Shared = (G.__paseadorHdLeft ??= { REG: new Map(), SEEN: new Set(), SMOOTHED: new Map(), LABELS: new WeakMap(), areaOf: () => null });
const { REG, SEEN, SMOOTHED, LABELS } = S;
const areaOf = (tx: number, ty: number): string | null => S.areaOf(tx, ty);
let quiet = 0;

/** How to name the area of a tile (set by the world baker, which knows the map). */
export function setLeftoverAreas(f: (tx: number, ty: number) => string | null): void {
  S.areaOf = f;
}

/** Note one piece of 16px art at tile (tx, ty) (no tile: counted once per key). */
export function noteLeftover(domain: string, key: string, tx?: number, ty?: number): void {
  if (!AUDIT || quiet) return;
  const where = tx === undefined || ty === undefined ? '' : `${Math.floor(tx)},${Math.floor(ty)}`;
  const id = `${domain}|${key}`;
  if (SEEN.has(`${id}@${where}`)) return;
  SEEN.add(`${id}@${where}`);
  const area = tx === undefined || ty === undefined ? '-' : (areaOf(Math.floor(tx), Math.floor(ty)) ?? 'none');
  let r = REG.get(id);
  if (!r) REG.set(id, (r = { domain, key, n: 0, areas: {} }));
  r.n++;
  r.areas[area] = (r.areas[area] ?? 0) + 1;
}

/** Stop noting generic draws while art that a later HD pass covers is laid down (true/false nest). */
export function leftoverQuiet(on: boolean): void {
  if (AUDIT) quiet += on ? 1 : -1;
}

/** Name a cached 16px canvas (its bake cache key) so generic draws of it are reported by name. */
export function labelArt<T extends object>(c: T, label: string): T {
  if (AUDIT) LABELS.set(c, label);
  return c;
}

/** The name of a 16px source drawn by the bake (its label, a PNG's file name, else its size). */
export function artLabel(src: object): string {
  const l = LABELS.get(src);
  if (l) return l;
  if (typeof HTMLImageElement !== 'undefined' && src instanceof HTMLImageElement) return `png:${/([^/?]+?)(?:\.png)?(?:\?.*)?$/.exec(src.src)?.[1] ?? '?'}`;
  const c = src as { width?: number; height?: number };
  return `canvas:${c.width}x${c.height}`;
}

/** A texture was made from 16px art and Scale2x'd (source: sheet, painted, png, upright). */
export function noteSmoothTexture(key: string, source: string): void {
  if (AUDIT) SMOOTHED.set(key, source);
}

interface Obj {
  texture?: { key: string };
  visible?: boolean;
  alpha?: number;
  x: number;
  y: number;
  list?: Obj[];
  getBounds?: () => { x: number; y: number; width: number; height: number };
}
interface SceneLike {
  sys: { settings: { key: string }; displayList: { list: Obj[] } };
  cameras: { main: { worldView: { x: number; y: number; width: number; height: number } } };
}
let SCANNED = new WeakSet<object>();

/** Note the 16px sprites shown now (all: anywhere in the world scene, not only inside the camera). */
function scan(all = false): number {
  const game = (window as { __paseador?: { scene: { getScenes: (active: boolean) => SceneLike[] } } }).__paseador;
  if (!game) return 0;
  let n = 0;
  for (const sc of game.scene.getScenes(true)) {
    const world = sc.sys.settings.key === 'world';
    const v = sc.cameras.main.worldView;
    const walk = (list: Obj[]) => {
      for (const o of list) {
        if (o.list) walk(o.list);
        if (!o.texture || o.visible === false || o.alpha === 0 || SCANNED.has(o)) continue;
        const src = SMOOTHED.get(o.texture.key);
        if (!src) continue;
        if (world && !all && (o.x < v.x - 32 || o.x > v.x + v.width + 32 || o.y < v.y - 32 || o.y > v.y + v.height + 64)) continue;
        SCANNED.add(o);
        const key = o.texture.key;
        const id = `sprite:${src}|${key}`;
        let r = REG.get(id);
        if (!r) REG.set(id, (r = { domain: `sprite:${src}`, key, n: 0, areas: {} }));
        const area = world ? (areaOf(Math.floor(o.x / 16), Math.floor(o.y / 16)) ?? 'none') : sc.sys.settings.key;
        r.n++;
        r.areas[area] = (r.areas[area] ?? 0) + 1;
        n++;
      }
    };
    walk(sc.sys.displayList.list);
  }
  return n;
}

if (AUDIT && typeof window !== 'undefined') {
  (window as { __hdLeftovers?: unknown }).__hdLeftovers = {
    scan,
    dump: () => [...REG.values()].sort((a, b) => b.n - a.n),
    smoothedTextures: () => Object.fromEntries(SMOOTHED),
    reset: () => {
      REG.clear();
      SEEN.clear();
      SCANNED = new WeakSet();
    },
  };
}
