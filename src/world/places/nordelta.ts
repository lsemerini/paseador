import { AREA_H, AREA_W, type AreaGenerator } from '../areaGen';
import type { BlockDef, BuildingDef, PropDef, TileRect, TrafficLane } from '../types';
import { pick, rng } from './generic';

/**
 * Nordelta: the gated community up north. You arrive by remís on the access
 * road, cross the canal through the gate (with its security booth) and find
 * a ring road around a lake, mansions on big lawns, a golf course on the
 * west side. Few streets, lots of grass, every house a premium client:
 * casas, PHs ("casas en tira") and a few condo towers (edificio = top tier).
 *
 *   rows 0-2   access road (outside)        rows 3-4  vereda: remís stop
 *   rows 5-6   canal, crossed at the gate (x 8-10), garita at x 11-12
 *   ring road: top rows 7-9, right cols 67-69, bottom rows 37-39, boulevard cols 8-10
 *   inside:    mansions (rows 11-14), path, lake (rows 19-29), mansions (rows 31-34), path
 *   x 0-7:     golf course, the clubhouse at its south end (rows 34-38)
 *   Bahía Grande (the lake) has a wooden pier (x 27-28) and, on its east
 *   shore, the Nordelta Centro Comercial (x 58-65, rows 18-25). Sailboats,
 *   kayaks and the Delta's lancha colectiva on the canal are props.
 */

const GATE_X = 8;
const RING = { x0: 8, x1: 69, y0: 7, y1: 39 } as const;
const LAKE = { cx: 38.5, cy: 24, rx: 17.5, ry: 5.6 } as const;
/** The mall on the bay's east shore (B = building), and its plaza. */
const MALL = { x: 57, y: 17 } as const;
const MALL_GROUND = [
  'ggggggggg',
  ...Array<string>(8).fill('gBBBBBBBB'),
  'g........',
  'g........',
  'ggggggggg',
];
const WALLS = ['bone', 'cream', 'sand', 'gray', 'peach', 'celeste'];

function mansion(r: () => number, x: number, w: number): BuildingDef {
  const roll = r();
  const wall = pick(r, WALLS);
  if (roll < 0.2 && w >= 5) return { x, w, kind: 'edificio', wall, floors: 3, door: Math.floor(w / 2), roof: 'gray', plants: true, style: 'nordelta' };
  if (roll < 0.45) return { x, w, kind: 'ph', wall, floors: 2, door: 0, roof: 'gray', grill: true, plants: true, style: 'nordelta' };
  return {
    x, w, kind: 'casa', wall, floors: 2, door: Math.floor(w / 2), roof: r() < 0.75 ? 'clay' : 'gray',
    grill: r() < 0.6, plants: true, style: 'nordelta',
  };
}

/** A row of lots: one block per house, lawn in between. Returns the blocks and garden props. */
function lotRow(r: () => number, y: number, x0: number, x1: number): { blocks: BlockDef[]; props: PropDef[] } {
  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];
  let x = x0;
  for (;;) {
    const w = 4 + Math.floor(r() * 3); // 4..6 tiles: wide houses
    if (x + w > x1) break;
    blocks.push({ x, y, w, h: 4, buildings: [mansion(r, x, w)] });
    const gap = 2 + (r() < 0.4 ? 1 : 0);
    // A tree in the garden between houses, a lamp by the path.
    if (x + w + gap <= x1) props.push({ kind: r() < 0.3 ? 'jacaranda' : 'tree', x: x + w + gap / 2, y: y + 3.6 });
    props.push({ kind: 'lamp', x: x + w + 0.5, y: y + 5.6 });
    x += w + gap;
  }
  return { blocks, props };
}

