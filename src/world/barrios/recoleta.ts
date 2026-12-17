import { BARRIO_SIZE, type AreaGenerator } from '../areaGen';
import { gridGround, pick, rng } from '../places/generic';
import type { BlockDef, BuildingDef, BuildingKind, PropDef, TileRect, TrafficLane } from '../types';

/**
 * Recoleta: elegant, Parisian. French petit-hôtels and mansard buildings
 * (building style 'frances', render/landmarks/recoleta.ts), the Cementerio de
 * la Recoleta with its Doric portico, the Basílica del Pilar beside it, and
 * the gomero in front of La Biela, café tables under its branches.
 *
 * The usual 3 x 3 grid of 23 x 13 cells (3-tile street bands on every edge,
 * so the avenues meet Palermo, Caballito and Microcentro), except:
 *   cells (2,0)+(2,1)  the Cementerio: walls x 50-67, y 4-24 (the street
 *                      between the two cells is gone; its lane stops short),
 *                      one way in: the portico on the south wall (x 57-60)
 *   cell (1,1)         the Basílica del Pilar on its garden, Plaza Francia's feria
 *   cell (1,2)         a short block ending in La Biela (corner café), then the
 *                      plaza with the gomero; café tables on the vereda
 *
 * Contract for CABA barrios: exactly BARRIO_SIZE (72 x 42), see world/layout.ts.
 */
export const size = BARRIO_SIZE;

/** Footprints of the art (render/landmarks/recoleta.ts paints them), in area tiles. */
export const RECOLETA_ART = {
  /** The walled cemetery, baked into the ground (walls, mausoleums, alleys). */
  cementerio: { x: 50, y: 4, w: 18, h: 21 },
  /** The Doric portico: an 'upright' sprite on the south wall (you walk under it). */
  portico: { x: 55, y: 24, w: 8, h: 1 },
  /** Basílica del Pilar: an 'upright' sprite (its tower hides you on the vereda behind). */
  basilica: { x: 31, y: 18, w: 8, h: 5 },
} as const;

/** Mausoleum grid inside the walls: 2 x 2 tombs, 1-tile alleys, a 4-wide avenue from the gate. */
const TOMB_COLS = [51, 54, 61, 64] as const;
const TOMB_ROWS = [6, 9, 12, 16, 19] as const;
/** Evita's vault (Familia Duarte): the tomb at this col/row. */
const EVITA = { x: 64, y: 16 } as const;
/** The Cristo on its pedestal where the avenues cross. */
const CRISTO = { x: 58, y: 14, w: 2, h: 1 } as const;

/** A tomb's look, by position (the art file reads it from here so the map and the art agree). */
export type TombKind = 'temple' | 'dome' | 'angel' | 'granite' | 'evita';
export function tombKind(x: number, y: number): TombKind {
  if (x === EVITA.x && y === EVITA.y) return 'evita';
  const k = ((x * 7 + y * 13) ^ (x * y)) % 4;
  return (['temple', 'dome', 'angel', 'granite'] as const)[k]!;
}
export const TOMBS: readonly { x: number; y: number; kind: TombKind }[] = TOMB_COLS.flatMap((x) => TOMB_ROWS.map((y) => ({ x, y, kind: tombKind(x, y) })));
export const CEMENTERIO_CRISTO: TileRect = CRISTO;
/** Cypresses in a few alley corners of the cemetery (tiles). */
const CIPRESES: readonly (readonly [number, number])[] = [[53, 23], [66, 23], [56, 11], [63, 8]];

/**
 * What the local rule needs (area tile coords; render nothing from here).
 *   cemetery   the walkable inside of the walls (alleys, avenues)
 *   portico    the gate tiles, the only way in and out
 *   evita      the alley tile row in front of the Duarte vault: the checkpoint
 *   cats       where the cemetery cats nap (a 'cat' prop stands on each)
 *   biela      La Biela's terrace (café tables on the vereda, under the gomero)
 *   basilica   the church's footprint (solid)
 */
export const RECOLETA_RULE = {
  cemetery: { x: 51, y: 5, w: 16, h: 19 } as TileRect,
  portico: { x: 57, y: 24, w: 4, h: 1 } as TileRect,
  evita: { x: EVITA.x, y: EVITA.y + 2, w: 2, h: 1 } as TileRect,
  cats: [
    { x: 53.5, y: 8.7 },
    { x: 63.5, y: 18.7 },
    { x: 55.4, y: 15.8 },
    { x: 66.4, y: 11.7 },
    { x: 52.2, y: 22.7 },
  ] as const,
  biela: { x: 34, y: 37, w: 9, h: 2 } as TileRect,
  basilica: { x: RECOLETA_ART.basilica.x, y: RECOLETA_ART.basilica.y, w: RECOLETA_ART.basilica.w, h: RECOLETA_ART.basilica.h } as TileRect,
} as const;

