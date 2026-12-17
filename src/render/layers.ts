/** Depth bands. Characters and props are y-sorted between GROUND and OVERLAY. */
export const DEPTH = {
  world: -10000,
  /** Contact shadows sit on the ground, never over a character. */
  shadow: -5000,
  /** Door markers float above everything that walks. */
  marker: 14000,
  emote: 15000,
  /** Floating money and speech bubbles. */
  popup: 16000,
  debug: 20000,
} as const;
