import { describe, expect, it } from 'vitest';
import { STAGE } from '../src/config/stages';
import { upgradeCost } from '../src/config/upgrades';
import { parseSave, restore, retiredSave, serialize } from '../src/sim/save';
import { CALLS, DOMES, WALK_INTERVAL, storyState } from '../src/sim/story';
import { NO_INPUT } from '../src/sim/walker';
import { SimWorld } from '../src/sim/world';
import { availableCalls, incoming, scriptFor } from '../src/ui/calls';
import { parseScript } from '../src/ui/parseScript';
import { WORLD } from '../src/world/map';
import { earnGoal } from './helpers';

function late() {
  const sim = new SimWorld(WORLD, 5);
  sim.openStage(STAGE.espacio);
  sim.openEveryPlace();
  sim.business.money = 1e30;
  sim.business.discovered = ['mestizo', 'salchicha', 'labrador'];
  return sim;
}

function mars() {
  const sim = late();
  sim.step(1 / 60, NO_INPUT);
  expect(sim.travel('guianas')).toBe(true);
  expect(sim.buy('cohete')).toBe('ok');
  expect(sim.travel('marte')).toBe(true);
  for (const a of ['luna', 'marte'] as const) {
    earnGoal(sim, a);
    expect(sim.buyInfra(a)).toBe('ok');
  }
  return sim;
}

function back(sim: SimWorld): SimWorld {
  const next = new SimWorld(WORLD, 1);
  restore(next, parseSave(JSON.parse(JSON.stringify(serialize(sim))))!);
  return next;
}

describe('the calls', () => {
  it('keeps the identity and later scenes out of the log until the reveal', () => {
    const sim = late();
    expect(incoming(sim)).toBe('space');
    expect(availableCalls(sim)).not.toContain('red');
    sim.travel('guianas');
    sim.buy('cohete');
    expect(incoming(sim)).toBe('launch');
    sim.travel('marte');
    sim.travel('villa');
    expect(incoming(back(sim))).toBe('red');
    const landed = mars();
    expect(availableCalls(landed)).not.toContain('domes');
    landed.business.story.read.push('red');
    expect(incoming(landed)).toBe('domes');
  });

  it.each(['en', 'es'] as const)('gives ordinary and personal replies with no pre-Mars spoiler in %s', lang => {
    for (const id of CALLS) {
      const scene = scriptFor(id, lang, 'round');
      expect(scene.title.length).toBeGreaterThan(0);
      expect(scene.lines.every(l => l.text && !l.text.includes('{sign}'))).toBe(true);
      if (CALLS.indexOf(id) < CALLS.indexOf('red')) expect(JSON.stringify(scene)).not.toMatch(/miga/i);
      if (scene.choice) {
        const a = scriptFor(id, lang, 'home', 'personal');
        const b = scriptFor(id, lang, 'home', 'work');
        expect(b.lines[scene.choice.after + 2]?.text).toBeTruthy();
        expect(a.lines[scene.choice.after + 2]?.text).toBeTruthy();
      }
    }
  });

  it('lets authors move cues and write variable-length replies without changing the player', () => {
    const sample = CALLS.map(id => '[' + id + '] Title\nme> Start').join('\n\n')
      .replace('[home] Title', '[home] Title\nmum> Hola\n@sign')
      .replace('[first] Title', '[first] Title\n!beto> Hello\nwork> Here?\ndad> Yes\npersonal> Why?');
    const story = parseScript(sample.replaceAll('\n', '\r\n'));
    expect(story.home.signAfter).toBe(0);
    expect(story.first.lines[0]?.relay).toBe(true);
    expect(story.first.work?.map(l => l.text)).toEqual(['Here?', 'Yes']);
    expect(story.first.personal?.map(l => l.text)).toEqual(['Why?', 'Start']);
    expect(() => parseScript(sample.replace('@sign', ''))).toThrow('@sign');
    expect(() => parseScript(sample.replace('personal> Why?', ''))).toThrow('personal>');
    expect(() => parseScript(sample.replace('dad>', 'pap>'))).toThrow('speaker');
    expect(() => parseScript(sample.replace('dad>', 'miga>'))).toThrow('Mars');
    expect(() => parseScript(sample.replace('[again]', '[first]'))).toThrow('Duplicate');
  });

  it('prioritises Mars even before Moon infrastructure and keeps the later Moon call in history', () => {
    const sim = late();
    sim.travel('guianas');
    sim.buy('cohete');
    sim.travel('marte');
    expect(incoming(sim)).toBe('red');
    sim.business.story.read.push('red');
    earnGoal(sim, 'luna');
    expect(sim.buyInfra('luna')).toBe('ok');
    expect(availableCalls(sim)).toContain('moon');
    expect(incoming(sim)).toBeUndefined();
  });

  it('keeps the sign and listened calls across saves and gives a new generation its own call', () => {
    const sim = mars();
    Object.assign(sim.business.story, { sign: 'round', read: ['home', 'first', 'red'], autoOrders: true });
    expect(back(sim).business.story).toEqual(sim.business.story);
    const next = new SimWorld(WORLD, 1);
    restore(next, retiredSave(sim));
    expect(next.business.story).toEqual(storyState({ sign: 'round', read: ['home', 'first', 'red'] }));
    expect(incoming(next)).toBe('again');
  });
});

