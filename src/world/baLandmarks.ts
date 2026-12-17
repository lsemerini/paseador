import type { PropDef, TileRect } from './types';

/**
 * Buenos Aires landmarks (Villa del Parque and Palermo). The porteño grid has
 * no spare cells: every block holds clients, and saves store walks by client
 * id, so no door can move. The landmarks take the 7 x 10 strips *between*
 * blocks instead (vereda + vertical street + vereda; those streets carry no
 * traffic), plus the railway band for the station. Each strip gets its own
 * ground stencil (solid only where something stands) and a 'landmark' prop
 * that render/baLandmarks.ts paints, like the cities' landmarks.
 *
 * Stencil chars: the usual ground ones ('.' vereda, g f p park, W water,
 * B solid, # asphalt) and '*' = leave the tile as it is.
 *
 *   Villa del Parque              Palermo
 *   x44-50 y3-12   FAUBA          x121-127 y3-12   Floralis Genérica
 *   x44-50 y16-25  Santa Ana      x98-104  y16-25  Rosedal / Lagos
 *   x67-73 y16-25  Estación       x121-127 y16-25  Planetario
 *                                 x98-104  y29-38  Jardín Japonés
 *                                 x121-127 y29-38  Monumento de los Españoles
 */

export interface BaLandmark {
  name: BaLandmarkName;
  x: number;
  y: number;
  ground: readonly string[];
  /**
   * Its tall part, so you walk behind it and not over it (render/Props.ts):
   * split  the art above this row is a y-sorted sprite sorting at `base` (PropDef.split)
   * rises  more y-sorted sprites at its position: another landmark's art, or a band of rows of its own
   */
  split?: number;
  base?: number;
  rises?: readonly { landmark?: BaLandmarkName; band?: [number, number]; base: number }[];
}

export const BA_LANDMARK_SIZE = {
  fauba: { w: 7, h: 10 },
  santaAna: { w: 7, h: 10 },
  estacion: { w: 7, h: 10 },
  rosedal: { w: 7, h: 10 },
  planetario: { w: 7, h: 10 },
  jardinJapones: { w: 7, h: 10 },
  espanoles: { w: 7, h: 10 },
  floralis: { w: 7, h: 10 },
  // Nordelta (world/places/nordelta.ts places these).
  nordeltaMall: { w: 9, h: 12 },
  clubhouse: { w: 7, h: 5 },
  muelle: { w: 2, h: 6 },
  // The tall halves of two of them, drawn as y-sorted sprites over their baked ground.
  espanolesMonumento: { w: 7, h: 10 },
  floralisFlor: { w: 7, h: 10 },
} as const;
export type BaLandmarkName = keyof typeof BA_LANDMARK_SIZE;

export const BA_LANDMARKS: readonly BaLandmark[] = [
  {
    // Facultad de Agronomía (UBA): the old brick pavilion behind a lawn, a fence and the gate.
    name: 'fauba', x: 44, y: 3,
    // The clock tower rises over the vereda; the gate's sign and arch over the lawn behind it.
    split: 1, base: 5, rises: [{ band: [7, 9], base: 10 }],
    ground: [
      '.......',
      '.gBBBg.',
      '.gBBBg.',
      '.gBBBg.',
      '.gBBBg.',
      '.ggpgg.',
      '.gfpgf.',
      '.ggpgg.',
      '.ggpgg.',
      '..BpB..',
    ],
  },
  {
    // Parroquia Santa Ana, beside the plaza.
    name: 'santaAna', x: 44, y: 16,
    split: 2, base: 7,
    ground: [
      '.......',
      '.......',
      'BBBBB..',
      'BBBBB..',
      'BBBBB..',
      'BBBBB..',
      'BBBBB..',
      '.......',
      '.......',
      '.......',
    ],
  },
  {
    // Estación Villa del Parque (San Martín line): station house, platform and canopy on the tracks.
    name: 'estacion', x: 67, y: 16,
    ground: [
      '.....**',
      '..BBB**',
      '..BBB**',
      '..BBB**',
      '..BBB**',
      '..BBB**',
      '..BBB**',
      '.....**',
      '.....**',
      '.....**',
    ],
  },
  {
    // Floralis Genérica, on its pool (Recoleta, just across Figueroa Alcorta).
    name: 'floralis', x: 121, y: 3,
    rises: [{ landmark: 'floralisFlor', base: 5 }],
    ground: [
      '.......',
      'ggggggg',
      'ggWWWgg',
      'ggWWWgg',
      'ggWBWgg',
      'ggWWWgg',
      'ggWWWgg',
      'ggggggg',
      '.......',
      '.......',
    ],
  },
  {
    // El Rosedal and the lakes: the white Puente Griego lines up with the park's path.
    name: 'rosedal', x: 98, y: 16,
    ground: [
      '.......',
      'gfgfggg',
      'ggWWWWW',
      'ggWWWWW',
      'ggWWWWW',
      'ppppppp',
      'ggWWWWW',
      'ggWWWWW',
      'gfgfggg',
      '.......',
    ],
  },
  {
    // Planetario Galileo Galilei: the sphere on its tripod, a paved plaza in front.
    name: 'planetario', x: 121, y: 16,
    split: 2, base: 6,
    ground: [
      '.......',
      'ggggggg',
      'ggBBBgg',
      'ggBBBgg',
      'ggBBBgg',
      'ggBBBgg',
      'g.....g',
      'g.....g',
      'ggggggg',
      '.......',
    ],
  },
  {
    // Jardín Japonés: koi pond and the red bridge.
    name: 'jardinJapones', x: 98, y: 29,
    ground: [
      '.......',
      'ggggggg',
      'ggWWWgg',
      'ggWWWgg',
      'gpppppg',
      'ggWWWgg',
      'ggWWWgg',
      'ggggggg',
      '.......',
      '.......',
    ],
  },
  {
    // Monumento de los Españoles, in the middle of its roundabout.
    name: 'espanoles', x: 121, y: 29,
    rises: [{ landmark: 'espanolesMonumento', base: 6.25 }],
    ground: [
      '..###..',
      '.#####.',
      '#######',
      '##BBB##',
      '##BBB##',
      '##BBB##',
      '#######',
      '.#####.',
      '..###..',
      '..###..',
    ],
  },
];

