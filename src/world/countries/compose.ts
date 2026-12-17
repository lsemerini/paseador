import type { DistrictId } from '../../config/stages';
import { AREA_H, AREA_W, type AreaGenerator, type AreaSize, type GeneratedArea, type GeneratedDistrict } from '../areaGen';
import { genericCity, type GenericOptions } from '../places/generic';

/**
 * Countries are built from SECTIONS: 72 x 42 pieces (the size of an old city
 * map or a barrio) laid side by side and stacked. Neighbouring sections must
 * meet on walkable ground somewhere along their shared edge (the generic
 * section has streets on all four edges; the old city maps have streets on
 * their left and right edges): tests/areas.test.ts checks that every door is
 * reachable from the country's spawn.
 *
 * A content agent can keep using sections (write a section generator per
 * region: "Salta", "Bariloche"...) or replace the whole country generator with
 * one that paints `size` directly. Either way the file exports `size` and
 * `generate`.
 */

export interface Section {
  /** Builds the 72 x 42 section in its own coords. */
  gen: AreaGenerator;
  /** Seed offset from the country's seed (default: its index). */
  salt?: number;
  /** A fixed seed instead (the old city maps keep theirs, so their doors don't move). */
  seed?: number;
  /** An old city map keeps its own district (stage, pay, local rule, client numbering). */
  district?: DistrictId;
}

/** A placeholder section: today's generic town in a given style. */
export const town = (o: GenericOptions = {}): Section => ({ gen: (seed) => genericCity(seed, o) });

/**
 * Assemble a country from rows of sections (null = solid filler). The spawn
 * and the airport are the first section's, or `home`'s ([col, row]).
 */
export function compose(seed: number, rows: (Section | null)[][], home: [number, number] = [0, 0]): GeneratedArea {
  const w = Math.max(...rows.map((r) => r.length)) * AREA_W;
  const h = rows.length * AREA_H;
  const g: string[][] = Array.from({ length: h }, () => Array<string>(w).fill('M'));
  const out: GeneratedArea = { ground: [], blocks: [], props: [], lanes: [], plazas: [], spawn: { x: 0, y: 0 }, stop: { x: 0, y: 0 }, districts: [] };
  let k = 0;
  rows.forEach((row, j) =>
    row.forEach((sec, i) => {
      k++;
      if (!sec) return;
      const ox = i * AREA_W;
      const oy = j * AREA_H;
      const a = sec.gen(sec.seed ?? seed + 101 * (sec.salt ?? k), { w: AREA_W, h: AREA_H });
      for (let y = 0; y < AREA_H; y++) for (let x = 0; x < AREA_W; x++) g[oy + y]![ox + x] = a.ground[y]?.[x] ?? 'M';
      for (const b of a.blocks) out.blocks.push({ ...b, x: b.x + ox, y: b.y + oy, buildings: b.buildings.map((d) => ({ ...d, x: d.x + ox })) });
      out.props.push(...a.props.map((p) => ({ ...p, x: p.x + ox, y: p.y + oy })));
      out.lanes.push(...a.lanes.map((l) => ({ ...l, y: l.y + oy, x0: l.x0 + ox, x1: l.x1 + ox })));
      out.plazas.push(...a.plazas.map((p) => ({ ...p, x: p.x + ox, y: p.y + oy })));
      if (a.waters?.length) (out.waters ??= []).push(...a.waters.map((r) => ({ ...r, x: r.x + ox, y: r.y + oy })));
      const spawn = { x: a.spawn.x + ox, y: a.spawn.y + oy };
      if (i === home[0] && j === home[1]) {
        out.spawn = spawn;
        out.stop = { x: a.stop.x + ox, y: a.stop.y + oy };
      }
      for (const d of a.districts ?? []) out.districts!.push(shift(d, ox, oy));
      if (sec.district) out.districts!.push({ id: sec.district, rects: [{ x: ox, y: oy, w: AREA_W, h: AREA_H }], origin: spawn, anchor: { x: ox, y: oy } });
    }),
  );
  out.ground = g.map((r) => r.join(''));
  return out;
}

const shift = (d: GeneratedDistrict, ox: number, oy: number): GeneratedDistrict => ({
  ...d,
  rects: d.rects.map((r) => ({ ...r, x: r.x + ox, y: r.y + oy })),
  origin: d.origin && { x: d.origin.x + ox, y: d.origin.y + oy },
  anchor: d.anchor && { x: d.anchor.x + ox, y: d.anchor.y + oy },
});

/** Size of a grid of sections. */
export const sections = (cols: number, rows: number): AreaSize => ({ w: cols * AREA_W, h: rows * AREA_H });