describe('closing the circuit', () => {
  it('opens the lab in Villa and only gates the first rocket at Kourou', () => {
    const sim = late();
    sim.travel('guianas');
    expect(sim.buy('clonacion')).toBe('locked');
    sim.travel('villa');
    expect(sim.buy('clonacion')).toBe('ok');
    expect(sim.buy('cohete')).toBe('locked');
    sim.travel('guianas');
    expect(sim.buy('cohete')).toBe('ok');
    sim.travel('villa');
    expect(sim.buy('cohete')).toBe('ok');
    expect(back(sim).business.story.lab).toBe(true);
  });

  it('sets breeds only from the collection, keeps them on load and applies countdown savings to the receipt', () => {
    const sim = mars();
    const b = sim.business;
    const money = b.money;
    expect(sim.buy('domo', 'pug')).toBe('locked');
    expect(b.money).toBe(money);
    expect(sim.buy('domo', 'labrador')).toBe('ok');
    expect(sim.missing('up:marte')).toContain('up:domo');
    const copy = back(sim);
    expect(copy.clients.find(c => c.area === 'marte')!.breed).toBe('labrador');
    for (let i = 1; i < DOMES; i++) expect(copy.buy('domo')).toBe('ok');
    expect(copy.buy('domo')).toBe('max');
    expect(copy.buy('escotilla')).toBe('ok');
    const price = upgradeCost('marte', 0) * 0.95;
    expect(copy.purchasePrice('marte')).toBe(price);
    copy.business.money = price;
    expect(copy.buy('marte')).toBe('ok');
    expect(copy.business.money).toBe(0);
  });

  it('reassembles the unpaid pack after reload and waits for a real Martian doorstep', () => {
    const sim = mars();
    for (let i = 0; i < DOMES; i++) sim.buy('domo');
    expect(sim.buy('marte')).toBe('ok');
    sim.business.story.read.push('red');
    expect(sim.startHomecoming()).toBe(true);
    expect(incoming(sim)).toBeUndefined();
    expect(sim.dogs.map(d => d.breed)).toEqual(['mestizo']);
    sim.business.story.distance = WALK_INTERVAL * 2;
    const copy = back(sim);
    const before = copy.business.totalEarned;
    copy.step(1 / 60, NO_INPUT);
    expect(copy.dogs.map(d => d.breed)).toEqual(copy.business.discovered);
    expect(copy.business.story.walk).toBe('walking');
    const door = copy.clients.find(c => c.area === 'marte')!.door;
    copy.placeWalker(door);
    copy.step(1 / 60, NO_INPUT);
    expect(copy.business.story.walk).toBe('done');
    copy.step(1 / 60, NO_INPUT);
    expect(incoming(copy)).toBe('homecoming');
    expect(copy.business.totalEarned).toBe(before);
    expect(copy.startHomecoming()).toBe(false);
    expect(copy.dogs).toHaveLength(0);
  });

  it('grandfathers a v13 Mars with infrastructure and never requires a repeat purchase', () => {
    const data = serialize(mars());
    delete data.story;
    const sim = new SimWorld(WORLD, 1);
    restore(sim, parseSave({ ...data, version: 13 })!);
    expect(sim.business.story.domes).toHaveLength(DOMES);
    expect(sim.business.story.lab).toBe(true);
    expect(sim.buy('marte')).toBe('ok');
  });
});
