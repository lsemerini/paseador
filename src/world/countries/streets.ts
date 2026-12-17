// Within each country, rows run west to east, then north to south.
// The last column gives street scenes their preferred section-local position.
// A repeated market cycles displays in order, preserving its original aisles.
import type { CityId } from '../../config/cities';
import { AREA_H, AREA_W, type GeneratedArea } from '../areaGen';
import type { PropDef } from '../types';

export type Paving = 'stone' | 'brick' | 'slab' | 'sand' | 'mosaic';
type Scene = [object: string, x: number, y: number];
interface Street {
  name: string;
  paving: Paving;
  trees: string[];
  curb: string[];
  scenes: Scene[];
  stalls: string[];
}

function street(name: string, paving: Paving, trees: string, curb: string, scenes: Scene[], stalls = ''): Street {
  return { name, paving, trees: trees.split(' '), curb: curb.split(' '), scenes, stalls: stalls ? stalls.split(' ') : [] };
}

export const STREETS: Record<CityId, Street[]> = {
  argentina: [
    street('Salta', 'stone', 'orange lapacho', 'box lantern agave seat', [['coffee', 29, 23], ['deck', 41, 24], ['cafe', 12, 18], ['pottery', 58, 26]]),
    street('Córdoba', 'brick', 'tipu jacaranda', 'box post bike seat', [['crafts', 10, 24], ['pottery', 15, 24], ['books', 31, 12], ['cafe', 52, 36]]),
    street('Mendoza', 'slab', 'tipu olive', 'rose bike post seat', [['deck', 12, 17], ['cafe', 37, 25], ['telescope', 24, 34]]),
    street('Rosario', 'brick', 'tipu jacaranda', 'modern bike bin reed', [['bikeRack', 32, 10], ['repair', 37, 11], ['buoy', 7, 10], ['cafe', 40, 24]]),
    street('Bariloche', 'stone', 'pine lenga', 'hydrangea seat post box', [['cacao', 17, 26], ['cafe', 58, 26], ['telescope', 40, 14], ['dock', 8, 13]]),
    street('Mar del Plata', 'sand', 'tipu pine', 'post reed seat bike', [['beach', 8, 35], ['beach', 12, 35], ['parasol', 20, 34], ['surf', 62, 33], ['ice', 42, 31], ['buoy', 25, 32]]),
    street('Ushuaia', 'stone', 'lenga pine', 'hydrangea stone post seat', [['crafts', 19, 32], ['basket', 24, 32], ['cafe', 46, 31], ['dock', 61, 33], ['buoy', 8, 33]]),
    street('Canal Beagle', 'slab', 'lenga pine', 'stone reed seat post', [['telescope', 33, 30], ['telescope', 58, 30], ['dock', 12, 30], ['buoy', 22, 30], ['flag', 46, 30]]),
  ],
  uruguay: [
    street('Colonia del Sacramento', 'stone', 'tipu jacaranda', 'lantern bougainvillea box seat', [['easel', 51, 12], ['coffee', 14, 24], ['dock', 40, 31]]),
    street('Montevideo', 'slab', 'tipu jacaranda', 'seat bike post box', [['books', 28, 17], ['cafe', 10, 30], ['bikeRack', 57, 30]], 'produce citrus books flowers basket herbs bread crafts'),
    street('Punta del Este', 'sand', 'coco pine', 'modern bike reed bin', [['fish', 57, 32], ['buoy', 62, 33], ['dock', 67, 33], ['surf', 12, 32]]),
  ],
  chile: [
    street('Viña del Mar', 'sand', 'fan tipu', 'hydrangea whitebench rose bike', [['crafts', 25, 33], ['shells', 30, 33], ['ice', 44, 33], ['bougainvillea', 11, 25]]),
    street('Valparaíso', 'stone', 'fan olive', 'lantern box bike bougainvillea', [['easel', 34, 12], ['easel', 57, 12], ['dock', 27, 36], ['buoy', 50, 36]], 'crafts books'),
    street('Santiago', 'slab', 'tipu jacaranda', 'bike modern post hedge', [['paper', 17, 31], ['books', 28, 31], ['coffee', 36, 31], ['bikeRack', 10, 40], ['cafe', 49, 17]]),
  ],
  paraguay: [
    street('Asunción · Palacio', 'slab', 'lapacho almond', 'modern bike post hibiscus', [['bikeRack', 37, 7], ['repair', 42, 7], ['herbs', 8, 24]], 'juice'),
    street('Asunción · Mercado 4', 'brick', 'lapacho almond', 'seat basket fern post', [['herbs', 49, 21], ['bike', 25, 8]], 'herbs basket produce pottery citrus produce herbs juice crafts'),
  ],
  bolivia: [
    street('La Paz', 'brick', 'olive cypress', 'agave bike post box', [['produce', 28, 38], ['juice', 43, 38], ['bread', 56, 37], ['paper', 34, 16]], 'citrus herbs produce'),
    street('Sucre', 'stone', 'jacaranda cypress', 'whitebench lantern box rose', [['coffee', 31, 22], ['deck', 41, 23], ['cacao', 17, 25], ['pottery', 53, 37]]),
    street('Santa Cruz', 'sand', 'flame almond', 'whitebench fern hibiscus bike', [['coffee', 29, 22], ['ice', 40, 18], ['books', 58, 23]], 'juice'),
  ],
  brasil: [
    street('Manaus', 'brick', 'acai almond', 'fern hibiscus post seat', [['basket', 19, 9], ['dock', 44, 9], ['buoy', 65, 9]], 'fish produce juice'),
    street('Brasília', 'slab', 'ipe tipu', 'modern hedge bike rose', [['bikeRack', 56, 32], ['cafe', 29, 36], ['flowers', 9, 31]], 'paper'),
    street('Recife', 'mosaic', 'coco almond', 'hibiscus modern bin bike', [['frevo', 26, 35], ['music', 42, 36], ['buoy', 55, 29], ['crafts', 19, 21]], 'frevo'),
    street('Curitiba', 'mosaic', 'tipu ipe', 'rose bike post modern', [['flowers', 27, 35], ['flowers', 42, 36], ['paper', 32, 23], ['bikeRack', 16, 25]], 'flowers books'),
    street('Belo Horizonte', 'slab', 'ipe tipu', 'seat bike bin fern', [['cheese', 18, 18], ['coffeeBeans', 28, 18], ['cafe', 38, 18], ['bikeRack', 54, 24]], 'produce'),
    street('Salvador', 'stone', 'almond coco', 'lantern bougainvillea fern seat', [['basket', 11, 37], ['pottery', 16, 37], ['music', 40, 12], ['easel', 57, 12], ['dock', 54, 33]], 'crafts'),
    street('Florianópolis', 'sand', 'fan almond', 'reed bike bin hibiscus', [['lace', 56, 23], ['crafts', 63, 23], ['surf', 12, 32], ['beach', 39, 35], ['parasol', 44, 35], ['buoy', 29, 35]]),
    street('São Paulo', 'mosaic', 'tipu ipe', 'bike post modern hedge', [['bikeRack', 19, 17], ['paper', 32, 17], ['repair', 9, 17], ['music', 35, 33], ['easel', 41, 34], ['books', 29, 34], ['flowers', 60, 17], ['cafe', 16, 38]], 'crafts'),
    street('Rio de Janeiro', 'mosaic', 'coco almond', 'bike modern bin hibiscus', [['bikeRack', 12, 34], ['surf', 43, 36], ['parasol', 58, 38], ['ice', 24, 35], ['buoy', 4, 36]]),
  ],
  peru: [
    street('Lima', 'slab', 'tipu fan', 'box modern bike post', [['adopt', 28, 19], ['cat', 31, 19], ['cat', 29, 23], ['flowers', 43, 18], ['telescope', 58, 30], ['ice', 14, 30]]),
    street('Cusco', 'stone', 'cypress olive', 'box lantern agave seat', [['juice', 13, 31], ['basket', 18, 31], ['produce', 9, 31], ['pottery', 61, 31]], 'crafts citrus'),
    street('Arequipa', 'stone', 'olive cypress', 'whitebench rose lantern agave', [['deck', 22, 31], ['coffee', 49, 31], ['flowers', 28, 26], ['easel', 40, 33]]),
  ],
  ecuador: [
    street('Guayaquil', 'mosaic', 'almond acai', 'fern hibiscus modern bin', [['telescope', 50, 37], ['juice', 23, 37], ['whitebench', 31, 28], ['flowers', 40, 31]]),
    street('Quito', 'stone', 'cypress jacaranda', 'lantern box seat agave', [['cacao', 17, 33], ['crafts', 10, 33], ['coffee', 44, 17]], 'ice pottery cacao crafts'),
    street('Cuenca', 'brick', 'tipu jacaranda', 'box lantern whitebench bike', [['hats', 33, 40], ['basket', 28, 40], ['deck', 11, 34], ['bikeRack', 60, 34]], 'flowers hats crafts bread'),
  ],
  colombia: [
    street('Cartagena', 'stone', 'almond flame', 'bougainvillea lantern box fern', [['easel', 38, 20], ['deck', 29, 19], ['bike', 51, 19], ['coffee', 11, 35]], 'crafts hats juice'),
    street('Barranquilla', 'slab', 'almond coco', 'modern bike bin hibiscus', [['bikeRack', 60, 14], ['repair', 60, 19], ['ice', 60, 30], ['telescope', 60, 9], ['music', 35, 40]], 'juice crafts'),
    street('Medellín', 'brick', 'tipu jacaranda', 'box bike seat fern', [['bread', 12, 40], ['coffee', 20, 40], ['deck', 26, 40], ['flowers', 44, 40], ['books', 57, 31], ['bikeRack', 10, 31]], 'cafe bread paper flowers'),
    street('Bogotá', 'brick', 'tipu cypress', 'bin modern bike box', [['repair', 29, 34], ['bikeRack', 34, 34], ['cafe', 12, 19], ['books', 58, 19], ['juice', 61, 34]]),
    street('Cali', 'mosaic', 'flame almond', 'fern bike modern hibiscus', [['cholado', 14, 21], ['music', 22, 38], ['coffee', 37, 26], ['bikeRack', 50, 21]], 'cholado'),
    street('Eje Cafetero', 'stone', 'tipu almond', 'box bougainvillea lantern seat', [['coffeeBeans', 29, 37], ['deck', 26, 34], ['crafts', 54, 38]], 'cafe'),
  ],
  venezuela: [
    street('Maracaibo', 'brick', 'flame almond', 'box lantern seat hibiscus', [['music', 35, 22], ['deck', 45, 24], ['fish', 13, 30], ['dock', 55, 30]], 'juice'),
    street('Caracas', 'slab', 'ipe almond', 'fern modern bike hibiscus', [['cafe', 27, 36], ['citrus', 59, 23], ['paper', 14, 23], ['flowers', 41, 38]]),
  ],
  guianas: [
    street('Georgetown', 'brick', 'almond acai', 'fern bike post seat', [['fish', 21, 41], ['dock', 56, 4], ['basket', 8, 32], ['buoy', 34, 4]], 'produce citrus'),
    street('Paramaribo', 'brick', 'acai almond', 'whitebench hibiscus bike box', [['deck', 19, 32], ['dock', 50, 33], ['coffee', 56, 23]], 'roti juice produce'),
    street('Cayenne', 'slab', 'almond coco', 'box modern bike hibiscus', [['juice', 37, 31], ['basket', 26, 31], ['fish', 48, 31], ['deck', 14, 30]], 'citrus produce'),
  ],
};


