import { describe, expect, it } from 'vitest';
import { STAGE } from '../src/config/stages';
import { blockGrows, blockKeyOf, grownBlock, grownBuilding, TORRE } from '../src/world/eras';
import { WORLD } from '../src/world/map';
import { buildClients, growthMul } from '../src/sim/clients';
import { RESIDENTIAL, type BuildingDef } from '../src/world/types';

const TIER: Record<string, number> = { casa: 0, ph: 1, edificio: 2 };
const tier = (b: BuildingDef) => (TIER[b.kind] ?? -1) + (b.style === TORRE ? 1 : 0);

describe('the city grows with the business', () => {
  it('leaves everything alone before franquicia', () => {
    for (const block of WORLD.blocks) expect(grownBlock(block, STAGE.drones)).toBe(block);
  });

  it('never moves a door, never turns shops into homes, and only grows', () => {
    for (const block of WORLD.blocks) {
      const key = blockKeyOf(block);
      for (const b of block.buildings) {
        let prev = b;
        for (let s = 0; s <= STAGE.espacio; s++) {
          const g = grownBuilding(b, key, s, block.h - 1);
          expect([g.x, g.w, g.door]).toEqual([b.x, b.w, b.door]);
          expect(RESIDENTIAL.includes(g.kind)).toBe(RESIDENTIAL.includes(b.kind));
          if (!RESIDENTIAL.includes(b.kind)) expect(g).toBe(b);
          expect(tier(g)).toBeGreaterThanOrEqual(tier(prev));
          expect(g.floors).toBeLessThanOrEqual(Math.max(b.floors, block.h - 1));
          prev = g;
        }
      }
    }
  });

  it('grows more of the barrio each era', () => {
    // Buenos Aires only (map row 0): the other places (world/layout.ts) are generated on their own.
    const homes = WORLD.blocks.filter((bl) => bl.y < 42 && bl.x < 149).flatMap((bl) => bl.buildings.map((b) => ({ b, key: blockKeyOf(bl) }))).filter(({ b }) => RESIDENTIAL.includes(b.kind) && !b.style);
    const share = (s: number) => homes.filter(({ b, key }) => grownBuilding(b, key, s) !== b).length / homes.length;
    expect(share(STAGE.franquicia)).toBeGreaterThan(0.15);
    expect(share(STAGE.espacio)).toBeGreaterThan(0.75);
    expect(share(STAGE.clones)).toBeGreaterThan(share(STAGE.franquicia));
    expect(share(STAGE.espacio)).toBeGreaterThan(share(STAGE.clones));
  });

  it('keeps styled buildings of other cities as they are', () => {
    const b: BuildingDef = { x: 0, w: 3, kind: 'casa', wall: 'cream', floors: 2, door: 1, roof: 'clay', style: 'colonial' };
    expect(grownBuilding(b, '0,0', STAGE.espacio)).toBe(b);
  });

  it('never grows a block outside Buenos Aires or with any styled building', () => {
    for (const block of WORLD.blocks) {
      if (blockGrows(block)) continue;
      expect(grownBlock(block, STAGE.espacio)).toBe(block);
    }
    // Every block of the other worlds (countries, the Moon, Mars) is styled.
    const abroad = WORLD.blocks.filter((bl) => !WORLD.areas.some((a) => ['villa', 'palermo', 'caballito', 'belgrano', 'microcentro', 'tigre'].includes(a.id) && bl.x >= a.rect.x && bl.x < a.rect.x + a.rect.w && bl.y >= a.rect.y && bl.y < a.rect.y + a.rect.h));
    for (const block of abroad) expect(blockGrows(block)).toBe(false);
  });

  it('pays the growth bonus only where the city is drawn growing', () => {
    const clients = buildClients(WORLD);
    const fixed = clients.filter((c) => c.home && !c.home.grows);
    expect(fixed.length).toBeGreaterThan(0);
    for (const c of fixed) expect(growthMul(c, STAGE.espacio)).toBe(1);
    expect(clients.some((c) => c.home?.grows && growthMul(c, STAGE.espacio) > 1)).toBe(true);
  });
});
