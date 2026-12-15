/** Data shapes for a handcrafted location. New neighbourhoods are new data files. */

export const TILE = 16;

export type BuildingKind = 'casa' | 'ph' | 'edificio' | 'kiosco' | 'panaderia' | 'carniceria' | 'verduleria';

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
  | 'tree'
  | 'jacaranda'
  | 'lamp'
  | 'bench'
  | 'flagpole'
  | 'goal'
  | 'ball'
  | 'crates'
  | 'neighborMate'
  | 'pigeons';

export interface PropDef {
  kind: PropKind;
  /** World position in tiles (fractional allowed) of the prop's feet. */
  x: number;
  y: number;
  poster?: boolean;
}

export interface TrafficLane {
  /** World y (in tiles) of the lane centre. */
  y: number;
  dir: 1 | -1;
}

export interface LocationDef {
  id: string;
  /** Ground grid. See GROUND_KEY in grid.ts. */
  ground: readonly string[];
  blocks: BlockDef[];
  props: PropDef[];
  lanes: TrafficLane[];
  spawn: { x: number; y: number };
  /** Tile rect of the plaza (walking bonus area later). */
  plaza: { x: number; y: number; w: number; h: number };
}
