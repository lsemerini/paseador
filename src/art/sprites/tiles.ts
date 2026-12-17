import type { Legend, Matrix } from '../pixelMatrix';
import { tileMatrix, withBottomRows } from '../pixelMatrix';
import type { PaletteName } from '../palette';

/** Ground tiles (16x16). The bake step paints the whole neighbourhood from these. */

// Vereda: 8x8 baldosas. Mostly plain; the bake step sprinkles in variants
// (a few classic "vainilla" tiles, worn, cracked, patched with cement).
const BALDOSA_PLAIN = ['11111113', '11111113', '11111113', '11111113', '11111113', '11111113', '11111113', '33333333'];
export const BALDOSAS: Record<string, { m: Matrix; weight: number }> = {
  plain: { m: BALDOSA_PLAIN, weight: 70 },
  vainilla: {
    m: ['11111113', '12212213', '12212213', '11111113', '12212213', '12212213', '11111113', '33333333'],
    weight: 6,
  },
  worn: { m: ['22222223', '22222223', '22122223', '22222223', '22222223', '22222213', '22222223', '33333333'], weight: 7 },
  crack: { m: ['11111113', '11611113', '11161113', '11161113', '11116113', '11111613', '11111113', '33333333'], weight: 5 },
  patch: { m: ['44444443', '44454443', '44444443', '44444443', '45444443', '44444543', '44444443', '33333333'], weight: 3 },
  chipped: { m: ['11111113', '11111113', '11111113', '11111113', '11111113', '11111663', '11116663', '33333333'], weight: 3 },
  // Baldosas rotas: a corner broken off down to the dirt, a loose one sitting crooked, one split.
  broken: { m: ['11111113', '11111113', '11111113', '11111613', '11116763', '11167773', '11677773', '33333333'], weight: 2 },
  loose: { m: ['22222226', '29999916', '29111116', '29111116', '29111116', '29111116', '21111116', '66666666'], weight: 1.5 },
  split: { m: ['11161113', '11161113', '22226222', '11111613', '11111613', '11116113', '11116113', '33333333'], weight: 2 },
};
/** Whole-tile sidewalk (used where a single tile is needed, e.g. under blocks). */
export const SIDEWALK: Matrix = tileMatrix(BALDOSA_PLAIN, 2, 2);
export const SIDEWALK_LEGEND: Legend = { '1': 'tile', '2': 'tileDk', '3': 'tileDk', '4': 'fog', '5': 'stone', '6': 'tileLn', '7': 'creamDk', '9': 'bone' };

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

/** Street details, overlaid on plain asphalt now and then. */
export const MANHOLE: Matrix = ['..ssss..', '.sSSSSs.', 'sSsSSsSs', 'sSSSSSSs', 'sSsSSsSs', 'sSSSSSSs', '.sSSSSs.', '..ssss..'];
export const POTHOLE: Matrix = ['..kkkk...', '.kKKKKkk.', 'kKKKKKKKk', '.kkKKKkk.', '...kkk...'];
export const ASPHALT_PATCH: Matrix = ['kkkkkkkkkk', 'kkkkkkkkkk', 'kkkkkkkkkk', 'kkkkkkkkkk', 'kkkkkkkkkk', 'kkkkkkkkkk'];
export const STREET_DETAIL_LEGEND: Legend = { s: 'stone', S: 'slate', k: 'slate', K: 'night' };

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
  /** Freshly repainted (from Nordelta on: money in the air). */
  fresh: { w: 'paper', W: 'bone' },
};

/**
 * Per-house details picked deterministically by the bake step: the colour of
 * the wooden door, of the persianas, and of the geraniums in the window boxes.
 */
export interface FacadeDeco {
  door: [PaletteName, PaletteName];
  shutter: [PaletteName, PaletteName];
  flowers: [PaletteName, PaletteName];
}
/** The bundles a house can get (door wood, persianas, flowers). */
export const DECOS: FacadeDeco[] = [
  { door: ['brown', 'brownDk'], shutter: ['grassDk', 'leaf'], flowers: ['red', 'pink'] },
  { door: ['grassDk', 'leaf'], shutter: ['grassDk', 'leaf'], flowers: ['pink', 'paper'] },
  { door: ['brown', 'brownDk'], shutter: ['brown', 'brownDk'], flowers: ['red', 'yellow'] },
  { door: ['blue', 'navy'], shutter: ['bone', 'fog'], flowers: ['lilac', 'pink'] },
  { door: ['grassDk', 'leaf'], shutter: ['brown', 'brownDk'], flowers: ['orange', 'yellow'] },
  { door: ['brown', 'brownDk'], shutter: ['celeste', 'blue'], flowers: ['pink', 'red'] },
];
const DEFAULT_DECO: FacadeDeco = DECOS[0]!;

