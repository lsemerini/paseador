import type { Legend, Matrix } from '../pixelMatrix';

/**
 * The flags on the flagpole prop (render/Props.ts), one per country, 12 x 6,
 * straight (art/textures.ts derives the waving frames). Which one a pole
 * flies comes from its PropDef `flag` or, by default, from where it stands
 * (render/flags.ts).
 */
export type FlagId =
  | 'argentina' | 'uruguay' | 'chile' | 'brasil' | 'peru' | 'ecuador' | 'colombia'
  | 'venezuela' | 'paraguay' | 'bolivia' | 'guyana' | 'suriname' | 'guyane'
  /** The Moon and Mars: the brand plants its own. */
  | 'paseador'
  /** A golf green's pennant (Nordelta). */
  | 'golf';

export const FLAG_LEGEND: Legend = {
  c: 'celeste', w: 'paper', y: 'yellow', b: 'blue', n: 'navy', r: 'red', g: 'grassDk',
  k: 'ink', o: 'orange', l: 'olive',
};

export const FLAGS: Record<FlagId, Matrix> = {
  argentina: [
    'cccccccccccc',
    'cccccccccccc',
    'wwwwwyywwwww',
    'wwwwwyywwwww',
    'cccccccccccc',
    'cccccccccccc',
  ],
  uruguay: [
    'wyywwwwwwwww',
    'wyywbbbbbbbb',
    'wwwwwwwwwwww',
    'bbbbbbbbbbbb',
    'wwwwwwwwwwww',
    'bbbbbbbbbbbb',
  ],
  chile: [
    'nnnnwwwwwwww',
    'nwwnwwwwwwww',
    'nnnnwwwwwwww',
    'rrrrrrrrrrrr',
    'rrrrrrrrrrrr',
    'rrrrrrrrrrrr',
  ],
  brasil: [
    'gggggyyggggg',
    'gggyybbyyggg',
    'gyybbwbbbyyg',
    'gyybbbbbbyyg',
    'gggyybbyyggg',
    'gggggyyggggg',
  ],
  peru: [
    'rrrrwwwwrrrr',
    'rrrrwwwwrrrr',
    'rrrrwrrwrrrr',
    'rrrrwggwrrrr',
    'rrrrwwwwrrrr',
    'rrrrwwwwrrrr',
  ],
  ecuador: [
    'yyyyyyyyyyyy',
    'yyyyyyyyyyyy',
    'yyyyylyyyyyy',
    'bbbbbcbbbbbb',
    'rrrrrrrrrrrr',
    'rrrrrrrrrrrr',
  ],
  colombia: [
    'yyyyyyyyyyyy',
    'yyyyyyyyyyyy',
    'yyyyyyyyyyyy',
    'bbbbbbbbbbbb',
    'rrrrrrrrrrrr',
    'rrrrrrrrrrrr',
  ],
  venezuela: [
    'yyyyyyyyyyyy',
    'yyyyyyyyyyyy',
    'bbbwbwwbwbbb',
    'bbwbbbbbbwbb',
    'rrrrrrrrrrrr',
    'rrrrrrrrrrrr',
  ],
  paraguay: [
    'rrrrrrrrrrrr',
    'rrrrrrrrrrrr',
    'wwwwwyywwwww',
    'wwwwwggwwwww',
    'bbbbbbbbbbbb',
    'bbbbbbbbbbbb',
  ],
  bolivia: [
    'rrrrrrrrrrrr',
    'rrrrrrrrrrrr',
    'yyyyyyyyyyyy',
    'yyyyyyyyyyyy',
    'gggggggggggg',
    'gggggggggggg',
  ],
  // The Golden Arrowhead.
  guyana: [
    'kyywgggggggg',
    'rkkyyyywgggg',
    'rrrkkyyyyyyw',
    'rrrkkyyyyyyw',
    'rkkyyyywgggg',
    'kyywgggggggg',
  ],
  suriname: [
    'gggggggggggg',
    'wwwwwwwwwwww',
    'rrrrryyrrrrr',
    'rrrrryyrrrrr',
    'wwwwwwwwwwww',
    'gggggggggggg',
  ],
  // Guayana Francesa flies the tricolore.
  guyane: [
    'nnnnwwwwrrrr',
    'nnnnwwwwrrrr',
    'nnnnwwwwrrrr',
    'nnnnwwwwrrrr',
    'nnnnwwwwrrrr',
    'nnnnwwwwrrrr',
  ],
  // PASEADOR®: a white paw on the brand's orange.
  paseador: [
    'oooooooooooo',
    'oooowowowooo',
    'oooooooooooo',
    'ooooowwwoooo',
    'oooowwwwwooo',
    'oooooooooooo',
  ],
  golf: [
    'rrrrrrr.....',
    'rrrrrrrrr...',
    'rrrrrr......',
    'rrr.........',
    '............',
    '............',
  ],
};

export const FLAG_IDS = Object.keys(FLAGS) as FlagId[];
