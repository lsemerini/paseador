import { TILE, type BuildingDef } from '../world/types';
import { hdPool } from './hdFacades';
import { roofTile } from './wangGround';

/**
 * HD roofs for styled buildings (the style painters paint the whole building at 16px; with an HD front the roof
 * above it was the last old part). Materials: art/hd/hdroof-<fam>-<n>.png, 32px tiles painted by
 * tools/pixellab/roof_hd.py (corrugated chapa, Recoleta slate, dock zinc); flat azoteas use the porteño roof tiles
 * (wangv-roof-mem/cem, render/wangGround.ts). The old painted roof stays under it (and alone with ?nohd).
 */
interface RoofSpec {
  /** Tile family (hdroof-<fam>-n), or 'flat' for the azotea tiles. */
  fam: string;
  /** Eaves past the walls (world px, each side) and the gap above the roof (palafitos stand on grass). */
  eave?: number;
  gap?: number;
  /** No rooftop props (pitched tile roofs: no AC units or skylights on colonial tejas). */
  bare?: boolean;
}

const CHAPA_BOCA = (r: number): RoofSpec => ({ fam: r < 0.42 ? 'chapaoxido' : r < 0.58 ? 'chapaverde' : 'chapagris' });
const STYLES: Record<string, (b: BuildingDef, r: number) => RoofSpec> = {
  'lb-conventillo': (_b, r) => CHAPA_BOCA(r),
  'lb-bodegon': (_b, r) => CHAPA_BOCA(r),
  'tg-palafito': (b) => ({ fam: b.roof === 'clay' ? 'chaparoja' : 'chapagris', eave: 2, gap: 2 }),
  'tg-puesto': () => ({ fam: 'chapagris' }),
  frances: () => ({ fam: 'pizarra' }),
  'pm-dock': () => ({ fam: 'zinc' }),
  'pm-torre': () => ({ fam: 'flat' }),
  nordelta: () => ({ fam: 'flat' }),
  chino: () => ({ fam: 'flat' }),
  // The Barrio Chino temple: a pagoda gateway set in a porteño building (its HD front), an azotea above.
  chinoTemplo: () => ({ fam: 'flat' }),
  garita: () => ({ fam: 'flat' }),
  'mc-teatro': () => ({ fam: 'flat' }),
  'mc-pizzeria': () => ({ fam: 'flat' }),
  // Andes and the south (tools/pixellab/roof_andes.py: tejas, tejasdk, chapaazul).
  colonial: () => ({ fam: 'clay' }),
  salteno: (_b, r) => ({ fam: r < 0.25 ? 'tejasdk' : 'tejas', bare: true }),
  'ecuador-colonial': (_b, r) => ({ fam: r < 0.5 ? 'tejasdk' : 'tejas', bare: true }),
  cusco: (_b, r) => ({ fam: r < 0.6 ? 'tejasdk' : 'tejas', bare: true }),
  marplatense: () => ({ fam: 'tejas', bare: true }),
  chalet: (_b, r) => ({ fam: r < 0.6 ? 'pizarra' : 'chapaverde', bare: true }),
  fueguina: (_b, r) => ({ fam: r < 0.3 ? 'chaparoja' : r < 0.55 ? 'chapaazul' : r < 0.75 ? 'chapaverde' : 'chapagris' }),
  chapa: (_b, r) => ({ fam: r < 0.4 ? 'chapagris' : r < 0.6 ? 'chapaoxido' : r < 0.75 ? 'chaparoja' : r < 0.88 ? 'chapaazul' : 'chapaverde' }),
  'guayaquil-penas': (_b, r) => ({ fam: r < 0.35 ? 'chapagris' : r < 0.5 ? 'chapaoxido' : 'tejas', bare: r >= 0.5 }),
  galeria: () => ({ fam: 'flat' }),
  rambla: () => ({ fam: 'flat' }),
  praia: () => ({ fam: 'flat' }),
  sillar: () => ({ fam: 'flat' }),
  'sillar-portal': () => ({ fam: 'flat' }),
  balcon: () => ({ fam: 'flat' }),
  ladrillo: () => ({ fam: 'flat' }),
  // The tropics (Brazil, Colombia, Venezuela, the Guianas).
  'cartagena-balcon': (_b, r) => ({ fam: r < 0.3 ? 'tejasdk' : 'tejas' }),
  'manaus-casario': (_b, r) => ({ fam: r < 0.4 ? 'tejasdk' : 'tejas' }),
  'salvador-casario': (_b, r) => ({ fam: r < 0.35 ? 'tejasdk' : 'tejas' }),
  'recife-sobrado': (_b, r) => ({ fam: r < 0.35 ? 'tejasdk' : 'tejas' }),
  'maracaibo-carabobo': (_b, r) => ({ fam: r < 0.5 ? 'tejasdk' : 'tejas' }),
  'barranquilla-caribe': (_b, r) => ({ fam: r < 0.5 ? 'tejas' : r < 0.75 ? 'chapagris' : 'flat' }),
  'cafetero-bahareque': (_b, r) => ({ fam: r < 0.3 ? 'tejasdk' : 'tejas' }),
  'floripa-acoriana': (_b, r) => ({ fam: r < 0.3 ? 'tejasdk' : 'tejas' }),
  'curitiba-madeira': (_b, r) => ({ fam: r < 0.5 ? 'tejas' : r < 0.75 ? 'chapagris' : 'chaparoja' }),
  'guianas-creole': (_b, r) => ({ fam: r < 0.45 ? 'chapagris' : r < 0.75 ? 'chaparoja' : 'chapaoxido' }),
  'guianas-houten': (_b, r) => ({ fam: r < 0.6 ? 'chapagris' : 'pizarra' }),
  'guianas-stilt': (_b, r) => ({ fam: r < 0.4 ? 'chapagris' : r < 0.65 ? 'chaparoja' : r < 0.85 ? 'chapaoxido' : 'chapaverde' }),
  'medellin-comuna': (_b, r) => ({ fam: r < 0.6 ? 'flat' : 'chapaoxido' }),
  favela: (_b, r) => ({ fam: r < 0.65 ? 'flat' : 'chapaoxido' }),
  'bh-predio': () => ({ fam: 'flat' }),
  // Towers (São Paulo, Caracas, Santiago, Brasília): flat azoteas.
  rascacielos: () => ({ fam: 'flat' }),
  moderno: () => ({ fam: 'flat' }),
  'brasilia-superquadra': () => ({ fam: 'flat' }),
};