export function facadeLegend(
  scheme: WallScheme,
  accent: [PaletteName, PaletteName] = ['red', 'yellow'],
  deco: FacadeDeco = DEFAULT_DECO,
): Legend {
  return {
    w: scheme.w,
    W: scheme.W,
    f: 'bone',
    F: 'fog',
    g: 'navy',
    G: 'celeste',
    d: deco.door[0],
    D: deco.door[1],
    t: deco.shutter[0],
    T: deco.shutter[1],
    x: deco.flowers[0],
    X: deco.flowers[1],
    q: 'brown',
    Q: 'brownDk',
    k: 'ink',
    y: 'yellow',
    p: 'leaf',
    P: 'grassDk',
    r: 'night',
    n: 'grass',
    c: 'lime',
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

/** Plain wall of an upper storey: a raised panel, and the string course under the floor. */
export const WALL_UPPER: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwFFFFFFFFFFFfww',
  'wwFwwwwwwwwwwfww',
  'wwFwwwwwwwwwwfww',
  'wwFwwwwwwwwwwfww',
  'wwFwwwwwwwwwwfww',
  'wwFwwwwwwwwwwfww',
  'wwFwwwwwwwwwwfww',
  'wwFwwwwwwwwwwfww',
  'wwffffffffffffww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'ffffffffffffffff',
  'WWWWWWWWWWWWWWWW',
];

/**
 * Ground-floor windows of a casa chorizo: tall, moulded lintel, iron reja.
 * Variants: reja with a window box of geraniums; closed wooden persianas;
 * a roller persiana half down over the reja.
 */
export const WINDOW: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwFfffffffffffFw',
  'wwwWWWWWWWWWWWww',
  'wwwfTTTTTTTTTfww',
  'wwwftTtTtTtTtfww',
  'wwwfrrrrrrrrrfww',
  'wwwfGrgrgrgrgfww',
  'wwwfgrGrgrgrgfww',
  'wwwfgrgrgrGrgfww',
  'wwwfgrgrgrgrgfww',
  'wwwfrrrrrrrrrfww',
  'wwnxXnxcXnxXnxww',
  'wwqqqqqqqqqqqqww',
  'wwwQQQQQQQQQQwww',
  'WWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWW',
];
export const WINDOW_SHUTTERS: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwFfffffffffffFw',
  'wwwWWWWWWWWWWWww',
  'wwwfTTTTTTTTTfww',
  'wwwfttttTttttfww',
  'wwwfTTTTTTTTTfww',
  'wwwfttttTttttfww',
  'wwwfTTTTTTTTTfww',
  'wwwfttttTytttfww',
  'wwwfTTTTTTTTTfww',
  'wwwfttttTttttfww',
  'wwFfffffffffffFw',
  'wwwWWWWWWWWWWWww',
  'wwwwwwwwwwwwwwww',
  'WWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWW',
];
export const WINDOW_ROLLER: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwFfffffffffffFw',
  'wwwWWWWWWWWWWWww',
  'wwwfTTTTTTTTTfww',
  'wwwftttttttttfww',
  'wwwfTTTTTTTTTfww',
  'wwwftttttttttfww',
  'wwwfrrrrrrrrrfww',
  'wwwfGrgrgrgrgfww',
  'wwwfgrgrgrgrgfww',
  'wwwfrrrrrrrrrfww',
  'wwFfffffffffffFw',
  'wwwWWWWWWWWWWWww',
  'wwwwwwwwwwwwwwww',
  'WWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWW',
];

/**
 * The top row of a casa or PH front: its pretil, crowned by a balustrade (or
 * solid, with a moulded panel) over a frieze and a dentilled cornice.
 */
const CORNICE_ROWS = [
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'ffffffffffffffff',
  'FFFFFFFFFFFFFFFF',
  'WfWfWfWfWfWfWfWf',
  'WWWWWWWWWWWWWWWW',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
];
export const PARAPET_BALUS: Matrix = [
  'ffffffffffffffff',
  'FFFFFFFFFFFFFFFF',
  'wWWfWWfWWfWWfWwW',
  'wWWfFWfFWfFWfFwW',
  'wWWfFWfFWfFWfFwW',
  'wWWfWWfWWfWWfWwW',
  'ffffffffffffffff',
  'WWWWWWWWWWWWWWWW',
  ...CORNICE_ROWS,
];
export const PARAPET_SOLID: Matrix = [
  'ffffffffffffffff',
  'FFFFFFFFFFFFFFFF',
  'wwwwwwwwwwwwwwww',
  'wwFFFFFFFFFFFfww',
  'wwFwwwwwwwwwwfww',
  'wwFwwwwwwwwwwfww',
  'wwffffffffffffww',
  'wwwwwwwwwwwwwwww',
  ...CORNICE_ROWS,
];

