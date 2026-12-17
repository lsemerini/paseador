import { VILLA_CORE } from './villaDelParque';
import { applyBaLandmarks } from './baLandmarks';
import type { AreaDef, BlockDef, BuildingDef, BuildingKind, DistrictDef, LocationDef, PropDef, TileRect, TrafficLane, WaterDef } from './types';
import type { GeneratedArea } from './areaGen';
import { AREA_IDS, type DistrictId } from '../config/stages';
import { AREA_ORIGIN, AREA_SIZE, MAP_COLS, MAP_ROWS, RAIL, RAIL_CROSSINGS, SEPARATOR } from './layout';
import { PLACES, SEEDS } from './places';
import { worldOf } from './atlas';

/**
 * The whole map. Its top-left corner is Buenos Aires as it always was: Villa
 * del Parque (the handcrafted core plus the blocks that open with "La
 * cuadra"), the train tracks, and Palermo on the other side; around them the
 * other CABA barrios, contiguous (world/layout.ts), and then every generated
 * place in a cell of its own (Tigre, Nordelta, the countries, the Moon, Mars).
 *
 * Every neighbourhood is a grid of cells, 23 x 13 tiles each: a street band,
 * a two-tile vereda, a 16 x 6 block (or a park), the vereda again. Generated
 * blocks use a seeded generator, so the city looks the same every time.
 *
 * Ground key:  # asphalt   - / |  asphalt with centre line   z / Z  crosswalk
 *              . vereda    B block (solid)   R railway (solid)
 *              g grass     f grass with flowers   p brick-dust path
 */

const CELL_W = 23;
const CELL_H = 13;
const COLS = 3;
const ROWS = 3;
/** One neighbourhood: three cells plus the closing street band. */
const HOOD_W = COLS * CELL_W + 3; // 72
const HOOD_H = ROWS * CELL_H + 3; // 42
const RAIL_X = HOOD_W; // 72..76
const RAIL_W = 5;
const PALERMO_X = RAIL_X + RAIL_W; // 77
const MAP_W = PALERMO_X + HOOD_W; // 149
const MAP_H = HOOD_H;

type Style = 'barrio' | 'palermo';

interface CellPlan {
  i: number;
  j: number;
  park?: boolean;
}

const VILLA_CELLS: CellPlan[] = [
  // The core (cells 0-1 x 0-1) is handcrafted; these open with La cuadra.
  { i: 2, j: 0 },
  { i: 2, j: 1 },
  { i: 2, j: 2 },
  { i: 0, j: 2 },
  { i: 1, j: 2 },
];

const PALERMO_CELLS: CellPlan[] = [
  { i: 0, j: 0 }, { i: 1, j: 0 }, { i: 2, j: 0 },
  { i: 0, j: 1 }, { i: 1, j: 1, park: true }, { i: 2, j: 1 },
  { i: 0, j: 2 }, { i: 1, j: 2 }, { i: 2, j: 2 },
];

/** Small deterministic RNG (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function inRect(r: TileRect, tx: number, ty: number): boolean {
  return tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h;
}

const pick = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;

function weighted<T extends string>(r: () => number, table: Record<T, number>): T {
  const entries = Object.entries(table) as [T, number][];
  let roll = r() * entries.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of entries) if ((roll -= w) < 0) return k;
  return entries[0]![0];
}

// --- ground ---------------------------------------------------------------------

function blankGround(): string[][] {
  return Array.from({ length: MAP_ROWS }, (_, y) =>
    Array.from({ length: MAP_COLS }, (_, x) => (x < MAP_W && y < MAP_H ? '#' : SEPARATOR)),
  );
}

/**
 * The railway south of Palermo (between Caballito and Recoleta), and the pasos
 * a nivel ('r', walkable) where the streets of both sides meet it.
 */
function paintRails(g: string[][]): void {
  for (let y = RAIL.y0; y < RAIL.y1; y++)
    for (let x = RAIL.x; x < RAIL.x + RAIL.w; x++) {
      const crossing = RAIL_CROSSINGS.some(([a, b]) => y >= a && y <= b);
      g[y]![x] = crossing ? 'r' : 'R';
    }
}

