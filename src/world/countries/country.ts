import type { CityId } from '../../config/cities';
import { AREA_H, AREA_W, type GeneratedArea } from '../areaGen';
import type { Place } from '../places';
import { dressStreets, STREETS } from './streets';

export const VIEWS: Partial<Record<CityId, string[]>> = {
  chile: ['atacama', 'torres'],
  paraguay: ['encarnacion', 'itaipu'],
  bolivia: ['uyuni', 'titicaca', 'potosi'],
  brasil: ['iguacu'],
  peru: ['machu', 'titicaca'],
  ecuador: ['mitad', 'galapagos'],
  venezuela: ['angel', 'roques', 'merida'],
};

export const VIEW_NAMES: Record<string, string> = {
  atacama: 'Atacama', torres: 'Torres del Paine', encarnacion: 'Encarnación', itaipu: 'Itaipú',
  uyuni: 'Salar de Uyuni', titicaca: 'Lago Titicaca', potosi: 'Potosí', iguacu: 'Iguaçu',
  machu: 'Machu Picchu', mitad: 'Mitad del Mundo', galapagos: 'Galápagos',
  angel: 'Salto Ángel', roques: 'Los Roques', merida: 'Mérida',
};

// An eastern promenade of illustrated viewpoints. Each 14-row bay has its own
// path to the main north-south walk. No original tile, door or district moves.
const WIDTH = 18;
function promenade(a: GeneratedArea, x: number, views: string[]): void {
  // Rio's eastern edge opens onto the beach. Keep the remaining ocean open.
  const y = views[0] === 'iguacu' ? 104 : Math.floor((a.ground.length - views.length * 14) / 2);
  const wall = '..gMMMMMMMMMMMMggg';
  const patio = '..pkkkkkkkkkkkkppp';
  const border = '..pgggfggggfgggpgg';
  a.ground = a.ground.map((row, i) => {
    const dy = i - y;
    if (dy < 0 || dy >= views.length * 14) return row + 'W'.repeat(WIDTH);
    const line = dy % 14;
    return row + (line === 0 || line >= 12 ? border : line < 7 ? wall : patio);
  });
  views.forEach((detail, i) => {
    const top = y + 14 * i;
    a.props.push({ kind: 'overlook', detail, x: x + 9, y: top + 7 });
    a.plazas.push({ x: x + 2, y: top + 7, w: 16, h: 5 });
    const plant = VIEW_PLANTS[detail]!;
    for (const side of [0, 1]) {
      const col = x + (side ? 16.5 : 2.5);
      a.props.push({ kind: ['agave', 'stone', 'reed'].includes(plant) ? 'street' : 'tree', detail: plant, x: col, y: top + 8 });
      a.props.push({ kind: 'street', detail: 'seat', x: x + (side ? 13 : 6), y: top + 11.5 });
      a.props.push({ kind: 'street', detail: 'lantern', x: x + (side ? 16.5 : 3.5), y: top + 11.5 });
    }
    a.props.push({ kind: 'street', detail: 'telescope', x: x + 11, y: top + 8.5 });
  });
}

const VIEW_PLANTS: Record<string, string> = {
  atacama: 'agave', torres: 'lenga', encarnacion: 'lapacho', itaipu: 'almond',
  uyuni: 'stone', titicaca: 'reed', potosi: 'cypress', iguacu: 'acai',
  machu: 'agave', mitad: 'olive', galapagos: 'stone', angel: 'almond', roques: 'coco', merida: 'pine',
};

export function country(id: CityId, base: Place): Place {
  const views = VIEWS[id];
  const columns = base.size.w / AREA_W;
  if (STREETS[id].length !== columns * (base.size.h / AREA_H)) throw new Error('Missing street plan for ' + id);
  return {
    size: { w: base.size.w + (views ? WIDTH : 0), h: base.size.h },
    generate(seed) {
      const a = base.generate(seed, base.size);
      dressStreets(id, a, columns);
      if (views) promenade(a, base.size.w, views);
      return a;
    },
  };
}
