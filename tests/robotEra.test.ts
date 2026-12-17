import { describe, expect, it } from 'vitest';
import { OBJECTIVES, OBJECTIVE_ERA, objectiveStale } from '../src/config/objectives';
import { STAGE } from '../src/config/stages';
import { parseSave, restore, serialize } from '../src/sim/save';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';

const at = (id: string) => OBJECTIVES.findIndex((o) => o.id === id);

describe('objectives in the Robots era', () => {
  it('knows which era each objective belongs to', () => {
    expect(OBJECTIVE_ERA[at('buyShoes')]).toBe(STAGE.paseador);
    expect(OBJECTIVE_ERA[at('coordinador')]).toBe(STAGE.agencia);
    // An "open..." gate belongs to the era it closes.
    expect(OBJECTIVE_ERA[at('openRobots')]).toBe(STAGE.nordelta);
    expect(OBJECTIVE_ERA[at('robotModel')]).toBe(STAGE.robots);
    expect(OBJECTIVE_ERA[at('intergalactic')]).toBe(STAGE.espacio);
  });

  it('keeps every objective in order before the Robots era', () => {
    for (let i = 0; i < OBJECTIVES.length; i++) expect(objectiveStale(i, STAGE.nordelta)).toBe(false);
  });

  it('drops leftovers of past eras once the walkers are robots', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.robots);
    sim.business.objective = at('buyShoes');
    const money = sim.business.money;
    for (let i = 0; i < 70; i++) sim.step(1 / 60, { target: null, dir: null });
    expect(OBJECTIVES[sim.business.objective]!.id).toBe('robotModel');
    // Dropped, not rewarded.
    expect(sim.business.money).toBe(money);
  });

  it('counts only robots on a circuit as working', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.robots);
    sim.addEmployee(null, 'villa');
    expect(sim.employees[0]!.robot).toBe(true);
    expect(sim.objectiveContext().robots).toBe(0);
  });
});

describe('robotizing', () => {
  it('turns every walker into a robot when the Robots stage opens, and the save keeps it', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(STAGE.nordelta);
    sim.addEmployee(null, 'villa');
    sim.addEmployee(null, 'villa');
    expect(sim.employees.every((e) => !e.robot)).toBe(true);
    sim.business.money = (sim.nextStageCost() ?? 0) + 1;
    // The Robots gate asks for INVERSORES and CONTRATOS (M2): Nordelta and Puerto Madero inaugurated,
    // and the Serie A card (M4), signed once five inaugurated places are Cubiertos.
    expect(sim.advance()).toBe('locked');
    expect(sim.gateMissing()).toEqual(['infra:nordelta', 'infra:puertomadero', 'part:robots:serieA']);
    for (const a of ['nordelta', 'puertomadero'] as const) sim.business.local[a] = { infra: true, walks: 0, earned: 0, adopted: 0, floor: 0, goal: 80, cap: true };
    expect(sim.gateMissing()).toEqual(['part:robots:serieA']);
    sim.business.parts.push('robots:serieA');
    expect(sim.advance()).toBe('ok');
    expect(sim.employees.every((e) => e.robot)).toBe(true);
    expect(sim.events.filter((e) => e.type === 'robotize')).toHaveLength(2);

    const back = new SimWorld(WORLD, 2);
    restore(back, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
    expect(back.employees.map((e) => e.robot)).toEqual([true, true]);
  });
});
