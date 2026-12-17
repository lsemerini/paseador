import type { Legend, Matrix } from '../pixelMatrix';

/**
 * Art for the evolving city (see world/eras.ts): rooftop gadgets of each era,
 * glass-tower facades, vereda charging posts and the space-age launch pad.
 * Rooftop pieces are seen from above, like the azoteas they sit on.
 */

// --- Nordelta -------------------------------------------------------------------

/** Rooftop pool (pileta): money is in the air. */
export const POOL: Matrix = [
  'bbbbbbbbbbbbbb',
  'bBBBBBBBBBBBBb',
  'bBccccccccccBb',
  'bBccwcccccccBb',
  'bBcccccccwccBb',
  'bBccccccccccBb',
  'bBBBBBBBBBBBBb',
  'bbbbbbbbbbbbbb',
];
export const POOL_LEGEND: Legend = { b: 'bone', B: 'blue', c: 'celeste', w: 'paper' };

// --- Robots ---------------------------------------------------------------------

/** An array of solar panels on a little frame. */
export const SOLAR: Matrix = [
  'kkkkkkkkkkkkkkkk',
  'kcBBBkBBBBkBBBBk',
  'kBbbbkbbbbkcbbbk',
  'kbbbbkbbbbkbbbbk',
  'kkkkkkkkkkkkkkkk',
  'kBBBBkBBBBkBBBck',
  'kbbbbkbcbbkbbbbk',
  'kbbbbkbbbbkbbbbk',
  'kkkkkkkkkkkkkkkk',
  '.s............s.',
];
export const SOLAR_LEGEND: Legend = { k: 'night', b: 'navy', B: 'blue', c: 'celeste', s: 'stone' };

/** Robot charging post, on the vereda by a lamp. Bottom-anchored. */
export const CHARGE_POST: Matrix = [
  '.kkk.',
  'kcCck',
  'kcccK',
  'kkkkK',
  'kgkgK',
  '.kkK.',
  '.kkK.',
  '.kkK.',
  'sssss',
];
export const CHARGE_POST_LEGEND: Legend = { k: 'slate', K: 'night', c: 'celeste', C: 'paper', g: 'grass', s: 'stone' };

// --- Globos / drones ------------------------------------------------------------

/** Mooring mast for the dog-walking balloons. Bottom-anchored. */
export const MAST: Matrix = [
  '...r...',
  '..rRr..',
  '...k...',
  '.kkkkk.',
  '.k...k.',
  '.kkkkk.',
  '...ky..',
  '...kyy.',
  '...k...',
  '...k...',
  '...k...',
  '...k...',
  '..kkk..',
  '.sssss.',
];
export const MAST_LEGEND: Legend = { r: 'red', R: 'orange', k: 'slate', y: 'yellow', s: 'stone' };

/** Thin antenna with crossbars and a red beacon. Bottom-anchored. */
export const ANTENNA: Matrix = [
  '..r..',
  '..k..',
  'kkkkk',
  '..k..',
  '.kkk.',
  '..k..',
  '..k..',
  '..k..',
  '.sss.',
];
export const ANTENNA_LEGEND: Legend = { r: 'red', k: 'night', s: 'stone' };

/** Landing pad: yellow ring, dark deck, a white H. */
export const HELIPAD: Matrix = disc(15, (dx, dy, d) => {
  if (d > 7.3) return '.';
  if (d > 6.1) return 'y';
  const x = dx + 7;
  const y = dy + 7;
  if ((x === 4 || x === 10) && y >= 4 && y <= 10) return 'w';
  if (y === 7 && x > 4 && x < 10) return 'w';
  return d > 5.2 ? 'k' : 's';
});
export const HELIPAD_LEGEND: Legend = { y: 'yellow', k: 'night', s: 'slate', w: 'paper' };

/** Small red beacon light. */
export const BEACON: Matrix = ['.r.', 'rRr', '.r.'];
export const BEACON_LEGEND: Legend = { r: 'red', R: 'paper' };

// --- Clones ---------------------------------------------------------------------

/** Glass lab dome. */
export const DOME: Matrix = [
  '....ccccc....',
  '..cwcccccCc..',
  '.cwcccccccCC.',
  '.ccccccccccC.',
  'cccccccccCCCC',
  'ccccccccCCCCC',
  'fffffffffffff',
  'sssssssssssss',
];
export const DOME_LEGEND: Legend = { c: 'celeste', C: 'blue', w: 'paper', f: 'fog', s: 'stone' };

/** Clone vat: a glass tank of green goo. Bottom-anchored. */
export const VAT: Matrix = [
  '.ssssss.',
  'sffffffs',
  'fcccccwf',
  'fgggggcf',
  'fgwgggcf',
  'fggggwgf',
  'fgggggcf',
  'fgwggggf',
  'fggggggf',
  'sssssss.',
  '.s....s.',
];
export const VAT_LEGEND: Legend = { s: 'stone', f: 'fog', c: 'celeste', g: 'grass', w: 'paper' };

// --- Glass towers ---------------------------------------------------------------

