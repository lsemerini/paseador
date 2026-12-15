import type { Legend, Matrix } from '../pixelMatrix';
import { tileMatrix, withBottomRows } from '../pixelMatrix';
import type { PaletteName } from '../palette';

/** Ground tiles (16x16). The bake step paints the whole neighbourhood from these. */

// Vereda: the classic Buenos Aires "vainilla" baldosa, 8x8 motif tiled 2x2.
const BALDOSA = [
  '11111113',
  '12212213',
  '12212213',
  '11111113',
  '12212213',
  '12212213',
  '11111113',
  '33333333',
];
export const SIDEWALK: Matrix = tileMatrix(BALDOSA, 2, 2);
export const SIDEWALK_LEGEND: Legend = { '1': 'tile', '2': 'tileDk', '3': 'tileLn' };

export const ASPHALT: Matrix = [
  'aaaaaaaaaaaaaaaa',
  'aaaaaAaaaaaaaaaa',
  'aaaaaaaaaaaasaaa',
  'aaAaaaaaaaaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaasaaaaAa',
  'aaaaaaaaaaaaaaaa',
  'asaaaaaaaaaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaAaaaaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaAaaas',
  'aaaaaaaaaaaaaaaa',
  'aaasaaaaaaaaaaaa',
  'aaaaaaaaaaaaAaaa',
  'aaaaaaaaaaaaaaaa',
];
export const ASPHALT_LEGEND: Legend = { a: 'asphalt', A: 'asphaltLt', s: 'slate', w: 'bone', y: 'yellow' };

/** Dashed centre line for horizontal streets (rotated for vertical ones). */
export const ASPHALT_LINE_H: Matrix = ASPHALT.map((row, y) =>
  y === 7 || y === 8 ? 'aaaawwwwwwwwaaaa' : row,
);
export const ASPHALT_LINE_V: Matrix = ASPHALT.map((row) => row.slice(0, 7) + 'ww' + row.slice(9)).map(
  (row, y) => (y < 4 || y > 11 ? ASPHALT[y]! : row),
);

/** Senda peatonal: stripes run along the walking direction. */
export const CROSSWALK_H: Matrix = ASPHALT.map((row) =>
  [...row].map((c, x) => (x % 4 === 1 || x % 4 === 2 ? 'w' : c)).join(''),
);
export const CROSSWALK_V: Matrix = ASPHALT.map((row, y) => (y % 4 === 1 || y % 4 === 2 ? 'w'.repeat(16) : row));

export const GRASS: Matrix = [
  'gggggggggggggggg',
  'gggGgggggggggggg',
  'ggGgGggggggggLgg',
  'gggggggggggggggg',
  'gggggggggGgggggg',
  'ggggggggGgGggggg',
  'gLgggggggggggggg',
  'gggggggggggggggg',
  'gggggggggggggGgg',
  'ggggGggggggggGgg',
  'gggGgGgggggggggg',
  'gggggggggLgggggg',
  'gggggggggggggggg',
  'gggggggGgggggggg',
  'ggLggggGgggGgggg',
  'gggggggggggggggg',
];
export const GRASS_FLOWERS: Matrix = GRASS.map((row, y) =>
  y === 3 ? 'ggggywgggggggggg' : y === 9 ? 'ggggGgggggggwygg' : y === 13 ? 'gyggggggGggggggg' : row,
);
export const GRASS_LEGEND: Legend = { g: 'grass', G: 'grassDk', L: 'leaf', y: 'yellow', w: 'paper' };

/** Polvo de ladrillo, the crushed-brick paths of every porteño plaza. */
export const BRICK_PATH: Matrix = [
  'rrrrrrrrrrrrrrrr',
  'rrrrprrrrrrrRrrr',
  'rRrrrrrrrrrrrrrr',
  'rrrrrrrrrprrrrrr',
  'rrrrrrRrrrrrrrrr',
  'rrprrrrrrrrrrrpr',
  'rrrrrrrrrRrrrrrr',
  'rrrrrrrrrrrrrrrr',
  'rrrRrrrrrrrrrrrr',
  'rrrrrrrrrrrrprrr',
  'rrrrrrprrrrrrrrr',
  'rprrrrrrrrrRrrrr',
  'rrrrrrrrrrrrrrrr',
  'rrrrRrrrrrprrrrr',
  'rrrrrrrrrrrrrrrr',
  'rrrrrrrrRrrrrrrr',
];
export const BRICK_PATH_LEGEND: Legend = { r: 'brick', R: 'brickDk', p: 'peach' };

