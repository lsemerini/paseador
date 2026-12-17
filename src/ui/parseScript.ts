import { CALLS, type CallId } from '../sim/story';

export type Voice = 'mum' | 'dad' | 'me' | 'beto' | 'miga' | 'line';
type Line = { voice: Voice; text: string; relay: boolean };
type Scene = { title: string; lines: Line[]; signAfter?: number; work?: Line[]; personal?: Line[] };

/** Each reply starts with the player's button label, followed by its own dialogue. */
export function parseScript(source: string): Record<CallId, Scene> {
  const result: Partial<Record<CallId, Scene>> = {};
  let id: CallId | undefined;
  let branch: 'work' | 'personal' | undefined;
  let row = 0;
  function fail(reason: string): never {
    throw new Error('Line ' + row + (id ? ' [' + id + ']' : '') + ' — ' + reason);
  }
  for (const raw of source.split(/\r?\n/)) {
    row++;
    const value = raw.trim();
    if (!value || value.startsWith('#')) continue;
    const heading = /^\[(\w+)\]\s+(.+)$/.exec(value);
    if (heading) {
      id = heading[1] as CallId;
      if (!CALLS.includes(id)) fail('Unknown call ID.');
      if (result[id]) fail('Duplicate call.');
      result[id] = { title: heading[2]!, lines: [] };
      branch = undefined;
      continue;
    }
    if (!id) fail('Start with [home] and a title.');
    const scene = result[id]!;
    if (value === '@sign') {
      if (id !== 'home' || branch || scene.signAfter !== undefined) fail('Use @sign once in the opening.');
      scene.signAfter = scene.lines.length - 1;
      continue;
    }
    const line = /^(!?)(mum|dad|me|beto|miga|line|work|personal)>\s*(.+)$/.exec(value);
    if (!line || !line[3]!.trim()) fail('Expected a speaker and a line, e.g. beto> Hola.');
    const [, cue, speaker, text] = line;
    if (/[{}]/.test(text!.replaceAll('{sign}', ''))) fail('The supported substitution is {sign}.');
    if (speaker === 'work' || speaker === 'personal') {
      if (cue || scene[speaker]) fail('Write each choice label once, without !.');
      branch = speaker;
      scene[branch] = [{ voice: 'me', text: text!, relay: false }];
    } else {
      if (speaker === 'miga' && !['red', 'domes', 'colony', 'homecoming'].includes(id))
        fail('Keep Miga off the line before the Mars reveal.');
      (branch ? scene[branch]! : scene.lines).push({ voice: speaker as Voice, text: text!, relay: !!cue });
    }
  }
  for (const key of CALLS) {
    const scene = result[key];
    if (!scene?.lines.length) throw new Error('[' + key + '] needs a title and at least one spoken line.');
    if (key === 'home' && (scene.signAfter === undefined || scene.signAfter < 0 || scene.signAfter >= scene.lines.length - 1))
      throw new Error('[home] needs @sign between two spoken lines.');
    if ((scene.work || scene.personal) && (!(scene.work && scene.personal) || scene.work.length < 2 || scene.personal.length < 2))
      throw new Error('[' + key + '] needs work> and personal> with at least one answer each.');
  }
  return result as Record<CallId, Scene>;
}
