import { LOCAL } from '../config/local';
import { DISTRICTS, type AreaId, type DistrictId } from '../config/stages';
import { CRATER_IDS, isCrater } from '../config/craters';
import { TILE, type BlockDef } from '../world/types';
import { areaAt, districtAt, districtOpen } from './clients';
import { findPath } from './nav';
import { checkRoute } from './route';
import type { Vec } from './vec';
import type { SimWorld } from './world';

/**
 * Standard circuits (docs/core/07-proposal.md §4.5, M1): the "recorrido de
 * manual" every hire gets by itself once LA LÍNEA is earned. From M3 a
 * standard circuit is a chain of block shapes (loops around blocks along the
 * middle of their veredas, or with ALTURA ida y vuelta lines) built by the
 * generator below.
 */
export interface Circuit {
  /** Stable for a given partition: `<area>:c<group index>`. */
  id: string;
  area: AreaId;
  /** Indices into location.blocks. */
  blocks: number[];
  points: Vec[];
  /** Client ids whose door is on the circuit (SimWorld.clientsOnRoute). */
  doors: number[];
  /** The district of its first block (crater bases have their own on the Moon, never chained with another). */
  district: DistrictId;
}

/** A circuit around a block, along the middle of its veredas. */
export function blockLoop(b: BlockDef): Vec[] {
  const x0 = (b.x - 1) * TILE;
  const x1 = (b.x + b.w + 1) * TILE;
  const y0 = (b.y - 1) * TILE;
  const y1 = (b.y + b.h + 1) * TILE;
  return [{ x: x0, y: y1 }, { x: x1, y: y1 }, { x: x1, y: y0 }, { x: x0, y: y0 }, { x: x0, y: y1 }];
}

/** Every block's loop with its area and district (static per map). */
interface BlockInfo {
  index: number;
  area: AreaId;
  district: DistrictId;
  block: BlockDef;
  points: Vec[];
}
const blockCache = new WeakMap<SimWorld, BlockInfo[]>();
function blockInfo(sim: SimWorld): BlockInfo[] {
  let out = blockCache.get(sim);
  if (out) return out;
  out = sim.location.blocks.map((block, index) => {
    const centre = { x: (block.x + block.w / 2) * TILE, y: (block.y + block.h) * TILE };
    const district = districtAt(sim.location, centre);
    return { index, area: DISTRICTS[district].area, district, block, points: blockLoop(block) };
  });
  blockCache.set(sim, out);
  return out;
}

/** ALTURA (Bolivia's capability) is earned: blocks with no loop give an "ida y vuelta" line. */
const alturaOn = (sim: SimWorld): boolean => sim.business.local.bolivia?.cap === true;

/** Residential doors (clients) of the whole area: static per map, counted once per sim. */
const doorCache = new WeakMap<SimWorld, Map<AreaId, number>>();
function areaDoors(sim: SimWorld, area: AreaId): number {
  let per = doorCache.get(sim);
  if (!per) {
    per = new Map();
    for (const c of sim.clients) per.set(c.area, (per.get(c.area) ?? 0) + 1);
    doorCache.set(sim, per);
  }
  return per.get(area) ?? 0;
}

/** N* (§4.1): clamp(round(doors / 25), 6, 12), doors being the area's residential doors. */
export function nStar(sim: SimWorld, area: AreaId): number {
  return Math.max(6, Math.min(12, Math.round(areaDoors(sim, area) / 25)));
}

/**
 * Extra standard circuits per place on top of N*. The fit may put +2 in a
 * place whose atendida at Completo is under 0.6 (§10.4, "The circuit generator").
 */
export const EXTRA_CIRCUITS: Partial<Record<AreaId, number>> = {};

/** Circuits each inaugurated crater base adds to the Moon (§4.1). */
export const CRATER_CIRCUITS = 2;

function craterBonus(sim: SimWorld, area: AreaId): number {
  if (area !== 'luna') return 0;
  let n = 0;
  for (const c of CRATER_IDS) if (sim.business.local[c]?.infra) n += CRATER_CIRCUITS;
  return n;
}

