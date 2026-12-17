import { BARRIO_SIZE, type AreaGenerator } from '../areaGen';
import { gridGround, pick, rng } from '../places/generic';
import type { BlockDef, BuildingDef, BuildingKind, PropDef, TileRect, TrafficLane } from '../types';

/**
 * Belgrano: the Barrio Chino and the Barrancas, side by side as they are.
 *
 *   x 23-25, y 3-25   Arribeños, the Barrio Chino's street: brick-paved, red
 *                     lanterns strung across it, a dragon dance troupe, and
 *                     the Arco del Barrio Chino at its south end (y 24-25,
 *                     pillars at x 22 and 26): you walk under it.
 *   the four blocks along Arribeños: Chinese shops and homes (style 'chino')
 *                     on their Arribeños half, a little temple.
 *   x 49-68, y 3-25   Barrancas de Belgrano: the two east cells merged into
 *                     one sloping park (the street between them is gone),
 *                     the white Glorieta Malvagni in the middle with milonga
 *                     dancers around it, tipas and jacarandás, benches.
 *   the rest          porteño Belgrano: casas, PHs and edificios.
 *
 * CABA contract: 72 x 42, 3-tile street bands on all four edges.
 */
export const size = BARRIO_SIZE;

/** Landmark footprints (render/landmarks/belgrano.ts paints them). */
export const BELGRANO_LANDMARKS = {
  /** Arco del Barrio Chino: pillars on the veredas (x 22, 26), Arribeños between. A y-sorted sprite. */
  arcoChino: { x: 22, y: 24, w: 5, h: 2 },
  /** Barrancas de Belgrano: the whole park, with the slope, stairs and flower beds. */
  barrancas: { x: 49, y: 3, w: 20, h: 23 },
  /** Glorieta Antonio Malvagni (inside the barrancas; solid). */
  glorieta: { x: 56, y: 11, w: 6, h: 5 },
} as const;

/**
 * Named places for the local rule (area tile coords; see the rule spec in
 * the report / config/local.ts when it lands).
 */
export const BELGRANO_RULE = {
  /** Walk under the arch: the tiles between its pillars. */
  arco: { x: 23, y: 24, w: 3, h: 2 } as TileRect,
  /** Arribeños, the Barrio Chino's street (brick paving, lanterns). */
  chinoStreet: { x: 23, y: 3, w: 3, h: 23 } as TileRect,
  /** The dragon dance troupe roams Arribeños up and down between these rows, at x 24.5. */
  dragonPath: { x: 24.5, y0: 4, y1: 22 },
  /** The glorieta (solid) and the ring around it where the milonga dances. */
  glorieta: { x: 56, y: 11, w: 6, h: 5 } as TileRect,
  milonga: { x: 54, y: 9, w: 10, h: 9 } as TileRect,
  /** The whole Barrancas park, and the slope band (the steep part, rows 7-9 and 19-20). */
  barrancas: { x: 49, y: 3, w: 20, h: 23 } as TileRect,
  slope: [{ x: 51, y: 7, w: 16, h: 2 }, { x: 51, y: 19, w: 16, h: 2 }] as TileRect[],
};

const CELL_W = 23;
const CELL_H = 13;
const WALLS = ['bone', 'gray', 'cream', 'celeste', 'brick', 'sand'];
const ARRIBENOS_X = 24; // centre column of the street

function porteno(r: () => number, x: number, w: number, kind: BuildingKind): BuildingDef {
  const wall = pick(r, WALLS);
  const floors = kind === 'edificio' ? 4 + Math.floor(r() * 2) : 2 + (r() < 0.3 ? 1 : 0);
  const door = kind === 'edificio' ? Math.floor(w / 2) : kind === 'ph' ? 0 : Math.min(w - 1, r() < 0.5 ? 0 : 1);
  return { x, w, kind, wall, floors, door, roof: r() < 0.5 ? 'clay' : 'gray', tank: r() < 0.4, plants: r() < 0.3 };
}