// Only mix ordinary car lanes. Preserve specialist fleets (bikes, TransMilenio,
// jeeps, horse carriages) and the service density of each section.
const LOCAL_FLEET: Record<string, string[]> = {
  'Montevideo': ['busUy'],
  'Punta del Este': ['pickup'],
  'Florianópolis': ['pickup'],
  'Mar del Plata': ['pickup'],
  'Santiago': ['redBus'],
  'La Paz': ['van', 'van'],
  'Rio de Janeiro': ['taxiRio', 'taxiRio', 'pickup'],
  'Lima': ['azul'],
  'Bogotá': ['taxiBog', 'taxiBog'],
  'Quito': ['taxiBog'],
  'Bariloche': ['truck'],
  'Ushuaia': ['truck'],
  'Canal Beagle': ['truck'],
  'Asunción · Palacio': ['electric'],
  'Asunción · Mercado 4': ['electric'],
};

function regionalTraffic(a: GeneratedArea, street: Street, left: number, top: number): void {
  const local = LOCAL_FLEET[street.name] ?? [];
  const bus = local.find(key => ['redBus', 'azul', 'electric', 'busUy'].includes(key));
  for (const lane of a.lanes) {
    const x = (lane.x0 + lane.x1) / 2;
    if (x < left || x >= left + AREA_W || lane.y < top || lane.y >= top + AREA_H) continue;
    if (!lane.vehicles?.some(key => key.startsWith('car-'))) continue;
    const fleet = lane.vehicles.map(key => bus && key.startsWith('colectivo-') ? 'street-' + bus : key);
    lane.vehicles = [...fleet, ...['city', 'auto', 'estate', 'mini', ...local].map(key => 'street-' + key)];
  }
  // The cycle track runs along Paulista's median, between the two traffic streams.
  if (street.name === 'São Paulo') {
    a.lanes.push({ x0: left, x1: left + AREA_W, y: top + 21.5, dir: 1, vehicles: ['bike-0', 'bike-1', 'bike-2'] });
  }
}