/*
 * Columns 0-1 and 5-6 of a strip stay walkable wherever a block stands
 * beside it: employees' block loops (sim/bot.ts blockLoop) run one tile off
 * the block, right there. Only the old street (columns 2-4) may turn solid.
 */

/** Tile rect a landmark's stencil covers. */
export const stencilRect = (l: BaLandmark): TileRect => ({ x: l.x, y: l.y, w: BA_LANDMARK_SIZE[l.name].w, h: BA_LANDMARK_SIZE[l.name].h });

/** Small life around the landmarks (cows, swans, a choripán cart, a pack walker). */
const BA_EXTRA_PROPS: PropDef[] = [
  // FAUBA: the campus cows graze on the lawn; eucalyptus and a jacarandá.
  { kind: 'cow', x: 46.2, y: 9.3 }, { kind: 'cow', x: 48.9, y: 10.2 },
  { kind: 'tree', x: 44.5, y: 3.5 }, { kind: 'jacaranda', x: 50.4, y: 3.5 },
  { kind: 'lamp', x: 44.5, y: 12.6 },
  // Santa Ana: jacarandás on the atrio.
  { kind: 'jacaranda', x: 44.5, y: 25.2 }, { kind: 'jacaranda', x: 50.4, y: 25.2 },
  { kind: 'lamp', x: 49.5, y: 25.6, poster: true },
  // The choripán cart by the plaza.
  { kind: 'choripan', x: 39.5, y: 25.4 },
  // Estación: a lamp on the corner.
  { kind: 'lamp', x: 67.5, y: 25.6 },
  // Floralis.
  { kind: 'tree', x: 121.5, y: 3.6 }, { kind: 'tree', x: 127.4, y: 11.6 },
  // Rosedal: pedal boats (swans) on the lake.
  { kind: 'swan', x: 100.5, y: 19.6 }, { kind: 'swan', x: 102.6, y: 23.4 },
  { kind: 'jacaranda', x: 98.5, y: 16.4 }, { kind: 'lamp', x: 103.5, y: 25.6 },
  // Planetario.
  { kind: 'jacaranda', x: 121.5, y: 25.2 }, { kind: 'choripan', x: 126.3, y: 25.4 },
  // Monumento.
  { kind: 'lamp', x: 121.5, y: 38.6 },
];

/** Paint the stencils into the map ground; returns the props to add and the rects to clear of older props. */
export function applyBaLandmarks(g: string[][]): { props: PropDef[]; clear: TileRect[] } {
  const props: PropDef[] = [];
  const clear: TileRect[] = [];
  for (const l of BA_LANDMARKS) {
    l.ground.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] !== '*') g[l.y + j]![l.x + i] = row[i]!;
    });
    clear.push(stencilRect(l));
    props.push({ kind: 'landmark', landmark: l.name, x: l.x, y: l.y, ...(l.split === undefined ? {} : { split: l.split, base: l.base }) });
    for (const r of l.rises ?? []) props.push({ kind: 'upright', landmark: r.landmark ?? l.name, x: l.x, y: l.y, base: r.base, ...(r.band ? { band: r.band } : {}) });
  }
  props.push(...BA_EXTRA_PROPS);
  return { props, clear };
}
