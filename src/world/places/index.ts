import type { AreaId } from '../../config/stages';
import { AREA_H, AREA_W, type AreaGenerator, type AreaSize } from '../areaGen';
import * as belgrano from '../barrios/belgrano';
import * as caballito from '../barrios/caballito';
import * as laboca from '../barrios/laboca';
import * as microcentro from '../barrios/microcentro';
import * as puertomadero from '../barrios/puertomadero';
import * as recoleta from '../barrios/recoleta';
import * as tigre from '../barrios/tigre';
import { country } from '../countries/country';
import * as argentina from '../countries/argentina';
import * as bolivia from '../countries/bolivia';
import * as brasil from '../countries/brasil';
import * as chile from '../countries/chile';
import * as colombia from '../countries/colombia';
import * as ecuador from '../countries/ecuador';
import * as guianas from '../countries/guianas';
import * as paraguay from '../countries/paraguay';
import * as peru from '../countries/peru';
import * as uruguay from '../countries/uruguay';
import * as venezuela from '../countries/venezuela';
import { generate as luna } from './luna';
import { generate as marte } from './marte';
import { generate as nordelta } from './nordelta';

/** A generated place: its size and its generator (one file each). */
export interface Place {
  size: AreaSize;
  generate: AreaGenerator;
}

const SECTION: AreaSize = { w: AREA_W, h: AREA_H };

/** Every generated place (Villa del Parque and Palermo are built by world/map.ts itself). */
export const PLACES: Record<Exclude<AreaId, 'villa' | 'palermo'>, Place> = {
  caballito,
  recoleta,
  belgrano,
  microcentro,
  laboca,
  puertomadero,
  tigre,
  nordelta: { size: SECTION, generate: nordelta },
  argentina: country('argentina', argentina),
  uruguay: country('uruguay', uruguay),
  brasil: country('brasil', brasil),
  chile: country('chile', chile),
  paraguay: country('paraguay', paraguay),
  bolivia: country('bolivia', bolivia),
  peru: country('peru', peru),
  ecuador: country('ecuador', ecuador),
  colombia: country('colombia', colombia),
  venezuela: country('venezuela', venezuela),
  guianas: country('guianas', guianas),
  luna: { size: SECTION, generate: luna },
  marte: { size: SECTION, generate: marte },
};

/** Generators only (old name). */
export const GENERATORS = Object.fromEntries(Object.entries(PLACES).map(([k, p]) => [k, p.generate])) as Record<keyof typeof PLACES, AreaGenerator>;

/**
 * Fixed seeds: the same place every time. The old ones keep theirs (their
 * doors, so their clients, must not move); the old city maps keep theirs
 * inside their country (world/countries/*.ts).
 */
export const SEEDS: Record<keyof typeof PLACES, number> = {
  nordelta: 9100,
  luna: 9800,
  marte: 9900,
  caballito: 10100,
  recoleta: 10200,
  belgrano: 10300,
  microcentro: 10400,
  laboca: 10500,
  puertomadero: 10600,
  tigre: 10700,
  argentina: 11100,
  uruguay: 11200,
  brasil: 11300,
  chile: 11400,
  paraguay: 11500,
  bolivia: 11600,
  peru: 11700,
  ecuador: 11800,
  colombia: 11900,
  venezuela: 12000,
  guianas: 12100,
};
