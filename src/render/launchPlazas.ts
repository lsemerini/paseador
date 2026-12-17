import type { LocationDef, TileRect } from '../world/types';

// The baked pad and the flying rocket must agree. Keep the plaza's walk bonus
// even when its centre is already occupied by a market or an illustrated stop.
const sites = new WeakMap<LocationDef, TileRect[]>();

export function launchPlazas(loc: LocationDef): TileRect[] {
  const cached = sites.get(loc);
  if (cached) return cached;
  const obstacles = loc.props.filter(p => p.detail || p.kind === 'upright' || p.kind === 'stall' || p.landmark === 'mosaico' || p.landmark === 'saltaPlaza');
  const clear = loc.plazas.filter(r => {
    const x = r.x + r.w / 2, y = r.y + r.h / 2;
    if (!'gfpk'.includes(loc.ground[Math.floor(y)]?.[Math.floor(x)] ?? ' ')) return false;
    return !obstacles.some(p => {
      if (p.kind === 'upright' && p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) return true;
      if (p.landmark === 'saltaPlaza') return r.x === p.x && r.y === p.y;
      if (p.landmark === 'mosaico') return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
      return Math.abs(p.x - x) < 3.5 && Math.abs(p.y - y) <= 2.75;
    });
  });
  sites.set(loc, clear);
  return clear;
}
