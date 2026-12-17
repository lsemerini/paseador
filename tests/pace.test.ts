import { describe, expect, it } from 'vitest';
import { CITIES, cityPrice } from '../src/config/cities';
import { UNITS } from '../src/config/empire';
import { CURVE, ERA_ROWS, NODES, PART_IDS, RUN_END, consumers, curveRow, eraStart, nice, node, price, targetIncome } from '../src/config/progression';
import { CAPS, CRATER_GOAL } from '../src/config/capabilities';
import { BARRIO_IDS, DISTRICTS, PLACE_CHAIN, STAGES, placeCost, type AreaId } from '../src/config/stages';
import { RULE_AREAS, infraCost } from '../src/config/local';
import { CRATER_IDS } from '../src/config/craters';
import { AUTOMATION, UPGRADES } from '../src/config/upgrades';

describe('pace curve', () => {
  it('covers every stage, in order, from minute 0 to before the end', () => {
    expect(ERA_ROWS.map((r) => r.era)).toEqual(STAGES.map((s) => s.id));
    expect(CURVE[0]!.start).toBe(0);
    for (let i = 1; i < CURVE.length; i++) expect(CURVE[i]!.start).toBeGreaterThan(CURVE[i - 1]!.start);
    expect(CURVE[CURVE.length - 1]!.start).toBeLessThan(RUN_END);
    expect(STAGES.map((s) => s.plannedStart)).toEqual(ERA_ROWS.map((r) => r.start));
    // Steps inside an era sit inside it and name a node of that era.
    for (const r of CURVE.filter((x) => x.step)) {
      expect(node(r.step!).era, r.step).toBe(r.era);
      expect(curveRow(r.start)).toBe(r);
    }
  });

  it('target income only goes up, and every era opens with a step up', () => {
    let last = 0;
    for (let m = 0; m <= RUN_END; m += 0.25) {
      const v = targetIncome(m);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
    for (const r of CURVE.slice(1)) {
      expect(r.oomPerHour).toBeGreaterThan(0);
      expect(targetIncome(r.start)).toBeGreaterThanOrEqual(targetIncome(r.start, true));
      expect(curveRow(r.start)).toBe(r);
    }
  });
});

describe('nice prices', () => {
  it('rounds to 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8 x 10^k, by ratio', () => {
    expect(nice(1)).toBe(1);
    expect(nice(1180)).toBe(1000);
    expect(nice(1300)).toBe(1500);
    expect(nice(7100)).toBe(8000);
    expect(nice(9200)).toBe(10000);
    expect(nice(3.3e20)).toBe(3e20);
    for (let x = 1.7; x < 1e25; x *= 1.37) {
      const v = nice(x);
      const m = v / 10 ** Math.floor(Math.log10(v) + 1e-9);
      expect([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8].some((s) => Math.abs(m - s) < 1e-6), String(v)).toBe(true);
      expect(v / x).toBeGreaterThan(0.8);
      expect(v / x).toBeLessThan(1.25);
    }
  });
});

describe('progression tree', () => {
  it('has unique ids, every requirement exists, and no cycles', () => {
    const ids = NODES.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const n of NODES) for (const r of [...n.requires, ...n.requiresAny ?? []]) expect(ids, `${n.id} needs ${r}`).toContain(r);
    const state = new Map<string, 'open' | 'done'>();
    const visit = (id: string, path: string[]) => {
      if (state.get(id) === 'done') return;
      expect(state.get(id), `cycle: ${[...path, id].join(' → ')}`).not.toBe('open');
      state.set(id, 'open');
      const n = node(id);
      for (const r of [...n.requires, ...n.requiresAny ?? []]) visit(r, [...path, id]);
      state.set(id, 'done');
    };
    for (const id of ids) visit(id, []);
  });

  it('plans every node after what it requires, inside its era', () => {
    for (const n of NODES) {
      expect(n.minute, n.id).toBeGreaterThanOrEqual(eraStart(n.era));
      for (const r of n.requires) expect(node(r).minute, `${n.id} after ${r}`).toBeLessThanOrEqual(n.minute);
      if (n.requiresAny?.length) expect(n.requiresAny.some(r => node(r).minute <= n.minute), n.id).toBe(true);
    }
  });

  it('has a node with a price for every gate, upgrade, city, unit and hire', () => {
    const want = [
      ...STAGES.map((s) => `stage:${s.id}`),
      ...UPGRADES.map((u) => `up:${u.id}`),
      ...UNITS.map((u) => `unit:${u.id}`),
      'hire',
    ];
    for (const id of want) expect(() => node(id), id).not.toThrow();
    // Every place you open by buying it (barrios and countries) and every infrastructure is a node.
    for (const a of PLACE_CHAIN) {
      if (a !== 'palermo') expect(() => node(`city:${a}`), a).not.toThrow();
      expect(() => node(`infra:${a}`), a).not.toThrow();
    }
    for (const a of RULE_AREAS) expect(infraCost(a), a).toBe(price(`infra:${a}`));
    for (const n of NODES) {
      if (n.priced === false || n.id === 'stage:paseador') continue;
      expect(price(n.id), n.id).toBeGreaterThan(0);
      expect(Number.isFinite(price(n.id)), n.id).toBe(true);
    }
  });

  it('is what the configs charge', () => {
    for (const s of STAGES) expect(s.gateCost, s.id).toBe(price(`stage:${s.id}`));
    for (const u of UPGRADES) {
      expect(u.baseCost, u.id).toBe(price(`up:${u.id}`));
      if (u.kind === 'level') expect(u.growth, u.id).toBe(node(`up:${u.id}`).growth);
    }
    for (const c of CITIES) expect(c.cost, c.id).toBe(cityPrice(c.id));
    for (const a of PLACE_CHAIN) if (a !== 'palermo') expect(placeCost(a), a).toBe(price(`city:${a}`));
    expect(AUTOMATION.hireBase).toBe(price('hire'));
  });

  it('prices derived nodes at about wait x planned income', () => {
    for (const n of NODES) {
      if (n.cost !== undefined || n.priced === false) continue;
      const ratio = price(n.id) / (targetIncome(n.minute, true) * n.wait);
      expect(ratio, n.id).toBeGreaterThan(0.8);
      expect(ratio, n.id).toBeLessThan(1.25);
    }
  });

  it('gates get pricier with every stage', () => {
    for (let i = 2; i < STAGES.length; i++) expect(STAGES[i]!.gateCost).toBeGreaterThan(STAGES[i - 1]!.gateCost);
  });
});