export const generate: AreaGenerator = (seed) => {
  const r = rng(seed);
  const g: string[][] = Array.from({ length: AREA_H }, () => Array<string>(AREA_W).fill('g'));
  const set = (x: number, y: number, c: string) => {
    if (x >= 0 && y >= 0 && x < AREA_W && y < AREA_H) g[y]![x] = c;
  };
  const fill = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };

  // Outside: access road and the vereda where the remís leaves you.
  fill(0, 0, AREA_W - 1, 2, '#');
  fill(0, 1, AREA_W - 1, 1, '-');
  fill(0, 3, AREA_W - 1, 4, '.');
  // The canal all along the front, crossed only at the gate.
  fill(0, 5, AREA_W - 1, 6, 'W');

  // Ring road and boulevard.
  fill(RING.x0, RING.y0, RING.x1, RING.y0 + 2, '#');
  fill(RING.x0 + 3, RING.y0 + 1, RING.x1 - 3, RING.y0 + 1, '-');
  fill(RING.x0, RING.y1 - 2, RING.x1, RING.y1, '#');
  fill(RING.x0 + 3, RING.y1 - 1, RING.x1 - 3, RING.y1 - 1, '-');
  fill(RING.x0, 5, RING.x0 + 2, RING.y1, '#');
  fill(RING.x0 + 1, RING.y0 + 3, RING.x0 + 1, RING.y1 - 3, '|');
  fill(RING.x1 - 2, RING.y0, RING.x1, RING.y1, '#');
  fill(RING.x1 - 1, RING.y0 + 3, RING.x1 - 1, RING.y1 - 3, '|');
  // The gate: crosswalk on the bridge.
  fill(GATE_X, 5, GATE_X + 2, 6, 'Z');

  // Inner veredas along the ring.
  fill(RING.x0 + 3, RING.y0 + 3, RING.x1 - 3, RING.y0 + 3, '.');
  fill(RING.x0 + 3, RING.y1 - 3, RING.x1 - 3, RING.y1 - 3, '.');
  fill(RING.x0 + 3, RING.y0 + 3, RING.x0 + 3, RING.y1 - 3, '.');
  fill(RING.x1 - 3, RING.y0 + 3, RING.x1 - 3, RING.y1 - 3, '.');
  // Paths in front of the houses.
  fill(12, 15, 65, 16, 'p');
  fill(12, 35, 65, 35, 'p');

  // The lake, with a little island.
  for (let y = 17; y <= 31; y++)
    for (let x = 12; x <= 65; x++) {
      const dx = (x + 0.5 - LAKE.cx) / LAKE.rx;
      const dy = (y + 0.5 - LAKE.cy) / LAKE.ry;
      const wob = 0.08 * Math.sin(x * 0.7) + 0.06 * Math.cos(y * 1.3);
      if (dx * dx + dy * dy < 1 + wob) set(x, y, 'W');
    }
  fill(37, 23, 39, 24, 'g');
  // Nordelta Centro Comercial on the east shore, the pier on the north one.
  MALL_GROUND.forEach((row, j) => [...row].forEach((c, i) => set(MALL.x + i, MALL.y + j, c)));
  fill(27, 17, 28, 22, 'p');

  // Golf course to the west: fairway with flowers and two sand bunkers.
  for (let y = 9; y <= 40; y++)
    for (let x = 0; x <= 6; x++) if ((x * 5 + y * 3) % 13 === 0) set(x, y, 'f');
  fill(2, 16, 3, 17, 's');
  fill(4, 31, 5, 32, 's');
  // The clubhouse at the south end of the course.
  fill(0, 34, 6, 38, 'B');
  // Lawn all along the bottom.
  fill(0, 40, AREA_W - 1, 41, 'g');

  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];

  // The garita (security booth) beside the gate.
  blocks.push({
    x: GATE_X + 3, y: 5, w: 2, h: 2,
    buildings: [{ x: GATE_X + 3, w: 2, kind: 'kiosco', wall: 'bone', floors: 1, door: 0, roof: 'gray', style: 'garita' }],
  });
  props.push({ kind: 'flagpole', x: GATE_X - 0.6, y: 4.6 }, { kind: 'lamp', x: GATE_X + 5.5, y: 4.6 });

  for (const row of [lotRow(r, 11, 13, 65), lotRow(r, 31, 13, 65)]) {
    blocks.push(...row.blocks);
    props.push(...row.props);
  }
  for (const b of blocks) fill(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, 'B');

  // Lakeside: benches, trees, ducks (well, pigeons).
  for (const x of [16, 30, 47, 60]) props.push({ kind: 'bench', x, y: 17.4 });
  for (const x of [14, 23, 55, 63]) props.push({ kind: 'tree', x, y: 30.6 });
  props.push({ kind: 'pigeons', x: 20, y: 17.6 }, { kind: 'pigeons', x: 52, y: 30.4 }, { kind: 'tree', x: 38.5, y: 24.2 });
  // The Delta's own: carpincho families grazing on the shore (alive: render/PortenoLife.ts),
  // sauces llorones over the water, cortaderas (pampas grass) in clumps.
  for (const [x, y] of [[17, 22.6], [19.5, 27.4], [44, 17.7], [54.2, 19.4], [50, 30.5], [29, 30.4]] as const) props.push({ kind: 'carpincho', x, y });
  for (const [x, y] of [[13.6, 21.2], [20.5, 30.7], [47.5, 30.9], [53.6, 18], [24.5, 17.9]] as const) props.push({ kind: 'sauce', x, y });
  for (const [x, y] of [[12.8, 25], [33.5, 30.8], [42.5, 17.8], [56.4, 29.7], [26, 30.6], [13, 18.2]] as const) props.push({ kind: 'cortadera', x, y });
  // Golf: flags on the greens, trees along the fairway.
  props.push({ kind: 'flagpole', x: 3.5, y: 12, flag: 'golf' }, { kind: 'flagpole', x: 2.5, y: 26, flag: 'golf' }, { kind: 'flagpole', x: 2.5, y: 31.5, flag: 'golf' });
  for (const y of [9.5, 20, 29]) props.push({ kind: 'tree', x: 6.4, y });
  props.push({ kind: 'landmark', landmark: 'clubhouse', x: 0, y: 34 });
  // Bahía Grande: the mall, the pier, boats; the lancha colectiva on the canal.
  props.push({ kind: 'landmark', landmark: 'nordeltaMall', x: MALL.x, y: MALL.y }, { kind: 'landmark', landmark: 'muelle', x: 27, y: 17 });
  props.push({ kind: 'flagpole', x: 61.5, y: 27.6 }, { kind: 'tree', x: 57.5, y: 27.6 }, { kind: 'tree', x: 65.4, y: 28.6 });
  props.push({ kind: 'sailboat', x: 30, y: 26.2 }, { kind: 'sailboat', x: 48, y: 22 }, { kind: 'kayak', x: 34, y: 21.6 }, { kind: 'kayak', x: 43, y: 27.2 });
  props.push({ kind: 'lancha', x: 42, y: 6.6 });
  // Trees in front of the canal and along the access road.
  for (let x = 16; x < AREA_W; x += 9) props.push({ kind: 'tree', x: x + 0.5, y: 4.6 });

  const plazas: TileRect[] = [
    { x: 0, y: 8, w: 8, h: 32 }, // golf
    { x: 12, y: 17, w: 54, h: 14 }, // lakeside
  ];
  const lanes: TrafficLane[] = [
    { y: 2.1, dir: 1, x0: 0, x1: AREA_W },
    { y: 8.6, dir: -1, x0: RING.x0, x1: RING.x1 + 1 },
    { y: 38.6, dir: 1, x0: RING.x0, x1: RING.x1 + 1 },
  ];

  return {
    ground: g.map((row) => row.join('')),
    blocks,
    props,
    lanes,
    plazas,
    spawn: { x: 5.5, y: 4 },
    stop: { x: 2.4, y: 3.6 },
  };
};
