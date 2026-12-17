import { describe, expect, it } from 'vitest';
import type { AreaId } from '../src/config/stages';
import { waterKind } from '../src/render/cityBaker';
import { WORLD } from '../src/world/map';

const at = (x: number, y: number) => WORLD.ground[y]?.[x] ?? '#';

/** Kinds of every water tile in an area's tile rect (area-local coords). */
function kinds(area: AreaId, x: number, y: number, w: number, h: number): Set<string> {
  const r = WORLD.areas.find((a) => a.id === area)!.rect;
  const out = new Set<string>();
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (at(r.x + i, r.y + j) === 'W') out.add(waterKind(r.x + i, r.y + j, at, WORLD.waters).kind);
  return out;
}

describe('water colours', () => {
  it('keeps the old cities as they were', () => {
    expect(kinds('uruguay', 72, 34, 72, 8)).toEqual(new Set(['plata'])); // Montevideo
    expect(kinds('brasil', 144, 123, 72, 3)).toEqual(new Set(['sea'])); // Rio
    expect(kinds('peru', 0, 39, 72, 3)).toEqual(new Set(['pacific'])); // Lima
    expect(kinds('nordelta', 20, 18, 37, 12)).toEqual(new Set(['lake']));
    expect(kinds('laboca', 3, 31, 66, 7)).toEqual(new Set(['river'])); // the Riachuelo
  });

  it('uses what the places declare', () => {
    expect(kinds('colombia', 0, 0, 72, 3)).toEqual(new Set(['sea'])); // Cartagena's Caribbean
    expect(kinds('guianas', 0, 0, 216, 42)).toEqual(new Set(['muddy']));
    expect(kinds('venezuela', 0, 31, 72, 11)).toEqual(new Set(['lake'])); // Lake Maracaibo
    expect(kinds('brasil', 102, 67, 37, 11)).toEqual(new Set(['lake'])); // Pampulha
  });

  it('declares only water kinds that exist', () => {
    for (const r of WORLD.waters ?? []) expect(['sea', 'lake', 'river', 'muddy', 'plata', 'pacific']).toContain(r.kind);
  });
});
