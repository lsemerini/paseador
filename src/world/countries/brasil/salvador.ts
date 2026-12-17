import type { AreaGenerator } from '../../areaGen';
import { AreaBuilder, CITY_TRAFFIC, type BlockStyle } from '../../cities/kit';

/**
 * Salvador: up top the Cidade Alta, the Pelourinho's houses in every colour
 * on cobbles around the Largo, the blue Igreja do Rosário dos Pretos, drums
 * rolling in the square; the green escarpment, and the Elevador Lacerda
 * standing against it, down to the Cidade Baixa: the Mercado Modelo, a
 * capoeira roda, a baiana frying acarajé, the beach at its side and the Baía
 * de Todos os Santos with the round Forte São Marcelo and the saveiros.
 * The Ladeira on the west edge climbs between both cities.
 */

/** Footprints (tiles) of Salvador's art (render/landmarks/brasil.ts). */
export const SALVADOR = {
  cobbles: { x: 26, y: 3, w: 20, h: 11 },
  rosario: { x: 31, y: 3, w: 10, h: 7 },
  escarpa: { x: 3, y: 17, w: 69, h: 7 },
  /** The elevator (upright sprite): its base in the Cidade Baixa, its tower against the cliff. */
  elevador: { x: 42, y: 17, w: 5, h: 8 },
  mercado: { x: 27, y: 29, w: 14, h: 7 },
  baia: { x: 58, y: 24, w: 14, h: 18 },
  /** Porto da Barra sand (area-local). */
  beach: { x: 54, y: 24, w: 4, h: 18 },
  /** Elevator stops (area-local): the Praça Tomé de Sousa on top, its door below. */
  elevadorTop: { x: 44.5, y: 15.5 },
  elevadorBottom: { x: 44.5, y: 26 },
} as const;

/** The Pelourinho: two- and three-storey colonial houses, every one its own colour. */
export const CASARIO_SALVADOR: BlockStyle = {
  style: 'salvador-casario',
  walls: ['yellow', 'celeste', 'rose', 'green', 'orange', 'lilac', 'blue', 'peach', 'red'],
  mix: { casa: 0.6, ph: 0.3, edificio: 0.1, shop: 0.16 },
  floors: { casa: [3, 4], ph: [3, 4], edificio: [4, 5] },
  edificioW: [3, 3],
  shops: ['cafe', 'kiosco', 'verduleria', 'panaderia'],
};

export const generate: AreaGenerator = (seed) => {
  const a = new AreaBuilder(seed);
  const S = SALVADOR;
  // Cidade Alta.
  a.hStreet(0);
  a.hStreet(14);
  a.vStreet(0, 0, 42); // the Ladeira, down to the Cidade Baixa
  for (const x of [23, 46, 69]) a.vStreet(x, 0, 17);
  // The escarpment, the beach and the bay.
  a.fill(S.escarpa.x, S.escarpa.y, S.escarpa.w, S.escarpa.h, 'C');
  a.fill(S.beach.x, S.beach.y, S.beach.w, S.beach.h, 's');
  a.fill(S.baia.x, S.baia.y, S.baia.w, S.baia.h, 'W');
  a.water('sea', S.baia.x, S.baia.y, S.baia.w, S.baia.h); // the Baía de Todos os Santos (Atlantic), not the Pacific below a cliff
  // Cidade Baixa.
  a.hStreet(25, 0, 54);
  a.hStreet(39, 0, 54);
  a.vStreet(23, 25, 42);
  a.vStreet(51, 25, 42);
  a.streets();

  const traffic = { vehicles: CITY_TRAFFIC };
  a.lane(1.6, 1, traffic);
  a.lane(15.6, -1, traffic);
  a.lane(26.6, 1, traffic, 0, 54);
  a.lane(40.6, -1, traffic, 0, 54);

  // The Largo do Pelourinho: cobbles, the church, the drums.
  a.prop('landmark', S.cobbles.x, S.cobbles.y, { landmark: 'salvador-cobbles' });
  a.fill(S.rosario.x, S.rosario.y, S.rosario.w, S.rosario.h, 'B');
  a.prop('landmark', S.rosario.x, S.rosario.y, { landmark: 'salvador-rosario' });
  a.plazas.push({ ...S.cobbles });
  a.prop('critter', 32, 12.2, { critter: 'salvador-olodum' });
  a.prop('critter', 36, 13, { critter: 'salvador-olodum' });
  a.prop('critter', 40, 12.2, { critter: 'salvador-olodum' });
  a.prop('critter', 28.5, 11.5, { critter: 'salvador-baiana' });
  a.prop('lamp', 27, 5.5);
  a.prop('lamp', 44.5, 5.5);
  for (const x of [4, 50]) {
    const b = a.block(x, 5, 16, 6, CASARIO_SALVADOR);
    a.curbProps(b, 'lamp', [2, 13.5], false);
  }

  // The escarpment and the Elevador Lacerda.
  a.prop('landmark', S.escarpa.x, S.escarpa.y, { landmark: 'salvador-escarpa' });
  a.fill(S.elevador.x, S.elevador.y, S.elevador.w, S.elevador.h, 'B');
  a.prop('upright', S.elevador.x, S.elevador.y, { landmark: 'salvador-elevador' });

  // Cidade Baixa: the Mercado Modelo and its square.
  a.fill(S.mercado.x, S.mercado.y, S.mercado.w, S.mercado.h, 'B');
  a.prop('landmark', S.mercado.x, S.mercado.y, { landmark: 'salvador-mercado' });
  a.plazas.push({ x: 26, y: 28, w: 25, h: 11 });
  const c0 = a.block(4, 30, 16, 6, { ...CASARIO_SALVADOR, mix: { casa: 0.3, ph: 0.3, edificio: 0.4, shop: 0.15 } });
  a.curbProps(c0, 'palm', [2, 13.5]);
  const c1 = a.block(43, 30, 7, 6, CASARIO_SALVADOR);
  a.curbProps(c1, 'palm', [3], false);
  a.prop('critter', 33, 37.5, { critter: 'salvador-capoeira' });
  a.prop('critter', 45, 37.6, { critter: 'salvador-baiana' });
  a.prop('stall', 27.5, 37.8);
  a.prop('palm', 48.5, 28.4);
  a.prop('palm', 25.5, 28.4);

  // Porto da Barra and the bay.
  a.prop('coco', 56, 30);
  a.prop('coco', 56, 38);
  a.prop('landmark', S.baia.x, S.baia.y, { landmark: 'salvador-baia' });
  a.prop('critter', 63, 33, { critter: 'salvador-saveiro' });
  a.prop('critter', 67, 39, { critter: 'salvador-saveiro' });

  return a.build({ x: 36, y: 11.5 }, { x: 24.5, y: 11.6 });
};