describe('places: one at a time', () => {
  /** Minute a place is planned to open (Palermo opens with its gate). */
  const opens = (a: AreaId) => (a === 'palermo' ? eraStart('palermo') : node(`city:${a}`).minute);

  it('opens a new place roughly every 20 minutes, each inaugurated before the next one opens', () => {
    let last = 0;
    for (const a of PLACE_CHAIN) {
      const m = opens(a);
      expect(m - last, a).toBeGreaterThanOrEqual(10);
      // (Brasil -> Perú is the longest: the drones era has only Brasil.)
      expect(m - last, a).toBeLessThanOrEqual(45);
      last = m;
      const inf = node(`infra:${a}`).minute;
      expect(inf, a).toBeGreaterThan(m);
      const next = PLACE_CHAIN[PLACE_CHAIN.indexOf(a) + 1];
      if (next) expect(inf, a).toBeLessThanOrEqual(opens(next));
    }
    // Then the Moon (with Espacio) and Mars, and the trip there ends the run.
    expect(node('infra:luna').minute - last).toBeLessThanOrEqual(40);
    expect(node('infra:marte').minute).toBeGreaterThan(node('infra:luna').minute);
    expect(node('up:marte').minute).toBeLessThanOrEqual(RUN_END);
  });

  it('plays each world as an act: Buenos Aires until Robots, Sudamérica until Espacio', () => {
    const ba = new Set<AreaId>([...BARRIO_IDS, 'tigre', 'nordelta']);
    for (const a of PLACE_CHAIN) {
      if (ba.has(a)) expect(opens(a), a).toBeLessThan(eraStart('robots'));
      else {
        expect(opens(a), a).toBeGreaterThanOrEqual(eraStart('robots'));
        expect(opens(a), a).toBeLessThan(eraStart('espacio'));
      }
      // Each place opens in the stage its district belongs to.
      expect(STAGES[DISTRICTS[a].stage]!.id, a).toBe(node(a === 'palermo' ? 'stage:palermo' : `city:${a}`).era);
    }
    for (const a of ['luna', 'marte'] as const) expect(node(`infra:${a}`).era, a).toBe('espacio');
  });

  it('pays more in every new place', () => {
    let last = DISTRICTS.cuadra.payMul;
    // ...the Moon's crater bases between the Moon and Mars.
    for (const a of [...PLACE_CHAIN, 'luna', ...CRATER_IDS, 'marte'] as const) {
      expect(DISTRICTS[a].payMul, a).toBeGreaterThan(last);
      last = DISTRICTS[a].payMul;
    }
  });
});