const WALLS = ['cream', 'bone', 'white', 'gray', 'cream', 'bone', 'sand'];
const SHOP_KINDS: BuildingKind[] = ['panaderia', 'kiosco', 'veterinaria'];

/** French buildings for a block row from x0, w tiles wide (h 6). */
function frenchRow(r: () => number, x0: number, w: number, shopAllowed: boolean): BuildingDef[] {
  const out: BuildingDef[] = [];
  let x = x0;
  const end = x0 + w;
  let shop = !shopAllowed;
  while (x < end) {
    const left = end - x;
    let bw = r() < 0.6 ? 3 + Math.floor(r() * 2) : 2;
    if (bw >= left || left - bw === 1) bw = left;
    let kind: BuildingKind = bw >= 3 ? (r() < 0.8 ? 'edificio' : 'casa') : r() < 0.5 ? 'ph' : 'casa';
    if (!shop && bw === 2 && r() < 0.5) {
      kind = pick(r, SHOP_KINDS);
      shop = true;
    }
    const floors = kind === 'edificio' ? 4 : kind === 'ph' ? 3 : 3 + (r() < 0.4 ? 1 : 0);
    out.push({
      x, w: bw, kind, wall: pick(r, WALLS), floors, door: kind === 'ph' ? 0 : Math.floor(bw / 2),
      roof: 'gray', style: 'frances', plants: r() < 0.5,
    });
    x += bw;
  }
  return out;
}

