import type { BlockDef, PropDef } from './types';

/**
 * "Villa del Parque" — a fictional slice of Villa del Parque / Villa Devoto.
 * The handcrafted heart of the map: two rows of blocks, three of houses and
 * shops, one plaza. world/map.ts builds the rest of the city around it.
 *
 * Ground key:  # asphalt   - / |  asphalt with centre line   z / Z  crosswalk
 *              . vereda    B block (solid, painted by the building list)
 *              g grass     f grass with flowers   p brick-dust path
 */
const GROUND = [
  '#################################################',
  '###--------------------###--------------------###',
  '#################################################',
  '#|#....................#|#....................#|#',
  '#|#....................#|#....................#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..BBBBBBBBBBBBBBBB..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..BBBBBBBBBBBBBBBB..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..BBBBBBBBBBBBBBBB..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..BBBBBBBBBBBBBBBB..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..BBBBBBBBBBBBBBBB..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..BBBBBBBBBBBBBBBB..#|#',
  '#|#....................#|#....................#|#',
  '#|#....................#|#....................#|#',
  '##########################zz#####################',
  '###--------------------###zz------------------###',
  '##########################zz#####################',
  '#|#....................ZZZ....................#|#',
  '#|#....................ZZZ....................#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..gggggggppggggggg..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..gfgggggppggggfgg..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..ggggggppppgggggg..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..pppppppppppppppp..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..ggggggppppgggggg..#|#',
  '#|#..BBBBBBBBBBBBBBBB..#|#..gggfgggppgggggfg..#|#',
  '#|#....................#|#....................#|#',
  '#|#....................#|#....................#|#',
  '#################################################',
  '###--------------------###--------------------###',
  '#################################################',
];