/** Curb strip drawn along sidewalk edges that meet the street. */
export const CURB_H: Matrix = ['ffffffffffffffff', 'ssssssssssssssss'];
export const CURB_LEGEND: Legend = { f: 'fog', s: 'slate' };

/** Rooftops (azoteas) seen from above. */
const CLAY = ['rrrrrrrR', 'rprrrrrR', 'rrrrrrrR', 'rrrrrrrR', 'rrrrrrrR', 'rrrrrrrR', 'rrrrrrrR', 'RRRRRRRR'];
export const ROOF_CLAY: Matrix = tileMatrix(CLAY, 2, 2);
export const ROOF_CLAY_LEGEND: Legend = { r: 'peach', R: 'rose', p: 'sand' };
export const ROOF_GRAY: Matrix = tileMatrix(
  ['ffffffff', 'ffffffff', 'fffFffff', 'ffffffff', 'ffffffff', 'fffffffF', 'ffffffff', 'ffffffff'],
  2,
  2,
);
export const ROOF_GRAY_LEGEND: Legend = { f: 'fog', F: 'stone' };

// ---------------------------------------------------------------------------
// Facades. 'w'/'W' are the wall colour and its shade, chosen per building.

export interface WallScheme {
  w: PaletteName;
  W: PaletteName;
}
export const WALL_SCHEMES: Record<string, WallScheme> = {
  cream: { w: 'cream', W: 'creamDk' },
  rose: { w: 'rose', W: 'brick' },
  peach: { w: 'peach', W: 'brick' },
  bone: { w: 'bone', W: 'fog' },
  gray: { w: 'fog', W: 'stone' },
  brick: { w: 'brick', W: 'brickDk' },
  sand: { w: 'sand', W: 'brown' },
  celeste: { w: 'celeste', W: 'blue' },
};

export function facadeLegend(scheme: WallScheme, accent: [PaletteName, PaletteName] = ['red', 'yellow']): Legend {
  return {
    w: scheme.w,
    W: scheme.W,
    f: 'bone',
    F: 'fog',
    g: 'navy',
    G: 'celeste',
    d: 'brown',
    D: 'brownDk',
    k: 'ink',
    y: 'yellow',
    p: 'leaf',
    P: 'grassDk',
    r: 'night',
    n: 'grass',
    o: accent[0],
    O: accent[1],
    s: 'stone',
  };
}

export const WALL: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwWwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwWwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwWwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'WWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWW',
];
export const WALL_UPPER: Matrix = withBottomRows(WALL, ['wwwwwwwwwwwwwwww', 'wwwwwwwwwwwwwwww']);

/** Ground-floor window with half-lowered green persiana. */
export const WINDOW: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwffffffffffwww',
  'wwwfppppppppfwww',
  'wwwfPPPPPPPPfwww',
  'wwwfppppppppfwww',
  'wwwfPPPPPPPPfwww',
  'wwwfGgggggggfwww',
  'wwwfgGggggggfwww',
  'wwwfggggggggfwww',
  'wwFFFFFFFFFFFFww',
  'wwwWWWWWWWWWWwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'WWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWW',
];
export const WINDOW_UPPER: Matrix = withBottomRows(WINDOW, ['wwwwwwwwwwwwwwww', 'wwwwwwwwwwwwwwww']);

/** Wooden double door with transom: the classic casa chorizo entrance. */
export const DOOR: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwFFFFFFFFFFwww',
  'wwwfgGggggggfwww',
  'wwwffffffffffwww',
  'wwwfdddDDdddfwww',
  'wwwfdDdDDdDdfwww',
  'wwwfdDdDDdDdfwww',
  'wwwfdddDDdddfwww',
  'wwwfdddDDdydfwww',
  'wwwfdddDDdddfwww',
  'wwwfdDdDDdDdfwww',
  'wwwfdDdDDdDdfwww',
  'wwwfdddDDdddfwww',
  'wwwfdddDDdddfwww',
  'WWWfdddDDdddfWWW',
  'WWssssssssssssWW',
];