/** How many circuits the generator aims for: N* + EXTRA_CIRCUITS + 2 per inaugurated crater base. */
export function circuitTarget(sim: SimWorld, area: AreaId): number {
  return nStar(sim, area) + (EXTRA_CIRCUITS[area] ?? 0) + craterBonus(sim, area);
}

/** One walkable shape: a block's loop, or (with ALTURA) its ida y vuelta line. */
interface Shape {
  block: number;
  district: DistrictId;
  /** Closed: first point repeated at the end. */
  points: Vec[];
  doors: number[];
  cx: number;
  cy: number;
}

/** A closed route assignRoute accepts in `area`: its simplified points and doors, or null. */
function accept(sim: SimWorld, area: AreaId, points: readonly Vec[]): { simple: Vec[]; doors: number[] } | null {
  const check = checkRoute(points, sim.grid);
  if (!check.ok || check.points.some((p) => areaAt(sim.location, p) !== area)) return null;
  const doors = [...sim.clientsOnRoute(check.points)];
  return doors.length > 0 ? { simple: check.points, doors } : null;
}

/** A crater's dogs belong to the pioneer until the base's goal is earned. */
function readyCraters(sim: SimWorld, area: AreaId): number {
  return area === 'luna' ? CRATER_IDS.reduce((mask, id, i) => sim.local.goalDone(id) ? mask | (1 << i) : mask, 0) : 0;
}

/** Step 1: one shape per block of the area whose district can take employees. */
function shapesOf(sim: SimWorld, area: AreaId, altura: boolean): Shape[] {
  const out: Shape[] = [];
  for (const info of blockInfo(sim)) {
    if (info.area !== area || !districtOpen(sim.business, info.district)) continue;
    if (isCrater(info.district) && !sim.local.goalDone(info.district)) continue;
    let points = info.points;
    let ok = accept(sim, area, points);
    if (!ok && altura) {
      // Ida y vuelta along the south vereda (doors are on the south side, clients.ts doorSpot),
      // from one tile before the block to one past it, stretched up to four tiles each way.
      const b = info.block;
      const y = (b.y + b.h + 1) * TILE;
      search: for (let sum = 2; sum <= 8; sum++) {
        for (let l = Math.max(1, sum - 4); l <= Math.min(4, sum - 1); l++) {
          const r = sum - l;
          const a = { x: (b.x - l) * TILE, y };
          const line = [a, { x: (b.x + b.w + r) * TILE, y }, { ...a }];
          ok = accept(sim, area, line);
          if (ok) {
            points = line;
            break search;
          }
        }
      }
    }
    if (!ok) continue;
    let cx = 0;
    let cy = 0;
    const n = points.length - 1;
    for (let i = 0; i < n; i++) {
      cx += points[i]!.x / n;
      cy += points[i]!.y / n;
    }
    out.push({ block: info.index, district: info.district, points, doors: ok.doors, cx, cy });
  }
  return out;
}

/** Shapes of an area under the current fences (ALTURA's lines once earned). */
export function shapeCount(sim: SimWorld, area: AreaId): number {
  return generate(sim, area).shapes;
}

