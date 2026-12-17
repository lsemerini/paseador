/**
 * Movement & dog-following feel. All distances in world pixels, times in seconds.
 * These are the knobs to turn while play-testing Phase 1.
 */
export const TUNING = {
  sim: {
    dt: 1 / 60,
    maxStepsPerFrame: 16,
  },
  walker: {
    speed: 70,
    accel: 1100,
    decel: 1600,
    /** Stop when the cursor is this close. */
    arriveRadius: 3,
    /** Slow down inside this radius of the cursor. */
    slowRadius: 14,
    radius: 4,
  },
  trail: {
    spacing: 2,
    maxPoints: 600,
  },
  dog: {
    speed: 74,
    /** Extra speed multiplier when far behind. */
    catchUp: 1.75,
    catchUpDistance: 14,
    /** How quickly velocity converges to the desired velocity (1/s). */
    steer: 9,
    radius: 3,
    /** Elliptical personal space (sprites are wide and short). */
    spaceX: 12,
    spaceY: 7,
    separationStrength: 90,
    /** Overlaps tighter than this fraction of personal space are resolved positionally. */
    hardSpace: 0.62,
    walkerPersonalSpace: 8,
    /** Formation slots: rows behind the walker, `colGap` apart, staggered. */
    rowGap: 11,
    colGap: 13,
    followBase: 12,
    followJitter: 4,
    /** Very eager dogs walk this far in front of the walker. */
    aheadDistance: 14,
    maxAhead: 2,
    /** Slack the leash allows beyond the slot distance. */
    leashSlack: 18,
    leashMin: 28,
    /** Walker must be still this long before dogs mill around instead of queueing. */
    idleDelay: 0.35,
    idleRadius: 14,
    idleRadiusPerRank: 6,
    /** Seconds without a reachable target / beyond leash before the dog is rescued. */
    stuckRescue: 1.6,
    /** Behaviour roll interval range. */
    thinkMin: 0.6,
    thinkMax: 1.5,
    hopTime: 0.32,
    hopHeight: 4,
    /** Dogs this close to a herder (Messi) keep formation tighter. */
    herderRadius: 30,
    interestRadius: 44,
    chaseRadius: 70,
    /** Pigeons take off when anyone comes this close. */
    flockScare: 22,
    flockAway: 8,
    /** Max emotes per second across the whole pack (keeps big packs readable). */
    emoteRate: 2.2,
  },
  /** "¡Vamos!": calls distracted dogs back and focuses the pack for a moment. */
  call: {
    cooldown: 3,
    focus: 2.5,
  },
  /** Leash tension felt by the walker. */
  tug: {
    /** Pull per pixel of leash overstretch, by what the dog is doing. */
    perPixel: 7,
    chase: 1,
    stop: 0.8,
    interest: 0.55,
    sniff: 0.5,
    greet: 0.4,
    follow: 0.12,
    /** Never more than this fraction of the walker's speed: always controllable. */
    maxFraction: 0.55,
  },
} as const;
