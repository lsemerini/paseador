import type { BlockStyle } from './kit';

/** Building mixes for the city generators (render/cityBaker.ts draws each style). */

/** Ciudad Vieja: low colonial houses, pastel walls, wooden doors and shutters. */
export const COLONIAL: BlockStyle = {
  style: 'colonial',
  walls: ['cream', 'rose', 'peach', 'bone', 'celeste', 'sand', 'ocre'],
  mix: { casa: 0.6, ph: 0.2, edificio: 0.1, shop: 0.15 },
  floors: { casa: [2, 3], ph: [2, 2], edificio: [3, 4] },
  edificioW: [3, 3],
};

/** Montevideo's rambla / Copacabana fronts: white modernist slabs with balconies. */
export const RAMBLA: BlockStyle = {
  style: 'rambla',
  walls: ['white', 'bone', 'cream', 'celeste'],
  mix: { casa: 0.1, ph: 0.15, edificio: 0.8, shop: 0.1 },
  floors: { casa: [2, 3], ph: [3, 3], edificio: [4, 5] },
  edificioW: [3, 5],
};

export const PRAIA: BlockStyle = { ...RAMBLA, style: 'praia', walls: ['white', 'peach', 'celeste', 'bone', 'sand'] };

/** Grey towers: Paulista (with helipads) and Providencia. */
export const RASCACIELOS: BlockStyle = {
  style: 'rascacielos',
  walls: ['gray', 'stone', 'bone', 'glass', 'slate'],
  mix: { casa: 0.06, ph: 0.06, edificio: 0.9, shop: 0.12 },
  floors: { casa: [5, 7], ph: [6, 8], edificio: [7, 10] },
  edificioW: [3, 5],
  shops: ['cafe', 'kiosco', 'panaderia'],
};

/** Santiago's mid-rise: glass and concrete. */
export const MODERNO: BlockStyle = {
  style: 'moderno',
  walls: ['glass', 'gray', 'bone', 'cream', 'glass'],
  mix: { casa: 0.25, ph: 0.15, edificio: 0.6, shop: 0.12 },
  floors: { casa: [2, 2], ph: [2, 3], edificio: [4, 5] },
  edificioW: [3, 4],
};

/** Rio: colourful cubes piled up the hill. */
export const FAVELA: BlockStyle = {
  style: 'favela',
  walls: ['yellow', 'celeste', 'rose', 'orange', 'green', 'peach', 'lilac', 'white', 'brickRaw'],
  mix: { casa: 0.85, ph: 0.15, edificio: 0, shop: 0.08 },
  floors: { casa: [2, 4], ph: [3, 4], edificio: [3, 4] },
  shops: ['kiosco', 'verduleria'],
};

/** Lima: yellow (and ochre, blue) facades with closed wooden balconies. */
export const BALCON: BlockStyle = {
  style: 'balcon',
  walls: ['yellow', 'yellow', 'ocre', 'celeste', 'rose', 'bone'],
  mix: { casa: 0.45, ph: 0.25, edificio: 0.3, shop: 0.12 },
  floors: { casa: [3, 4], ph: [3, 4], edificio: [4, 5] },
  edificioW: [3, 4],
};

/** Bogotá: red brick everywhere. */
export const LADRILLO: BlockStyle = {
  style: 'ladrillo',
  walls: ['brick', 'brick', 'brickDk', 'brickLt'],
  mix: { casa: 0.4, ph: 0.2, edificio: 0.45, shop: 0.12 },
  floors: { casa: [2, 3], ph: [2, 3], edificio: [4, 5] },
  edificioW: [3, 5],
};
