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
    catchUpDistance: 22,
    /** How quickly velocity converges to the desired velocity (1/s). */
    steer: 9,
    radius: 3,
    separationRadius: 8,
    separationStrength: 55,
    walkerPersonalSpace: 7,
    /** Formation: follow distance = base + rank*perRank + random(0, jitter). */
    followBase: 13,
    followPerRank: 1.7,
    followJitter: 7,
    lateralMax: 15,
    /** Slack the leash allows beyond the follow distance. */
    leashSlack: 16,
    leashMin: 26,
    /** Walker must be still this long before dogs mill around instead of queueing. */
    idleDelay: 0.35,
    idleRadiusMin: 9,
    idleRadiusMax: 24,
    /** Seconds without a reachable target / beyond leash before the dog is rescued. */
    stuckRescue: 1.6,
    /** Behaviour roll interval range. */
    thinkMin: 0.6,
    thinkMax: 1.6,
    hopTime: 0.32,
    hopHeight: 4,
    /** Dogs this close to a herder (Messi) keep formation tighter. */
    herderRadius: 30,
    interestRadius: 42,
  },
} as const;