/** Streets, veredas and blocks for one neighbourhood starting at column ox. */
function paintHood(g: string[][], ox: number, cells: CellPlan[]): void {
  for (let y = 0; y < HOOD_H; y++) {
    for (let x = 0; x < HOOD_W; x++) {
      const cx = x % CELL_W;
      const cy = y % CELL_H;
      const inVStreet = cx <= 2 || x >= COLS * CELL_W;
      const inHStreet = cy <= 2 || y >= ROWS * CELL_H;
      let c = '#';
      if (inVStreet || inHStreet) {
        if (inVStreet && !inHStreet && cx === 1) c = '|';
        else if (inHStreet && !inVStreet && cy === 1) c = '-';
      } else {
        const i = Math.floor(x / CELL_W);
        const j = Math.floor(y / CELL_H);
        const plan = cells.find((p) => p.i === i && p.j === j);
        const inBlock = cx >= 5 && cx <= 20 && cy >= 5 && cy <= 10;
        if (!plan) c = '.';
        else if (inBlock) c = plan.park ? parkTile(cx - 5, cy - 5) : 'B';
        else c = '.';
      }
      g[y]![ox + x] = c;
    }
  }
}

/** A park block: lawn with a cross of brick-dust paths and some flowers. */
function parkTile(x: number, y: number): string {
  if (y === 3 || x === 7 || x === 8) return 'p';
  return (x * 7 + y * 3) % 11 === 0 ? 'f' : 'g';
}

// --- buildings ------------------------------------------------------------------

const WALLS_BARRIO = ['cream', 'rose', 'peach', 'bone', 'sand', 'celeste', 'gray', 'brick'];
const WALLS_PALERMO = ['bone', 'gray', 'cream', 'celeste', 'brick', 'sand'];

function makeBuilding(r: () => number, style: Style, x: number, w: number, kind: BuildingKind): BuildingDef {
  const walls = style === 'palermo' ? WALLS_PALERMO : WALLS_BARRIO;
  const wall = pick(r, walls);
  switch (kind) {
    case 'edificio':
      return { x, w, kind, wall, floors: 4 + (r() < 0.5 ? 1 : 0), door: Math.floor(w / 2), roof: 'gray', tank: true, laundry: r() < 0.3 };
    case 'ph':
      return { x, w, kind, wall, floors: 2, door: 0, roof: 'gray', laundry: r() < 0.6, grill: r() < 0.5 };
    case 'casa':
      return {
        x, w, kind, wall,
        floors: 2 + (w >= 3 && r() < 0.4 ? 1 : 0),
        door: Math.min(w - 1, r() < 0.5 ? 0 : 1),
        roof: r() < 0.7 ? 'clay' : 'gray',
        tank: r() < 0.4,
        plants: r() < 0.4,
        grill: r() < 0.2,
      };
    default:
      return { x, w, kind, wall, floors: 2 + (r() < 0.4 ? 1 : 0), door: w - 1, roof: r() < 0.5 ? 'clay' : 'gray', tank: r() < 0.3 };
  }
}

function fillBlock(seed: number, style: Style, bx: number, by: number): BlockDef {
  const r = rng(seed);
  const buildings: BuildingDef[] = [];
  let shops = 0;
  let x = bx;
  const end = bx + 16;
  while (x < end) {
    const left = end - x;
    const table: Record<string, number> =
      style === 'palermo' ? { casa: 0.15, ph: 0.25, edificio: 0.42, shop: 0.18 } : { casa: 0.52, ph: 0.2, edificio: 0.14, shop: 0.14 };
    let kind = weighted(r, table) as BuildingKind | 'shop';
    if (kind === 'shop' && shops >= 1) kind = 'casa';
    let w: number;
    if (kind === 'edificio') w = 3 + Math.floor(r() * 3);
    else if (kind === 'ph') w = 2;
    else if (kind === 'shop') w = 2 + Math.floor(r() * 2);
    else w = 1 + Math.floor(r() * 3);
    if (w > left) {
      w = left;
      if (kind === 'edificio' && w < 3) kind = 'casa';
      if (kind === 'ph' && w < 2) kind = 'casa';
    }
    // Never leave a one-tile sliver at the end unless it's a casa.
    if (left - w === 1 && kind !== 'casa') w = Math.min(left, w + 1);
    let real: BuildingKind;
    if (kind === 'shop') {
      shops++;
      real = pick(r, style === 'palermo' ? (['cafe', 'veterinaria', 'kiosco'] as const) : (['kiosco', 'panaderia', 'verduleria', 'carniceria'] as const));
    } else real = kind;
    buildings.push(makeBuilding(r, style, x, w, real));
    x += w;
  }
  return { x: bx, y: by, w: 16, h: 6, buildings };
}