export const VILLA_CORE: { ground: readonly string[]; blocks: BlockDef[]; props: PropDef[] } = {
  ground: GROUND,
  blocks: [
    {
      x: 5, y: 5, w: 16, h: 6,
      buildings: [
        { x: 5, w: 2, kind: 'casa', wall: 'cream', floors: 2, door: 1, roof: 'clay' },
        { x: 7, w: 3, kind: 'casa', wall: 'rose', floors: 3, door: 1, roof: 'clay', tank: true },
        { x: 10, w: 2, kind: 'ph', wall: 'bone', floors: 2, door: 0, roof: 'gray', laundry: true, grill: true },
        { x: 12, w: 1, kind: 'casa', wall: 'sand', floors: 2, door: 0, roof: 'clay' },
        { x: 13, w: 2, kind: 'kiosco', wall: 'celeste', floors: 2, door: 1, roof: 'gray' },
        { x: 15, w: 4, kind: 'edificio', wall: 'gray', floors: 4, door: 1, roof: 'gray', tank: true },
        { x: 19, w: 2, kind: 'casa', wall: 'peach', floors: 2, door: 0, roof: 'clay', plants: true },
      ],
    },
    {
      x: 28, y: 5, w: 16, h: 6,
      buildings: [
        { x: 28, w: 3, kind: 'panaderia', wall: 'cream', floors: 3, door: 2, roof: 'clay', tank: true },
        { x: 31, w: 2, kind: 'casa', wall: 'sand', floors: 2, door: 0, roof: 'clay', plants: true },
        { x: 33, w: 5, kind: 'edificio', wall: 'brick', floors: 4, door: 2, roof: 'gray', tank: true },
        { x: 38, w: 3, kind: 'casa', wall: 'celeste', floors: 3, door: 2, roof: 'clay', laundry: true },
        { x: 41, w: 1, kind: 'ph', wall: 'rose', floors: 2, door: 0, roof: 'gray' },
        { x: 42, w: 2, kind: 'casa', wall: 'bone', floors: 2, door: 1, roof: 'clay' },
      ],
    },
    {
      x: 5, y: 18, w: 16, h: 6,
      buildings: [
        { x: 5, w: 3, kind: 'carniceria', wall: 'bone', floors: 2, door: 2, roof: 'gray', grill: true },
        { x: 8, w: 2, kind: 'casa', wall: 'peach', floors: 2, door: 0, roof: 'clay', tank: true },
        { x: 10, w: 3, kind: 'edificio', wall: 'cream', floors: 4, door: 1, roof: 'gray', laundry: true },
        { x: 13, w: 3, kind: 'verduleria', wall: 'sand', floors: 2, door: 0, roof: 'clay', plants: true },
        { x: 16, w: 4, kind: 'casa', wall: 'rose', floors: 2, door: 1, roof: 'clay', tank: true, plants: true },
        { x: 20, w: 1, kind: 'casa', wall: 'gray', floors: 2, door: 0, roof: 'clay' },
      ],
    },
  ],
  props: [
    // vereda trees, curb side (Villa del Parque is jacarandá country)
    { kind: 'tree', x: 6.5, y: 12.75 }, { kind: 'jacaranda', x: 11.5, y: 12.75 }, { kind: 'jacaranda', x: 17.5, y: 12.75 },
    { kind: 'jacaranda', x: 30.5, y: 12.75 }, { kind: 'tree', x: 35.5, y: 12.75 }, { kind: 'tree', x: 41.5, y: 12.75 },
    { kind: 'tree', x: 8.5, y: 3.6 }, { kind: 'tree', x: 15.5, y: 3.6 },
    { kind: 'jacaranda', x: 31.5, y: 3.6 }, { kind: 'jacaranda', x: 39.5, y: 3.6 },
    { kind: 'tree', x: 7.5, y: 25.75 }, { kind: 'jacaranda', x: 13.5, y: 25.75 }, { kind: 'jacaranda', x: 18.5, y: 25.75 },
    { kind: 'jacaranda', x: 8.5, y: 16.6 }, { kind: 'tree', x: 16.5, y: 16.6 },
    { kind: 'tree', x: 22.5, y: 8.5 }, { kind: 'tree', x: 26.5, y: 9.5 }, { kind: 'tree', x: 3.5, y: 21.5 },
    { kind: 'jacaranda', x: 22.5, y: 21.5 }, { kind: 'tree', x: 45.5, y: 8.5 }, { kind: 'tree', x: 45.5, y: 21.5 },
    // plaza
    { kind: 'jacaranda', x: 30, y: 19.6 }, { kind: 'jacaranda', x: 41.5, y: 19.4 },
    { kind: 'jacaranda', x: 31, y: 23.7 }, { kind: 'tree', x: 41, y: 23.7 }, { kind: 'jacaranda', x: 33.5, y: 19.2 },
    { kind: 'bench', x: 32, y: 20.9 }, { kind: 'bench', x: 39.5, y: 20.9 },
    { kind: 'bench', x: 32, y: 22.9 }, { kind: 'bench', x: 39.5, y: 22.9 },
    { kind: 'flagpole', x: 36, y: 21.8 },
    { kind: 'goal', x: 38.5, y: 19.2 }, { kind: 'ball', x: 37.2, y: 19.9 },
    { kind: 'pigeons', x: 34, y: 22.6 }, { kind: 'pigeons', x: 42.3, y: 21.6 },
    // corners
    { kind: 'lamp', x: 22.5, y: 3.4, poster: true }, { kind: 'lamp', x: 26.5, y: 3.4 },
    { kind: 'lamp', x: 22.5, y: 12.6 }, { kind: 'lamp', x: 26.5, y: 12.6, poster: true },
    { kind: 'lamp', x: 22.5, y: 16.4 }, { kind: 'lamp', x: 26.5, y: 16.4 },
    { kind: 'lamp', x: 3.5, y: 12.6, poster: true }, { kind: 'lamp', x: 45.5, y: 12.6 },
    { kind: 'lamp', x: 3.5, y: 25.6 }, { kind: 'lamp', x: 45.5, y: 25.6, poster: true },
    // planters and contenedores
    { kind: 'planter', x: 15.5, y: 11.5 }, { kind: 'planter', x: 18.5, y: 11.5 },
    { kind: 'planter', x: 33.5, y: 11.5 }, { kind: 'planter', x: 37.5, y: 11.5 },
    { kind: 'planter', x: 12.5, y: 24.5 },
    { kind: 'container', x: 10, y: 13.8 }, { kind: 'container', x: 40, y: 13.8 }, { kind: 'container', x: 36.5, y: 26.8 },
    // neighbourhood life
    { kind: 'neighborMate', x: 7.6, y: 11.35 },
    { kind: 'crates', x: 14.5, y: 24.25 },
  ],
};