/** Upper-storey window: persiana half down, mullion, sill and string course. */
export const WINDOW_UPPER: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwFfffffffffffFw',
  'wwwWWWWWWWWWWWww',
  'wwwfTTTTTTTTTfww',
  'wwwftttttttttfww',
  'wwwfTTTTTTTTTfww',
  'wwwfGgggfggggfww',
  'wwwfgGggfggggfww',
  'wwwfggggfggggfww',
  'wwwfggggfggggfww',
  'wwFfffffffffffFw',
  'wwwWWWWWWWWWWWww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'ffffffffffffffff',
  'WWWWWWWWWWWWWWWW',
];

/** Tall wooden double door with a barred fanlight: the casa chorizo entrance. */
export const DOOR: Matrix = [
  'wwwwwffffffwwwww',
  'wwwwfgrGGrgfwwww',
  'wwwfgrgGGgrgfwww',
  'wwwffffffffffwww',
  'wwwfdddDddddfwww',
  'wwwfdDdDddDdfwww',
  'wwwfdDdDddDdfwww',
  'wwwfdDdDddDdfwww',
  'wwwfdddDddddfwww',
  'wwwfdDdDydDdfwww',
  'wwwfdDdDddDdfwww',
  'wwwfdDdDddDdfwww',
  'wwwfdDdDddDdfwww',
  'wwwfdddDddddfwww',
  'WWWfdddDddddfWWW',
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
  'wwwwwffffffwwwww',
  'wwwwfrrrrrrfwwww',
  'wwwfrQrxrQrrfwww',
  'wwwfrrrrrrrrfwww',
  'wwwfrQrQrQrrfwww',
  'wwwfrQrQrQrrfwww',
  'wwwfrQrQrQrrfwww',
  'wwwfrQrQrQrrfwww',
  'wwwfrQrQrQyrfwww',
  'wwwfrQrQrQrrfwww',
  'wwwfrQrQrQrrfwww',
  'wwwfrQrQrQrrfwww',
  'wwwfrQrQrQrrfwww',
  'wwwfrrrrrrrrfwww',
  'WWWfrQrQrQrrfWWW',
  'WWssssssssssssWW',
];

/** Upper-floor French window on a balcony: wrought railing, a geranium pot at each end. */
export const BALCONY: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwFfffffffffffFw',
  'wwwWWWWWWWWWWWww',
  'wwwfTTTTTTTTTfww',
  'wwwftttttttttfww',
  'wwwfGgggfggggfww',
  'wwwfgGggfggggfww',
  'wxnfggggfggggxXw',
  'wrrrrrrrrrrrrrrw',
  'wrxrgrgrfrgrgrXw',
  'wrqrgrgrfrgrgrqw',
  'wffffffffffffffw',
  'wFFFFFFFFFFFFFFw',
  'wwWWWWWWWWWWWWww',
  'ffffffffffffffff',
  'WWWWWWWWWWWWWWWW',
];