// --- props ----------------------------------------------------------------------

function blockProps(seed: number, block: BlockDef, style: Style): PropDef[] {
  const r = rng(seed * 31 + 7);
  const out: PropDef[] = [];
  const doors = block.buildings.map((b) => b.x + b.door + 0.5);
  const clearOfDoors = (x: number) => doors.every((d) => Math.abs(d - x) > 1.1);
  const bottom = block.y + block.h;
  // Jacarandás everywhere in November: half of Villa del Parque's trees, more than half of Palermo's.
  const treeKind = () => (style === 'palermo' ? (r() < 0.45 ? 'tree' : 'jacaranda') : r() < 0.5 ? 'jacaranda' : 'tree');
  // Curb trees, in front and behind.
  for (const off of [1.5, 7, 12.5]) {
    let x = block.x + off;
    if (!clearOfDoors(x)) x += 1.5;
    out.push({ kind: treeKind() as PropDef['kind'], x, y: bottom + 1.75 });
  }
  for (const off of [3.5, 11.5]) out.push({ kind: treeKind() as PropDef['kind'], x: block.x + off, y: block.y - 1.4 });
  // Lamps on two corners.
  out.push({ kind: 'lamp', x: block.x - 1.5, y: bottom + 1.6, poster: r() < 0.4 });
  out.push({ kind: 'lamp', x: block.x + block.w + 1.5, y: block.y - 1.6, poster: r() < 0.4 });
  // Planters in front of the apartment buildings.
  for (const b of block.buildings) {
    if (b.kind !== 'edificio') continue;
    const px = b.x + (b.door === 0 ? 1.5 : 0.5);
    if (clearOfDoors(px)) out.push({ kind: 'planter', x: px, y: bottom + 0.5 });
  }
  if (r() < 0.5) out.push({ kind: 'container', x: block.x + 4 + Math.floor(r() * 8), y: bottom + 2.8 });
  return out;
}

function parkProps(px: number, py: number): PropDef[] {
  return [
    { kind: 'jacaranda', x: px + 2, y: py + 1.6 }, { kind: 'tree', x: px + 13.5, y: py + 1.4 },
    { kind: 'tree', x: px + 3, y: py + 5.7 }, { kind: 'jacaranda', x: px + 13, y: py + 5.7 },
    { kind: 'tree', x: px + 5.5, y: py + 1.2 }, { kind: 'jacaranda', x: px + 10.5, y: py + 5.8 },
    { kind: 'bench', x: px + 4, y: py + 2.9 }, { kind: 'bench', x: px + 11.5, y: py + 2.9 },
    { kind: 'bench', x: px + 4, y: py + 4.9 }, { kind: 'bench', x: px + 11.5, y: py + 4.9 },
    { kind: 'pigeons', x: px + 6, y: py + 4.6 }, { kind: 'pigeons', x: px + 14, y: py + 3.6 },
  ];
}

// --- assembly -------------------------------------------------------------------

function cellBlockOrigin(ox: number, c: CellPlan): { x: number; y: number } {
  return { x: ox + c.i * CELL_W + 5, y: c.j * CELL_H + 5 };
}

function lanesFor(x0: number, x1: number): TrafficLane[] {
  return [
    { y: 2.1, dir: 1, x0, x1 },
    { y: 14.6, dir: -1, x0, x1 },
    { y: 27.6, dir: 1, x0, x1 },
    { y: 40.6, dir: -1, x0, x1 },
  ];
}

type Out = { blocks: BlockDef[]; props: PropDef[]; lanes: TrafficLane[]; plazas: TileRect[]; areas: AreaDef[]; districts: DistrictDef[]; waters: WaterDef[] };

