import type { BlockStyle } from '../../cities/kit';

/**
 * Colombia's building mixes (render/landmarks/colombia.ts draws the styles),
 * and the landmark footprints the render side reads (tiles).
 */

/** Cartagena: colonial houses in warm colours, wooden balconies spilling bougainvillea, clay roofs. */
export const CARTAGENA: BlockStyle = {
  style: 'cartagena-balcon',
  walls: ['yellow', 'ocre', 'celeste', 'rose', 'peach', 'lilac', 'green', 'bone'],
  mix: { casa: 0.6, ph: 0.25, edificio: 0.1, shop: 0.15 },
  floors: { casa: [2, 3], ph: [2, 3], edificio: [3, 3] },
  edificioW: [3, 3],
};

/** Medellín's comunas: brick piled up the slope, painted ground floors, flowers in every window. */
export const COMUNA: BlockStyle = {
  style: 'medellin-comuna',
  walls: ['brick', 'brickLt', 'brick', 'yellow', 'celeste', 'rose', 'green', 'orange'],
  mix: { casa: 0.7, ph: 0.2, edificio: 0.1, shop: 0.12 },
  floors: { casa: [2, 4], ph: [3, 4], edificio: [4, 5] },
  edificioW: [3, 3],
};

/** Barranquilla: low Caribbean houses in loud colours, with carnival bunting. */
export const CARIBE: BlockStyle = {
  style: 'barranquilla-caribe',
  walls: ['yellow', 'celeste', 'rose', 'green', 'orange', 'lilac', 'white', 'red'],
  mix: { casa: 0.6, ph: 0.25, edificio: 0.15, shop: 0.15 },
  floors: { casa: [1, 2], ph: [2, 2], edificio: [3, 4] },
  edificioW: [3, 4],
};

/** Cali (San Antonio): white and pastel colonial houses under clay roofs. */
export const CALI: BlockStyle = {
  style: 'cafetero-bahareque',
  walls: ['white', 'bone', 'cream', 'peach', 'white'],
  mix: { casa: 0.55, ph: 0.25, edificio: 0.2, shop: 0.15 },
  floors: { casa: [2, 2], ph: [2, 3], edificio: [3, 4] },
  edificioW: [3, 4],
};

/** Salento (Eje Cafetero): white bahareque walls, every balcony, door and shutter a different strong colour. */
export const BAHAREQUE: BlockStyle = {
  style: 'cafetero-bahareque',
  walls: ['white', 'white', 'bone', 'white'],
  mix: { casa: 0.7, ph: 0.25, edificio: 0, shop: 0.15 },
  floors: { casa: [2, 2], ph: [2, 2], edificio: [2, 2] },
};

/** Landmark footprints (tiles). */
export const CO = {
  murallas: { w: 72, h: 3 },
  reloj: { w: 6, h: 2 },
  ventana: { w: 4, h: 1 },
  guirnaldas: { w: 58, h: 4 },
  ladera: { w: 43, h: 18 },
  palacio: { w: 16, h: 5 },
  botero: { w: 2, h: 1 },
  cerros: { w: 66, h: 7 },
  gato: { w: 2, h: 1 },
  salsateca: { w: 4, h: 7 },
  cocora: { w: 72, h: 27 },
  magdalena: { w: 10, h: 42 },
  caliRio: { w: 72, h: 2 },
} as const;

/** Medellín's Metrocable, in section px: from the station at the foot of the hill up to the top. */
export const METROCABLE = { x0: 42 * 16, y0: 14 * 16, x1: 9 * 16, y1: 2 * 16 + 8 } as const;
