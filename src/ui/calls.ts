import { STAGE } from '../config/stages';
import type { Lang } from '../i18n/strings';
import { CALLS, type CallId, type Story } from '../sim/story';
import type { SimWorld } from '../sim/world';

import spanish from '../../story/es.txt?raw';
import english from '../../story/en.txt?raw';
import { parseScript, type Voice } from './parseScript';

export type { Voice };
type Pair = [string, string];
const scripts = { es: parseScript(spanish), en: parseScript(english) };

export const speakers: Record<Voice, Pair> = {
  mum: ['Mamá', 'Mum'], dad: ['Papá', 'Dad'], me: ['Vos', 'You'],
  beto: ['Beto', 'Beto'], miga: ['Miga', 'Miga'], line: ['En la línea', 'On the line'],
};

export function signName(sign: Story['sign'], lang: Lang): string {
  return sign === 'round' ? (lang === 'es' ? 'La Vuelta Manzana' : 'Around the Block')
    : (lang === 'es' ? 'Todos Vuelven' : 'Everyone Gets Home');
}

export function scriptFor(id: CallId, lang: Lang, sign?: Story['sign'], reply: 'work' | 'personal' = 'personal') {
  const scene = scripts[lang][id];
  const render = (text: string) => text.replaceAll('{sign}', signName(sign, lang));
  const branch = scene[reply];
  const dialogue = branch ? [...scene.lines, ...branch] : scene.lines;
  return {
    title: scene.title,
    signAfter: scene.signAfter,
    choice: scene.work && scene.personal ? {
      after: scene.lines.length - 1, work: render(scene.work[0]!.text), personal: render(scene.personal[0]!.text),
    } : undefined,
    lines: dialogue.map(({ voice, text, relay }) => ({
      voice, name: speakers[voice][lang === 'es' ? 0 : 1], text: render(text), relay,
    })),
  };
}

/** Only achieved milestones appear. Visiting another planet never leaks the dog’s identity. */
export function availableCalls(sim: SimWorld): CallId[] {
  const b = sim.business, s = b.story;
  const at = (n: number) => b.stage >= n;
  const red = s.landed || sim.area === 'marte' || !!b.local.marte?.goal || !!b.local.marte?.infra || !!b.upgrades.marte;
  const unlocked: Record<CallId, boolean> = {
    home: true, first: b.totalWalks > 0, block: at(STAGE.cuadra), staff: at(STAGE.empleados),
    caballito: !!b.local.caballito?.cap, palermo: at(STAGE.palermo), agency: at(STAGE.agencia),
    towers: at(STAGE.nordelta), robots: at(STAGE.robots), air: at(STAGE.globos),
    drones: at(STAGE.drones), franchise: at(STAGE.franquicia), clones: at(STAGE.clones),
    lab: s.lab, space: at(STAGE.espacio), launch: b.upgrades.cohete > 0, moon: !!b.local.luna?.infra,
    red, domes: !!b.local.marte?.infra && s.read.includes('red'), colony: !!b.upgrades.marte && s.read.includes('red'),
    homecoming: s.walk === 'done' && s.read.includes('red'), again: b.legacy.retirements > 0,
  };
  return CALLS.filter(id => unlocked[id] || s.read.includes(id));
}

export function incoming(sim: SimWorld): CallId | undefined {
  const b = sim.business;
  const ids = availableCalls(sim);
  const pending = (id: CallId) => ids.includes(id) && !b.story.read.includes(id);
  if (pending('red')) return 'red';
  if (b.story.walk === 'walking') return undefined;
  if (pending('again') && b.stage === 0) return 'again';
  const latest = ids.filter(id => id !== 'again' && (id !== 'home' || !b.legacy.retirements)).at(-1);
  return latest && pending(latest) ? latest : undefined;
}
