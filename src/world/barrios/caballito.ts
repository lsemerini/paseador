import { BARRIO_SIZE, type AreaGenerator } from '../areaGen';
import { genericCity } from '../places/generic';
import type { PropDef, TileRect, TrafficLane } from '../types';

/**
 * Caballito: the Tranvía Histórico and Parque Rivadavia.
 *
 *   rows 13-15        Emilio Mitre: the old tram line. Rails down the middle
 *                     (row 14), the wooden tram runs east on them (a traffic
 *                     lane of trams only), three paradas on the north vereda.
 *   x 50-66, y 4-12   La Cochera: the brick tram depot, three arched doors on
 *                     the line, a tram resting inside, spur rails over the vereda.
 *   x 26-68, y 16-25  Parque Rivadavia: cells (1,1) and (2,1) merged (the
 *                     street between them is gone): the fountain where the
 *                     paths cross, the puestos de libros (the green book
 *                     stalls) along the Rivadavia side, the calesita, plátanos.
 *   the rest          porteño Caballito: casas, PHs, edificios; plátanos on every vereda.
 *
 * CABA contract: 72 x 42, 3-tile street bands on all four edges.
 */
export const size = BARRIO_SIZE;

/** Landmark footprints (render/landmarks/caballito.ts paints them). */
export const CABALLITO_LANDMARKS = {
  /** The rails along Emilio Mitre (row 14, the whole width). */
  vias: { x: 0, y: 14, w: 72, h: 1 },
  /** La Cochera del Tranvía Histórico: the shed (rows 4-10, solid) and its spur rails over the vereda (rows 11-12). */
  cochera: { x: 50, y: 4, w: 17, h: 9 },
  /** The fountain where the park's paths cross (solid basin in the middle). */
  fuente: { x: 45, y: 18, w: 5, h: 5 },
  /** Los puestos de libros: the green stalls along the Rivadavia side (solid). */
  puestos: { x: 29, y: 23, w: 15, h: 2 },
  /** The paved round the calesita turns on (the calesita itself is a sprite). */
  calesitaPad: { x: 57, y: 17, w: 5, h: 4 },
} as const;

const PARK: TileRect = { x: 26, y: 16, w: 43, h: 10 };
const CALESITA = { x: 58, y: 18, w: 3, h: 2 } as const;

/**
 * Named places for the local rule (area tile coords).
 *   line     the tram's row (the lane runs eastwards, x 0 -> 72, at y 14.6)
 *   paradas  the tram stops: stand there when the tram stops to board
 *   cochera  the depot door the trams come out of / go into
 *   puestos  the book stalls' counter (the vereda row in front of them)
 *   park     Parque Rivadavia
 */
export const CABALLITO_RULE = {
  line: { y: 14, x0: 0, x1: 72 },
  paradas: [
    { x: 7, y: 11, w: 3, h: 2 },
    { x: 34, y: 11, w: 3, h: 2 },
    { x: 43, y: 11, w: 3, h: 2 },
  ] as TileRect[],
  cochera: { x: 56, y: 11, w: 5, h: 2 } as TileRect,
  puestos: { x: 29, y: 25, w: 15, h: 1 } as TileRect,
  park: PARK,
};

