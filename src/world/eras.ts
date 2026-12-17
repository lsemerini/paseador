import { STAGE } from '../config/stages';
import { RESIDENTIAL, type BlockDef, type BuildingDef, type BuildingKind } from './types';

/**
 * The city evolves with the business. Up to "agencia" it is the porteño
 * barrio as it always was; from Nordelta on money (and then robots, balloons,
 * drones, the franchise, clones and rockets) shows up on rooftops and facades.
 *
 * From "franquicia" on the neighbourhood also GROWS: casas turn into PHs,
 * PHs into edificios, edificios into glass towers. Growth is deterministic
 * per building (seeded by its block and column), monotonic in the stage, and
 * never moves a door: x, w and door stay put, shops stay shops and buildings
 * with a `style` (other cities) are left alone.
 *
 * Pure module: the sim uses it for client tiers, render/worldBaker.ts to draw.
 */

/** Visual style of a grown glass tower. Still `kind: 'edificio'` (tier 2). */
export const TORRE = 'torre';

/** Stable key of a block (its top-left tile). */
export function blockKeyOf(block: Pick<BlockDef, 'x' | 'y'>): string {
  return `${block.x},${block.y}`;
}

/** Deterministic 0..1 roll per (block, column, salt): the same every run. */
export function eraRoll(blockKey: string, x: number, salt: number): number {
  let h = 2166136261 ^ Math.imul(salt + 1, 0x9e3779b1);
  for (let i = 0; i < blockKey.length; i++) h = Math.imul(h ^ blockKey.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (x + 0x51ed27), 16777619);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/**
 * Share of residential buildings that have grown at least one step, at least
 * two steps... per stage. Index = steps - 1.
 */
const GROWTH_STEPS: Partial<Record<number, readonly number[]>> = {
  [STAGE.franquicia]: [0.3],
  [STAGE.clones]: [0.6, 0.3],
  [STAGE.espacio]: [0.9, 0.6, 0.3],
};

/** How many steps building (blockKey, x) has grown by `stage` (0..3). */
export function growthSteps(blockKey: string, x: number, stage: number): number {
  const table = GROWTH_STEPS[Math.min(stage, STAGE.espacio)];
  if (!table) return 0;
  const r = eraRoll(blockKey, x, 7);
  return table.filter((p) => r < p).length;
}

const LADDER: readonly BuildingKind[] = ['casa', 'ph', 'edificio'];

/**
 * The building as it stands at `stage`. Same x, w and door; new kind, floors,
 * roof bits and possibly `style: 'torre'` (a glass tower, still an edificio).
 * Returns `b` itself when nothing changes (shops, styled buildings, early
 * stages, buildings that have not grown yet).
 * `maxFloors`: tallest facade the block allows (block.h - 1 keeps a roof row).
 */
export function grownBuilding(b: BuildingDef, blockKey: string, stage: number, maxFloors = 5): BuildingDef {
  if (b.style || !RESIDENTIAL.includes(b.kind)) return b;
  const steps = growthSteps(blockKey, b.x, stage);
  if (steps === 0) return b;
  // A one-tile sliver can become an edificio but never a tower.
  const rung = LADDER.indexOf(b.kind) + steps;
  const top = b.w >= 2 ? 3 : 2;
  const level = Math.min(rung, top);
  if (level === LADDER.indexOf(b.kind)) return b;
  const cap = Math.max(b.floors, maxFloors);
  if (level === 3) {
    return { x: b.x, w: b.w, door: b.door, kind: 'edificio', wall: b.wall, floors: cap, roof: 'gray', style: TORRE };
  }
  const kind = LADDER[level]!;
  if (kind === 'ph') {
    return { ...b, kind, floors: Math.min(cap, Math.max(b.floors, 3)), roof: 'gray', laundry: true, tank: b.tank };
  }
  return {
    x: b.x, w: b.w, door: b.door, kind, wall: b.wall,
    floors: Math.min(cap, Math.max(b.floors + 1, 4)),
    roof: 'gray', tank: true, plants: b.plants,
  };
}

/**
 * Only plain porteño blocks grow: a block with any styled building (another
 * city, a country, a barrio look such as Recoleta's or Mar del Plata's
 * chalets) keeps every building as drawn, even its unstyled ones. The sim
 * (sim/clients.ts growthMul) asks the same question, so pay follows the art.
 */
export function blockGrows(block: Pick<BlockDef, 'buildings'>): boolean {
  return !block.buildings.some((b) => b.style);
}

/** A block with every building grown to `stage` (same object when nothing changed). */
export function grownBlock(block: BlockDef, stage: number): BlockDef {
  if (!blockGrows(block)) return block;
  const key = blockKeyOf(block);
  const buildings = block.buildings.map((b) => grownBuilding(b, key, stage, block.h - 1));
  return buildings.every((b, i) => b === block.buildings[i]) ? block : { ...block, buildings };
}
