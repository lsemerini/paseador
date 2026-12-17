import type { AreaGenerator } from '../areaGen';
import { AREA_H, AREA_W } from '../areaGen';
import type { TileRect } from '../types';
import { generate as bogota } from '../cities/bogota';
import { generate as barranquilla } from './colombia/barranquilla';
import { generate as cafetero } from './colombia/cafetero';
import { generate as cali } from './colombia/cali';
import { generate as cartagena } from './colombia/cartagena';
import { generate as medellin } from './colombia/medellin';
import { compose, sections } from './compose';

/**
 * Colombia, north (the Caribbean) up (2 x 3 sections):
 *
 *   Cartagena | Barranquilla
 *   Medellín  | Bogotá (old map, district 'bogota', home: the ciclovía)
 *   Cali      | Eje Cafetero (Valle de Cocora, Salento)
 *
 * Connections: Cartagena's bottom avenue meets Medellín's top corners;
 * Medellín meets Bogotá (side streets) and Cali (bottom corners); Cali's right
 * edge street meets Salento's road. Barranquilla joins Cartagena on its left.
 */
export const size = sections(2, 3);

export const generate: AreaGenerator = (seed) =>
  compose(
    seed,
    [
      [{ gen: cartagena }, { gen: barranquilla }],
      [{ gen: medellin }, { gen: bogota, district: 'bogota', seed: 9700 }],
      [{ gen: cali }, { gen: cafetero }],
    ],
    [1, 1],
  );

/**
 * Where Colombia's local rule (sim/local.ts: the ciclovía, any 'v' ground in
 * the country) and its possible extensions live, in area tiles.
 *  - ciclovias: Bogotá's (the original) and Medellín's Sunday ciclovía on its
 *    bottom avenue (already counts: the rule checks 'v' ground anywhere here).
 *  - metrocable: Medellín's bottom station (at the foot of the hill, by the
 *    avenue) and the Comuna 13 mirador at the top of the escalators.
 *  - escaleras: the walkable outdoor escalators (column of 'k' up the hill).
 */
export const RULE_SPOTS: Readonly<Record<string, TileRect>> = {
  cicloviaBogota: { x: AREA_W, y: AREA_H + 35, w: AREA_W, h: 3 },
  cicloviaMedellin: { x: 0, y: AREA_H + 36, w: AREA_W, h: 3 },
  metrocableStation: { x: 40, y: AREA_H + 18, w: 6, h: 3 },
  mirador: { x: 13, y: AREA_H + 1, w: 11, h: 2 },
  escaleras: { x: 18, y: AREA_H + 3, w: 2, h: 15 },
};
