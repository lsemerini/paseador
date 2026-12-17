import type { AreaGenerator } from '../areaGen';
import { spaceBase } from './luna';

/**
 * Mars: the same kind of base as the Moon, bigger craters. Its regolith is the
 * same 'x' char; the baker tells it apart by position (world/layout.ts areaOfTile).
 */
export const generate: AreaGenerator = (seed) => spaceBase(seed, { style: 'domo-marte', craters: 45, maxRadius: 4 });
