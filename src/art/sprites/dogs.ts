import type { Legend, Matrix } from '../pixelMatrix';
import { remap, shiftColumnsDown, withBottomRows } from '../pixelMatrix';
import type { PaletteName } from '../palette';

/**
 * Dog sprites, drawn facing RIGHT (the renderer flips for left). The ink
 * outline is added when the texture is built, so matrices only hold fills.
 *
 * Shared legend letters (mapped per breed):
 *   b body   d dark (ears / patches / saddle)   l light (chest / muzzle / socks)
 *   k accent (spots, bows, pompoms: optional)   e eye   n nose   p pink (tongue, skin)
 *   c collar (per-dog colour)
 *   T tail (always)   t/x tail + tip, wag pose A   u/y tail + tip, wag pose B
 *
 * Each breed gives its body rows plus a leg spec; the leg rows of every frame
 * (stand, walk, jump) are generated, and the other frames (wag, blink, sniff)
 * are derived, so editing one matrix updates every frame.
 *
 * Sizes follow the real dogs loosely: toy breeds ~11x8, medium ~14x10, the
 * big Nordelta breeds ~17x12 (the walker is 10x16).
 */
export interface DogArt {
  base: Matrix;
  legs: { stand: string[]; a: string[]; b: string[]; jump: string[] };
  colors: { b: PaletteName; d: PaletteName; l: PaletteName; k?: PaletteName; tip?: PaletteName; eye?: PaletteName };
  /** Columns/rows of the head, lowered one pixel for the sniffing pose. */
  sniff: { x0: number; x1: number; maxRow: number };
  /** Character drawn over the eye when blinking. */
  lid: 'b' | 'd' | 'l' | 'k';
  /** Pixel offset (from top-left of the unoutlined matrix) where the leash attaches (the 'c'). */
  collar: { x: number; y: number };
}

interface LegSpec {
  /** Columns of the two back legs and the two front legs. */
  back: [number, number];
  front: [number, number];
  rows: number;
  /** Leg colours (default body), and an optional foot colour for the last row. */
  bc?: string;
  fc?: string;
  foot?: string;
}

function legRows(w: number, s: LegSpec): DogArt['legs'] {
  const row = (cells: [number, string][]) => {
    const r = Array<string>(w).fill('.');
    for (const [x, ch] of cells) if (x >= 0 && x < w) r[x] = ch;
    return r.join('');
  };
  const B = s.bc ?? 'b';
  const F = s.fc ?? 'b';
  const [b0, b1] = s.back;
  const [f0, f1] = s.front;
  const last = s.rows - 1;
  const ch = (base: string, i: number) => (i === last && s.foot ? s.foot : base);
  const stand = Array.from({ length: s.rows }, (_, i) => row([[b0, ch(B, i)], [b1, ch(B, i)], [f0, ch(F, i)], [f1, ch(F, i)]]));
  // Walk A: the last row spreads out; walk B: each pair steps together.
  const a = stand.map((r, i) => (i < last ? r : row([[b0 - 1, ch(B, i)], [b1 + 1, ch(B, i)], [f0 - 1, ch(F, i)], [f1 + 1, ch(F, i)]])));
  const bm = Math.min(b0 + 1, b1);
  const fm = Math.min(f0 + 1, f1);
  const b = Array.from({ length: s.rows }, (_, i) => row([[bm, ch(B, i)], [Math.max(bm, b1), ch(B, i)], [fm, ch(F, i)], [Math.max(fm, f1), ch(F, i)]]));
  // Jump: back legs kick back, front legs reach forward, tucked up.
  const jump = Array.from({ length: s.rows }, (_, i) =>
    i === 0 ? row([[b0 - 1, B], [b0, B], [f1, F], [f1 + 1, F]]) : row([]),
  );
  return { stand, a, b, jump };
}

interface DogSpec {
  body: string[];
  legs: LegSpec;
  colors: DogArt['colors'];
  sniff: DogArt['sniff'];
  lid?: DogArt['lid'];
}