const mix = (x: number, y: number): number => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Paint the HD roof of a styled building over its painted one, rows roofY..top-1. Returns the roof's rectangle
 * (world px) for the rooftop props, or null when the style has no HD roof (or its tiles are not loaded).
 * `r` in [0,1) picks the material where the style has several.
 */
export function hdStyledRoof(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  roofY: number,
  top: number,
  r: number,
): { x: number; y: number; w: number; h: number; flat: boolean; bare?: boolean } | null {
  const spec = b.style ? STYLES[b.style]?.(b, r) : undefined;
  if (!spec || top <= roofY) return null;
  const eave = spec.eave ?? 0;
  const x = b.x * TILE - eave;
  const y = roofY * TILE + (spec.gap ?? 0);
  const w = b.w * TILE + 2 * eave;
  const h = top * TILE - y;
  if (h <= 2) return null;
  // 'clay': the porteño azotea's terracotta baldosas (flat too).
  const flat = spec.fam === 'flat' || spec.fam === 'clay';
  const tile = (cx: number, cy: number): CanvasImageSource | undefined => {
    if (flat) return roofTile(spec.fam === 'clay', b.x, roofY, cx, cy);
    const t = mix(cx * 31 + 7, cy * 17 + 3);
    // Mostly the plain sheet, now and then a weathered or patched one.
    return hdPool(spec.fam, t < 0.45 ? 0 : t);
  };
  if (!tile(b.x, roofY)) return null;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let cy = Math.floor(y / TILE); cy * TILE < y + h; cy++)
    for (let cx = Math.floor(x / TILE); cx * TILE < x + w; cx++) {
      const im = tile(cx, cy);
      if (im) ctx.drawImage(im, cx * TILE, cy * TILE, TILE, TILE);
    }
  ctx.restore();
  // Edges at HD resolution (half a world px): a lit ridge / parapet line on top, the walls' sides, the eave's shadow.
  ctx.fillStyle = flat ? 'rgba(226, 219, 208, 0.85)' : 'rgba(255, 250, 240, 0.28)';
  ctx.fillRect(x, y, w, flat ? 1.5 : 1);
  if (flat) {
    ctx.fillRect(x, y, 1.5, h);
    ctx.fillStyle = 'rgba(60, 56, 62, 0.55)';
    ctx.fillRect(x + w - 1.5, y, 1.5, h);
    ctx.fillRect(x, y + 1.5, w, 0.5);
  } else {
    ctx.fillStyle = 'rgba(30, 26, 34, 0.35)';
    ctx.fillRect(x, y, 0.5, h);
    ctx.fillRect(x + w - 0.5, y, 0.5, h);
  }
  ctx.fillStyle = 'rgba(30, 26, 34, 0.55)';
  ctx.fillRect(x, y + h - 1, w, 1);
  // Pitched tile and slate roofs never carry AC units, tanks or skylights (verifier: they floated on colonial tejas).
  const bare = spec.bare ?? (spec.fam.startsWith('tejas') || spec.fam === 'pizarra');
  return { x, y, w, h, flat, bare };
}