/** A Barrio Chino building: shops downstairs, homes upstairs (still clients when residential). */
function chino(r: () => number, x: number, w: number, kind: BuildingKind, temple = false): BuildingDef {
  const wall = pick(r, ['red', 'jade', 'cream', 'red', 'bone']);
  const floors = temple ? 2 : kind === 'edificio' ? 4 : 2 + (r() < 0.5 ? 1 : 0);
  const door = kind === 'edificio' ? Math.floor(w / 2) : kind === 'ph' ? 0 : Math.min(w - 1, r() < 0.5 ? 0 : 1);
  return { x, w, kind, wall, floors, door, roof: 'gray', style: temple ? 'chinoTemplo' : 'chino' };
}

/** A 16 x 6 block; buildings within `near` tiles of Arribeños go Chinese. */
function block(r: () => number, bx: number, by: number, chinese: boolean, once: { temple: boolean }): BlockDef {
  const buildings: BuildingDef[] = [];
  const end = bx + 16;
  let x = bx;
  let shops = 0;
  while (x < end) {
    const left = end - x;
    const near = chinese && Math.min(Math.abs(x - ARRIBENOS_X), Math.abs(x + 3 - ARRIBENOS_X)) <= 10;
    const roll = r();
    let kind: BuildingKind = roll < 0.3 ? 'casa' : roll < 0.5 ? 'ph' : roll < 0.85 ? 'edificio' : 'kiosco';
    if (near && roll > 0.72 && shops < 2) kind = pick(r, ['kiosco', 'verduleria', 'kiosco'] as BuildingKind[]);
    if (kind !== 'casa' && kind !== 'ph' && kind !== 'edificio') {
      if (shops >= (near ? 2 : 1)) kind = 'casa';
      else shops++;
    }
    let w = kind === 'edificio' ? 3 + Math.floor(r() * 2) : kind === 'ph' ? 2 : 1 + Math.floor(r() * 2) + (kind === 'kiosco' ? 1 : 0);
    if (w >= left) w = left;
    if (left - w === 1) w = left;
    if (kind === 'edificio' && w < 3) kind = 'casa';
    if (kind === 'ph' && w < 2) kind = 'casa';
    let b: BuildingDef;
    if (near) {
      const t = !once.temple && kind === 'kiosco' && w >= 2;
      if (t) once.temple = true;
      b = chino(r, x, w, kind, t);
    } else b = porteno(r, x, w, kind);
    buildings.push(b);
    x += w;
  }
  return { x: bx, y: by, w: 16, h: 6, buildings };
}