describe('the tree (M2)', () => {
  /** The places a node asks for, directly or through its parts. */
  const placesOf = (id: string): string[] =>
    node(id).requires.flatMap((r) => (r.startsWith('infra:') ? [r] : r.startsWith('part:') ? placesOf(r) : []));

  it('every gate from Palermo on requires an infrastructure, directly or through its parts', () => {
    for (const s of STAGES.slice(STAGES.findIndex((x) => x.id === 'palermo'))) {
      expect(placesOf(`stage:${s.id}`).length, s.id).toBeGreaterThan(0);
    }
    // Clones and Espacio in three payments: two parts and the gate.
    expect(node('stage:clones').requires).toEqual(expect.arrayContaining(['part:clones:pabellon', 'part:clones:incubadora', 'infra:colombia']));
    expect(node('stage:espacio').requires).toEqual(expect.arrayContaining(['part:espacio:rampa', 'part:espacio:tanque']));
    // M4: the Robots gate's Serie A card is a fifth part, with no price (signed at five Cubiertos).
    expect(node('stage:robots').requires).toContain('part:robots:serieA');
    expect(node('part:robots:serieA').priced).toBe(false);
    expect(PART_IDS).toHaveLength(5);
    for (const p of PART_IDS) expect(node(`part:${p}`).kind).toBe('part');
  });

  it('every capability is named by a later node, planned after its place is inaugurated', () => {
    for (const a of RULE_AREAS) {
      const who = consumers(a);
      expect(who.length, a).toBeGreaterThan(0);
      for (const id of who) expect(node(id).minute, `${a} -> ${id}`).toBeGreaterThanOrEqual(node(`infra:${a}`).minute);
    }
  });

  it('every required place is planned before the node that asks for it (no lock is unreachable)', () => {
    for (const n of NODES)
      for (const r of n.requires) {
        if (!r.startsWith('infra:') && !r.startsWith('part:')) continue;
        expect(node(r).minute, `${n.id} needs ${r}`).toBeLessThanOrEqual(n.minute);
      }
  });

  it('goals: 80 dog-points per place, 40 on the Moon and on Mars, 12 at a crater base', () => {
    for (const a of RULE_AREAS) expect(CAPS[a].goal, a).toBe(a === 'luna' || a === 'marte' ? 40 : 80);
    expect(CRATER_GOAL).toBe(12);
    expect(new Set(RULE_AREAS.map((a) => CAPS[a].id)).size).toBe(RULE_AREAS.length);
  });
});
