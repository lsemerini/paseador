import { registerCritter } from '../critters';

/**
 * Animated life of Perú (registered critters; see art/critters.ts):
 * Cusco's llamas and alpacas grazing on the plaza lawns, weavers at their
 * backstrap looms, Arequipa's queso helado carts. Bottom-centre, facing right.
 */

// Llama: long neck, ear tassels. Frame 0 head up, frame 1 grazing.
registerCritter('cusco-llama', {
  frames: [
    [
      '...........y.r..',
      '...........b.b..',
      '..........bbbb..',
      '..........bkbbbn',
      '..........bbbb..',
      '...........bb...',
      '...........bb...',
      '...........bb...',
      '...........bc...',
      '..bbbbbbbbbbc...',
      '.bbbcbbbbbbbb...',
      'tbbbccbbbbbbb...',
      '.sbbbbbbbbbbs...',
      '..bs.bs..bs.bs..',
      '..bs.bs..bs.bs..',
      '..nn.nn..nn.nn..',
    ],
    [
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '..bbbbbbbbbbb...',
      '.bbbcbbbbbbbbb..',
      'tbbbccbbbbbbbbb.',
      '.sbbbbbbbbbs.bbr',
      '..bs.bs..bs.bkbb',
      '..bs.bs..bs..bbn',
      '..nn.nn..nn.....',
    ],
  ],
  legend: { b: 'bone', c: 'sand', s: 'fog', k: 'ink', n: 'brownDk', y: 'yellow', r: 'red', t: 'creamDk' },
  outline: true,
  shadow: [14, 4],
});

// Alpaca: shorter, fluffier, cinnamon-coloured.
registerCritter('cusco-alpaca', {
  frames: [
    [
      '.........c.c.',
      '.........ccc.',
      '........cckcn',
      '.........ccc.',
      '.........cc..',
      '..ccccccccc..',
      '.cccdcccdccc.',
      'ccdcccdcccdc.',
      '.cccccccccc..',
      '.dccdccdccd..',
      '..d.d...d.d..',
      '..d.d...d.d..',
      '..n.n...n.n..',
    ],
    [
      '.............',
      '.............',
      '.............',
      '.............',
      '.............',
      '..ccccccccc..',
      '.cccdcccdcccc',
      'ccdcccdcccdcc',
      '.cccccccccccc',
      '.dccdccdccdck',
      '..d.d...d.dcn',
      '..d.d...d.d..',
      '..n.n...n.n..',
    ],
  ],
  legend: { c: 'peach', d: 'brick', k: 'ink', n: 'brownDk' },
  outline: true,
  shadow: [12, 4],
});

// A weaver at her backstrap loom: the band stretches from her waist to a stake; the shuttle moves.
const LOOM_TOP = '.kpppppaabaabaabaw.';
registerCritter('cusco-tejedora', {
  frames: [
    [
      '..rrrr.............',
      '.rrrrrr............',
      '..kssk.............',
      '..ksss............w',
      '..kss.............w',
      '.kpppp............w',
      LOOM_TOP,
      '.pppppsbabbabbabbw.',
      '.pppppppyb.......w.',
      '.nnnnnn..........w.',
      'nnnnnnnn.........w.',
      'nnnnnnnnn........w.',
    ],
    [
      '..rrrr.............',
      '.rrrrrr............',
      '..kssk.............',
      '..ksss............w',
      '..kss.............w',
      '.kpppp............w',
      LOOM_TOP,
      '.pppppbabbabsyabbw.',
      '.ppppppp.........w.',
      '.nnnnnn..........w.',
      'nnnnnnnn.........w.',
      'nnnnnnnnn........w.',
    ],
  ],
  legend: { r: 'red', k: 'night', s: 'skinDk', p: 'rose', a: 'red', b: 'yellow', y: 'celeste', n: 'navy', w: 'brown' },
  outline: true,
  motion: { fps: 2 },
  shadow: [20, 6],
});

// Arequipa's queso helado: the vendor turns the metal paila in its bed of ice.
registerCritter('arequipa-quesohelado', {
  frames: [
    [
      '..www..............',
      '..sss..............',
      '..ssk...fffffffff..',
      '.wwwwww.fcccccccf..',
      '.wwwwwwwfcccccccf..',
      '.wwwww..ggggggggg..',
      '.wwwww.bbbbbbbbbbb.',
      '.wwwww.byyyyyyyyyb.',
      '..www..byyrryyyyyb.',
      '..www..bbbbbbbbbbb.',
      '..n.n...kk.....kk..',
      '..n.n...kk.....kk..',
    ],
    [
      '..www..............',
      '..sss..............',
      '..ssk...fffffffff..',
      '.wwwww..fcccccccf..',
      '.wwwwwwwfccwccccf..',
      '.wwwww..ggggggggg..',
      '.wwwww.bbbbbbbbbbb.',
      '.wwwww.byyyyyyyyyb.',
      '..www..byyyyyrryyb.',
      '..www..bbbbbbbbbbb.',
      '..n.n...kk.....kk..',
      '..n.n...kk.....kk..',
    ],
  ],
  legend: { w: 'paper', s: 'skin', k: 'night', f: 'fog', c: 'cream', g: 'stone', b: 'blue', y: 'celeste', r: 'red', n: 'slate' },
  outline: true,
  motion: { fps: 1.5 },
  shadow: [20, 6],
});
