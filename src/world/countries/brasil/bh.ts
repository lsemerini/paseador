import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, cellX, type BlockStyle } from '../../cities/kit';

/**
 * Belo Horizonte: the Serra do Curral closing the horizon, a grid of
 * modernist flats with brise-soleil and botecos on the corners, and down by
 * the Lagoa da Pampulha, Niemeyer's Igreja São Francisco de Assis: four
 * concrete vaults in a row, Portinari's blue-and-white azulejos on the back,
 * the slanted bell tower. Yellow ipês, capybaras grazing on the shore,
 * pedal boats and a pão de queijo cart.
 */

/** Footprints (tiles) shared with render/landmarks/brasilSul.ts. */
export const BH = {
  serra: { w: 66, h: 6 },
  igreja: { w: 15, h: 5 },
  ipe: { w: 1, h: 1 },
  /** The lagoon's tile rect (section coords). */
  lagoa: { x: 30, y: 26, w: 37, h: 10 },
} as const;

export const BH_STYLE: BlockStyle = {
  style: 'bh-predio',
  walls: ['cream', 'bone', 'peach', 'white', 'sand', 'celeste', 'rose'],
  mix: { casa: 0.25, ph: 0.15, edificio: 0.6, shop: 0.18 },
  floors: { casa: [2, 3], ph: [3, 3], edificio: [4, 5] },
  edificioW: [3, 5],
  shops: ['kiosco', 'panaderia', 'cafe', 'verduleria'],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  // Serra do Curral backdrop over the top, edge streets running past it.
  a.fill(3, 0, 66, 6, 'M');
  a.prop('landmark', 3, 0, { landmark: 'bh-serra' });
  a.vStreet(0);
  a.vStreet(69);
  a.vStreet(23, 6, 23);
  a.vStreet(46, 6, 23);
  a.hStreet(6);
  a.hStreet(20);
  a.hStreet(39);
  a.streets();

  a.lane(7.6, 1, { vehicles: CITY_TRAFFIC });
  a.lane(21.6, -1, { vehicles: CITY_TRAFFIC });
  a.lane(40.6, 1, { vehicles: CITY_TRAFFIC });

  for (let i = 0; i < 3; i++) {
    const b = a.block(cellX(i) + 2, 11, 16, 6, BH_STYLE);
    a.curbProps(b, 'tree', [1.5, 12.5]);
  }
  for (const [x, y] of [[4, 18], [21.5, 18], [44.5, 18], [67.5, 18]] as const) a.prop('upright', x - 0.5, y - 1, { landmark: 'bh-ipe' });

  // Pampulha: lawn, the lagoon with a ragged shore, the church on the bank.
  a.fill(3, 23, 66, 16, 'g');
  // Paths across the lawn, flowers.
  a.paint(3, 23, 66, 16, (x, y) => (y === 37 || x === 27 ? '.' : (x * 7 + y * 3) % 13 === 0 ? 'f' : 'g'));
  // The lagoon: a wobbly shore; along its north bank the orla's calçadão. A lake (blue, grassy banks).
  const L = BH.lagoa;
  a.water('lake', L.x, L.y - 2, L.w, L.h + 4);
  for (let x = L.x; x < L.x + L.w; x++) {
    const u = (x - L.x - L.w / 2 + 0.5) / (L.w / 2);
    const half = Math.pow(Math.max(0, 1 - u * u), 0.35) * (L.h / 2);
    if (half < 1.5) continue;
    const mid = L.y + L.h / 2 + 0.7 * Math.sin(x * 0.23);
    const t = Math.round(mid - half);
    const b = Math.round(mid + half);
    a.fill(x, t - 1, 1, 1, 'w');
    a.fill(x, t, 1, b - t, 'W');
  }
  a.plazas.push({ x: 3, y: 23, w: 66, h: 16 });
  // The church: a solid footprint, drawn as a y-sorted sprite (its vaults rise above it).
  a.fill(8, 30, BH.igreja.w, BH.igreja.h, 'B');
  a.prop('upright', 8, 30, { landmark: 'bh-igreja' });
  for (const [x, y] of [[5, 26], [25, 26], [5, 37.6], [25.5, 35.5], [29, 24.4], [66, 24.4]] as const) a.prop('upright', x - 0.5, y - 1, { landmark: 'bh-ipe' });
  a.prop('stall', 26, 30.6);
  a.prop('bench', 14, 37.6);
  a.prop('tree', 5.5, 31.5);
  a.prop('tree', 24.5, 31.5);
  a.prop('pigeons', 18, 27.5);
  a.prop('bench', 50, 38.4);
  a.prop('critter', 20, 37.4, { critter: 'bh-capivara' });
  a.prop('critter', 64, 37.3, { critter: 'bh-capivara' });
  a.prop('critter', 44, 30, { critter: 'bh-garca-voo' });
  a.prop('critter', 31, 37.2, { critter: 'bh-garca' });
  a.prop('critter', 67.5, 31, { critter: 'bh-garca' });
  a.prop('lamp', 27.5, 27);
  a.prop('lamp', 27.5, 34);

  return a.build({ x: 27.5, y: 31 }, { x: 25.4, y: 38.6 });
};
