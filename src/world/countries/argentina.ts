import { AREA_H, AREA_W, type AreaGenerator } from '../areaGen';
import type { TileRect } from '../types';
import { compose, sections } from './compose';
import { bariloche, beagle, marDelPlata, ushuaia } from './argentinaSur';
import { cordoba, mendoza, rosario, salta } from './argentinaNorte';

/**
 * Argentina, the interior (Buenos Aires is a world of its own): one city per
 * section, roughly where they sit on the map. The Andes cities down the left,
 * the pampa and the Atlantic down the right.
 *
 *            x 0                 x 72
 *   y 0      Salta               Córdoba (spawn, airport)
 *   y 42     Mendoza             Rosario
 *   y 84     Bariloche           Mar del Plata
 *   y 126    Ushuaia             Ushuaia: the port and the Beagle Channel
 *
 * Links between sections (section-local tiles; each side keeps them walkable):
 *   - side by side: rows 26-28 on the shared edge (the street that crosses);
 *   - Salta -> Mendoza: columns 46-48 (the Ruta 40 through the cordillera);
 *   - Rosario -> Mar del Plata: columns 23-25;
 *   - Bariloche -> Ushuaia: columns 46-48 (a road through the Martial range).
 * The other edges may be closed (Rosario's Paraná on top, Mar del Plata's sea
 * at the bottom, Bariloche's lake on top).
 */
export const size = sections(2, 4);

/** The cities, as section rects in area tiles (the local rule needs them). */
export const ARGENTINA_CITIES: readonly { id: string; name: string; rect: TileRect }[] = (
  [
    ['salta', 'Salta', 0, 0], ['cordoba', 'Córdoba', 1, 0],
    ['mendoza', 'Mendoza', 0, 1], ['rosario', 'Rosario', 1, 1],
    ['bariloche', 'Bariloche', 0, 2], ['mardelplata', 'Mar del Plata', 1, 2],
    ['ushuaia', 'Ushuaia', 0, 3], ['beagle', 'Ushuaia', 1, 3],
  ] as const
).map(([id, name, i, j]) => ({ id, name, rect: { x: i * AREA_W, y: j * AREA_H, w: AREA_W, h: AREA_H } }));

/** The roads between cities ("rutas"), in area tiles: crossing one with a dog is going "de gira". */
export const ARGENTINA_RUTAS: readonly { from: string; to: string; rect: TileRect }[] = [
  { from: 'salta', to: 'cordoba', rect: { x: AREA_W - 2, y: 26, w: 4, h: 3 } },
  { from: 'mendoza', to: 'rosario', rect: { x: AREA_W - 2, y: AREA_H + 26, w: 4, h: 3 } },
  { from: 'bariloche', to: 'mardelplata', rect: { x: AREA_W - 2, y: 2 * AREA_H + 26, w: 4, h: 3 } },
  { from: 'ushuaia', to: 'beagle', rect: { x: AREA_W - 2, y: 3 * AREA_H + 26, w: 4, h: 3 } },
  { from: 'salta', to: 'mendoza', rect: { x: 46, y: AREA_H - 2, w: 3, h: 4 } },
  { from: 'rosario', to: 'mardelplata', rect: { x: AREA_W + 23, y: 2 * AREA_H - 2, w: 3, h: 4 } },
  { from: 'bariloche', to: 'ushuaia', rect: { x: 46, y: 3 * AREA_H - 2, w: 3, h: 4 } },
];

export const generate: AreaGenerator = (seed) =>
  compose(
    seed,
    [
      [salta, cordoba],
      [mendoza, rosario],
      [bariloche, marDelPlata],
      [ushuaia, beagle],
    ],
    [1, 0],
  );