export const generate: AreaGenerator = (seed) => {
  const r = rng(seed);
  const g = gridGround(() => false);
  const set = (x: number, y: number, c: string) => {
    if (y >= 0 && y < g.length && x >= 0 && x < g[0]!.length) g[y]![x] = c;
  };
  const fill = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };

  const blocks: BlockDef[] = [];
  const props: PropDef[] = [];
  const plazas: TileRect[] = [];

  // --- Plain French blocks: cells (0,0) (1,0) (0,1) (0,2) (2,2).
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [0, 2], [2, 2]] as const) {
    const bx = i * 23 + 5;
    const by = j * 13 + 5;
    blocks.push({ x: bx, y: by, w: 16, h: 6, buildings: frenchRow(r, bx, 16, true) });
    for (const off of [1.5, 12.5]) props.push({ kind: r() < 0.25 ? 'jacaranda' : 'tree', x: bx + off, y: by + 7.75 });
    props.push({ kind: 'lamp', x: bx - 1.5, y: by + 7.6 }, { kind: 'lamp', x: bx + 7.5, y: by + 7.6 });
  }

  // --- Cementerio de la Recoleta: cells (2,0)+(2,1) and the street between them.
  const C = RECOLETA_ART.cementerio;
  fill(49, 3, 68, 25, '.');
  fill(C.x, C.y, C.x + C.w - 1, C.y + C.h - 1, 'B');
  fill(C.x + 1, C.y + 1, C.x + C.w - 2, C.y + C.h - 2, '.');
  for (const t of TOMBS) fill(t.x, t.y, t.x + 1, t.y + 1, 'B');
  fill(CRISTO.x, CRISTO.y, CRISTO.x + CRISTO.w - 1, CRISTO.y + CRISTO.h - 1, 'B');
  // The gate through the south wall.
  const P = RECOLETA_RULE.portico;
  fill(P.x, P.y, P.x + P.w - 1, P.y, '.');
  // The walls, paving and flower beds are baked; the north wall with the cypresses peeking over it, the
  // vaults, the Cristo and the corner cypresses are y-sorted sprites (you walk behind them, not over them).
  props.push({ kind: 'landmark', landmark: 'recoletaCementerio', x: C.x, y: C.y, split: 1 });
  TOMBS.forEach((t, i) => props.push({ kind: 'upright', landmark: `recoletaTumba-${i}`, x: t.x, y: t.y, base: 2 }));
  props.push({ kind: 'upright', landmark: 'recoletaCristo', x: CRISTO.x, y: CRISTO.y, base: CRISTO.h });
  for (const [x, y] of CIPRESES) props.push({ kind: 'upright', landmark: 'recoletaCipres', x, y, base: 0.8 });
  props.push({ kind: 'upright', landmark: 'recoletaPortico', x: RECOLETA_ART.portico.x, y: RECOLETA_ART.portico.y });
  for (const c of RECOLETA_RULE.cats) props.push({ kind: 'cat', x: c.x, y: c.y });
  // The main avenue is lined with trees; benches by the Cristo.
  for (const y of [8.6, 11.6, 18.6, 21.6]) props.push({ kind: 'tree', x: 57.3, y }, { kind: 'tree', x: 60.7, y });
  props.push({ kind: 'bench', x: 56.2, y: 15.7 }, { kind: 'bench', x: 62, y: 15.7 });
  plazas.push(RECOLETA_RULE.cemetery);
  // Outside the walls: a lamp either side of the portico, trees on the long vereda.
  props.push({ kind: 'lamp', x: 54.5, y: 25.6 }, { kind: 'lamp', x: 63.5, y: 25.6 });
  for (const y of [7.5, 13.5, 19.5]) props.push({ kind: 'tree', x: 68.5, y }, { kind: 'tree', x: 49.4, y });

  // --- Basílica del Pilar on its garden: cell (1,1).
  fill(28, 18, 43, 23, 'g');
  for (let y = 18; y <= 23; y++) for (let x = 28; x <= 43; x++) if ((x * 7 + y * 3) % 11 === 0) set(x, y, 'f');
  fill(28, 23, 43, 23, 'p');
  fill(29, 18, 29, 23, 'p');
  fill(41, 18, 41, 23, 'p');
  const Bs = RECOLETA_ART.basilica;
  fill(Bs.x, Bs.y, Bs.x + Bs.w - 1, Bs.y + Bs.h - 1, 'B');
  props.push({ kind: 'upright', landmark: 'recoletaBasilica', x: Bs.x, y: Bs.y });
  plazas.push({ x: 28, y: 18, w: 16, h: 6 });
  // Plaza Francia's feria artesanal on the garden paths, under the trees.
  props.push({ kind: 'stall', x: 30.5, y: 21.4 }, { kind: 'stall', x: 41.6, y: 20.2 }, { kind: 'stall', x: 42.8, y: 23.4 });
  props.push({ kind: 'tree', x: 28.6, y: 19.2 }, { kind: 'jacaranda', x: 43.4, y: 18.6 }, { kind: 'tree', x: 40.2, y: 22.6 });
  props.push({ kind: 'bench', x: 35, y: 24.6 }, { kind: 'lamp', x: 30.5, y: 25.6 }, { kind: 'lamp', x: 39.5, y: 25.6 });
  props.push({ kind: 'pigeons', x: 34.5, y: 23.7 });

  // --- Cell (1,2): a short block ending in La Biela, then the gomero's plaza.
  const biela: BuildingDef = { x: 35, w: 3, kind: 'cafe', wall: 'cream', floors: 3, door: 1, roof: 'gray', style: 'frances' };
  blocks.push({ x: 28, y: 31, w: 10, h: 6, buildings: [...frenchRow(r, 28, 7, false), biela] });
  fill(38, 31, 43, 36, 'g');
  fill(38, 36, 43, 36, 'p');
  fill(38, 31, 38, 36, 'p');
  plazas.push({ x: 38, y: 31, w: 6, h: 6 });
  props.push({ kind: 'gomero', x: 41.2, y: 35.4 });
  props.push({ kind: 'bench', x: 40.8, y: 32.2 }, { kind: 'lamp', x: 43.6, y: 31.4 }, { kind: 'pigeons', x: 39.6, y: 33.8 });
  // La Biela's terrace: café tables on the vereda, the gomero's shade.
  for (const [x, y] of [[34.6, 38.5], [37.2, 38.5], [39.8, 38.5], [42.4, 38.5], [36, 37.4], [41, 37.4]] as const) props.push({ kind: 'cafeTable', x, y });
  props.push({ kind: 'tree', x: 29.5, y: 38.75 }, { kind: 'lamp', x: 26.5, y: 38.6 });

  for (const b of blocks) fill(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, 'B');

  const lanes: TrafficLane[] = [
    { y: 2.1, dir: 1, x0: 0, x1: 72 },
    // The street between rows 0 and 1 ends at the cemetery's west vereda.
    { y: 14.6, dir: -1, x0: 0, x1: 46 },
    { y: 27.6, dir: 1, x0: 0, x1: 72 },
    { y: 40.6, dir: -1, x0: 0, x1: 72 },
  ];

  return {
    ground: g.map((row) => row.join('')),
    blocks,
    props,
    lanes,
    plazas,
    spawn: { x: 19.5, y: 12 },
    stop: { x: 21.4, y: 12.6 },
  };
};
