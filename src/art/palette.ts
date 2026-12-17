/**
 * Shared 39-colour palette. Every sprite, tile and UI element picks from here,
 * which keeps the look coherent. Tweak a value and the whole game follows.
 */
export const PALETTE = {
  ink: '#1c1726', // outlines, darkest shade
  night: '#2e2838',
  slate: '#4a4555',
  asphalt: '#5b5866',
  asphaltLt: '#6b6876',
  stone: '#8d8794',
  fog: '#b8b0b4',
  bone: '#e9e1d3', // off-white
  paper: '#fbf6ea',

  tile: '#d8c7a6', // vereda baldosa
  tileDk: '#c6b493',
  tileLn: '#a08e70',

  cream: '#e8d6b0', // facade cream
  creamDk: '#c9b28a',
  brick: '#b85a3e',
  brickDk: '#8a3e2e',
  peach: '#e3a07c',
  rose: '#d98a8f',

  red: '#c8443a',
  orange: '#e08a3a',
  yellow: '#f2c94c',
  sand: '#d7a861',
  brown: '#8b5a36',
  brownDk: '#5a3824',

  grass: '#7aa556',
  grassDk: '#557f40',
  leaf: '#3c6338',

  celeste: '#7cb7e0', // flag sky blue
  blue: '#3e6fa8',
  navy: '#2b4170',

  lilac: '#a68ad0', // jacaranda
  lilacDk: '#775fa6',

  skin: '#e0a882',
  skinDk: '#b07656',

  // Art pass "sunny barrio": highlights the reference look needed.
  lime: '#a9c95b', // sunlit leaves
  lilacLt: '#c9b2ec', // jacaranda bloom highlight
  pink: '#ec86a8', // geraniums, roses
  teja: '#d4693c', // terracotta roof tile
  olive: '#9c9a66', // plátano bark patches
} as const;

export type PaletteName = keyof typeof PALETTE;

/** Parse '#rrggbb' to an [r,g,b] triple. */
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function hexToInt(hex: string): number {
  return parseInt(hex.slice(1), 16);
}
