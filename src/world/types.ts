import type { AreaId, DistrictId } from '../config/stages';
import type { FlagId } from '../art/sprites/flags';

/** Data shapes for the map: handcrafted blocks plus generated ones. */

export const TILE = 16;

export type BuildingKind =
  | 'casa'
  | 'ph'
  | 'edificio'
  | 'kiosco'
  | 'panaderia'
  | 'carniceria'
  | 'verduleria'
  | 'cafe'
  | 'veterinaria';

/** Buildings with a client behind the door (the rest are shops). */
export const RESIDENTIAL: readonly BuildingKind[] = ['casa', 'ph', 'edificio'];

export interface BuildingDef {
  /** Left tile column (absolute). */
  x: number;
  /** Width in tiles. */
  w: number;
  kind: BuildingKind;
  /** Key of WALL_SCHEMES. */
  wall: string;
  /** Facade height in tiles (storeys). */
  floors: number;
  /** Door column offset inside the building. */
  door: number;
  roof: 'clay' | 'gray';
  /**
   * Visual style for buildings outside Buenos Aires ('colonial', 'ladrillo',
   * 'rascacielos'...): render/cityBaker.ts draws them. Absent: the porteño look.
   */
  style?: string;
  tank?: boolean;
  laundry?: boolean;
  /** Rooftop parrilla (every self-respecting azotea has one). */
  grill?: boolean;
  plants?: boolean;
}

export interface BlockDef {
  /** Tile rect of the block (solid). Facades sit on the bottom row. */
  x: number;
  y: number;
  w: number;
  h: number;
  buildings: BuildingDef[];
}

export type PropKind =
  | 'street'
  | 'overlook'
  | 'tree'
  | 'jacaranda'
  | 'lamp'
  | 'bench'
  | 'flagpole'
  | 'goal'
  | 'ball'
  | 'crates'
  | 'planter'
  | 'container'
  | 'neighborMate'
  | 'pigeons'
  | 'busStop'
  /** Cities abroad. */
  | 'palm'
  | 'stall'
  | 'coco'
  | 'quiltro'
  | 'paraglider'
  /** A city's big recognisable thing (Palacio Salvo, MASP...), baked into the map by render/cityBaker.ts. */
  | 'landmark'
  /** Buenos Aires life around its landmarks (world/baLandmarks.ts, places/nordelta.ts). */
  | 'cow'
  | 'swan'
  | 'choripan'
  | 'packWalker'
  | 'sailboat'
  | 'kayak'
  | 'lancha'
  /**
   * Barrio life (render/barrioProps.ts says how each one looks and moves):
   * Caballito's plátanos, book stalls, tram stops and calesita; Recoleta's
   * gomero, café tables and cemetery cats; Belgrano's lanterns, milonga
   * dancers and dragon dance.
   */
  | 'platano'
  | 'bookStall'
  | 'tramStop'
  | 'calesita'
  | 'gomero'
  | 'cafeTable'
  | 'cat'
  | 'lanterns'
  | 'milonga'
  | 'dragon'
  /** A registered landmark drawn as a y-sorted sprite instead of baked into the ground (a gate you walk under). */
  | 'upright'
  /** Animated life abroad (boats, cable cars, iguanas, macaws...): `critter` names it (art/critters.ts). */
  | 'critter'
  /**
   * The porteño places drawn by hand (Microcentro, La Boca, Puerto Madero,
   * Tigre, Nordelta): semáforos of the 9 de Julio and carpinchos run in
   * render/PortenoLife.ts; the rest are ambient (render/landmarks/<place>.ts).
   */
  | 'semaforo'
  | 'carpincho'
  | 'neon'
  | 'tango'
  | 'pintor'
  | 'barco'
  | 'sauce'
  | 'cortadera'
  | 'mimbre';

export interface PropDef {
  kind: PropKind;
  /** World position in tiles (fractional allowed) of the prop's feet. */
  x: number;
  y: number;
  poster?: boolean;
  /** Regional street sprite or illustrated overlook. */
  detail?: string;
  /** kind 'landmark': which one (cityBaker draws it). */
  landmark?: string;
  /** kind 'critter': which one (art/critters.ts registry). */
  critter?: string;
  /**
   * kind 'upright': rows of its footprint, for y-sorting (you pass in front of
   * it below that line, behind it above). Default: the art's height.
   */
  base?: number;
  /**
   * kind 'landmark': split its art at this many rows below its top edge. What
   * is painted above the line rises: a y-sorted sprite (render/Props.ts) that
   * sorts at `base` rows (default: the split line); the rest is baked into the
   * ground. A gate's arch, a stadium's stands: you walk behind them, not on them.
   */
  split?: number;
  /**
   * kind 'upright': only this band of rows of the art [from, to) (rows from
   * its top edge), for a landmark baked whole or split that has a second tall
   * part further down (a gate's arch in front of its building).
   */
  band?: [number, number];
  /** kind 'flagpole': which flag (default: the country it stands in, render/flags.ts). */
  flag?: FlagId;
}

export interface TrafficLane {
  /** World y (in tiles) of the lane centre. */
  y: number;
  dir: 1 | -1;
  /** Horizontal extent in tiles (vehicles appear and vanish at the ends). */
  x0: number;
  x1: number;
  /** Texture keys of the vehicles on this lane (default: taxis and colectivos). Wide ones (> 34 px) count as buses. */
  vehicles?: string[];
  /** Bumper to bumper: frequent, slow vehicles (São Paulo). */
  jam?: boolean;
}

/** A tile rectangle. */
export interface TileRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * What a body of water is, for its colour (render/cityBaker.ts): the blue
 * sea, a blue lake with grassy banks, a tan canalised river (the Mapocho), a
 * brown muddy one (the Guianas' coast, the Magdalena), the Río de la Plata's
 * brown, the deep navy Pacific.
 */
export type WaterKind = 'sea' | 'lake' | 'river' | 'muddy' | 'plata' | 'pacific';

/** A generator saying what the 'W' tiles inside `rect` are (the first rect containing a tile wins). */
export interface WaterDef extends TileRect {
  kind: WaterKind;
}

/**
 * A place: a barrio, Tigre, Nordelta, a country, the Moon, Mars. The CABA
 * barrios touch (you walk across); the camera stays inside the area's zone
 * (world/atlas.ts, world/layout.ts).
 */
export interface AreaDef {
  id: AreaId;
  rect: TileRect;
  /** Where you (and new employees) appear, in tiles. */
  spawn: { x: number; y: number };
  /** The colectivo stop, in tiles. */
  stop: { x: number; y: number };
}

export interface DistrictDef {
  id: DistrictId;
  rects: TileRect[];
  /** Clients are numbered outward from here, in tiles (default: its area's spawn). */
  origin?: { x: number; y: number };
  /** Top-left of the part its local rule measures from, in tiles (default: the first rect's corner). */
  anchor?: { x: number; y: number };
}

export interface LocationDef {
  id: string;
  /** Ground grid. See the key in world/map.ts. */
  ground: readonly string[];
  blocks: BlockDef[];
  props: PropDef[];
  lanes: TrafficLane[];
  /** Where a new game starts, in tiles. */
  spawn: { x: number; y: number };
  /** Plazas and parks: walking there counts extra. */
  plazas: TileRect[];
  areas: AreaDef[];
  districts: DistrictDef[];
  /** Declared water kinds (default: cityBaker guesses from the shore). */
  waters?: WaterDef[];
}