const surfaces = '.gkfws';
const road = '#-|zZ';
type Point = { x: number; y: number };

/** Decorate the original city grid without moving the original ground, doors or clients. */
export function dressStreets(id: CityId, a: GeneratedArea, columns: number): void {
  STREETS[id].forEach((street, index) => {
    const left = (index % columns) * AREA_W;
    const top = Math.floor(index / columns) * AREA_H;
    const inside = (p: Point) => p.x >= left && p.x < left + AREA_W && p.y >= top && p.y < top + AREA_H;
    regionalTraffic(a, street, left, top);
    const existing = a.props.filter(inside);
    const doors = a.blocks.filter(inside).flatMap(b => b.buildings.map(d => ({ x: d.x + d.door + 0.5, y: b.y + b.h })));
    let market = 0, tree = 0, palm = 0;
    const tropical = street.trees.includes('acai') || street.trees.includes('coco') || street.trees.includes('flame');
    for (const prop of existing) {
      if (prop.kind === 'tree') prop.detail = street.trees[tree++ % street.trees.length];
      if (prop.kind === 'palm' && ++palm % 3 !== 0) {
        prop.detail = !tropical || palm % 2 === 0 ? 'fan' : street.trees.includes('acai') ? 'acai' : 'coco';
      }
      if (prop.kind === 'stall' && street.stalls.length) prop.detail = street.stalls[market++ % street.stalls.length];
    }

    // Keep crossing approaches, cable platforms, the Panecillo steps and the airport clear.
    const occupied: Point[] = [...existing, a.spawn, a.stop, { x: a.stop.x + 4.4, y: a.stop.y }];
    const sites: (Point & { curb: boolean })[] = [];
    for (let y = top + 1; y < top + AREA_H; y++) {
      for (let x = left + 1; x < left + AREA_W - 1; x++) {
        const tile = a.ground[y]![x]!;
        if (!surfaces.includes(tile)) continue;
        const adj = [a.ground[y]![x-1]!, a.ground[y]![x+1]!, a.ground[y-1]![x]!, a.ground[y+1]?.[x] ?? ' '];
        if (adj.some(c => c === 'z' || c === 'Z')) continue;
        if (id === 'bolivia' && ((y === 15 && x >= 49 && x <= 56) || (y === 35 && x >= 30 && x <= 37))) continue;
        if (id === 'ecuador' && index === 1 && x-left >= 32 && x-left < 41 && y < 22) continue;
        if (doors.some(d => Math.abs(x + 0.5 - d.x) < 1.1 && y >= d.y && y < d.y + 3)) continue;
        if (occupied.some(p => Math.abs(x + 0.5 - p.x) < 1.85 && Math.abs(y + 0.7 - p.y) < 1.65)) continue;
        const curb = tile !== 's' && adj.some(c => road.includes(c)) && !adj.includes('B');
        sites.push({ x: x + 0.5, y: y + 0.7, curb });
      }
    }

    const additions: PropDef[] = [];
    function add(key: string, p: Point): void {
      const kind = key === 'cat' ? 'cat' : street.trees.includes(key) ? 'tree' : 'street';
      additions.push({ kind, x: p.x, y: p.y, detail: kind === 'cat' ? undefined : key });
    }
    for (const [key, x, y] of street.scenes) {
      let best = 81;
      let spot: Point | undefined;
      for (const p of sites) {
        const distance = (p.x-left-x) ** 2 + (p.y-top-y) ** 2;
        if (distance >= best || additions.some(q => Math.abs(p.x-q.x) < 2.3 && Math.abs(p.y-q.y) < 2)) continue;
        best = distance;
        spot = p;
      }
      if (spot) add(key, spot);
    }

    // Spread small items down quiet blocks first. Open plaza centres and beaches
    // only get explicitly authored scenes, never the automatic curb treatment.
    const neighbors = existing.filter(p => !p.landmark || p.kind === 'upright').concat(additions);
    const distanceTo = (p: Point, q: Point) => (p.x-q.x) ** 2 + (p.y-q.y) ** 2;
    const curbs = sites.filter(p => p.curb).map(p => {
      let score = 80;
      for (const q of neighbors) score = Math.min(score, distanceTo(p, q));
      return { ...p, score };
    });
    const limit = Math.max(4, Math.min(32, 58 - neighbors.length));
    for (let i = 0; i < limit && curbs.length; i++) {
      let best = curbs[0]!;
      for (const p of curbs) if (p.score > best.score) best = p;
      if (best.score < 10) break;
      const cycle = i + index;
      add(cycle % 3 === 0 ? street.trees[tree++ % street.trees.length]! : street.curb[cycle % street.curb.length]!, best);
      for (const p of curbs) p.score = Math.min(p.score, distanceTo(p, best));
    }
    a.props.push(...additions);
  });
}