const inside = (r: TileRect, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

export const generate: AreaGenerator = (seed) => {
  const base = genericCity(seed, { walls: ['cream', 'rose', 'peach', 'bone', 'sand', 'brick'], mix: { casa: 0.45, ph: 0.25, edificio: 0.3 } });
  const g = base.ground.map((row) => [...row]);
  const set = (x: number, y: number, c: string) => {
    g[y]![x] = c;
  };
  const fill = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  const C = CABALLITO_LANDMARKS;

  // The block where the depot stands goes (cell 2,0), and the park cell's neighbour too (2,1).
  const blocks = base.blocks.filter((b) => !(b.x === 51 && (b.y === 5 || b.y === 18)));

  // Emilio Mitre: no centre line where the rails run.
  fill(0, C.vias.y, 71, C.vias.y, '#');

  // La Cochera: vereda all round, the shed solid.
  fill(49, 3, 68, 12, '.');
  fill(C.cochera.x, C.cochera.y, C.cochera.x + C.cochera.w - 1, C.cochera.y + 6, 'B');

  // Parque Rivadavia: vereda ring, lawn, paths, flower beds.
  fill(PARK.x, PARK.y, PARK.x + PARK.w - 1, PARK.y + PARK.h - 1, '.');
  for (let y = PARK.y + 1; y < PARK.y + PARK.h - 1; y++)
    for (let x = PARK.x + 1; x < PARK.x + PARK.w - 1; x++) set(x, y, (x * 7 + y * 3) % 13 === 0 ? 'f' : 'g');
  // The cross of paths, a ring round the fountain, diagonals to the corners.
  fill(PARK.x + 1, 20, PARK.x + PARK.w - 2, 20, 'p');
  fill(47, PARK.y + 1, 47, PARK.y + PARK.h - 2, 'p');
  fill(44, 17, 50, 17, 'p');
  fill(44, 23, 50, 23, 'p');
  fill(44, 17, 44, 23, 'p');
  fill(50, 17, 50, 23, 'p');
  // Flower beds by the fountain.
  for (const [x, y] of [[42, 18], [52, 18], [42, 22], [52, 22], [41, 18], [53, 22]] as const) set(x, y, 'f');
  // The fountain basin, the book stalls, the calesita: solid.
  fill(C.fuente.x + 1, C.fuente.y + 1, C.fuente.x + 3, C.fuente.y + 3, 'B');
  fill(C.puestos.x, C.puestos.y, C.puestos.x + C.puestos.w - 1, C.puestos.y + C.puestos.h - 1, 'B');
  fill(CALESITA.x, CALESITA.y, CALESITA.x + CALESITA.w - 1, CALESITA.y + CALESITA.h - 1, 'B');

  // Props: plátanos instead of the generic trees, nothing left inside the park or the depot lot.
  const gone = (p: PropDef) => inside(PARK, p.x, p.y) || inside({ x: 49, y: 3, w: 20, h: 10 }, p.x, p.y);
  const props: PropDef[] = base.props.filter((p) => !gone(p)).map((p) => (p.kind === 'tree' ? { ...p, kind: 'platano' as const } : p));
  // More plátanos: Caballito's veredas are tunnels of them (top veredas of the blocks too).
  for (const b of blocks) for (const off of [5.5, 9.5]) props.push({ kind: 'platano', x: b.x + off + 0.5, y: b.y + 7.75 });
  for (const b of blocks) for (const off of [3, 12.5]) props.push({ kind: 'platano', x: b.x + off, y: b.y - 0.6 });

  // The tram: rails, depot, the paradas.
  props.push({ kind: 'landmark', landmark: 'tranviaVias', x: C.vias.x, y: C.vias.y });
  props.push({ kind: 'landmark', landmark: 'cocheraTranvia', x: C.cochera.x, y: C.cochera.y });
  for (const s of CABALLITO_RULE.paradas) props.push({ kind: 'tramStop', x: s.x + 1.5, y: s.y + 1.55 });
  props.push({ kind: 'lamp', x: 49.5, y: 12.6 }, { kind: 'lamp', x: 67.5, y: 12.6 }, { kind: 'platano', x: 68.2, y: 4.6 }, { kind: 'platano', x: 49.6, y: 4.2 });
  props.push({ kind: 'neighborMate', x: 52.4, y: 12.4 });

  // Parque Rivadavia.
  props.push({ kind: 'landmark', landmark: 'rivadaviaFuente', x: C.fuente.x, y: C.fuente.y });
  props.push({ kind: 'landmark', landmark: 'puestosLibros', x: C.puestos.x, y: C.puestos.y });
  for (const x of [30.5, 34.5, 38.5, 42.5]) props.push({ kind: 'bookStall', x, y: 25.05 });
  props.push({ kind: 'landmark', landmark: 'calesitaPad', x: CALESITA.x - 1, y: CALESITA.y - 1 });
  props.push({ kind: 'calesita', x: CALESITA.x + 1.5, y: CALESITA.y + 2.05 });
  for (const [x, y] of [
    [28.2, 18.6], [33, 17.4], [38.5, 18.2], [27.6, 22.4], [36, 22.2], [56, 17.6], [64.5, 18.4], [67.2, 22.6], [55.4, 23.4], [62, 24.2], [44.2, 24.8], [51, 24.8],
  ] as const)
    props.push({ kind: 'platano', x, y });
  props.push({ kind: 'tree', x: 40.4, y: 21.5 }, { kind: 'jacaranda', x: 53.5, y: 21.2 }, { kind: 'jacaranda', x: 31.5, y: 18.4 }, { kind: 'jacaranda', x: 66.4, y: 20.4 });
  props.push({ kind: 'tree', x: 60.5, y: 22.8 }, { kind: 'tree', x: 28.4, y: 24.4 });
  props.push(
    { kind: 'bench', x: 41.5, y: 19.7 }, { kind: 'bench', x: 54, y: 19.7 }, { kind: 'bench', x: 31, y: 21.7 }, { kind: 'bench', x: 63, y: 21.7 },
    { kind: 'pigeons', x: 46, y: 24.2 }, { kind: 'pigeons', x: 35, y: 20.6 },
    { kind: 'lamp', x: 43.5, y: 17.4 }, { kind: 'lamp', x: 51.5, y: 23.4 }, { kind: 'lamp', x: 26.5, y: 25.6 }, { kind: 'lamp', x: 68.5, y: 25.6 },
  );

  // The tram's lane carries no traffic: the tram runs on the sim's timetable (sim/local.ts, drawn by render/LocalView.ts).
  const lanes: TrafficLane[] = base.lanes.filter((l) => l.y !== 14.6);

  return {
    ...base,
    ground: g.map((row) => row.join('')),
    blocks,
    props,
    lanes,
    plazas: [{ x: PARK.x + 1, y: PARK.y + 1, w: PARK.w - 2, h: PARK.h - 2 }],
  };
};