/** Shop window (vidriera) with goods in the shop's two accent colours. */
export const SHOPFRONT: Matrix = [
  'wwwwwwwwwwwwwwww',
  'ffffffffffffffff',
  'fGgggggggfgggggf',
  'fgGggggggfgggggf',
  'fggGgggggfgggggf',
  'fggggggggfgggggf',
  'fgoOogoOofoOoggf',
  'fgooogOoofooOggf',
  'fFFFFFFFFFFFFFFf',
  'fgOoOgoOofOoOggf',
  'fggggggggfgggggf',
  'fggggggggfgggggf',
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
  'wwwfggGgggggfwww',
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

/** Striped awning (toldo) with a scalloped valance, over a shop's ground floor. */
export const AWNING: Matrix = [
  '1122112211221122',
  '1122112211221122',
  '1122112211221122',
  '1122112211221122',
  '1122112211221122',
  '.12..12..12..12.',
];

/** Cornice strip along the top of every facade. */
export const CORNICE: Matrix = ['ffffffffffffffff', 'FFFFFFFFFFFFFFFF', 'WWWWWWWWWWWWWWWW'];

/**
 * The parapet (pretil) that crowns a porteño front, drawn just above the
 * facade on the roof's edge: a balustrade, or solid with a frieze, both on a
 * moulded cornice with dentils.
 */
export const BALUSTRADE: Matrix = [
  'ffffffffffffffff',
  'FFFFFFFFFFFFFFFF',
  '.w...w...w...w..',
  'wwW.wwW.wwW.wwW.',
  '.W...W...W...W..',
  'ffffffffffffffff',
  'wwwwwwwwwwwwwwww',
  'WfWfWfWfWfWfWfWf',
];
export const PRETIL: Matrix = [
  'ffffffffffffffff',
  'FFFFFFFFFFFFFFFF',
  'wwwwwwwwwwwwwwww',
  'wwFwwwwFFwwwwFww',
  'wwwwwwwwwwwwwwww',
  'ffffffffffffffff',
  'wwwwwwwwwwwwwwww',
  'WfWfWfWfWfWfWfWf',
];

// ---------------------------------------------------------------------------
// Chalets: white walls, a reja window, a front garden behind a low brick wall
// with an iron fence. Legend: chaletLegend().

export function chaletLegend(wall: [PaletteName, PaletteName], deco: FacadeDeco = DEFAULT_DECO): Legend {
  return {
    w: wall[0],
    W: wall[1],
    f: 'bone',
    F: 'fog',
    g: 'navy',
    G: 'celeste',
    r: 'night',
    n: 'grass',
    N: 'grassDk',
    c: 'lime',
    x: deco.flowers[0],
    X: deco.flowers[1],
    b: 'brick',
    B: 'brickDk',
    d: deco.door[0],
    D: deco.door[1],
    y: 'yellow',
    s: 'stone',
  };
}

const CHALET_FENCE = [
  'rnrXrnrxrnrcrnrn',
  'rnrnrxrnrXrnrxrn',
  'rrrrrrrrrrrrrrrr',
  'ffffffffffffffff',
  'bbbbbbbBbbbbbbbB',
  'bbbBbbbbbbbBbbbb',
  'BBBBBBBBBBBBBBBB',
];
export const CHALET_WINDOW: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwFfffffffffffFw',
  'wwwfrrrrrrrrrfww',
  'wwwfGrgrgrgrgfww',
  'wwwfgrGrgrgrgfww',
  'wwwfgrgrgrgrgfww',
  'wnFfffffffffffFw',
  'cnxXnwwwwwwnxXnc',
  'nnxXncnxXnnxXncn',
  ...CHALET_FENCE,
];
export const CHALET_GARDEN: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwww',
  'wwwwwwwnwwwwwwww',
  'wwwwwnxnnwwwwwww',
  'wwwwnxXnxnwwwwww',
  'wwwnnxnnXxnwwwww',
  'wwnxnnxXnnxnwwww',
  'wnxXncnxnXnnxwww',
  'cnnxXnnxXncnxXnw',
  ...CHALET_FENCE,
];
export const CHALET_DOOR: Matrix = [
  'wwwwwwwwwwwwwwww',
  'wwwwwffffffwwwww',
  'wwwwfddDDddfwwww',
  'wwwwfdDddDdfwwww',
  'wwwwfdDddDdfwwww',
  'wwwwfddddydfwwww',
  'wwwwfdDddDdfwwww',
  'cnwwfdDddDdfwwnc',
  'ffnnfddddddfnnff',
  'bBnrrrrrrrrrrnbB',
  'bBnrsrsrsrsrrnbB',
  'bBrrsrsrsrsrrrbB',
  'bBrsrsrsrsrsrrbB',
  'bBrrrrrrrrrrrrbB',
  'BbssssssssssssbB',
  'BBssssssssssssBB',
];

/** Verdulería: cajones de fruta in front of the shop window (two crates a tile). */
export const FRUIT_CRATES: Matrix = [
  '..Aaa.....Eee...',
  '.AaaAa...EeeEe..',
  'aaAaaaa.eeEeeee.',
  'ddddddd.ddddddd.',
  'dDdDdDd.dDdDdDd.',
  'ddddddd.ddddddd.',
  'DDDDDDD.DDDDDDD.',
];
/** What the crates hold, two by two: oranges, lemons, apples, lettuce, pears. */
export const FRUITS: [PaletteName, PaletteName][] = [
  ['orange', 'yellow'],
  ['yellow', 'paper'],
  ['red', 'pink'],
  ['grass', 'lime'],
  ['lime', 'yellow'],
];
