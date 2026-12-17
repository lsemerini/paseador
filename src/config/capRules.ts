/**
 * The rules of the eight Buenos Aires capabilities (M5a, docs/core/07-proposal.md
 * §4.2, §10.4 M5; docs/core/03-capabilities.md §6.2–6.9). Until M5a each was a
 * flat number (config/capabilities.ts `lift` / `weight`); its rule must average
 * the same within 25% (sim/caps/: `estimate()` and the pace report's measured
 * factor). Numbers here are the rules' knobs; names live in i18n (capStrings.ts).
 */
export const CAP_RULES = {
  /**
   * CANILES (Palermo, circuit +0.3): a canil in the place's biggest plaza; robot dogs that go through it pay x2.
   * Six robots walk 100–200 dogs a minute (measured, M5a), so a canil takes 40 (10 at a time, 15 s each):
   * about +0.3 in a place of six circuits, more in a small one, less in a big one.
   */
  caniles: {
    /** Dogs a canil lets run a minute. */
    dogsPerMin: 40,
    /** A busy canil opens extra slots for one in four walks, up to 60 dogs per minute. */
    peakShare: 0.25,
    peakDogsPerMin: 60,
    /** Dogs it can hold waiting for a slot (a burst). */
    burst: 10,
    mul: 2,
    /** One canil per this many standard circuits (at least one, at most `max`; a place needs a plaza). */
    circuitsPerCanil: 6,
    max: 2,
  },
  /** LA POSTAL (La Boca, key x1.25): landmarks gather visitors; a pack that passes cashes their photos. */
  postal: {
    /** Seconds between two groups of visitors at a landmark. */
    groupEvery: 18,
    maxGroups: 5,
    /** Walks of the place each group pays (03 said 2 with walkers at 36 walks a minute; a postal is a souvenir pack). */
    walksPerGroup: 6,
    /** px from the landmark at which a pack is in its photo. */
    reach: 112,
    /** Dogs a pack of yours needs for the photo (a robot's is always big enough). */
    minPack: 6,
  },
  /** CLIENTELA PREMIUM (Recoleta, circuit +0.4): brass plates on PH and edificio doors. */
  premium: {
    mul: 1.5,
    /** Especialidad Boutique (from La oficina): casas skipped by the robots, plates pay this instead (wins where plates are 9 in 10 of the pay). */
    boutiqueMul: 1.6,
    /** Seconds a change of especialidad takes (la reforma). */
    reform: 60,
  },
  /** HORA PICO (Microcentro, key x1.3): the company clock. */
  horaPico: {
    /** Seconds between two mediodías, how long one lasts, and its warning. */
    cycle: 180,
    length: 36,
    warn: 8,
    /**
     * A mediodía is worth this many seconds of the place's walk income, split among its orders: each
     * paseo exprés is mediodiaSeconds / orders. So a place earns by the share of its blocks its lines pass.
     */
    mediodiaSeconds: 60,
    /** px around a block at which a passing pack takes its order. */
    reach: 26,
  },
  /** CONTRATOS (Puerto Madero, circuit +0.4): towers sign abonos, paid at each mediodía. */
  contratos: {
    /** A tower is a building of this many floors or more (128 on today's map). */
    floors: 5,
    /** Towers signed per place (the tallest). */
    max: 4,
    /** An abono: seconds of the place's walk income, if the tower's block took its express order. */
    abonoSeconds: 20,
  },
  /** LANCHAS (Tigre, key x1.2): piers where a street meets water; a line with a pier pays x2 (the ride). */
  lanchas: {
    mul: 2,
    /** px from water at which a line has a pier. */
    reach: 48,
    /** Boarding area on the street side of the Riachuelo and Dique 3 quays (tiles). */
    quayReach: 5.5,
  },
  /** INVERSORES (Nordelta): the Semilla, minutes of company income paid once at its pioneer goal. */
  inversores: { semillaMinutes: 3 },
} as const;
