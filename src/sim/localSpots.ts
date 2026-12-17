/**
 * Where the new places' local rules happen, in world px (sim/local.ts reads
 * these). Each map generator exports its rule hooks in its own area tile
 * coords; this turns them into world px once, from the area's origin.
 */
import type { AreaId } from '../config/stages';
import { BELGRANO_RULE } from '../world/barrios/belgrano';
import { CABALLITO_RULE } from '../world/barrios/caballito';
import { CAMINITO, TANGO_SPOTS } from '../world/barrios/laboca';
import { NUEVE_DE_JULIO } from '../world/barrios/microcentro';
import { PUENTE_MUJER, PUENTE_PIVOT } from '../world/barrios/puertomadero';
import { RECOLETA_RULE } from '../world/barrios/recoleta';
import { MUELLES, RIO, ARROYO } from '../world/barrios/tigre';
import { ARGENTINA_CITIES } from '../world/countries/argentina';
import { TELEFERICO, ZIGZAG } from '../world/countries/bolivia';
import { RULE_SPOTS as BRASIL_SPOTS } from '../world/countries/brasil';
import { RECIFE } from '../world/countries/brasil/recife';
import { SALVADOR } from '../world/countries/brasil/salvador';
import { RULE_SPOTS as COLOMBIA_SPOTS } from '../world/countries/colombia';
import { RULE_SPOTS as ECUADOR_SPOTS } from '../world/countries/ecuador';
import { RULE_SPOTS as GUIANAS_SPOTS } from '../world/countries/guianas';
import { TERERE_SPOTS } from '../world/countries/paraguay';
import { RULE_SPOTS as PERU_SPOTS } from '../world/countries/peru';
import { RULE_SPOTS as VENEZUELA_SPOTS } from '../world/countries/venezuela';
import { AREA_H, AREA_W } from '../world/areaGen';
import { TILE, type LocationDef, type TileRect } from '../world/types';
import type { Vec } from './vec';

export interface Spots {
  caballito: { stops: TileRect[]; lineY: number; x0: number; x1: number };
  recoleta: { portico: TileRect; evita: TileRect; cats: Vec[]; biela: TileRect };
  belgrano: { arco: TileRect; dragon: { x: number; y0: number; y1: number } };
  /** Rows (px) of the whole avenue, its north and south carriageways (where the light rules), and x span. */
  microcentro: { band: [number, number]; north: [number, number]; south: [number, number]; x0: number; x1: number };
  laboca: { caminito: TileRect; tango: Vec[] };
  /** The deck in px and in tiles (the grid closes it while the bridge is open). */
  puertomadero: { deck: TileRect; deckTiles: TileRect; pivot: Vec };
  tigre: { island: TileRect; piers: [TileRect, TileRect][] };
  nordelta: { carpinchos: Vec[] };
  argentina: { cities: { name: string; rect: TileRect }[] };
  paraguay: { terere: Vec[] };
  bolivia: { stations: [TileRect, TileRect]; zigzag: TileRect[] };
  ecuador: { stairs: TileRect; mirador: TileRect };
  venezuela: { cotaMil: TileRect; station: Vec };
  guianas: { ferries: TileRect[] };
  peru: { plazas: TileRect[] };
  brasil: { sand: TileRect[]; elevator: [Vec, Vec] };
  colombia: { ciclovias: TileRect[]; comuna: TileRect };
}

export const rectPx = (r: TileRect): TileRect => ({ x: r.x * TILE, y: r.y * TILE, w: r.w * TILE, h: r.h * TILE });
export const inRectPx = (r: TileRect, p: Vec, pad = 0): boolean =>
  p.x >= r.x - pad && p.x < r.x + r.w + pad && p.y >= r.y - pad && p.y < r.y + r.h + pad;
