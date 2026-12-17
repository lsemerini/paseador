/**
 * Sudamérica, one place per COUNTRY. From the Robots stage the world map
 * opens: each country is bought once (its franchise), reached by plane, and
 * has its own walkable map that mixes the landmarks of the whole country (so
 * everyone finds theirs), with things you only see there and a local breed.
 *
 * The six city maps from before (Montevideo, Santiago, São Paulo, Río, Lima,
 * Bogotá) are now parts of their country: districts of the country's area
 * (config/stages.ts DISTRICTS, world/countries/*.ts).
 *
 * Each country has a local rule (config/local.ts, sim/local.ts): robots barely
 * work there until you buy its infrastructure with what you earn walking by
 * hand. Its pioneer goal earns its capability, which lifts the whole company
 * (config/capabilities.ts), and its infrastructure "inaugurates" the
 * franchise. Each new country pays more than the last (`payMul`).
 *
 * Names keep the old ones for compatibility (CityId, CITIES, cityDef, buyCity,
 * business.cities): a "city" here is a country franchise.
 */
import type { BreedId } from '../art/sprites/dogs';
import { STAGE } from './stages';
import { price } from './progression';

export type CityId =
  | 'argentina' | 'uruguay' | 'brasil' | 'chile' | 'paraguay' | 'bolivia'
  | 'peru' | 'ecuador' | 'colombia' | 'venezuela' | 'guianas';
/** Same thing, by its real name. */
export type CountryId = CityId;

export interface CityDef {
  id: CityId;
  /** Shown on the world map and signs. */
  name: string;
  /** Sub-line on the world map: the places it mixes. */
  country: string;
  /** Stage from which it can be bought on the world map via config/network.ts. */
  stage: number;
  /** Franchise price (from the progression tree, config/progression.ts; see cityPrice). */
  cost: number;
  /** Map walks there pay this much more than Palermo's base (its own district). */
  payMul: number;
  /** Position of its pin on the world map, 0..1 of the map art (x right, y down). */
  pin: { x: number; y: number };
  /**
   * Seeds of its region on the world map, as [longitude, latitude] (ui/WorldMap.ts
   * colours each land pixel by its nearest seed).
   */
  region: readonly (readonly [number, number])[];
  /** The things that make it recognisable at a glance (for art and generation). */
  look: string[];
  /** The country's breed for the collection (countries with none of their own: Mestizo). */
  breed: BreedId;
}

/** Longitude/latitude to the world map's pin space (same projection as `pin`). */
export const lonLatToPin = (lon: number, lat: number) => ({ x: 1.129 + 0.00947 * lon, y: 0.4795 - 0.0084 * lat });

/**
 * Price to open a place (a country's franchise, a barrio's first local): its
 * `city:<id>` node in config/progression.ts.
 */
export function cityPrice(id: string): number {
  return price(`city:${id}`);
}

type Raw = Omit<CityDef, 'cost' | 'pin'> & { pin?: { x: number; y: number } };

