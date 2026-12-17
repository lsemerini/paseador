import { describe, expect, it } from 'vitest';
import { BREED_IDS, DOG_ART, DOG_FRAMES, dogFrames } from '../src/art/sprites/dogs';
import { BREEDS, OLD_BREED_IDS } from '../src/config/breeds';
import { CITIES } from '../src/config/cities';
import { ECONOMY } from '../src/config/economy';
import { BREED_STRINGS } from '../src/i18n/breedStrings';
import { migrateBreeds, parseSave, restore, serialize, SAVE_VERSION } from '../src/sim/save';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';

describe('breed roster', () => {
  it('every breed has stats, names, a short blurb and a pickup line in both languages', () => {
    expect(BREED_IDS.length).toBe(31);
    for (const b of BREED_IDS) {
      expect(BREEDS[b], b).toBeDefined();
      for (const lang of ['es', 'en'] as const) {
        const s = BREED_STRINGS[lang] as Record<string, string>;
        expect(s[`breed.${b}`], `${lang} breed.${b}`).toBeTruthy();
        expect(s[`say.pickup.${b}`], `${lang} say.pickup.${b}`).toBeTruthy();
        expect(s[`col.${b}`]!.length, `${lang} col.${b}`).toBeLessThanOrEqual(38);
      }
    }
  });

  it('every sprite has all frames, same width rows, a collar and a head inside the frame', () => {
    for (const b of BREED_IDS) {
      const art = DOG_ART[b];
      const frames = dogFrames(art);
      expect(frames).toHaveLength(DOG_FRAMES.length);
      const w = art.base[0]!.length;
      for (const f of frames) {
        expect(f).toHaveLength(art.base.length);
        for (const row of f) expect(row.length, b).toBe(w);
      }
      expect(art.base[art.collar.y]![art.collar.x], `${b} collar`).toBe('c');
      expect(art.sniff.x1, b).toBeLessThan(w);
      // Every face has an eye, except the Bobtail's (hidden under its fringe).
      if (b !== 'bobtail') expect(art.base.some((r) => r.includes('e')), `${b} eye`).toBe(true);
    }
  });

  it('every district list and city uses real breeds; each country has its own, and some Mestizo', () => {
    const lists = [ECONOMY.villaBreeds, ECONOMY.palermoBreeds, ...Object.values(ECONOMY.cityBreeds)];
    for (const l of lists) for (const b of l) expect(BREED_IDS).toContain(b);
    // The cuadra reads the villa list with a stride of 4: an odd length reaches every breed.
    expect(ECONOMY.villaBreeds.length % 2).toBe(1);
    for (const c of CITIES) {
      expect(BREED_IDS).toContain(c.breed);
      expect(ECONOMY.cityBreeds[c.id]).toContain(c.breed);
      expect(ECONOMY.cityBreeds[c.id]).toContain('mestizo');
    }
    // The opening stays gentle: the first villa dogs are everyday breeds.
    expect(ECONOMY.villaBreeds.slice(0, 3)).toEqual(['mestizo', 'salchicha', 'mestizo']);
  });

  it('clients have no personal names, keep their ids, and every breed can be met somewhere', () => {
    const sim = new SimWorld(WORLD, 1);
    sim.clients.forEach((c, i) => {
      expect(c.id).toBe(i + 1);
      expect('dogName' in c).toBe(false);
    });
    const met = new Set(sim.clients.map((c) => c.breed));
    for (const b of BREED_IDS) expect(met.has(b), b).toBe(true);
  });
});

describe('breed id migration', () => {
  it('maps old ids to the new roster, drops the carpincho and repeats', () => {
    expect(migrateBreeds(['firulais', 'pancho', 'quiltro', 'caramelo', 'carpincho', 'cimarron', 'mora', 'golden', 'toString', 7])).toEqual([
      'mestizo', 'salchicha', 'cimarron', 'golden',
    ]);
    for (const [, now] of Object.entries(OLD_BREED_IDS)) if (now) expect(BREED_IDS).toContain(now);
  });

  it('loads a v4 save with old breed ids', () => {
    const sim = new SimWorld(WORLD, 2);
    const v4 = { ...serialize(sim), version: 4, discovered: ['firulais', 'rocco', 'messi', 'fila', 'sinpelo'] } as Record<string, unknown>;
    const data = parseSave(v4)!;
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.discovered).toEqual(['mestizo', 'bulldog', 'border', 'brasileno', 'sinpelo']);
    const fresh = new SimWorld(WORLD, 3);
    restore(fresh, data);
    expect(fresh.business.discovered).toEqual(['mestizo', 'bulldog', 'border', 'brasileno', 'sinpelo']);
  });
});