export const centre = (r: TileRect): Vec => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export function buildSpots(loc: LocationDef): Spots {
  const origin = (a: AreaId) => {
    const r = loc.areas.find((x) => x.id === a)?.rect;
    return { x: r?.x ?? 0, y: r?.y ?? 0 };
  };
  /** Area tiles to world px. */
  const R = (a: AreaId, r: TileRect): TileRect => {
    const o = origin(a);
    return rectPx({ x: o.x + r.x, y: o.y + r.y, w: r.w, h: r.h });
  };
  const P = (a: AreaId, x: number, y: number): Vec => {
    const o = origin(a);
    return { x: (o.x + x) * TILE, y: (o.y + y) * TILE };
  };

  const cab = CABALLITO_RULE;
  const nj = NUEVE_DE_JULIO;
  const mc = (y: number) => P('microcentro', 0, y).y;
  const dp = BELGRANO_RULE.dragonPath;
  const bel = P('belgrano', dp.x, dp.y0);
  const nordelta = loc.areas.find((a) => a.id === 'nordelta')?.rect;
  const inArea = (r: TileRect | undefined, x: number, y: number) => !!r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  const pmo = origin('puertomadero');
  const salvador = { x: 2 * AREA_W, y: AREA_H };

  return {
    caballito: {
      // The paradas, then the depot door: the last stop.
      stops: [...cab.paradas, cab.cochera].map((r) => R('caballito', r)),
      lineY: P('caballito', 0, cab.line.y + 0.6).y,
      x0: P('caballito', cab.line.x0 - 4, 0).x,
      x1: P('caballito', cab.line.x1 + 4, 0).x,
    },
    recoleta: {
      portico: R('recoleta', RECOLETA_RULE.portico),
      evita: R('recoleta', RECOLETA_RULE.evita),
      cats: RECOLETA_RULE.cats.map((c) => P('recoleta', c.x, c.y)),
      biela: R('recoleta', RECOLETA_RULE.biela),
    },
    belgrano: {
      arco: R('belgrano', BELGRANO_RULE.arco),
      dragon: { x: bel.x, y0: bel.y, y1: P('belgrano', dp.x, dp.y1).y },
    },
    microcentro: {
      band: [mc(nj.y0), mc(nj.y1 + 1)],
      north: [mc(nj.y0 + 4), mc(nj.refuge.y0)],
      south: [mc(nj.refuge.y1 + 1), mc(nj.y1 - 3)],
      x0: P('microcentro', 0, 0).x,
      x1: P('microcentro', 72, 0).x,
    },
    laboca: { caminito: R('laboca', CAMINITO), tango: TANGO_SPOTS.map((s) => P('laboca', s.x, s.y)) },
    puertomadero: {
      deck: R('puertomadero', PUENTE_MUJER),
      deckTiles: { x: pmo.x + PUENTE_MUJER.x, y: pmo.y + PUENTE_MUJER.y, w: PUENTE_MUJER.w, h: PUENTE_MUJER.h },
      pivot: P('puertomadero', PUENTE_PIVOT.x, PUENTE_PIVOT.y),
    },
    tigre: {
      island: R('tigre', { x: 0, y: RIO.y1 + 1, w: 84, h: ARROYO.y0 - RIO.y1 - 1 }),
      piers: MUELLES.map((m) => [R('tigre', m.a), R('tigre', m.b)] as [TileRect, TileRect]),
    },
    nordelta: {
      carpinchos: loc.props
        .filter((p) => p.kind === 'carpincho' && inArea(nordelta, Math.floor(p.x), Math.floor(p.y)))
        .map((p) => ({ x: Math.round(p.x * TILE), y: Math.round(p.y * TILE) })),
    },
    argentina: { cities: ARGENTINA_CITIES.map((c) => ({ name: c.name, rect: R('argentina', c.rect) })) },
    paraguay: { terere: TERERE_SPOTS.map((s) => P('paraguay', s.x, s.y)) },
    bolivia: {
      stations: [R('bolivia', TELEFERICO.top), R('bolivia', TELEFERICO.bottom)],
      zigzag: ZIGZAG.map((r) => R('bolivia', r)),
    },
    ecuador: { stairs: R('ecuador', ECUADOR_SPOTS.panecilloStairs), mirador: R('ecuador', ECUADOR_SPOTS.panecilloMirador) },
    venezuela: { cotaMil: R('venezuela', VENEZUELA_SPOTS.cotaMil), station: P('venezuela', VENEZUELA_SPOTS.teleferico.x, VENEZUELA_SPOTS.teleferico.y) },
    guianas: { ferries: [GUIANAS_SPOTS.ferries.corentyne, GUIANAS_SPOTS.ferries.marowijne].map((r) => R('guianas', r)) },
    peru: { plazas: [PERU_SPOTS.cuscoPlaza, PERU_SPOTS.arequipaPlaza].map((r) => R('peru', r)) },
    brasil: {
      sand: [
        R('brasil', BRASIL_SPOTS.floripaSand),
        R('brasil', { ...RECIFE.beach[0]!, x: 2 * AREA_W + RECIFE.beach[0]!.x }),
        R('brasil', { ...SALVADOR.beach, x: salvador.x + SALVADOR.beach.x, y: salvador.y + SALVADOR.beach.y }),
      ],
      elevator: [
        P('brasil', salvador.x + SALVADOR.elevadorTop.x, salvador.y + SALVADOR.elevadorTop.y),
        P('brasil', salvador.x + SALVADOR.elevadorBottom.x, salvador.y + SALVADOR.elevadorBottom.y),
      ],
    },
    colombia: {
      ciclovias: [COLOMBIA_SPOTS.cicloviaBogota!, COLOMBIA_SPOTS.cicloviaMedellin!].map((r) => R('colombia', r)),
      comuna: R('colombia', COLOMBIA_SPOTS.mirador!),
    },
  };
}