/** Curtain wall: slab line, mullions every 4 px, a diagonal reflection. */
function glassTile(offset: number, lobby: boolean): string[] {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let row = '';
    for (let x = 0; x < 16; x++) {
      if (y === 0) row += 's';
      else if (lobby && y >= 14) row += y === 14 ? 'F' : 's';
      else if (x % 4 === 0) row += 'f';
      else if (offset >= 0 && (x + y + offset) % 29 < 2) row += 'c';
      else if (y === 2 && x % 4 === 1) row += 'B';
      else row += y < 6 ? 'B' : 'n';
    }
    rows.push(row);
  }
  return rows;
}
export const GLASS: Matrix[] = [glassTile(4, false), glassTile(-1, false), glassTile(19, false), glassTile(-1, false)];
export const GLASS_LOBBY: Matrix = glassTile(3, true);
/** Tower entrance: glass double door under a little canopy. */
export const GLASS_DOOR: Matrix = [
  'ssssssssssssssss',
  'fBBnffffffffnBBf',
  'fBnkkkkkkkkkkBnf',
  'fnckwwwwwwwwkcnf',
  'fnnkccnkkcnnknnf',
  'fnnkcnnkkncnknnf',
  'fnnknnnkknnnknnf',
  'fnnknnnkknnnknnf',
  'fnnknnwkkwnnknnf',
  'fnnknnnkknnnknnf',
  'fnnknnnkknnnknnf',
  'fnnknnnkknnnknnf',
  'fnnknnnkknnnknnf',
  'fnnknnnkknnnknnf',
  'FFFknnnkknnnkFFF',
  'sFssssssssssssFs',
];
export const GLASS_LEGEND: Legend = { s: 'slate', f: 'fog', F: 'stone', B: 'blue', n: 'navy', c: 'celeste', k: 'ink', w: 'paper' };
export const GLASS_CORNICE: Matrix = ['wwwwwwwwwwwwwwww', 'ffffffffffffffff', 'ssssssssssssssss'];

// --- Espacio --------------------------------------------------------------------

/** Launch pad for a plaza: hazard ring, concrete deck, scorched centre. */
export function launchPadMatrix(rx: number, ry: number): string[] {
  const rows: string[] = [];
  for (let y = -ry; y <= ry; y++) {
    let row = '';
    for (let x = -rx; x <= rx; x++) {
      const d = Math.hypot(x / rx, y / ry);
      if (d > 1) row += '.';
      else if (d > 0.94) row += 'k';
      else if (d > 0.84) row += Math.floor((Math.atan2(y, x) + Math.PI) * 6) % 2 === 0 ? 'y' : 'k';
      else if (d > 0.81) row += 'k';
      else if (d < 0.22) row += d < 0.12 ? 'n' : 'S';
      else if (Math.abs(x) <= 1 || Math.abs(y) <= 0) row += 'w';
      else row += (x * 3 + y * 7) % 19 === 0 ? 'F' : 's';
    }
    rows.push(row);
  }
  return rows;
}
export const LAUNCH_PAD_LEGEND: Legend = { k: 'ink', y: 'yellow', s: 'stone', F: 'fog', S: 'slate', n: 'night', w: 'bone' };

/** Elevator climber pod riding the tether. */
export const CLIMBER: Matrix = ['.kkkkk.', 'kfcfcfk', 'kfffffk', '.kkkkk.'];
export const CLIMBER_LEGEND: Legend = { k: 'ink', f: 'bone', c: 'celeste' };

/** Square matrix of side n; `f(dx, dy, dist)` from the centre returns the char. */
function disc(n: number, f: (dx: number, dy: number, d: number) => string): string[] {
  const c = (n - 1) / 2;
  const rows: string[] = [];
  for (let y = 0; y < n; y++) {
    let row = '';
    for (let x = 0; x < n; x++) row += f(x - c, y - c, Math.hypot(x - c, y - c));
    rows.push(row);
  }
  return rows;
}

/** Ground station of the space elevator, seen from above. */
export const TETHER_BASE: Matrix = (() => {
  const rx = 11;
  const ry = 6;
  const rows: string[] = [];
  for (let y = -ry; y <= ry; y++) {
    let row = '';
    for (let x = -rx; x <= rx; x++) {
      const d = Math.hypot(x / rx, y / ry);
      row += d > 1 ? '.' : d > 0.86 ? 'k' : d > 0.6 ? (y < 0 ? 'f' : 'F') : d > 0.4 ? 's' : d > 0.22 ? 'c' : 'w';
    }
    rows.push(row);
  }
  return rows;
})();
export const TETHER_BASE_LEGEND: Legend = { k: 'ink', f: 'bone', F: 'fog', s: 'slate', c: 'celeste', w: 'paper' };

/** The "®" of the franchise: a tiny ringed dot. */
export const REGISTERED: Matrix = ['.###.', '#...#', '#.#.#', '#...#', '.###.'];
/** The franchise's paw logo. */
export const PAW_LOGO: Matrix = ['#.#.#', '.....', '.###.', '#####', '.###.'];