/** Copy a generated place into the big map at its layout origin. */
function placeArea(g: string[][], id: keyof typeof PLACES, out: Out): void {
  const o = AREA_ORIGIN[id];
  const size = AREA_SIZE[id];
  const a: GeneratedArea = PLACES[id].generate(SEEDS[id], size);
  // A generator that got its size wrong is clipped / padded with solid ground, never trusted blindly.
  for (let y = 0; y < size.h; y++) {
    const row = a.ground[y] ?? '';
    for (let x = 0; x < size.w; x++) g[o.y + y]![o.x + x] = row[x] ?? SEPARATOR;
  }
  for (const b of a.blocks)
    out.blocks.push({ ...b, x: b.x + o.x, y: b.y + o.y, buildings: b.buildings.map((d) => ({ ...d, x: d.x + o.x })) });
  out.props.push(...a.props.map((p) => ({ ...p, x: p.x + o.x, y: p.y + o.y })));
  if (!a.props.some((p) => p.kind === 'busStop')) out.props.push({ kind: 'busStop', x: a.stop.x + o.x, y: a.stop.y + o.y });
  // Every country flies its flag by the airport stop (render/flags.ts picks it from where it stands).
  if ((worldOf(id) === 'sudamerica' || id === 'argentina') && !a.props.some((p) => p.kind === 'flagpole')) out.props.push({ kind: 'flagpole', x: a.stop.x + o.x + 4.4, y: a.stop.y + o.y - 0.1 });
  out.lanes.push(...a.lanes.map((l) => ({ ...l, y: l.y + o.y, x0: l.x0 + o.x, x1: l.x1 + o.x })));
  out.plazas.push(...a.plazas.map((p) => ({ ...p, x: p.x + o.x, y: p.y + o.y })));
  // Clipped to the area, like its ground.
  for (const r of a.waters ?? []) {
    const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), x1 = Math.min(size.w, r.x + r.w), y1 = Math.min(size.h, r.y + r.h);
    if (x1 > x0 && y1 > y0) out.waters.push({ kind: r.kind, x: x0 + o.x, y: y0 + o.y, w: x1 - x0, h: y1 - y0 });
  }
  const rect = { x: o.x, y: o.y, w: size.w, h: size.h };
  const spawn = { x: a.spawn.x + o.x, y: a.spawn.y + o.y };
  out.areas.push({ id, rect, spawn, stop: { x: a.stop.x + o.x, y: a.stop.y + o.y } });
  // Sub-districts first (districtAt takes the first match), then the area's own district on the rest.
  const subs = (a.districts ?? []).filter((d) => d.id !== id);
  for (const d of subs) {
    const rects = d.rects.map((r) => ({ ...r, x: r.x + o.x, y: r.y + o.y }));
    const anchor = d.anchor ?? { x: d.rects[0]!.x, y: d.rects[0]!.y };
    out.districts.push({
      id: d.id,
      rects,
      origin: d.origin ? { x: d.origin.x + o.x, y: d.origin.y + o.y } : spawn,
      anchor: { x: anchor.x + o.x, y: anchor.y + o.y },
    });
  }
  const own = (a.districts ?? []).find((d) => d.id === id);
  const ownRects = own ? own.rects.map((r) => ({ ...r, x: r.x + o.x, y: r.y + o.y })) : subs.length ? complement(rect, out.districts.slice(-subs.length).flatMap((d) => d.rects)) : [rect];
  if (ownRects.length) out.districts.push({ id, rects: ownRects, origin: spawn, anchor: { x: o.x, y: o.y } });
}

/** Tiles of `r` not covered by `holes`, as rects (row runs merged downwards). */
function complement(r: TileRect, holes: TileRect[]): TileRect[] {
  const out: TileRect[] = [];
  const open = new Map<string, TileRect>();
  for (let y = r.y; y < r.y + r.h; y++) {
    const runs: [number, number][] = [];
    let x = r.x;
    while (x < r.x + r.w) {
      if (holes.some((h) => inRect(h, x, y))) {
        x++;
        continue;
      }
      const x0 = x;
      while (x < r.x + r.w && !holes.some((h) => inRect(h, x, y))) x++;
      runs.push([x0, x - x0]);
    }
    const next = new Map<string, TileRect>();
    for (const [x0, w] of runs) {
      const k = `${x0},${w}`;
      const prev = open.get(k);
      if (prev) {
        prev.h++;
        next.set(k, prev);
      } else {
        const nr = { x: x0, y, w, h: 1 };
        out.push(nr);
        next.set(k, nr);
      }
    }
    open.clear();
    for (const [k, v] of next) open.set(k, v);
  }
  return out;
}