/** Step 2: top-most (left-most of ties) first, then always the nearest shape not yet taken. */
function order(shapes: Shape[]): Shape[] {
  if (shapes.length === 0) return [];
  const left = [...shapes];
  let i0 = 0;
  for (let i = 1; i < left.length; i++) {
    const s = left[i]!;
    const t = left[i0]!;
    if (s.cy < t.cy || (s.cy === t.cy && s.cx < t.cx)) i0 = i;
  }
  const out = [left.splice(i0, 1)[0]!];
  while (left.length > 0) {
    const cur = out[out.length - 1]!;
    let bi = 0;
    let bd = Infinity;
    left.forEach((s, i) => {
      const d = Math.hypot(s.cx - cur.cx, s.cy - cur.cy);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    out.push(left.splice(bi, 1)[0]!);
  }
  return out;
}

/**
 * Step 3: cut the order into n groups of about equal doors. A door shared by
 * two shapes counts for the first that reaches it.
 */
function cut(ordered: Shape[], n: number): Shape[][] {
  const seen = new Set<number>();
  const fresh = ordered.map((s) => {
    let k = 0;
    for (const id of s.doors) if (!seen.has(id)) {
      seen.add(id);
      k++;
    }
    return k;
  });
  let toPlace = seen.size;
  let groupsLeft = n;
  const out: Shape[][] = [];
  let cur: Shape[] = [];
  let doors = 0;
  for (let i = 0; i < ordered.length; i++) {
    cur.push(ordered[i]!);
    doors += fresh[i]!;
    const shapesLeft = ordered.length - i - 1;
    if (groupsLeft > 1 && (doors >= toPlace / groupsLeft || shapesLeft <= groupsLeft - 1)) {
      out.push(cur);
      toPlace -= doors;
      groupsLeft--;
      cur = [];
      doors = 0;
    }
  }
  if (cur.length > 0) out.push(cur);
  return out;
}

const same = (a: Vec, b: Vec): boolean => Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5;
function push(out: Vec[], pts: readonly Vec[]): void {
  for (const p of pts) if (!out.length || !same(out[out.length - 1]!, p)) out.push({ x: p.x, y: p.y });
}

/**
 * Step 4: walk each shape in full from its first point, go to the next
 * shape's first point along findPath (radius 5), and after the last shape
 * come back along the same connectors. Falls back to the group's shape with
 * the most doors when the chain fails assignRoute's checks.
 */
function chain(sim: SimWorld, area: AreaId, group: Shape[]): { points: Vec[]; doors: number[]; blocks: number[] } {
  const blocks = group.map((s) => s.block);
  if (group.length > 1) {
    const points: Vec[] = [];
    const connectors: Vec[][] = [];
    for (let i = 0; i < group.length; i++) {
      push(points, group[i]!.points);
      const next = group[i + 1];
      if (!next) break;
      const from = group[i]!.points[0]!;
      const leg = [from, ...findPath(sim.grid, from, next.points[0]!, 5)];
      connectors.push(leg);
      push(points, leg);
    }
    for (let i = connectors.length - 1; i >= 0; i--) push(points, [...connectors[i]!].reverse());
    const ok = accept(sim, area, points);
    if (ok) return { points, doors: ok.doors, blocks };
  }
  let best = group[0]!;
  for (const s of group) if (s.doors.length > best.doors.length) best = s;
  return { points: best.points, doors: best.doors, blocks: [best.block] };
}

/**
 * Split n groups among the districts that have shapes (the Moon): one each,
 * then one at a time to the district with the most doors per group, never
 * more groups than a district has shapes.
 */
function allot(byDistrict: Map<DistrictId, Shape[]>, n: number): Map<DistrictId, number> {
  const doors = new Map<DistrictId, number>();
  for (const [d, list] of byDistrict) {
    const ids = new Set<number>();
    for (const s of list) for (const id of s.doors) ids.add(id);
    doors.set(d, ids.size);
  }
  const ds = [...byDistrict.keys()].sort((a, b) => doors.get(b)! - doors.get(a)!);
  const out = new Map<DistrictId, number>();
  let left = n;
  for (const d of ds) if (left > 0) {
    out.set(d, 1);
    left--;
  }
  while (left > 0) {
    let best: DistrictId | null = null;
    let bv = -1;
    for (const d of out.keys()) {
      const k = out.get(d)!;
      if (k >= byDistrict.get(d)!.length) continue;
      const v = doors.get(d)! / k;
      if (v > bv) {
        bv = v;
        best = d;
      }
    }
    if (!best) break;
    out.set(best, out.get(best)! + 1);
    left--;
  }
  return out;
}

interface Generated {
  fences: number;
  craters: number;
  altura: boolean;
  target: number;
  shapes: number;
  list: Circuit[];
}
const circuitCache = new WeakMap<SimWorld, Map<AreaId, Generated>>();

function generate(sim: SimWorld, area: AreaId): Generated {
  let per = circuitCache.get(sim);
  if (!per) circuitCache.set(sim, (per = new Map()));
  const altura = alturaOn(sim);
  const target = circuitTarget(sim, area);
  const craters = readyCraters(sim, area);
  const hit = per.get(area);
  if (hit && hit.fences === sim.fenceVersion && hit.altura === altura && hit.target === target && hit.craters === craters) return hit;
  const shapes = shapesOf(sim, area, altura);
  const n = Math.min(target, shapes.length);
  // The Moon: a crater base's shapes are never chained with another district's
  // (circuitScore weighs a circuit by its district: the base's own throttle and
  // payMul). Each district with shapes gets at least one circuit and the rest
  // go where the doors per circuit are most; the total stays n.
  const byDistrict = new Map<DistrictId, Shape[]>();
  for (const s of shapes) {
    const key = area === 'luna' ? s.district : (area as DistrictId);
    const list = byDistrict.get(key);
    if (list) list.push(s);
    else byDistrict.set(key, [s]);
  }
  const groups: Shape[][] = [];
  if (area === 'luna') {
    const k = allot(byDistrict, n);
    for (const [d, list] of byDistrict) if (k.get(d)) groups.push(...cut(order(list), k.get(d)!));
  } else if (n > 0) groups.push(...cut(order(shapes), n));
  const list = groups.map((g, i): Circuit => {
    const c = chain(sim, area, g);
    return { id: `${area}:c${i}`, area, blocks: c.blocks, points: c.points, doors: c.doors, district: g[0]!.district };
  });
  const out: Generated = { fences: sim.fenceVersion, altura, target, craters, shapes: shapes.length, list };
  per.set(area, out);
  return out;
}

/**
 * The place's standard circuits (§10.4 M3 item 5, "The circuit generator"):
 * N = min(circuitTarget, shapes) chains of block shapes with about equal
 * doors, each passing assignRoute's checks. Ids are `<area>:c<k>`, k the
 * group's index: they change meaning when the partition does (fences,
 * ALTURA, a crater base inaugurated). Cached per sim and area.
 */
export function standardCircuits(sim: SimWorld, area: AreaId): Circuit[] {
  return generate(sim, area).list;
}

/** Client ids served by some employee (their door is on someone's route). */
export function servedDoors(sim: SimWorld): Set<number> {
  const out = new Set<number>();
  for (const e of sim.employees) for (const id of e.eligible) out.add(id);
  return out;
}

/**
 * How much a circuit is worth to the next hire: its unserved unlocked doors,
 * each weighted 1 + 2 × tier, × a tenth before the place's (or crater base's)
 * infrastructure, and a crater base by its pay over the Moon's.
 */
export function circuitScore(sim: SimWorld, c: Circuit, taken: Set<number> = servedDoors(sim)): number {
  let s = 0;
  for (const id of c.doors) {
    const cl = sim.clients[id - 1]!;
    if (taken.has(id) || cl.status === 'locked') continue;
    s += 1 + cl.tier * 2;
  }
  const d = c.district;
  const infra = isCrater(d) ? sim.local.craterInfra(d) : sim.local.infra(c.area);
  const throttle = infra ? 1 : LOCAL.preInfraAutoMul;
  return s * throttle * (isCrater(d) ? DISTRICTS[d].payMul / DISTRICTS.luna.payMul : 1);
}

/** Free circuits of an area (nobody has them), best first, with their score (unserved doors). */
export function rankCircuits(sim: SimWorld, area: AreaId): { circuit: Circuit; score: number; doors: number }[] {
  const used = new Set(sim.employees.map((e) => e.circuit).filter((x): x is string => x !== null));
  // Do not re-sell a circuit while its owner is testing a replacement.
  if (sim.trial?.circuit) used.add(sim.trial.circuit);
  const taken = servedDoors(sim);
  const out: { circuit: Circuit; score: number; doors: number }[] = [];
  for (const c of standardCircuits(sim, area)) {
    if (used.has(c.id)) continue;
    let doors = 0;
    for (const id of c.doors) if (!taken.has(id) && sim.clients[id - 1]!.status !== 'locked') doors++;
    out.push({ circuit: c, score: circuitScore(sim, c, taken), doors });
  }
  return out.sort((x, y) => y.score - x.score);
}

/**
 * The circuit the next hire in `area` takes: the free one with the most
 * unserved unlocked doors (weighted by tier); with none left to serve, any
 * free one (its doors may open later). Null when every circuit has someone.
 */
export function nextCircuit(sim: SimWorld, area: AreaId): Circuit | null {
  return rankCircuits(sim, area)[0]?.circuit ?? null;
}
