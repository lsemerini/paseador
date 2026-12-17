import { AREA_H, AREA_W, type AreaGenerator } from '../areaGen';
import type { TileRect } from '../types';
import { compose, sections } from './compose';
import { generate as cayenne } from './guianas/cayenne';
import { CORENTYNE, generate as georgetown } from './guianas/georgetown';
import { MAROWIJNE, generate as paramaribo } from './guianas/paramaribo';

/**
 * Las Guayanas, one place in three sections, west to east: Georgetown (Guyana) | Paramaribo (Surinam) | Cayenne (Guayana Francesa).
 *
 * Between them, the border rivers: the Corentyne (Guyana | Surinam) and the
 * Marowijne / Maroni (Surinam | Guayana Francesa). Neither has a bridge: each
 * is crossed on a ferry docked across it (the Canawaima ferry, the bac to
 * Saint-Laurent), the only walkable way from one country into the next.
 */
export const size = sections(3, 1);

export const generate: AreaGenerator = (seed) => ({
  ...compose(seed, [[{ gen: georgetown }, { gen: paramaribo }, { gen: cayenne }]]),
  // Every river and the coast carry the Amazon's silt: muddy brown water.
  waters: [{ kind: 'muddy', x: 0, y: 0, w: 3 * AREA_W, h: AREA_H }],
});

/**
 * Where the Guianas' local rule (spec: "Paseo trinacional") looks, in area
 * tile coords: the three countries, the two border rivers and the ferry decks
 * across them (the walkable crossings).
 */
export const RULE_SPOTS: {
  countries: Record<'guyana' | 'suriname' | 'guyane', TileRect>;
  rivers: Record<'corentyne' | 'marowijne', TileRect>;
  ferries: Record<'corentyne' | 'marowijne', TileRect>;
} = {
  countries: {
    guyana: { x: 0, y: 0, w: AREA_W, h: AREA_H },
    suriname: { x: AREA_W, y: 0, w: AREA_W, h: AREA_H },
    guyane: { x: 2 * AREA_W, y: 0, w: AREA_W, h: AREA_H },
  },
  rivers: {
    corentyne: { x: CORENTYNE.x, y: 0, w: 2 * CORENTYNE.w, h: AREA_H },
    marowijne: { x: AREA_W + MAROWIJNE.x, y: 0, w: 2 * MAROWIJNE.w, h: AREA_H },
  },
  ferries: {
    corentyne: { x: CORENTYNE.x, y: CORENTYNE.ferryY, w: 2 * CORENTYNE.w, h: 3 },
    marowijne: { x: AREA_W + MAROWIJNE.x, y: MAROWIJNE.ferryY, w: 2 * MAROWIJNE.w, h: 3 },
  },
};