export const generate: AreaGenerator = (seed) => {
  const r = rng(seed);
  const g = gridGround(() => false);
  const set = (x: number, y: number, c: string) => (g[y]![x] = c);
  const fill = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };

  // --- Barrancas: cells (2,0) + (2,1) become one park, edged by veredas. ---
  const B = BELGRANO_LANDMARKS.barrancas;
  fill(B.x, B.y, B.x + B.w - 1, B.y + B.h - 1, '.');
  fill(B.x + 2, B.y + 2, B.x + B.w - 3, B.y + B.h - 3, 'g');
  for (let y = B.y + 2; y <= B.y + B.h - 3; y++)
    for (let x = B.x + 2; x <= B.x + B.w - 3; x++) if ((x * 7 + y * 5) % 13 === 0) set(x, y, 'f');
  // Paths: a ring round the glorieta, the central walk down the slope, and a
  // switchback on each side (down the edge, then in to the ring).
  const G = BELGRANO_LANDMARKS.glorieta;
  fill(G.x - 2, G.y - 2, G.x + G.w + 1, G.y - 2, 'p');
  fill(G.x - 2, G.y + G.h + 1, G.x + G.w + 1, G.y + G.h + 1, 'p');
  fill(G.x - 2, G.y - 2, G.x - 2, G.y + G.h + 1, 'p');
  fill(G.x + G.w + 1, G.y - 2, G.x + G.w + 1, G.y + G.h + 1, 'p');
  fill(G.x + 2, B.y + 2, G.x + 3, B.y + B.h - 3, 'p');
  fill(B.x + 2, B.y + 2, B.x + 2, B.y + B.h - 3, 'p');
  fill(B.x + B.w - 3, B.y + 2, B.x + B.w - 3, B.y + B.h - 3, 'p');
  fill(B.x + 2, G.y + 2, G.x - 2, G.y + 2, 'p');
  fill(G.x + G.w + 1, G.y + 2, B.x + B.w - 3, G.y + 2, 'p');
  fill(G.x, G.y, G.x + G.w - 1, G.y + G.h - 1, 'B');

  // --- Arribeños: brick-paved between the edge band and the junction, the arch's pillars. ---
  fill(23, 3, 25, 12, 'k');
  fill(23, 16, 25, 25, 'k');
  const A = BELGRANO_LANDMARKS.arcoChino;
  for (let y = A.y; y < A.y + A.h; y++) {
    set(A.x, y, 'B');
    set(A.x + A.w - 1, y, 'B');
  }

  // --- Blocks. ---
  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];
  const once = { temple: false };
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      if (i === 2 && j < 2) continue; // the Barrancas
      const bx = i * CELL_W + 5;
      const by = j * CELL_H + 5;
      const b = block(r, bx, by, j < 2 && i < 2, once);
      blocks.push(b);
      const bottom = by + 6;
      for (const off of [1.5, 12.5]) props.push({ kind: r() < 0.3 ? 'jacaranda' : 'tree', x: bx + off, y: bottom + 1.75 });
      if (!(j === 1 && i === 0)) props.push({ kind: 'lamp', x: bx - 1.5, y: bottom + 1.6 });
    }

  // --- Barrio Chino life. ---
  props.push({ kind: 'upright', landmark: 'arcoChino', x: A.x, y: A.y });
  for (const y of [6.4, 11.9, 18.9, 22.4]) props.push({ kind: 'lanterns', x: 24.5, y });
  // The dragon dance is the local rule's: sim/local.ts moves it, render/LocalView.ts draws it.
  props.push({ kind: 'lamp', x: 21.5, y: 12.6 }, { kind: 'lamp', x: 27.5, y: 12.6 });

  // --- Barrancas life: big trees on the slope, benches on the ring, the milonga. ---
  const trees: [number, number, PropDef['kind']][] = [
    [53.2, 6.4, 'tree'], [57, 5.6, 'jacaranda'], [61.2, 6.2, 'tree'], [65, 5.8, 'tree'],
    [52.6, 12.4, 'tree'], [64.8, 12.4, 'jacaranda'], [52.6, 17.8, 'jacaranda'], [65.2, 18.2, 'tree'],
    [53.5, 23.4, 'tree'], [64.5, 23.2, 'jacaranda'], [57.2, 22.8, 'tree'], [60.8, 22.9, 'tree'],
  ];
  for (const [x, y, kind] of trees) props.push({ kind, x, y });
  props.push(
    { kind: 'bench', x: 55, y: 9.4 }, { kind: 'bench', x: 63.5, y: 9.4 },
    { kind: 'bench', x: 54.5, y: 17.6 }, { kind: 'bench', x: 64, y: 17.6 },
    { kind: 'milonga', x: 54.6, y: 16.2 }, { kind: 'milonga', x: 63.4, y: 16.4 }, { kind: 'milonga', x: 59.8, y: 17.5 },
    { kind: 'pigeons', x: 60.5, y: 20.4 },
    { kind: 'lamp', x: 54.5, y: 10.6 }, { kind: 'lamp', x: 63.5, y: 10.6 },
    { kind: 'landmark', landmark: 'barrancas', x: B.x, y: B.y },
    // The Glorieta Malvagni: a y-sorted sprite (you walk behind its dome on the ring path).
    { kind: 'upright', landmark: 'glorieta', x: G.x, y: G.y, base: G.h },
  );

  const lanes: TrafficLane[] = [
    { y: 2.1, dir: 1, x0: 0, x1: 72 },
    { y: 14.6, dir: -1, x0: 0, x1: 46 },
    { y: 27.6, dir: 1, x0: 0, x1: 72 },
    { y: 40.6, dir: -1, x0: 0, x1: 72 },
  ];

  return {
    ground: g.map((row) => row.join('')),
    blocks,
    props,
    lanes,
    plazas: [{ x: B.x + 2, y: B.y + 2, w: B.w - 4, h: B.h - 4 }],
    // You arrive on the vereda by the arch.
    spawn: { x: 19.5, y: 25.2 },
    stop: { x: 17.4, y: 25.6 },
  };
};
