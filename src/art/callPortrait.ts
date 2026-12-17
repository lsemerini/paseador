import type { Voice } from '../ui/calls';

// Hand-pixelled callers. Colour runs stay on whole pixels at every resolution.
const palette: Record<string, string> = {
  k: '#271d3a', H: '#502945', h: '#884554', c: '#bd5e49', s: '#e58a60', f: '#ffc68b',
  l: '#ffdea3', w: '#fff5ce', g: '#bce9d7', G: '#428789', t: '#25626a', B: '#343c6e',
  b: '#5682ab', y: '#ffbc32', Y: '#ffe54d', o: '#e86932', r: '#ae3448', p: '#ec6481',
  m: '#ffc3a1', P: '#84488c', a: '#67e6ba', A: '#b8ff9a', R: '#cc462f', u: '#ee8444',
};

const portraits: Record<Voice, string> = {
  mum: `
          kkkkk
        kkHhhhhkk
       kHhhccchhHk
      kHhcchhhhhhHkk
     kHhhhhHHhhhhhhHk
    khhhHHHhhHHHHHhhHk
   kHhhHhhkkhhcchHHhHk
   kHhHhhkffkkhhhHHHHk
  kHhhHHksffffkkkkHhhHk
  kHhHHkfsHHhffhHHfkhHk
  kHHHkkkwwwwkkwwwwkkHk
  kHkkfskgwkkgggkwgksHk
  kkfskfkggkkgggkkgkfsk
   kfskfsGggGffGggGfsk
   kkkksffffscsffffsk
   kHykssmmffffffmmsk
    kkHksffkwwwwkffk
     kHkkssfkkkkfsk
      kkHkkssfffsk
       kkPkskkkkfkPk
     kkPppksfffffkpPkk
   kkPppwpPksffskpPwwpk
  kPpppPwwpPksskPpwwPppk
 kPppppPkpppPkkPpppkppppk`,
  dad: `
         kkkkkkk
       kkHhhhhhhkk
      kHhhccchhhHHk
     kHhHHhhHHHhhHHk
     kHHHsffffffkHHk
    kHHsfffffffffkHHk
    kHksffsssssffskHk
    kHksffffffffffkHk
    kHkHHHHfffHHHHkHk
    kkksffssffssffkkk
   kfsksffkkffkkffksfk
   kfsksffkkffkkffksfk
    kHksfffsfffsssksk
     kksffscffcsffkk
      kssHHHssHHHssk
      ksHHhhHHhhHHsk
      kskHHHwwHHHksk
       ksfskkkksfsk
        kssffffssk
       kBkskkkkfskBk
     kkbbksfffffskbbkk
   kkbbgbkksfffskkbgbbkk
  kbbbgGbbkkwwwkkbbGgbbbk
 kbbbgbkbbbkwywkbbbkgbbbbk`,
  me: `
         kkkkkkkk
       kkoyyyyyyykk
      koyyYYYYYyyyyk
     koyyyyyoyyyyyyyk
     kyyyyyyyyyyyyyyk
    kkyoooooooyyyyyyk
   koyyyyyyyyyooooookk
  kooyyyyyyyyyyyyyyykk
   kkkkkkkkkkkkkkkkHHk
     kHkssffffffskHHHk
     kHksHHfffHHfsHHHk
    kffkffkkffkkffkkfk
    ksfsffkkffkkfffsfk
     kksffffsfffffskk
      kssmmffsffmmsk
       ksffkfffkffk
        ksffkkkffk
         kssffffkk
      kkkokkkkkkko kk
    kkoyyokffffkoyyoykk
   koyyyyoookkooyyyyyyok
  koyyyyyykoyyokyyyyyyyok
 kooyyyyyykoyyokyyyyyyyook
 kyyoyyywwkoyyokwwyyyyoyyk`,
  beto: `
        kkkkkkk
      kkBBBBBBBkk
     kBbbbbbbbbbBk
    kBbbbbwwbbbbBBk
    kBbbbbwwbbbbBBk
    kBBbbbbbbbbBBBk
   kkBBBBBBBBBBBBBkk
  kBbbbbbbbbbbbbbbBk
  kkkkkkkkkkkkkkkkkkk
   kHHssffffffffffskHk
   kHkffHHHHffHHHsfkHk
   kHksfwwwwffwwwffkHk
  kBBksfwkkwffwkkwfkBBk
  kbBksswwwwffwwwfskBbk
  kbBksfffcfffcssfskBbk
  kBBkssfffsssffffskBBk
   kkksssffkkkfffskkkk
     kssHHkffskHHskBk
      kHhssffssHkkBk
       kHHHkkkkkBBk
     kktGkkHHHHkkGtkk
   kkGGggtksskktggGGGkk
  ktGGGGGtkwwwwktGGGGGtk
 ktGGGGGkkkkyykkkkGGGGGtk
 ktGGGGGkGtkooktGkGGGGGtk`,
  miga: `
           kkk
          kAaak
           kak
    kk      k       kk
   kRuk    kak    kkuRk
   kRoukkkkkkkkkkkuuoRk
   kRpouoooooooouuopRRk
   kRrpoouuuuuuuooprRk
    kRRoouuwwuuoooRRk
    kRouuwwwwwwuoooRk
   kRouwwwwwwwwwuoooRk
   koowwkkkwwwkkkwooRk
  kRoowkAkkkwkAkkkwooRk
  kRoowkkkkkwkkkkkwooRk
  kRouwwkkkwwwkkkwwuoRk
   kouwswwkkkkkwwswuok
   koowwwwkBBkkwwwwoRk
    kRuwswwkkkwwswuRk
     kRwwwkwwkwkwuRk
      kRwwkpppkwuRk
     kkkwwwkrkwukkBk
    kBbbkkkkkkkkbbBBk
   kBbbbbaaaaAabbbbBBk
  kBbbBbbbkYYkbbbBbbBBk
 kBBbbBbbbkyykbbbBbbbBBk`,
  line: `

         kkkkkkk
      kkkgggggggkkk
     kggggwwwwgggggk
    kgggkkkkkkkkkgggk
    kGGgk       kgGGk
    kkkkk       kkkkk
       k   kk    k
      kkkkkggkkkkkk
     kgggggggggggggk
     kgggkkkkkkkgggk
    kgggkwwwwwwwkgggk
    kggkwwkwwwkwwkggk
   kgggkwkwkkkwkwkgggk
   kgggkwwkgggkwwkgggk
  kGGggkwkwkkkwkwkggGGk
  kGGGggkwwkwwwkgggGGGk
 kGGGGgggkkkkkkkgggGGGGk
 kGGGGGGGGGGGGGGGGGGGGGk
 ktttttttttttttttttttttk
  kkkkkkkkkkkkkkkkkkkkk`,
};

const cache = new Map<Voice, string>();
export function portrait(voice: Voice): string {
  if (cache.has(voice)) return cache.get(voice)!;
  const rows = portraits[voice].slice(1).split('\n');
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => {
    for (const m of row.matchAll(/(.)\1*/g)) {
      const colour = palette[m[1]!];
      if (!colour) continue;
      const n = m[0].length;
      paths[colour] = (paths[colour] ?? '') + `M${m.index} ${y + 25 - rows.length}h${n}v1h-${n}z`;
    }
  });
  const svg = '<svg viewBox="0 0 26 25" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">' +
    Object.entries(paths).map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join('') + '</svg>';
  const src = 'data:image/svg+xml,' + encodeURIComponent(svg);
  cache.set(voice, src);
  return src;
}
