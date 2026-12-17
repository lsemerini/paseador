import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX, type BlockStyle } from '../../cities/kit';

/**
 * Curitiba: the Jardim Botânico's white iron-and-glass greenhouse over its
 * French garden (two cells merged), araucarias everywhere, wooden houses of
 * the Polish and Ukrainian immigrants with their lace eaves (lambrequins),
 * the red biarticulated express on its canaleta stopping at a glass tube
 * station, and Rua XV de Novembro, the flower street, with the little tram
 * that became a children's reading room.
 */

/** Footprints (tiles) shared with render/landmarks/brasilSul.ts. */
export const CURITIBA = {
  estufa: { w: 14, h: 8 },
  tubo: { w: 5, h: 1 },
  bondinho: { w: 3, h: 1 },
  araucaria: { w: 1, h: 1 },
} as const;

/** Wooden houses (casas/ph) and plain brick-and-glass flats (edificios). */
export const CURITIBA_STYLE: BlockStyle = {
  style: 'curitiba-madeira',
  walls: ['cream', 'celeste', 'yellow', 'green', 'rose', 'white', 'peach'],
  mix: { casa: 0.6, ph: 0.15, edificio: 0.25, shop: 0.15 },
  floors: { casa: [2, 2], ph: [2, 3], edificio: [4, 5] },
  edificioW: [3, 4],
  shops: ['panaderia', 'cafe', 'kiosco', 'verduleria'],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  a.hStreet(0);
  a.hStreet(13, 0, 26);
  a.hStreet(13, 46, 72);
  a.hStreet(26);
  a.hStreet(39);
  for (const x of [0, 23, 46, 69]) a.vStreet(x);
  a.streets();

  a.lane(2.1, 1, { vehicles: CITY_TRAFFIC });
  a.lane(14.6, -1, { vehicles: CITY_TRAFFIC }, 0, 26);
  a.lane(14.6, -1, { vehicles: CITY_TRAFFIC }, 46, 72);
  // The canaleta: only the red biarticulados (render: art/sprites/brasilSul.ts).
  a.lane(27.6, 1, { vehicles: ['critter-curitiba-biarticulado'] });
  a.lane(40.6, -1, { vehicles: CITY_TRAFFIC });

  // Neighbourhood blocks on both sides.
  for (const i of [0, 2]) {
    for (const y of [5, 18, 31]) {
      const b = a.block(cellX(i) + 2, y, 16, 6, CURITIBA_STYLE);
      a.curbProps(b, 'tree', [1.5, 12.5]);
    }
  }
  // Araucarias on the corners (y-sorted sprites).
  for (const [x, y] of [[4, 12.2], [21.5, 12.2], [48.5, 25], [67.5, 25], [4, 38], [67.5, 12.2]] as const) a.prop('upright', x - 0.5, y - 1, { landmark: 'curitiba-araucaria' });

  // Jardim Botânico: the greenhouse on top, the French garden down to the canaleta.
  a.fill(26, 3, 20, 23, 'g');
  a.fill(29, 4, CURITIBA.estufa.w, CURITIBA.estufa.h, 'B');
  a.prop('landmark', 29, 4, { landmark: 'curitiba-estufa' });
  a.paint(26, 12, 20, 14, (x, y) => {
    const dx = Math.abs(x - 35.5);
    if (x === 26 || x === 45 || y === 25 || y === 12) return '.';
    if (dx < 1) return '.';
    if (y === 18 || y === 19) return '.';
    // Parterres: flower embroidery in the lawn.
    if ((y === 14 || y === 16 || y === 21 || y === 23) && dx > 2 && dx < 8) return 'f';
    if ((x === 29 || x === 42) && y > 13 && y < 24) return 'f';
    return 'g';
  });
  a.plazas.push({ x: 26, y: 3, w: 20, h: 23 });
  for (const [x, y] of [[27.5, 5.5], [44.5, 5.5], [27.5, 11.5], [44.5, 11.5], [27.5, 22], [44.5, 22]] as const)
    a.prop('upright', x - 0.5, y - 1, { landmark: 'curitiba-araucaria' });
  a.prop('bench', 32, 18.9);
  a.prop('bench', 39.5, 18.9);
  a.prop('pigeons', 35.5, 20.6);

  // Rua XV de Novembro: petit-pavé, flower beds, the tube station and the bondinho.
  a.paint(26, 29, 20, 10, (x, y) => ((x === 30 || x === 41) && y > 30 && y < 38 ? 'f' : 'w'));
  a.plazas.push({ x: 26, y: 29, w: 20, h: 10 });
  a.fill(27, 29, CURITIBA.tubo.w, 1, 'B');
  a.prop('upright', 27, 29, { landmark: 'curitiba-tubo' });
  a.fill(36, 33, CURITIBA.bondinho.w, 1, 'B');
  a.prop('upright', 36, 33, { landmark: 'curitiba-bondinho' });
  a.prop('stall', 33.5, 36.6);
  a.prop('stall', 43, 31.6);
  a.prop('bench', 38, 37.6);
  a.prop('planter', 28.5, 37.6);
  a.prop('planter', 44, 37.6);
  a.prop('lamp', 33, 30.6);
  a.prop('lamp', 43, 35.6);

  return a.build({ x: 36, y: 31.5 }, { x: 34.4, y: 37.6 });
};