const RAW: readonly Raw[] = [
  {
    id: 'argentina', name: 'Argentina', country: 'Córdoba · Rosario · Mendoza · Mar del Plata · Bariloche · Salta · Ushuaia',
    stage: STAGE.robots, payMul: 52.6,
    region: [[-65, -26], [-63.5, -31.5], [-61, -36], [-67, -38.5], [-68.5, -45], [-69.5, -50], [-68, -54]],
    look: ['Cerro de los Siete Colores and the Tren a las Nubes (Salta, Jujuy)', 'Monumento a la Bandera on the Paraná (Rosario)', 'vineyards and the Aconcagua (Mendoza)', 'Bariloche: Centro Cívico, lake Nahuel Huapi, chocolate shops', 'Mar del Plata: the Rambla, the lobos marinos, Torreón del Monje', 'Ushuaia: the end-of-the-world lighthouse and the train', 'Córdoba: the Cañada, the Jesuit block, sierras'],
    breed: 'dogo',
  },
  {
    id: 'uruguay', name: 'Uruguay', country: 'Montevideo · Punta del Este · Colonia',
    stage: STAGE.robots, payMul: 93.4,
    pin: { x: 0.62, y: 0.78 }, region: [[-56, -32.8]],
    look: ['La Rambla: wide promenade along a brown river (solid water band along one edge)', 'Palacio Salvo tower as a landmark', 'thermos and mate on benches', 'Punta del Este: La Mano on the beach', 'Colonia del Sacramento: cobbled streets, the lighthouse'],
    breed: 'cimarron',
  },
  {
    id: 'chile', name: 'Chile', country: 'Santiago · Valparaíso · Viña del Mar',
    stage: STAGE.robots, payMul: 249,
    pin: { x: 0.47, y: 0.76 }, region: [[-70.2, -20], [-70.6, -27], [-71.2, -33], [-72.6, -39], [-73.5, -45], [-73, -51]],
    look: ['the snowy Andes as a backdrop along the top edge', 'Gran Torre Costanera glass skyscraper landmark', 'quiltros (street dogs) napping on sidewalks', 'Valparaíso: colourful houses up the hills, ascensores', 'Atacama desert and the Mano del Desierto', 'Torres del Paine granite towers'],
    breed: 'chileno',
  },
  {
    id: 'paraguay', name: 'Paraguay', country: 'Asunción · Costanera · Mercado 4',
    stage: STAGE.globos, payMul: 1393,
    region: [[-57.5, -24.5], [-60, -21.5]],
    look: ['Palacio de los López in Asunción', 'tereré with yuyos in a guampa', 'Itaipú dam', 'Encarnación costanera and Jesuit ruins of Trinidad', 'red earth and lapacho trees in bloom'],
    breed: 'mestizo',
  },
  {
    id: 'bolivia', name: 'Bolivia', country: 'La Paz · Sucre · Santa Cruz',
    stage: STAGE.globos, payMul: 1960,
    region: [[-66, -16.5], [-64, -19.5], [-63.5, -14]],
    look: ['Salar de Uyuni: white salt flat that mirrors the sky', 'La Paz cable cars (Mi Teleférico) over the city, Illimani backdrop', 'Lake Titicaca with totora reed boats', 'Potosí: Cerro Rico and colonial mint', 'cholitas with bowler hats'],
    breed: 'mestizo',
  },
  {
    id: 'brasil', name: 'Brasil', country: 'Rio · São Paulo · Salvador · Brasília · Manaus · Recife · Curitiba · Belo Horizonte · Florianópolis',
    stage: STAGE.drones, payMul: 6552,
    pin: { x: 0.69, y: 0.62 }, region: [[-47, -15], [-55, -10], [-62, -6], [-41, -8], [-51, -26], [-45, -20], [-52, -2], [-67, -4]],
    look: ['Copacabana beach, calçadão, Sugarloaf (Río)', 'Avenida Paulista, MASP, traffic jam (San Pablo)', 'Pelourinho colourful colonial houses (Salvador)', 'Iguazú falls (shared with Argentina)', 'Brasilia: Niemeyer cathedral and congress', 'Amazon river, stilt houses'],
    breed: 'brasileno',
  },
  {
    id: 'peru', name: 'Perú', country: 'Lima · Cusco · Arequipa',
    stage: STAGE.franquicia, payMul: 22695,
    pin: { x: 0.4, y: 0.56 }, region: [[-76.5, -9.5], [-74, -5.5], [-71.5, -14], [-75, -12.5]],
    look: ['the Malecón on top of brown cliffs over the Pacific, paragliders (Lima)', 'colonial wooden balconies on yellow facades', 'Machu Picchu terraces and Huayna Picchu', 'Cusco: Plaza de Armas, Inca stone walls', 'llamas and alpacas', 'Nazca lines'],
    breed: 'sinpelo',
  },
  {
    id: 'ecuador', name: 'Ecuador', country: 'Quito · Guayaquil · Cuenca',
    stage: STAGE.franquicia, payMul: 33065,
    region: [[-78.5, -1.5]],
    look: ['Mitad del Mundo monument with the equator line', 'Quito: colonial old town, the Virgen del Panecillo', 'Guayaquil: Malecón 2000 by the river', 'Galápagos: giant tortoises, iguanas', 'Cotopaxi volcano backdrop'],
    breed: 'mestizo',
  },
  {
    id: 'colombia', name: 'Colombia', country: 'Bogotá · Cartagena · Medellín · Barranquilla · Cali · Eje Cafetero',
    stage: STAGE.franquicia, payMul: 56610,
    pin: { x: 0.43, y: 0.44 }, region: [[-74, 4.5], [-73, 0.5], [-75, 8.5], [-70, 3]],
    look: ['Monserrate with the white church, red brick, TransMilenio, ciclovía (Bogotá)', 'Cartagena walled city: colourful balconies, the Caribbean', 'Medellín: Metrocable over the comunas', 'Eje Cafetero: wax palms (Valle de Cocora), coffee'],
    breed: 'mestizo',
  },
  {
    id: 'venezuela', name: 'Venezuela', country: 'Caracas · Maracaibo',
    stage: STAGE.clones, payMul: 90950,
    region: [[-66.5, 7.5], [-63, 8], [-70, 9]],
    look: ['Salto Ángel: the highest waterfall, tepuis', 'Caracas under the Ávila mountain, the teleférico', 'Los Roques: white sand, turquoise sea', 'Mérida: the longest cable car into the Andes', 'arepas stalls'],
    breed: 'mestizo',
  },
  {
    // One place for the three Guianas: three small countries that are easier to tell
    // apart side by side (three sections of one map) than as three thin franchises.
    id: 'guianas', name: 'Las Guayanas', country: 'Georgetown · Paramaribo · Cayenne',
    stage: STAGE.clones, payMul: 144500,
    region: [[-58.8, 5.5], [-55.8, 4], [-53, 4]],
    look: ['Guyana: Kaieteur falls, the wooden St. George\'s cathedral in Georgetown', 'Surinam: white wooden colonial houses of Paramaribo', 'Guayana Francesa: the Kourou spaceport (rockets!), Îles du Salut', 'rainforest everywhere, Atlantic coast'],
    breed: 'mestizo',
  },
];

/** The country franchises, in world-map order. */
export const CITIES: readonly CityDef[] = RAW.map((r) => {
  const [lon, lat] = r.region[0]!;
  return { ...r, pin: r.pin ?? lonLatToPin(lon, lat), cost: cityPrice(r.id) };
});
export const COUNTRIES = CITIES;

export function cityDef(id: CityId): CityDef {
  return CITIES.find((c) => c.id === id)!;
}

export const isCity = (a: string): a is CityId => CITIES.some((c) => c.id === a);
