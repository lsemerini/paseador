import type { Legend, Matrix } from '../pixelMatrix';
import { remap, shiftColumnsDown, withBottomRows } from '../pixelMatrix';
import type { PaletteName } from '../palette';

/**
 * Dog sprites, drawn facing RIGHT (the renderer flips for left).
 *
 * Shared legend letters (mapped per breed):
 *   b body   d dark (ears / patches)   l light (chest / muzzle)
 *   e eye    n nose   p tongue   c collar (per-dog colour)
 *   T tail (always)   t/x tail + tip, wag pose A   u/y tail + tip, wag pose B
 *
 * Each breed gives one base matrix plus leg rows for the walk cycle; the
 * other frames (wag, blink, sniff, jump) are derived, so editing one matrix
 * updates every frame.
 */
export interface DogArt {
  base: Matrix;
  legs: { stand: string[]; a: string[]; b: string[]; jump: string[] };
  colors: { b: PaletteName; d: PaletteName; l: PaletteName; tip?: PaletteName };
  /** Columns/rows of the head, lowered one pixel for the sniffing pose. */
  sniff: { x0: number; x1: number; maxRow: number };
  /** Character drawn over the eye when blinking. */
  lid: 'b' | 'd' | 'l';
  /** Pixel offset (from top-left of the unoutlined matrix) where the leash attaches. */
  collar: { x: number; y: number };
}

export const DOG_ART = {
  firulais: {
    base: [
      '........dd...',
      '.u......dbbb.',
      'tu......dbebl',
      '.T......bbbln',
      '..bbbbbbcll..',
      '..bbbbbbbbl..',
      '..bbbllllb...',
      '..b.b...b.b..',
      '..b.b...b.b..',
    ],
    legs: {
      stand: ['..b.b...b.b..', '..b.b...b.b..'],
      a: ['..b.b...b.b..', '.b...b.b...b.'],
      b: ['...bb....bb..', '...bb....bb..'],
      jump: ['..bb....bb...', '.............'],
    },
    colors: { b: 'brown', d: 'brownDk', l: 'sand' },
    sniff: { x0: 9, x1: 12, maxRow: 4 },
    lid: 'b',
    collar: { x: 8, y: 4 },
  },
  pancho: {
    base: [
      '...........bbb..',
      't.........dbbebb',
      'uT........dbbbbn',
      '..bbbbbbbbbcbl..',
      '..bbbbbbbbbbbl..',
      '..bbllllllllbb..',
      '..b.b......b.b..',
    ],
    legs: {
      stand: ['..b.b......b.b..'],
      a: ['.b...b....b...b.'],
      b: ['...bb......bb...'],
      jump: ['..bb.......bb...'],
    },
    colors: { b: 'brick', d: 'brickDk', l: 'peach' },
    sniff: { x0: 12, x1: 15, maxRow: 3 },
    lid: 'b',
    collar: { x: 11, y: 3 },
  },
  mora: {
    base: [
      '.........bbb..',
      '........dbbebb',
      'xy......dbbbbn',
      'tu......ddbbp.',
      '.Tbbbbbbbcll..',
      '..bbbbbbbbll..',
      '..bbbbbbbbbl..',
      '..lbbllllbbl..',
      '..b.b....b.b..',
      '..b.b....b.b..',
    ],
    legs: {
      stand: ['..b.b....b.b..', '..b.b....b.b..'],
      a: ['..b.b....b.b..', '.b...b..b...b.'],
      b: ['...bb.....bb..', '...bb.....bb..'],
      jump: ['..bb.....bb...', '..............'],
    },
    colors: { b: 'sand', d: 'orange', l: 'bone', tip: 'bone' },
    sniff: { x0: 9, x1: 13, maxRow: 4 },
    lid: 'b',
    collar: { x: 9, y: 4 },
  },
  rocco: {
    base: [
      '......d..d..',
      '......bbbbb.',
      '......bbbeb.',
      't.....bbdddn',
      'ubbbbbbcbdd.',
      '.bbbbbbbbll.',
      '.bblllllbll.',
      '.bb....b.b..',
    ],
    legs: {
      stand: ['.bb....b.b..'],
      a: ['b..b..b...b.'],
      b: ['..bb...bb...'],
      jump: ['.b......b...'],
    },
    colors: { b: 'sand', d: 'brown', l: 'bone' },
    sniff: { x0: 6, x1: 11, maxRow: 4 },
    lid: 'b',
    collar: { x: 7, y: 4 },
  },
  messi: {
    base: [
      '.........b.b.',
      '........bblb.',
      'x.......belbb',
      '.t......bllln',
      '.Tbbbbbbcll..',
      'y.bbbbbbbll..',
      '..bbbllllb...',
      '..l.b....l.l.',
      '..l.l....l.l.',
    ],
    legs: {
      stand: ['..l.b....l.l.', '..l.l....l.l.'],
      a: ['..l.b....l.l.', '.l...l..l...l'],
      b: ['...lb....ll..', '...ll....ll..'],
      jump: ['..lb....ll...', '.............'],
    },
    colors: { b: 'slate', d: 'slate', l: 'bone', tip: 'bone' },
    sniff: { x0: 8, x1: 12, maxRow: 4 },
    lid: 'b',
    collar: { x: 8, y: 4 },
  },
} satisfies Record<string, DogArt>;

export type BreedId = keyof typeof DOG_ART;
export const BREED_IDS = Object.keys(DOG_ART) as BreedId[];

/** Collar colours give each individual dog (and its leash) an identity. */
export const COLLAR_COLORS = ['red', 'celeste', 'yellow', 'grass'] as const satisfies readonly PaletteName[];

/** Frame order inside every dog texture. */
export const DOG_FRAMES = ['standA', 'standB', 'walkA', 'walkB', 'sniffA', 'sniffB', 'blink', 'jump'] as const;
export type DogFrame = (typeof DOG_FRAMES)[number];
export const dogFrameIndex = (f: DogFrame): number => DOG_FRAMES.indexOf(f);

const TAIL_A = { u: '.', y: '.', t: 't', x: 'x' };
const TAIL_B = { t: '.', x: '.', u: 'u', y: 'y' };

export function dogFrames(art: DogArt): string[][] {
  const withLegs = (legs: string[]) => withBottomRows(art.base, legs);
  const stand = withLegs(art.legs.stand);
  const sniff = shiftColumnsDown(stand, art.sniff.x0, art.sniff.x1, art.sniff.maxRow);
  return [
    remap(stand, TAIL_A),
    remap(stand, TAIL_B),
    remap(withLegs(art.legs.a), TAIL_A),
    remap(withLegs(art.legs.b), TAIL_B),
    remap(sniff, TAIL_A),
    remap(sniff, TAIL_B),
    remap(remap(stand, TAIL_A), { e: art.lid }),
    remap(withLegs(art.legs.jump), TAIL_B),
  ];
}

export function dogLegend(art: DogArt, collar: PaletteName): Legend {
  const tip = art.colors.tip ?? art.colors.b;
  return {
    b: art.colors.b,
    d: art.colors.d,
    l: art.colors.l,
    e: 'ink',
    n: 'ink',
    p: 'rose',
    c: collar,
    T: art.colors.b,
    t: art.colors.b,
    u: art.colors.b,
    x: tip,
    y: tip,
  };
}