/** Edificio entrance: iron grille over glass. */
export const DOOR_APT: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwFFFFFFFFFFwww',
  'wwwfGgggggggfwww',
  'wwwffffffffffwww',
  'wwwfrgrgrgrgfwww',
  'wwwfrGrgrgrgfwww',
  'wwwfrgrGrgrgfwww',
  'wwwfrgrgrgrgfwww',
  'wwwfrgrgrgyrfwww',
  'wwwfrgrgrgrgfwww',
  'wwwfrgrgrGrgfwww',
  'wwwfrgrgrgrgfwww',
  'wwwfrgrgrgrgfwww',
  'wwwfrrrrrrrrfwww',
  'WWWfrgrgrgrgfWWW',
  'WWssssssssssssWW',
];

/** PH gate: a tall iron reja leading down a long corridor. */
export const DOOR_GATE: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwrrrrrrrrrrwww',
  'wwwrDrDrDrDrrwww',
  'wwwrDrDrDrDrrwww',
  'wwwrrrrrrrrrrwww',
  'wwwrDrDrDrDrrwww',
  'wwwrDrDrDrDrrwww',
  'wwwrDrDrDrDrrwww',
  'wwwrDrDrDrDyrwww',
  'wwwrDrDrDrDrrwww',
  'wwwrDrDrDrDrrwww',
  'wwwrDrDrDrDrrwww',
  'wwwrDrDrDrDrrwww',
  'wwwrrrrrrrrrrwww',
  'WWWrDrDrDrDrrWWW',
  'WWssssssssssssWW',
];

/** Upper-floor balcony with a potted plant. */
export const BALCONY: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwffffffffffwww',
  'wwwfGgggggggfwww',
  'wwwfgGggggggfwww',
  'wnwfggggggggfwww',
  'nnnfggggggggfwww',
  'nnnfggggggggfwww',
  'rrrrrrrrrrrrrrrr',
  'roorWrWrWrWrWrWr',
  'roorWrWrWrWrWrWr',
  'FFFFFFFFFFFFFFFF',
  'WWWWWWWWWWWWWWWW',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
];

/** Shop window (vidriera) with goods in the shop's two accent colours. */
export const SHOPFRONT: Matrix = [
  'wwwwwwwwwwwwwwww',
  'ffffffffffffffff',
  'fGgggggggggggggf',
  'fgGggggggggggggf',
  'fggggggggggggggf',
  'fggggggggggggggf',
  'fgoOogoOogoOoggf',
  'fgooogOoogooOggf',
  'fFFFFFFFFFFFFFFf',
  'fgOoOgoOogOoOggf',
  'fggggggggggggggf',
  'fggggggggggggggf',
  'ffffffffffffffff',
  'wwwwwwwwwwwwwwww',
  'WWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWW',
];

export const SHOP_DOOR: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwffffffffffwww',
  'wwwfGgggggggfwww',
  'wwwfgGggggggfwww',
  'wwwfggggggggfwww',
  'wwwfggggggggfwww',
  'wwwfggggggggfwww',
  'wwwfggggggkgfwww',
  'wwwfggggggkgfwww',
  'wwwfggggggggfwww',
  'wwwfggggggggfwww',
  'wwwfggggggggfwww',
  'wwwfggggggggfwww',
  'wwwfggggggggfwww',
  'WWWfggggggggfWWW',
  'WWssssssssssssWW',
];

/** Striped awning (toldo), overlaid on the top of a shop's ground floor. */
export const AWNING: Matrix = [
  '1122112211221122',
  '1122112211221122',
  '1122112211221122',
  '.12..12..12..12.',
];

/** Cornice strip along the top of every facade. */
export const CORNICE: Matrix = ['ffffffffffffffff', 'FFFFFFFFFFFFFFFF', 'WWWWWWWWWWWWWWWW'];
