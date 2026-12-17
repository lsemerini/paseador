import { STREETS } from './streets';
import { AREA_H, AREA_W } from '../areaGen';
import { AREA_ORIGIN, AREA_SIZE } from '../layout';
import type { AreaId } from '../../config/stages';

/** Absolute tile coordinates shared by the street sign and pavement. */
export function sectionAt(area: AreaId, x: number, y: number) {
  if (!(area in STREETS)) return;
  const origin = AREA_ORIGIN[area];
  const col = Math.floor((x - origin.x) / AREA_W);
  const cols = Math.floor(AREA_SIZE[area].w / AREA_W);
  if (col < 0 || col >= cols) return; // The eastern promenade is a partial column.
  return STREETS[area as keyof typeof STREETS][col + cols * Math.floor((y-origin.y)/AREA_H)];
}