function dog(spec: DogSpec): DogArt {
  const w = spec.body[0]!.length;
  const legs = legRows(w, spec.legs);
  const base = [...spec.body, ...legs.stand];
  let collar = { x: 0, y: 0 };
  base.forEach((r, y) => {
    const x = r.indexOf('c');
    if (x >= 0 && collar.x === 0 && collar.y === 0) collar = { x, y };
  });
  return { base, legs, colors: spec.colors, sniff: spec.sniff, lid: spec.lid ?? 'b', collar };
}

export const DOG_ART = {
  // --- Villa del Parque: the everyday dogs ---
  // Mestizo (Firulais): the street mutt. One ear up, one folded, happy tail.
  mestizo: dog({
    body: [
      '..........d.b.',
      '.u.......dbbb.',
      'tu.......dbbel',
      '.T.......bblln',
      '..bbbbbbbcll..',
      '..bbbbbbbbbl..',
      '..bbbbbbbbbl..',
      '..bbblllllb...',
    ],
    legs: { back: [2, 4], front: [9, 11], rows: 2 },
    colors: { b: 'brown', d: 'brownDk', l: 'sand' },
    sniff: { x0: 9, x1: 13, maxRow: 4 },
  }),
  // Salchicha: very long, very low, long floppy ear.
  salchicha: dog({
    body: [
      '............bbb..',
      't..........dbbebb',
      'uT.........dbbbbn',
      '..bbbbbbbbbdcbl..',
      '..bbbbbbbbbbbbl..',
      '..bblllllllllbb..',
    ],
    legs: { back: [2, 4], front: [11, 13], rows: 1 },
    colors: { b: 'brick', d: 'brickDk', l: 'peach' },
    sniff: { x0: 11, x1: 16, maxRow: 3 },
  }),
  // Labrador: cream, broad head, drop ears, thick otter tail.
  labrador: dog({
    body: [
      '..........bbb..',
      '.........dbbbb.',
      '.........dbbebb',
      '.........ddbbln',
      '.tbbbbbbbbcll..',
      'TTbbbbbbbbbbll.',
      'uubbbbbbbbbbbl.',
      '..bbbllllllbbl.',
    ],
    legs: { back: [2, 4], front: [10, 12], rows: 2 },
    colors: { b: 'cream', d: 'creamDk', l: 'bone' },
    sniff: { x0: 9, x1: 14, maxRow: 4 },
  }),
  // Beagle: tricolour, black saddle, long ears, white-tipped flag tail.
  beagle: dog({
    body: [
      '.x......bbb..',
      'yt.....dbbbb.',
      'ut.....dbbebl',
      '.T.....ddbbln',
      '..ddddddcbll.',
      '..bdddddbbll.',
      '..bbllllllb..',
    ],
    legs: { back: [2, 4], front: [8, 10], rows: 2, bc: 'l', fc: 'l' },
    colors: { b: 'sand', d: 'night', l: 'paper', tip: 'paper' },
    sniff: { x0: 7, x1: 12, maxRow: 4 },
  }),
  // Caniche: apricot toy poodle, topknot, pompom tail and pompom feet.
  caniche: dog({
    body: [
      '.bb.......bbb..',
      'bbbb.....bbbbb.',
      '.bb.....dbbbebn',
      '..T.....ddbbb..',
      '..T.....ddcbb..',
      '..bbbbbbbbbbb..',
      '..bbbbbbbbbb...',
    ],
    legs: { back: [3, 5], front: [9, 11], rows: 3 },
    colors: { b: 'peach', d: 'skinDk', l: 'cream' },
    sniff: { x0: 8, x1: 14, maxRow: 4 },
  }),
  // Pug: fawn, black wrinkled flat face, tiny ears, curled tail.
  pug: dog({
    body: [
      '......d..d.',
      '.TT...bbbb.',
      'T.T...bbebd',
      'TT....bdddn',
      '..bbbbbcdd.',
      '.bbbbbbbbb.',
      '.bbllllbbb.',
    ],
    legs: { back: [1, 3], front: [7, 9], rows: 1 },
    colors: { b: 'creamDk', d: 'night', l: 'cream' },
    sniff: { x0: 6, x1: 10, maxRow: 4 },
  }),
  // Cocker Spaniel: black, big wavy ears down to the chest, feathered legs.
  cocker: dog({
    body: [
      '........bbb..',
      '.x.....bbbbb.',
      'yt....kkbebbn',
      'ut....kkkbbl.',
      '.Tbbbbkkkcl..',
      '..bbbbbkkbb..',
      '..bbbbbbbbb..',
      '..kbbkkkkbk..',
    ],
    legs: { back: [2, 4], front: [8, 10], rows: 2 },
    colors: { b: 'orange', d: 'brick', l: 'peach', k: 'brick' },
    sniff: { x0: 6, x1: 12, maxRow: 4 },
  }),
  // Schnauzer: salt and pepper, bushy eyebrows, big beard, square shape.
  schnauzer: dog({
    body: [
      '........bb...',
      '.t......bbbb.',
      '.T......bllll',
      '.T......bebbn',
      '..bbbbbbcllll',
      '..bbbbbbbbll.',
      '..llbbbbbbl..',
    ],
    legs: { back: [2, 4], front: [8, 10], rows: 2, bc: 'l', fc: 'l' },
    colors: { b: 'asphalt', d: 'night', l: 'fog' },
    sniff: { x0: 8, x1: 12, maxRow: 5 },
  }),
  // Yorkshire: tiny, long steel-blue coat to the floor, tan head, red bow.
  yorkie: dog({
    body: [
      '.......k.l.',
      '.......llll',
      '.T.....llel',
      '.T.....llln',
      '..bbbbbcll.',
      '.bbbbbbbbl.',
      '.bbbbbbbbb.',
    ],
    legs: { back: [2, 3], front: [7, 8], rows: 1, bc: 'l', fc: 'l' },
    colors: { b: 'slate', d: 'night', l: 'sand', k: 'red' },
    sniff: { x0: 7, x1: 10, maxRow: 4 },
    lid: 'l',
  }),
  // Chihuahua: tiny, apple head, huge pointy ears, thin tail.
  chihuahua: dog({
    body: [
      '.......p..p.',
      '.......bp.bp',
      'x.......bbbb',
      '.t......bebb',
      '..t.....bbbn',
      '..bbbbbbcl..',
      '..bbbbbbbl..',
    ],
    legs: { back: [2, 4], front: [7, 9], rows: 2 },
    colors: { b: 'sand', d: 'brown', l: 'cream', tip: 'sand' },
    sniff: { x0: 7, x1: 11, maxRow: 5 },
  }),
  // Bóxer: fawn, black mask and square muzzle, white chest, athletic.
  boxer: dog({
    body: [
      '.........bbbb..',
      '........dbbbbb.',
      '........bbbebd.',
      '.T......bbddddn',
      '.tbbbbbbbcdddd.',
      '..bbbbbbbblll..',
      '..bbbbbbbbll...',
      '...bbbbbbbl....',
    ],
    legs: { back: [3, 5], front: [8, 10], rows: 3, foot: 'l' },
    colors: { b: 'skinDk', d: 'night', l: 'paper' },
    sniff: { x0: 8, x1: 14, maxRow: 4 },
  }),
  // Border Collie: black and white, white blaze and collar, low herding tail.
  border: dog({
    body: [
      '.........b.b..',
      '........bblb..',
      '........blebb.',
      '.x......blllln',
      '.t.bbbbbcll...',
      'yTbbbbbbblll..',
      'u.bbbbbbbbll..',
      '..bblllllbl...',
    ],
    legs: { back: [2, 4], front: [9, 11], rows: 2, bc: 'l', fc: 'l' },
    colors: { b: 'night', d: 'night', l: 'paper', tip: 'paper' },
    sniff: { x0: 8, x1: 13, maxRow: 4 },
  }),
  // Perro pila argentino: hairless brown skin with dark spots, a little tuft.
  pila: dog({
    body: [
      '.........lld.',
      '.........bbd.',
      '.u.......bbeb',
      'tu.......bbbn',
      '.T.bbbbbbcb..',
      '..bbbdbbbbb..',
      '..bbbbbbdbb..',
    ],
    legs: { back: [2, 4], front: [8, 10], rows: 3 },
    colors: { b: 'skinDk', d: 'brownDk', l: 'cream' },
    sniff: { x0: 9, x1: 12, maxRow: 4 },
  }),

  // --- Palermo: the fancy ones ---
  // Golden Retriever: golden, feathered ears, chest and tail.
  golden: dog({
    body: [
      '..........bbb..',
      '.........dbbbb.',
      'xy.......dbbebb',
      'tu.......ddbbbn',
      'tu.......ddbbp.',
      '.Tbbbbbbbbcll..',
      '..bbbbbbbbbll..',
      '..bbbbbbbbbbl..',
      '..ddbbllllbbd..',
    ],
    legs: { back: [2, 4], front: [10, 12], rows: 2 },
    colors: { b: 'sand', d: 'orange', l: 'cream', tip: 'cream' },
    sniff: { x0: 9, x1: 14, maxRow: 5 },
  }),
  // Bulldog francés: blue-grey, giant bat ears, flat face, stocky, no tail.
  bulldog: dog({
    body: [
      '......d...d.',
      '......dd.dd.',
      '......bbbbb.',
      '......bbebb.',
      '......bbdddn',
      '.bbbbbbcddd.',
      '.bbbbbbbbll.',
      '.bblllbbbll.',
    ],
    legs: { back: [1, 3], front: [7, 9], rows: 2 },
    colors: { b: 'stone', d: 'slate', l: 'paper' },
    sniff: { x0: 6, x1: 11, maxRow: 5 },
  }),
  // Pomerania: an orange cotton ball with a fox face and a plume on its back.
  pomerania: dog({
    body: [
      '.......b.b..',
      '..ll...bbbb.',
      '.llll.bbbebn',
      '.lllbbbbbbb.',
      'bbbbbbbbbcl.',
      'bbbbbbbbbll.',
      '.bbbbbbbbb..',
    ],
    legs: { back: [2, 4], front: [6, 8], rows: 1 },
    colors: { b: 'orange', d: 'brick', l: 'peach' },
    sniff: { x0: 6, x1: 11, maxRow: 4 },
  }),
  // Shiba Inu: red with cream cheeks, small pointy ears, curled tail over the back.
  shiba: dog({
    body: [
      '.........b..b.',
      '.........bbbb.',
      '..TT.....bbebb',
      '.T..T....lblln',
      '.TT.Tbbbbbcl..',
      '...bbbbbbbll..',
      '...bbbbbbbll..',
      '...bblllllb...',
    ],
    legs: { back: [3, 5], front: [9, 11], rows: 2 },
    colors: { b: 'brick', d: 'brickDk', l: 'cream' },
    sniff: { x0: 9, x1: 13, maxRow: 4 },
  }),
  // Corgi: long and low, huge ears, white chest and socks, no tail.
  corgi: dog({
    body: [
      '..........b.b..',
      '.........bb.bb.',
      '..........bbbb.',
      '..........bebll',
      '..bbbbbbbbbblln',
      '.bbbbbbbbbcll..',
      '.bbbbbbbbbbll..',
      '..bbllllllbl...',
    ],
    legs: { back: [2, 4], front: [9, 11], rows: 1, bc: 'l', fc: 'l' },
    colors: { b: 'orange', d: 'brick', l: 'paper' },
    sniff: { x0: 9, x1: 14, maxRow: 4 },
  }),
  // Samoyedo: big white cloud, black eye and smile, curled fluffy tail.
  samoyedo: dog({
    body: [
      '..........b..b.',
      '..bbb.....bbbb.',
      '.bbbbb...bbebbn',
      '.bb.bb...dbbpb.',
      '..bbbbbbbbbcbb.',
      '..bbbbbbbbbdbb.',
      '..bbbbbbbbbbbb.',
      '..dbbbbbbbbbd..',
    ],
    legs: { back: [3, 5], front: [10, 12], rows: 2 },
    colors: { b: 'paper', d: 'fog', l: 'bone' },
    sniff: { x0: 9, x1: 14, maxRow: 4 },
  }),
  // Bull Terrier: white, egg-shaped head with no stop, tiny eye, patch on one eye.
  bullterrier: dog({
    body: [
      '........pb......',
      '.......bbbbb....',
      '.......bdebbb...',
      '.......bddbbbb..',
      '.x......bbbbbbbn',
      '.t......cbbbbb..',
      '.Tbbbbbbbbbbb...',
      '..bbbbbbbbbbb...',
      '..bbbbbbbbbbb...',
      '...bbbbbbbbb....',
    ],
    legs: { back: [3, 5], front: [9, 11], rows: 2 },
    colors: { b: 'paper', d: 'brown', l: 'bone', tip: 'paper' },
    sniff: { x0: 7, x1: 15, maxRow: 5 },
  }),

  // --- Nordelta: the big ones ---
  // Dálmata: white with black spots, long legs, black ears, thin tail.
  dalmata: dog({
    body: [
      '..........bbb..',
      '.........dbbbb.',
      '.........dbebbb',
      'x........dbbbbn',
      '.t........bbb..',
      '..tbkbbbbbcb...',
      '..bbbbkbkbbbb..',
      '..bkbbbbbbkbb..',
      '..bbbbkbbbbb...',
    ],
    legs: { back: [2, 4], front: [10, 12], rows: 3, bc: 'b', fc: 'b' },
    colors: { b: 'paper', d: 'night', l: 'bone', k: 'night' },
    sniff: { x0: 9, x1: 14, maxRow: 5 },
  }),
  // Pastor alemán: tan with a black saddle and muzzle, tall pointy ears, bushy low tail.
  pastor: dog({
    body: [
      '...........d..d..',
      '..........dd.dd..',
      '..........bbbbb..',
      '..........bbebdd.',
      '..........bbbdddn',
      '...dddddddcbbb...',
      '..ddddddddddbbb..',
      'xTbddddddbbbbbb..',
      'yt.bbbbbbbbbbb...',
      'u..bbbllllbbb....',
    ],
    legs: { back: [3, 5], front: [10, 12], rows: 2 },
    colors: { b: 'orange', d: 'night', l: 'sand', tip: 'night' },
    sniff: { x0: 10, x1: 16, maxRow: 5 },
  }),
  // Husky: grey and white, face mask, blue eyes, pointy ears, tail curled up.
  husky: dog({
    body: [
      '..........b..b..',
      '..........bb.bb.',
      '..TT......bbbbb.',
      '.TlT......llell.',
      '.Tl.......lllln.',
      '.TTbbbbbbbcll...',
      '..bbbbbbbbblll..',
      '..bbbbbbbbbll...',
      '..bblllllllb....',
    ],
    legs: { back: [2, 4], front: [10, 12], rows: 2, bc: 'l', fc: 'l' },
    colors: { b: 'stone', d: 'slate', l: 'paper', eye: 'celeste' },
    sniff: { x0: 10, x1: 15, maxRow: 5 },
  }),
  // Boyero de Berna: big fluffy tricolour, black, rust cheeks and legs, white blaze and chest.
  boyero: dog({
    body: [
      '..........bbbb..',
      '.........bbblbb.',
      '.........dbebbl.',
      '.........bddllln',
      'x........bddlll.',
      'tbbbbbbbbbbclll.',
      'ubbbbbbbbbbblll.',
      '.bbbbbbbbbbbbll.',
      '.bbbbbbbbbbbbb..',
      '..bbd.....bdl...',
    ],
    legs: { back: [2, 4], front: [10, 12], rows: 2, bc: 'd', fc: 'd', foot: 'l' },
    colors: { b: 'night', d: 'brick', l: 'paper', tip: 'paper' },
    sniff: { x0: 9, x1: 15, maxRow: 5 },
  }),
  // Dogo argentino: big, muscular and all white, wide head, short ears, pink nose skin.
  dogo: dog({
    body: [
      '..........bb.....',
      '.........bbbbbb..',
      '.........bbbebbb.',
      '.........bbbbbbbn',
      '.x.......bbbbbpp.',
      '.tbbbbbbbbcbbbb..',
      '..bbbbbbbbbbbbb..',
      '..bbbbbbbbbbbbb..',
      '...bbblllllbbb...',
    ],
    legs: { back: [3, 5], front: [11, 13], rows: 3 },
    colors: { b: 'paper', d: 'fog', l: 'bone' },
    sniff: { x0: 9, x1: 16, maxRow: 5 },
  }),
  // Galgo: brindle, thin, deep chest and tucked waist, long legs, rose ears, long tail.
  galgo: dog({
    body: [
      '...........ddbbb.',
      '...........bbbebn',
      '..........bb.....',
      '..dbdbdbdbcb.....',
      '.Tbdbdbdbdbbb....',
      'tubdb....dbbl....',
    ],
    legs: { back: [2, 4], front: [10, 12], rows: 4 },
    colors: { b: 'brown', d: 'brownDk', l: 'sand' },
    sniff: { x0: 11, x1: 16, maxRow: 2 },
  }),
  // Bobtail: shaggy grey and white, hair over the eyes, no tail.
  bobtail: dog({
    body: [
      '..........llll..',
      '.........llllll.',
      '.........lllllll',
      '.ddddd...lllllkn',
      'ddddddddlllllll.',
      'dddddddddclllll.',
      'ddddddddlllllll.',
      '.dddddddllllll..',
      '.ddddddlllllll..',
    ],
    legs: { back: [2, 4], front: [10, 12], rows: 2, bc: 'l', fc: 'l' },
    colors: { b: 'paper', d: 'stone', l: 'paper', k: 'fog' },
    sniff: { x0: 9, x1: 15, maxRow: 5 },
    lid: 'l',
  }),

  // --- One breed per country ---
  // Cimarrón uruguayo: big brindle guardian, cropped ears, dark mask.
  cimarron: dog({
    body: [
      '..........d.d..',
      '..........bbbb.',
      '.u.......bbbebb',
      'tu.......bbdddn',
      '.T.......bbddd.',
      '..bbdbbdbbcbl..',
      '..bdbbdbbdbbl..',
      '..bbdbbdbbbbl..',
      '..bbbbllllbb...',
    ],
    legs: { back: [2, 4], front: [10, 12], rows: 2 },
    colors: { b: 'sand', d: 'brownDk', l: 'creamDk' },
    sniff: { x0: 9, x1: 14, maxRow: 5 },
  }),
  // Perro sin pelo del Perú: hairless dark grey, a white tuft on the head, slim and tall.
  sinpelo: dog({
    body: [
      '.........ll.d',
      '.........bbbd',
      '.u.......bebb',
      'tu.......bbbn',
      '.T.bbbbbbcb..',
      '..bbbbbbbbb..',
      '..bbbbbbbbb..',
    ],
    legs: { back: [2, 4], front: [8, 10], rows: 3 },
    colors: { b: 'slate', d: 'night', l: 'paper' },
    sniff: { x0: 9, x1: 12, maxRow: 4 },
  }),
  // Terrier brasileño: white, black head with tan points, a black spot, folded ears.
  brasileno: dog({
    body: [
      '........dd...',
      '.x......ddddd',
      '.t......dldel',
      '.T......dllln',
      '..bbddbbcbl..',
      '..bdddbbbbl..',
      '..bbbbbbbb...',
    ],
    legs: { back: [2, 4], front: [8, 10], rows: 2 },
    colors: { b: 'paper', d: 'night', l: 'sand', tip: 'paper' },
    sniff: { x0: 8, x1: 12, maxRow: 4 },
    lid: 'd',
  }),
  // Terrier chileno: white, brown head and ears, a brown patch on the back, short tail up.
  chileno: dog({
    body: [
      '........d.d..',
      '........dddd.',
      '.t......dded.',
      '.T......ddlln',
      '..bbbbbbcbl..',
      '..bddbbbbbl..',
      '..bddbbbbb...',
    ],
    legs: { back: [2, 4], front: [8, 10], rows: 2 },
    colors: { b: 'paper', d: 'brown', l: 'bone' },
    sniff: { x0: 8, x1: 12, maxRow: 4 },
    lid: 'd',
  }),
} satisfies Record<string, DogArt>;

export type BreedId = keyof typeof DOG_ART;
/** Collection order: the everyday dogs first, then Palermo, Nordelta and the country breeds. */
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
  const c = art.colors;
  const tip = c.tip ?? c.b;
  return {
    b: c.b,
    d: c.d,
    l: c.l,
    k: c.k ?? c.d,
    e: c.eye ?? 'ink',
    n: 'ink',
    N: 'ink',
    p: 'rose',
    c: collar,
    T: c.b,
    t: c.b,
    u: c.b,
    x: tip,
    y: tip,
  };
}