function buildWorld(): LocationDef {
  const g = blankGround();
  paintHood(g, 0, VILLA_CELLS);
  // The handcrafted core goes on top, exactly as it always was.
  VILLA_CORE.ground.forEach((row, y) => [...row].forEach((c, x) => (g[y]![x] = c)));
  paintRails(g);
  paintHood(g, PALERMO_X, PALERMO_CELLS);
  // Landmarks in the strips between blocks (no door moves: see world/baLandmarks.ts).
  const landmarks = applyBaLandmarks(g);

  const blocks: BlockDef[] = [...VILLA_CORE.blocks];
  const props: PropDef[] = [...VILLA_CORE.props];
  VILLA_CELLS.forEach((c, n) => {
    const o = cellBlockOrigin(0, c);
    const block = fillBlock(1000 + n * 17, 'barrio', o.x, o.y);
    blocks.push(block);
    props.push(...blockProps(1000 + n, block, 'barrio'));
  });
  const plazas: TileRect[] = [{ x: 28, y: 18, w: 16, h: 6 }];
  PALERMO_CELLS.forEach((c, n) => {
    const o = cellBlockOrigin(PALERMO_X, c);
    if (c.park) {
      plazas.push({ x: o.x, y: o.y, w: 16, h: 6 });
      props.push(...parkProps(o.x, o.y));
      return;
    }
    const block = fillBlock(5000 + n * 23, 'palermo', o.x, o.y);
    blocks.push(block);
    props.push(...blockProps(5000 + n, block, 'palermo'));
  });

  // Street furniture that stood where the landmarks are now goes away.
  for (let i = props.length - 1; i >= 0; i--) if (landmarks.clear.some((r) => props[i]!.x >= r.x && props[i]!.x < r.x + r.w && props[i]!.y >= r.y && props[i]!.y < r.y + r.h)) props.splice(i, 1);
  props.push(...landmarks.props);

  const villaStop = { x: 21.4, y: 12.6 };
  const palermoStop = { x: PALERMO_X + 21.4, y: 12.6 };
  props.push({ kind: 'busStop', ...villaStop }, { kind: 'busStop', ...palermoStop });

  const lanes = [...lanesFor(0, HOOD_W), ...lanesFor(PALERMO_X, MAP_W)];
  const areas: AreaDef[] = [];
  const districts: DistrictDef[] = [];
  const waters: WaterDef[] = [];
  const out = { blocks, props, lanes, plazas, areas, districts, waters };
  // Generated places in the order of save v4 first (Nordelta, the old cities inside
  // their countries, the Moon, Mars), so the districts' doors keep their order.
  const placed = AREA_IDS.filter((a): a is keyof typeof PLACES => a !== 'villa' && a !== 'palermo');
  const v4 = ['nordelta', 'uruguay', 'chile', 'brasil', 'peru', 'colombia', 'luna', 'marte'] as const;
  for (const id of [...v4, ...placed.filter((a) => !(v4 as readonly string[]).includes(a))]) placeArea(g, id, out);

  return {
    id: 'buenos-aires',
    ground: g.map((row) => row.join('')),
    blocks,
    props,
    lanes,
    spawn: { x: 14.5, y: 12 },
    plazas,
    areas: [
      { id: 'villa', rect: { x: 0, y: 0, w: HOOD_W + 2, h: MAP_H }, spawn: { x: 14.5, y: 12 }, stop: villaStop },
      {
        id: 'palermo',
        rect: { x: PALERMO_X - 2, y: 0, w: HOOD_W + 2, h: MAP_H },
        spawn: { x: PALERMO_X + 19.5, y: 12 },
        stop: palermoStop,
      },
      ...areas,
    ],
    districts: [
      { id: 'villa', rects: [{ x: 0, y: 0, w: 49, h: 29 }] },
      { id: 'cuadra', rects: [{ x: 49, y: 0, w: HOOD_W - 49, h: MAP_H }, { x: 0, y: 29, w: 49, h: MAP_H - 29 }] },
      { id: 'palermo', rects: [{ x: PALERMO_X, y: 0, w: HOOD_W, h: MAP_H }] },
      ...districts,
    ],
    waters,
  };
}

export const WORLD: LocationDef = buildWorld();

/** Top-left of the part a district's local rule measures from (an old city inside its country...), in map tiles. */
export function districtAnchor(loc: LocationDef, d: DistrictId): { x: number; y: number } {
  const def = loc.districts.find((x) => x.id === d);
  if (!def) return { x: 0, y: 0 };
  return def.anchor ?? { x: def.rects[0]!.x, y: def.rects[0]!.y };
}
