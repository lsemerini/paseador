import type { Paving } from '../world/countries/streets';

const tones: Record<Paving, string[]> = {
  brick: ['#ac8574','#d8a584','#d29a80','#c59880','#efbe99'],
  slab: ['#989396','#c9c3bc','#c4beba','#cdc7bc','#e3dbcc'],
  stone: ['#958782','#baafa0','#c0b4a3','#b3a497','#d7c9b6'],
  sand: ['#b3977f','#e2c39a','#ddb990','#e7c498','#f1dab0'],
  mosaic: ['#a79b90','#d9cdb3','#cec5b4','#e3d4bb','#ecdfc8'],
};

const tiles = new Map<string, HTMLCanvasElement>();
export function pavingTile(kind: Paving, variant: number): HTMLCanvasElement {
  const key = kind + variant;
  const found = tiles.get(key);
  if (found) return found;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 32;
  const ctx = tile.getContext('2d')!;
  const pal = tones[kind];
  ctx.fillStyle = pal[0]!;
  ctx.fillRect(0,0,32,32);
  const h = kind === 'slab' ? 16 : kind === 'mosaic' ? 4 : 8;
  const w = kind === 'brick' ? 16 : h;
  for (let y = 0; y < 32; y += h) {
    const shift = (kind === 'brick' || kind === 'stone') && (y/h)%2 ? -w/2 : 0;
    for (let x = shift; x < 32; x += w) {
      const tone = (x*7 + y*11 + variant*5 + 64) % 3;
      const band = kind === 'mosaic' && Math.abs(x-14) + Math.abs(y-14) === 16;
      ctx.fillStyle = band ? '#817e7b' : pal[1+tone]!;
      ctx.fillRect(x,y,w-1,h-1);
      if (!band && h > 4) {
        ctx.fillStyle = pal[4]!;
        ctx.fillRect(x,y,w-2,1);
        ctx.fillRect(x,y+1,1,h-3);
        ctx.fillStyle = pal[0]!;
        ctx.fillRect(x+2+tone,y+3+tone,1,1);
      }
    }
  }
  tiles.set(key,tile);
  return tile;
}
