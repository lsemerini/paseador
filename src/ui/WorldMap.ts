import type Phaser from 'phaser';
import { viewSize } from '../view';
import { hexToRgb, PALETTE, type PaletteName } from '../art/palette';
import { sfx } from '../audio/sfx';
import { VIEWS, VIEW_NAMES } from '../world/countries/country';
import { CITIES, cityDef, isCity, lonLatToPin, type CityId } from '../config/cities';
import { BARRIO_IDS, DISTRICTS, STAGE, STAGES, placeCost, type AreaId } from '../config/stages';
import { t, type StringKey } from '../i18n/strings';
import { infraBought } from '../sim/clients';
import { capName, capMove, goalOf } from './tree';
import { INFRA, hasRule, infraCost } from '../config/local';
import { CRATERS, CRATER_IDS, craterCost, craterInfraCost, type CraterId } from '../config/craters';
import { firuId, upgradeCost } from '../config/upgrades';
import type { SimWorld } from '../sim/world';
import { ATLAS, areasOfWorld, vehicleFor, WORLD_IDS, type Vehicle, type WorldId } from '../world/atlas';
import { CABA_SLOTS } from '../world/layout';
import { canTravelNow } from './Celu';
import { fitText, GUIA_CHAIN, linkName, lockSteps, showPlano } from './Guia';
import { originsFor } from '../config/network';
import { button, C, capture, label, Modal, wrap } from './kit';
import { uiLook } from './paper';
import type { GameApi } from './panels';
import { money } from './upgradeInfo';
import { measureText } from './text';

/**
 * The world map, one tab per world:
 *   Buenos Aires  the city's barrios as they sit on the map (you can also just
 *                 walk across), Tigre and Nordelta up north;
 *   Sudamérica    the continent, each country a coloured region (Argentina is
 *                 the whole country, its interior; Buenos Aires is its own
 *                 marker, which opens the first tab);
 *   Espacio       the Moon and Mars.
 * Each place says whether it is open, locked (and by what), its franchise
 * price, pioneer or inaugurated; its infrastructure can be bought from here.
 * Click a place (on the art or in the list): a little colectivo / train /
 * remís / plane / rocket goes there, then you travel. A place you can
 * afford (a country's franchise, a barrio's first local) is bought on the spot.
 */

export type Transport = Vehicle;

const SPACE: readonly AreaId[] = ['luna', 'marte'];

/** How you get from one place to another. */
export function transport(from: AreaId, to: AreaId): Transport {
  return vehicleFor(from, to);
}

// --- the art ----------------------------------------------------------------------

const MAP_W = 140;
const MAP_H = 168;
/** The crop of CityDef.pin space (0..1) the continent art shows. */
const U0 = 0.3;
const U1 = 0.92;
const V0 = 0.34;
const V1 = 0.98;
const toMap = (u: number, v: number) => ({ x: Math.round(((u - U0) / (U1 - U0)) * MAP_W), y: Math.round(((v - V0) / (V1 - V0)) * MAP_H) });

/** South America's coast in pin space (same projection as CityDef.pin). */
const COAST: readonly [number, number][] = [
  [0.4, 0.407], [0.452, 0.378], [0.547, 0.389], [0.578, 0.407], [0.662, 0.437], [0.683, 0.479], [0.746, 0.5],
  [0.84, 0.525], [0.798, 0.588], [0.777, 0.664], [0.704, 0.698], [0.652, 0.761], [0.62, 0.773], [0.595, 0.77],
  [0.61, 0.786], [0.557, 0.807], [0.526, 0.833], [0.5, 0.866], [0.484, 0.908], [0.489, 0.938], [0.452, 0.925],
  [0.421, 0.883], [0.437, 0.824], [0.442, 0.782], [0.458, 0.732], [0.47, 0.635], [0.411, 0.597], [0.358, 0.521],
  [0.369, 0.487], [0.39, 0.462],
];

function inside(u: number, v: number): boolean {
  let hit = false;
  for (let i = 0, j = COAST.length - 1; i < COAST.length; j = i++) {
    const [ui, vi] = COAST[i]!;
    const [uj, vj] = COAST[j]!;
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) hit = !hit;
  }
  return hit;
}

const MAP_TEX = 'worldmap-sa';
/** Country (index into CITIES, +1) under each pixel of the continent art; 0 = sea. */
let regions: Uint8Array | null = null;

/**
 * PixelLab relief map (art/png/worldmap-relief.png, MAP_W x MAP_H): the Andes, the Amazon,
 * the Atacama, the Chaco, the Pampas and Patagonia, with a real coastline. When it is
 * loaded its land pixels replace the COAST polygon, and the countries are drawn as a tint.
 */
let relief: Uint8ClampedArray | null = null;
function useRelief(scene: Phaser.Scene): void {
  if (relief || !scene.textures.exists('worldmap-relief')) return;
  const img = scene.textures.get('worldmap-relief').getSourceImage() as CanvasImageSource & { width: number; height: number };
  if (img.width !== MAP_W || img.height !== MAP_H) return;
  const c = document.createElement('canvas');
  c.width = MAP_W;
  c.height = MAP_H;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  relief = ctx.getImageData(0, 0, MAP_W, MAP_H).data;
  regions = null;
}
const isReliefLand = (x: number, y: number) => relief![(y * MAP_W + x) * 4 + 3]! > 0;

/** Each land pixel goes to the country with the nearest seed; Chile is the thin strip west of the Andes. */
function regionMap(): Uint8Array {
  if (regions) return regions;
  regions = new Uint8Array(MAP_W * MAP_H);
  const seeds = CITIES.flatMap((c, i) => c.region.map(([lon, lat]) => ({ i, p: toMap(lonLatToPin(lon, lat).x, lonLatToPin(lon, lat).y) })));
  const chile = CITIES.findIndex((c) => c.id === 'chile');
  for (let y = 0; y < MAP_H; y++) {
    let west = -1;
    for (let x = 0; x < MAP_W; x++) {
      const u = U0 + ((x + 0.5) / MAP_W) * (U1 - U0);
      const v = V0 + ((y + 0.5) / MAP_H) * (V1 - V0);
      if (relief ? !isReliefLand(x, y) : !inside(u, v)) continue;
      if (west < 0) west = x;
      let best = 0;
      let bd = Infinity;
      for (const s of seeds) {
        const d = (s.p.x - x) ** 2 + (s.p.y - y) ** 2;
        if (d < bd) {
          bd = d;
          best = s.i;
        }
      }
      // Chile: a few pixels wide along the Pacific from Arica down; nobody else there.
      if (v > 0.62 && x - west < 5) best = chile;
      else if (best === chile) best = CITIES.findIndex((c) => c.id === (v > 0.7 ? 'argentina' : 'bolivia'));
      regions[y * MAP_W + x] = best + 1;
    }
  }
  return regions;
}

/** Bake the continent once: ocean with waves, land shaded by relief, a dark coastline. */
function bakeMap(scene: Phaser.Scene): void {
  if (scene.textures.exists(MAP_TEX)) return;
  const canvas = document.createElement('canvas');
  canvas.width = MAP_W;
  canvas.height = MAP_H;
  const ctx = canvas.getContext('2d')!;
  const reg = regionMap();
  const isLand = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && reg[y * MAP_W + x]! > 0;
  const px = (x: number, y: number, c: PaletteName) => {
    ctx.fillStyle = PALETTE[c];
    ctx.fillRect(x, y, 1, 1);
  };
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) {
      if (!isLand(x, y)) px(x, y, (x * 3 + y * 7) % 23 === 0 && y % 3 === 0 ? 'blue' : 'navy');
      else if (!relief && (!isLand(x - 1, y) || !isLand(x + 1, y) || !isLand(x, y - 1) || !isLand(x, y + 1))) px(x, y, 'grassDk');
    }
  if (relief) ctx.drawImage(scene.textures.get('worldmap-relief').getSourceImage() as CanvasImageSource, 0, 0);
  scene.textures.addCanvas(MAP_TEX, canvas);
}

/** Region fill by state, as a texture (cached by the state of every country). */
function regionsTexture(scene: Phaser.Scene, fill: (c: CityId) => { color: PaletteName; alpha: number }): string {
  const states = CITIES.map((c) => fill(c.id));
  const key = `worldmap-regions-${relief ? 'r' : ''}${states.map((s) => `${s.color}${s.alpha}`).join('|')}`;
  if (scene.textures.exists(key)) return key;
  const canvas = document.createElement('canvas');
  canvas.width = MAP_W;
  canvas.height = MAP_H;
  const ctx = canvas.getContext('2d')!;
  const reg = regionMap();
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H ? reg[y * MAP_W + x]! : 0);
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) {
      const k = at(x, y);
      if (!k) continue;
      const coast = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
      const border = !coast && (at(x + 1, y) !== k || at(x, y + 1) !== k);
      const s = states[k - 1]!;
      // Over the relief the countries are a tint, so the mountains and the jungle show through.
      if (relief && coast) continue;
      const [r, g, b] = hexToRgb(PALETTE[border ? 'ink' : coast ? 'grassDk' : s.color]);
      ctx.fillStyle = `rgba(${r},${g},${b},${border || coast ? 1 : relief ? s.alpha * 0.45 : s.alpha})`;
      ctx.fillRect(x, y, 1, 1);
    }
  scene.textures.addCanvas(key, canvas);
  return key;
}

/** Tiny vehicles for the trip animation, from character matrices. */
const VEHICLES: Record<Transport, { rows: string[]; legend: Record<string, PaletteName> }> = {
  colectivo: { rows: ['bbbbbbb', 'bwwbwwb', 'bbbbbbb', '.k...k.'], legend: { b: 'blue', w: 'celeste', k: 'ink' } },
  tren: { rows: ['ggggggggg', 'gwwgwwgwg', 'ggggggggg', '.k.k.k.k.'], legend: { g: 'grassDk', w: 'celeste', k: 'ink' } },
  remis: { rows: ['.yyy.', 'yyyyy', '.k.k.'], legend: { y: 'yellow', k: 'ink' } },
  plane: {
    rows: ['....p....', '....p....', '.ppppppp.', 'pppwpwppp', '....p....', '...ppp...'],
    legend: { p: 'paper', w: 'celeste' },
  },
  rocket: {
    rows: ['..r..', '.rpr.', '.pwp.', '.ppp.', 'rpppr', 'r.o.r', '..y..'],
    legend: { r: 'red', p: 'paper', w: 'celeste', o: 'orange', y: 'yellow' },
  },
};
/** La Guía's Buquebus across the river (the link to Uruguay). */
const BUQUEBUS = { rows: ['...kk....', '.ppwpwp..', 'nnnnnnnnn', '.ppppppp.'], legend: { k: 'ink', p: 'paper', w: 'celeste', n: 'navy' } as Record<string, PaletteName> };
const vehicleTex = (m: Transport | 'buquebus') => `worldmap-${m}`;

function bakeVehicles(scene: Phaser.Scene): void {
  for (const [mode, v] of [...Object.entries(VEHICLES), ['buquebus', BUQUEBUS]] as [Transport | 'buquebus', { rows: string[]; legend: Record<string, PaletteName> }][]) {
    const key = vehicleTex(mode);
    if (scene.textures.exists(key)) continue;
    const canvas = document.createElement('canvas');
    canvas.width = v.rows[0]!.length;
    canvas.height = v.rows.length;
    const ctx = canvas.getContext('2d')!;
    v.rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const c = v.legend[ch];
        if (!c) return;
        const [r, g, b] = hexToRgb(PALETTE[c]);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, 1, 1);
      }),
    );
    scene.textures.addCanvas(key, canvas);
  }
}

// --- where things are on each tab's art (map px) ----------------------------------

/** Buenos Aires: the CABA grid of barrios (as world/layout.ts lays them), Tigre and Nordelta up north. */
const CITY = { x: 6, y: 52, w: 40, h: 30, gap: 3, rail: 4 };
const slotRect = (a: AreaId): { x: number; y: number; w: number; h: number } | null => {
  const s = (CABA_SLOTS as Partial<Record<AreaId, readonly [number, number]>>)[a];
  if (s) {
    const [i, j] = s;
    return { x: CITY.x + i * (CITY.w + CITY.gap) + (i > 0 ? CITY.rail : 0), y: CITY.y + j * (CITY.h + CITY.gap), w: CITY.w, h: CITY.h };
  }
  if (a === 'tigre') return { x: 30, y: 6, w: 34, h: 18 };
  if (a === 'nordelta') return { x: 70, y: 18, w: 34, h: 18 };
  // The interior: the rest of the country, a strip across the bottom (down Ruta 3 / the Panamericana).
  if (a === 'argentina') return { x: 6, y: 153, w: 116, h: 12 };
  return null;
};

/** Argentina on the continent map: one home marker (it opens the Argentina tab). */
const homePin = () => {
  const c = cityDef('argentina');
  return toMap(c.pin.x, c.pin.y);
};

const MOON = { x: 40, y: 60, r: 18 };
const MARS = { x: 100, y: 110, r: 14 };
const EARTH = { x: 24, y: 140, r: 12 };

/** Where a place's pin is on its tab's art. */
function pinOf(a: AreaId): { x: number; y: number } {
  const r = slotRect(a);
  if (r) return { x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) };
  if (a === 'luna') return { x: MOON.x, y: MOON.y };
  if (a === 'marte') return { x: MARS.x, y: MARS.y };
  const c = cityDef(a as CityId);
  return toMap(c.pin.x, c.pin.y);
}

// --- state -------------------------------------------------------------------------

type PlaceState =
  | { kind: 'here' }
  | { kind: 'open' }
  | { kind: 'buy'; cost: number; afford: boolean }
  /** Locked by its stage, or (`after`) until that place is inaugurated. */
  | { kind: 'locked'; stage: number; after?: AreaId };

function placeState(sim: SimWorld, a: AreaId): PlaceState {
  if (a === sim.area) return { kind: 'here' };
  if (sim.areaOpen(a)) return { kind: 'open' };
  const lock = sim.placeLock(a);
  if (lock && 'after' in lock) return { kind: 'locked', stage: DISTRICTS[a].stage, after: lock.after };
  const r = sim.canBuyPlace(a);
  if (r === 'ok' || r === 'money') {
    const cost = placeCost(a);
    return { kind: 'buy', cost, afford: sim.business.money >= cost };
  }
  return { kind: 'locked', stage: DISTRICTS[a].stage };
}

function statusText(sim: SimWorld, a: AreaId, st: PlaceState): { text: string; color: PaletteName } {
  switch (st.kind) {
    case 'here':
      // Pioneering it: the goal and its capability (M2).
      if (hasRule(a) && !infraBought(sim.business, a)) {
        const g = goalOf(sim, a);
        return { text: `${capName(a) ?? ''} ${g.done ? '✓' : t('tree.goal', { n: g.points, m: g.need })}`, color: 'yellow' };
      }
      return { text: t('wmap.here'), color: 'yellow' };
    case 'buy':
      return { text: t(isCity(a) ? 'wmap.buy' : 'wmap.buyBarrio', { cost: money(st.cost) }), color: st.afford ? 'yellow' : 'stone' };
    case 'locked': {
      if (st.after) {
        const origins = originsFor(a);
        const options = origins.includes(st.after) ? origins : [st.after];
        const name = options.map(o => t(`area.${o}` as StringKey)).join(' / ');
        return { text: t('wmap.after', { name }), color: 'slate' };
      }
      const name = a === 'marte' && sim.business.stage >= st.stage ? t('wmap.marsAccess') : t(`stage.${STAGES[st.stage]!.id}` as StringKey);
      return { text: t('wmap.locked', { name }), color: 'slate' };
    }
    case 'open': {
      if (hasRule(a)) {
        if (infraBought(sim.business, a)) return { text: t('wmap.inaugurated', { n: Math.round(sim.local.atendida(a) * 100) }), color: 'grass' };
        // M2: the pioneer goal (in person) earns its capability; then it can be inaugurated.
        const g = goalOf(sim, a);
        const cap = capName(a) ?? '';
        if (!g.done) return { text: `${cap} ${t('tree.goal', { n: g.points, m: g.need })}`, color: 'orange' };
        return { text: `${cap} ✓`, color: 'leaf' };
      }
      if (!canTravelNow(sim)) return { text: t('wmap.fromStop'), color: 'stone' };
      return { text: `${t('wmap.go')} · ${t(`wmap.${transport(sim.area, a)}` as StringKey)}`, color: 'bone' };
    }
  }
}

/** Fill of a place on the art by its state. */
function stateFill(sim: SimWorld, a: AreaId, hover: boolean): { color: PaletteName; alpha: number } {
  const st = placeState(sim, a);
  if (st.kind === 'here') return { color: 'yellow', alpha: 1 };
  if (st.kind === 'locked') return { color: 'slate', alpha: hover ? 1 : 0.85 };
  if (st.kind === 'buy') return { color: hover ? 'yellow' : 'orange', alpha: st.afford ? 1 : 0.6 };
  const inaug = !hasRule(a) || infraBought(sim.business, a);
  return { color: hover ? 'celeste' : inaug ? 'grass' : 'peach', alpha: 1 };
}

// --- La Guía: the links of the tree ---------------------------------------------------

type Pt = { x: number; y: number };

/**
 * The line of a link on its tab (map px). Inside the city every barrio is a
 * colectivo away: no line. Out of it, like a subway diagram: the train runs up
 * the river to Tigre, the remís hops to Nordelta, the plane leaves down the
 * west edge for the interior. Abroad and in space: a curve, pin to pin.
 */
function linkPath(from: AreaId, to: AreaId, a: Pt, b: Pt): Pt[] | null {
  if (ATLAS[from].zone === 'caba' && ATLAS[to].zone === 'caba') return null;
  const r = slotRect(from);
  const s = slotRect(to);
  if (ATLAS[to].world === 'buenosaires' && r && s) {
    if (to === 'tigre') return [{ x: r.x + r.w, y: r.y + 12 }, { x: MAP_W - 3, y: r.y + 12 }, { x: MAP_W - 3, y: 10 }, { x: s.x + s.w, y: 10 }];
    if (to === 'argentina') return [{ x: r.x + 10, y: r.y + r.h }, { x: r.x + 10, y: 46 }, { x: 3, y: 46 }, { x: 3, y: s.y + 6 }, { x: s.x, y: s.y + 6 }];
    return [{ x: r.x + r.w, y: r.y + 9 }, { x: s.x, y: s.y + 9 }];
  }
  return Array.from({ length: 17 }, (_, i) => linkCurve(a, b)(i / 16));
}

/** Points every `step` px along a polyline (ends included). */
function samplePath(path: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [path[0]!];
  let carry = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!;
    const b = path[i]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let d = step - carry;
    while (d <= len) {
      out.push({ x: a.x + ((b.x - a.x) * d) / len, y: a.y + ((b.y - a.y) * d) / len });
      d += step;
    }
    carry = len - (d - step);
  }
  out.push(path[path.length - 1]!);
  return out;
}

/** A point on the quadratic curve a -> b bulging to the right of the trip (the link's line). */
function linkCurve(a: { x: number; y: number }, b: { x: number; y: number }): (k: number) => { x: number; y: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const bend = 0.22;
  const c = { x: (a.x + b.x) / 2 - dy * bend, y: (a.y + b.y) / 2 + dx * bend };
  return (k) => ({
    x: (1 - k) * (1 - k) * a.x + 2 * (1 - k) * k * c.x + k * k * b.x,
    y: (1 - k) * (1 - k) * a.y + 2 * (1 - k) * k * c.y + k * k * b.y,
  });
}

// --- the panel --------------------------------------------------------------------

/** Height of the world tabs row (px). */
const TAB_H = 14;

export function openWorldMap(scene: Phaser.Scene, game: GameApi, onClose: () => void): Modal {
  useRelief(scene);
  bakeMap(scene);
  bakeVehicles(scene);
  const sim = game.sim;
  let flying: Phaser.GameObjects.GameObject[] = [];
  let tween: Phaser.Tweens.Tween | null = null;
  let busy = false;
  let hover: AreaId | null = null;
  let view: WorldId = ATLAS[sim.area].world;
  const w = Math.min(viewSize(scene).width - 8, 420);

  const cleanup = () => {
    tween?.stop();
    tween = null;
    for (const o of flying) o.destroy();
    flying = [];
  };

  const modal: Modal = new Modal(
    scene,
    t('wmap.title'),
    w,
    200,
    (m) => build(m),
    () => {
      cleanup();
      onClose();
    },
  );

  /** Where a trip starts/ends on the current tab: other worlds are its edge (Buenos Aires: its marker). */
  function tripPoint(a: AreaId): { x: number; y: number } {
    if (ATLAS[a].world === view) return pinOf(a);
    if (view === 'sudamerica') return homePin();
    if (view === 'espacio') return { x: EARTH.x, y: EARTH.y };
    return { x: MAP_W - 4, y: MAP_H - 4 };
  }

  /** Go there, then travel. */
  function go(to: AreaId): void {
    if (busy) return;
    const st = placeState(sim, to);
    if (st.kind === 'here') return;
    if (st.kind === 'locked' || (st.kind === 'buy' && !st.afford)) {
      sfx.play('deny');
      return;
    }
    if (st.kind === 'buy' && sim.buyPlace(to) !== 'ok') {
      sfx.play('deny');
      return;
    }
    // Buying works from anywhere; going there needs the stop (or the celu).
    if (!canTravelNow(sim)) {
      if (st.kind !== 'buy') sfx.play('deny');
      modal.refresh();
      return;
    }
    busy = true;
    sfx.play('call');
    const mode = transport(sim.area, to);
    const ox = modal.x + 6;
    const oy = modal.y + 18 + TAB_H;
    const a = tripPoint(sim.area);
    const b = tripPoint(to);
    const lift = Math.min(40, Math.hypot(b.x - a.x, b.y - a.y) * 0.35);
    const ctrl = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - lift };
    const at = (k: number) => ({
      x: ox + (1 - k) * (1 - k) * a.x + 2 * (1 - k) * k * ctrl.x + k * k * b.x,
      y: oy + (1 - k) * (1 - k) * a.y + 2 * (1 - k) * k * ctrl.y + k * k * b.y,
    });
    const sprite = scene.add.image(ox + a.x, oy + a.y, vehicleTex(mode)).setDepth(212);
    flying.push(sprite);
    let lastDot = 0;
    const dur = mode === 'colectivo' || mode === 'remis' || mode === 'tren' ? 900 : 1400;
    tween = scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: dur,
      ease: 'Sine.easeInOut',
      onUpdate: (tw) => {
        const k = tw.getValue() ?? 0;
        const p = at(k);
        const q = at(Math.min(1, k + 0.02));
        sprite.setPosition(Math.round(p.x), Math.round(p.y));
        if (mode === 'plane' || mode === 'rocket') sprite.setRotation(Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2);
        else sprite.setFlipX(q.x < p.x);
        if (k - lastDot > 0.06) {
          lastDot = k;
          flying.push(scene.add.rectangle(Math.round(p.x), Math.round(p.y), 1, 1, C('paper')).setDepth(211));
        }
      },
      onComplete: () => {
        tween = null;
        if (!modal.isOpen) return;
        modal.close();
        game.travel(to);
      },
    });
  }

  /**
   * La Guía: the chain of places as dotted links between consecutive places on
   * this tab (walked ones in ink, the next one in red), the vehicle on every
   * trip out of the city, and the link's name ("en tren") on the next one and
   * the one you point at.
   */
  function drawLinks(m: Modal, art: { x: number; y: number }): void {
    const lg = scene.add.graphics();
    m.add(lg);
    // The next place to open on this tab: its link in red, with its name.
    const frontier = GUIA_CHAIN.find((a) => ATLAS[a].world === view && !sim.areaOpen(a) && !sim.placeLock(a));
    const tags: Phaser.GameObjects.GameObject[] = [];
    for (const to of GUIA_CHAIN) for (const from of originsFor(to)) {
      if (!from || ATLAS[to].world !== view) continue;
      if (view === 'espacio' && sim.business.stage < STAGE.espacio) continue;
      const path = linkPath(from, to, tripPoint(from), pinOf(to));
      if (!path) continue;
      const done = sim.areaOpen(to) && sim.areaOpen(from);
      const next = to === frontier && infraBought(sim.business, from);
      const pts = samplePath(path, 4);
      for (const p of pts.slice(1, -1)) {
        const x = art.x + Math.round(p.x);
        const y = art.y + Math.round(p.y);
        lg.fillStyle(C('ink'), done || next ? 1 : 0.6).fillRect(x - 1, y - 1, 3, 3);
        lg.fillStyle(C(next ? 'red' : done ? 'paper' : 'fog'), 1).fillRect(x, y, 1, 1);
      }
      // The vehicle halfway, facing the way it goes.
      const mode = to === 'uruguay' ? 'buquebus' : transport(from, to);
      const k = Math.floor(pts.length / 2);
      const mid = pts[k]!;
      const q = pts[Math.min(pts.length - 1, k + 1)]!;
      if (done || next || hover === to) {
        const v = scene.add.image(art.x + Math.round(mid.x), art.y + Math.round(mid.y), vehicleTex(mode));
        if (mode === 'plane' || mode === 'rocket') v.setRotation(Math.atan2(q.y - mid.y, q.x - mid.x) + Math.PI / 2);
        else v.setFlipX(q.x < mid.x);
        tags.push(v);
      }
      // Its name on the link pointed at (else on the next one).
      const pointed = hover !== null && ATLAS[hover].world === view;
      if (pointed ? hover === to : next) {
        const tag = label(scene, 0, 0, linkName(from, to), 'paper');
        const tx = Math.max(art.x + 2, Math.min(art.x + MAP_W - tag.width - 3, art.x + Math.round(mid.x) - Math.floor(tag.width / 2)));
        const below = art.y + Math.round(mid.y) + 6;
        const ty = below + 10 > art.y + MAP_H ? art.y + Math.round(mid.y) - 16 : below;
        tag.setPosition(tx, ty);
        tags.push(scene.add.rectangle(tx - 2, ty - 1, tag.width + 4, 10, C(next ? 'red' : 'ink'), 0.92).setOrigin(0), tag);
      }
    }
    // Vehicles and names over every line and plate.
    if (tags.length) m.add(...tags);
  }

  function build(m: Modal): void {
    const espacio = sim.business.stage >= STAGE.espacio;
    const guia = sim.hasDevice('guia');
    // Tabs: one per world.
    let tx = 6;
    for (const wid of WORLD_IDS) {
      const key = wid === 'buenosaires' ? 'wmap.ba' : wid === 'sudamerica' ? 'wmap.sa' : 'wmap.space';
      const locked = (wid === 'sudamerica' && sim.business.stage < STAGE.robots) || (wid === 'espacio' && !espacio);
      const look = uiLook();
      const tag = label(scene, tx + 4, 2, t(key as StringKey), view === wid ? look.signInk : locked ? 'fog' : 'ink');
      const bg = scene.add.rectangle(tx, 0, tag.width + 8, 11, C(view === wid ? look.sign : 'bone')).setOrigin(0).setStrokeStyle(1, C(view === wid ? 'ink' : 'creamDk')).setInteractive();
      bg.on('pointerdown', () => {
        capture(scene);
        sfx.play('ui');
        view = wid;
        hover = null;
        modal.refresh();
      });
      m.add(bg, tag);
      tx += tag.width + 12;
    }
    const top = TAB_H;
    const art = { x: 6, y: top, w: MAP_W, h: MAP_H };
    const frame = scene.add.rectangle(art.x, art.y, art.w, art.h, C('ink'), 0).setOrigin(0);
    // Graphics have no bounds of their own; Modal.fit() measures the body by them.
    const g = Object.assign(scene.add.graphics(), { getBounds: () => frame.getBounds() });
    m.add(frame, g);

    const places = view === 'espacio' ? (espacio ? [...SPACE] : []) : areasOfWorld(view);
    const hit = (a: AreaId, r: { x: number; y: number; w: number; h: number }) => {
      const z = scene.add.zone(art.x + r.x, art.y + r.y, r.w, r.h).setOrigin(0).setInteractive();
      z.on('pointerdown', () => {
        capture(scene);
        go(a);
      });
      z.on('pointerover', () => (hover = a));
      z.on('pointerout', () => hover === a && (hover = null));
      m.add(z);
    };

    if (view === 'buenosaires') {
      // PixelLab aerial map (art/png/worldmap-ba.png): the brown Plata, the Delta, the city grid, Palermo's
      // woods, Nordelta's lagoons. Over it the barrios are tinted districts with a name plate each.
      const aerial = scene.textures.exists('worldmap-ba') && scene.textures.get('worldmap-ba').getSourceImage().width === art.w;
      let d: Phaser.GameObjects.Graphics = g;
      if (aerial) {
        m.add(scene.add.image(art.x, art.y, 'worldmap-ba').setOrigin(0));
        d = scene.add.graphics();
        m.add(d);
      } else {
        g.fillStyle(C('grassDk'), 1).fillRect(art.x, art.y, art.w, art.h);
        // The Río de la Plata along the east, the Delta up north.
        g.fillStyle(C('brown'), 1).fillRect(art.x + 124, art.y, 16, art.h).fillTriangle(art.x + 104, art.y, art.x + 140, art.y, art.x + 124, art.y + 60);
        g.fillStyle(C('tileLn'), 1).fillRect(art.x + 6, art.y + 40, 116, 2);
        g.fillStyle(C('slate'), 1).fillRect(art.x + CITY.x + CITY.w + 1, art.y + CITY.y, 2, 2 * CITY.h + CITY.gap);
      }
      const names: Phaser.GameObjects.GameObject[] = [];
      for (const a of places) {
        const r = slotRect(a)!;
        const f = stateFill(sim, a, hover === a);
        const fg = f.color === 'slate' ? 'fog' : 'ink';
        const name = label(scene, 0, 0, wrap(t(`area.${a}` as StringKey), r.w - 2), fg);
        if (aerial) {
          // District: a tint and an ink outline over the map, a solid plate for the name.
          d.fillStyle(C(f.color), f.color === 'slate' ? 0.55 : 0.4).fillRect(art.x + r.x, art.y + r.y, r.w, r.h);
          d.lineStyle(1, C('ink'), 1).strokeRect(art.x + r.x - 0.5, art.y + r.y - 0.5, r.w + 1, r.h + 1);
        } else {
          g.fillStyle(C('ink'), 1).fillRect(art.x + r.x - 1, art.y + r.y - 1, r.w + 2, r.h + 2);
          g.fillStyle(C(f.color), f.alpha).fillRect(art.x + r.x, art.y + r.y, r.w, r.h);
        }
        if (name.width > r.w - 2) {
          // One long word (Microcentro): break it with a hyphen.
          const full = t(`area.${a}` as StringKey);
          const cut = Math.ceil(full.length / 2);
          name.setText(`${full.slice(0, cut)}-\n${full.slice(cut)}`);
        }
        name.setPosition(art.x + r.x + Math.floor((r.w - name.width) / 2), art.y + r.y + Math.floor((r.h - name.height) / 2));
        if (aerial) {
          const px0 = Math.floor(name.x) - 2;
          const py0 = Math.floor(name.y) - 1;
          d.fillStyle(C('ink'), 1).fillRect(px0 - 1, py0 - 1, Math.ceil(name.width) + 6, Math.ceil(name.height) + 4);
          d.fillStyle(C(f.color), f.alpha < 1 ? 0.9 : 1).fillRect(px0, py0, Math.ceil(name.width) + 4, Math.ceil(name.height) + 2);
        }
        names.push(name);
        hit(a, r);
      }
      if (guia) drawLinks(m, art);
      m.add(...names);
    } else if (view === 'sudamerica') {
      m.add(scene.add.image(art.x, art.y, MAP_TEX).setOrigin(0));
      // Argentina is home: painted whole in celeste under its yellow star, whatever the interior's state.
      const fill = (c: CityId) => (c === 'argentina' ? { color: 'celeste' as PaletteName, alpha: 1 } : stateFill(sim, c, hover === c));
      m.add(scene.add.image(art.x, art.y, regionsTexture(scene, fill)).setOrigin(0));
      if (guia) drawLinks(m, art);
      // Pins over the map images.
      const pg = scene.add.graphics();
      m.add(pg);
      for (const a of places) {
        const p = pinOf(a);
        pg.fillStyle(C('ink'), 1).fillRect(art.x + p.x - 2, art.y + p.y - 2, 5, 5);
        pg.fillStyle(C(a === sim.area ? 'yellow' : 'paper'), 1).fillRect(art.x + p.x - 1, art.y + p.y - 1, 3, 3);
        hit(a, { x: p.x - 7, y: p.y - 7, w: 14, h: 14 });
      }
      // Argentina: its own world, one star in the middle of the country (opens its tab).
      const ar = homePin();
      pg.fillStyle(C('ink'), 1).fillRect(art.x + ar.x - 3, art.y + ar.y - 3, 7, 7);
      pg.fillStyle(C('yellow'), 1).fillRect(art.x + ar.x - 2, art.y + ar.y - 1, 5, 3).fillRect(art.x + ar.x - 1, art.y + ar.y - 2, 3, 5);
      const arHit = scene.add.zone(art.x + ar.x - 7, art.y + ar.y - 7, 14, 14).setOrigin(0).setInteractive();
      arHit.on('pointerdown', () => {
        capture(scene);
        view = 'buenosaires';
        hover = null;
        modal.refresh();
      });
      m.add(arHit);
    } else {
      g.fillStyle(C('ink'), 1).fillRect(art.x, art.y, art.w, art.h);
      for (let k = 0; k < 40; k++) g.fillStyle(C(k % 5 ? 'fog' : 'paper'), 1).fillRect(art.x + ((k * 53) % MAP_W), art.y + ((k * 97) % MAP_H), 1, 1);
      g.fillStyle(C('blue'), 1).fillCircle(art.x + EARTH.x, art.y + EARTH.y, EARTH.r);
      g.fillStyle(C('grass'), 1).fillCircle(art.x + EARTH.x - 3, art.y + EARTH.y + 2, 5);
      m.add(label(scene, art.x + EARTH.x - 10, art.y + EARTH.y + EARTH.r + 2, 'BA', 'yellow'));
      if (espacio) {
        const fl = (a: AreaId) => stateFill(sim, a, hover === a);
        g.fillStyle(C(fl('luna').color === 'slate' ? 'stone' : 'fog'), 1).fillCircle(art.x + MOON.x, art.y + MOON.y, MOON.r);
        g.fillStyle(C('stone'), 1).fillCircle(art.x + MOON.x - 6, art.y + MOON.y - 4, 4).fillCircle(art.x + MOON.x + 6, art.y + MOON.y + 6, 3);
        g.fillStyle(C(fl('marte').color === 'slate' ? 'brickDk' : 'brick'), 1).fillCircle(art.x + MARS.x, art.y + MARS.y, MARS.r);
        g.fillStyle(C('brickDk'), 1).fillCircle(art.x + MARS.x + 4, art.y + MARS.y - 4, 3);
        for (const a of SPACE) {
          const r = a === 'luna' ? MOON.r : MARS.r;
          const p = pinOf(a);
          if (hover === a || a === sim.area) g.lineStyle(1, C(a === sim.area ? 'yellow' : 'paper'), 1).strokeCircle(art.x + p.x, art.y + p.y, r + 2);
          hit(a, { x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r });
        }
        if (guia) drawLinks(m, art);
      } else m.add(label(scene, art.x + 8, art.y + 20, wrap(t('wmap.locked', { name: t('stage.espacio') }), MAP_W - 16), 'stone'));
    }
    if (hover && pinOf(hover) && view !== 'buenosaires') {
      const p = pinOf(hover);
      const tag = label(scene, 0, 0, t(`area.${hover}` as StringKey), 'paper');
      const tx2 = Math.max(art.x, Math.min(art.x + MAP_W - tag.width, art.x + p.x - Math.floor(tag.width / 2)));
      tag.setPosition(tx2, art.y + p.y - 14);
      const bg = scene.add.rectangle(tx2 - 2, art.y + p.y - 15, tag.width + 4, 10, C('ink'), 0.85).setOrigin(0);
      m.add(bg, tag);
    }

    // The list: name, state, its infrastructure.
    const lx = art.x + MAP_W + 8;
    const sx = lx + 66;
    let y = top;
    const row = (a: AreaId) => {
      const st = placeState(sim, a);
      const s = statusText(sim, a, st);
      const hl = hover === a;
      const h = guia ? 12 : 11;
      const bg = scene.add
        .rectangle(lx - 3, y - 2, w - lx - 3, h, C(hl ? 'cream' : 'paper'))
        .setOrigin(0)
        .setInteractive();
      bg.on('pointerdown', () => {
        capture(scene);
        go(a);
      });
      bg.on('pointerover', () => (hover = a));
      bg.on('pointerout', () => hover === a && (hover = null));
      m.add(bg);
      m.text(lx, y, t(`area.${a}` as StringKey), st.kind === 'locked' ? 'stone' : a === sim.area ? 'yellow' : 'bone');
      // La Guía: a lock says what it misses (the first step; the rest when you point at it).
      const steps = guia && st.kind === 'locked' ? lockSteps(sim, a) : [];
      if (steps.length) {
        // As many steps as fit, then "+N" (all of them when you point at it).
        const max = w - sx - 10;
        let n = 1;
        const line = (k: number) => `${t('tree.missing', { list: steps.slice(0, k).join(', ') })}${k < steps.length ? ` +${steps.length - k}` : ''}`;
        while (n < steps.length && measureText(line(n + 1)) <= max) n++;
        const more = n < steps.length ? ` +${steps.length - n}` : '';
        m.text(sx, y, `${fitText(t('tree.missing', { list: steps.slice(0, n).join(', ') }), max - measureText(more))}${more}`, 'slate');
      } else m.text(sx, y, s.text, s.color);
      // La Guía: the plano of every inaugurated place you can be in.
      let right = 0;
      if (guia && (st.kind === 'open' || st.kind === 'here') && (!hasRule(a) || infraBought(sim.business, a))) {
        const txt = t('guia.plano');
        const bw = measureText(txt) + 10;
        const b = button(scene, w - 9 - bw, y - 1, bw, 10, txt, () => {
          modal.close();
          showPlano(scene, game, a);
        }, 'slate');
        m.add(b.root);
        right = bw + 3;
      }
      // The place's infrastructure: buy it from here (it pays to walk there by hand first).
      if ((st.kind === 'open' || st.kind === 'here') && hasRule(a) && !infraBought(sim.business, a) && sim.local.goalDone(a)) {
        const cost = infraCost(a);
        rowButton(`${t(INFRA[a].key)} $${money(cost)}`, cost, () => sim.buyInfra(a));
      } else if (isCity(a) && sim.canBuy(firuId(a)) !== 'locked' && sim.canBuy(firuId(a)) !== 'max') {
        // Clones: an inaugurated country can be Firulaisear'd.
        const id = firuId(a);
        const cost = upgradeCost(id, 0);
        rowButton(`${t(`up.${id}` as StringKey)} $${money(cost)}`, cost, () => sim.buy(id), right);
      }
      y += h;
    };
    /** A button at the right end of the current row. */
    const rowButton = (txt: string, cost: number, buy: () => string, right = 0) => {
      const probe = label(scene, 0, 0, txt, 'ink');
      const bw = Math.max(104, probe.width + 8);
      probe.destroy();
      m.button(w - 9 - right - bw, y - 2, bw, txt, () => {
        if (buy() !== 'ok') sfx.play('deny');
        modal.refresh();
      }, sim.business.money >= cost, 'grassDk');
    };
    /** A crater base on the Moon: locked, to found, pioneer (its infrastructure) or inaugurated. */
    const craterRow = (c: CraterId) => {
      const h = 11;
      const after = sim.craterLock(c);
      const open = sim.business.openedAt[c] !== undefined;
      const done = sim.local.craterInfra(c);
      m.text(lx + 4, y, t(`area.${c}` as StringKey), open ? 'bone' : 'stone');
      if (!open) {
        if (after) m.text(sx + 4, y, t('wmap.after', { name: t(`area.${after}` as StringKey) }), 'slate');
        else {
          const cost = craterCost(c);
          rowButton(t('crater.found', { cost: money(cost) }), cost, () => sim.buyCrater(c));
        }
      } else if (!done) {
        const g = goalOf(sim, c);
        if (!g.done) m.text(sx + 4, y, t('tree.goalShort', { n: g.points, m: g.need }), 'orange');
        else {
          m.text(sx + 4, y, t('wmap.pioneer'), 'orange');
          const cost = craterInfraCost(c);
          rowButton(`${t(CRATERS[c].key)} $${money(cost)}`, cost, () => sim.buyCraterInfra(c));
        }
      } else m.text(sx + 4, y, t('wmap.inaugurated', { n: Math.round(sim.local.atendida('luna') * 100) }), 'grass');
      y += h;
    };
    const order = view === 'buenosaires' ? [...BARRIO_IDS, 'tigre' as AreaId, 'nordelta' as AreaId, 'argentina' as AreaId] : places;
    for (const a of order) {
      row(a);
      // The Moon's crater bases, under the Moon, once it can be reached.
      if (a === 'luna' && sim.areaOpen('luna')) for (const c of CRATER_IDS) craterRow(c);
    }
    // Show playable cities separately from the illustrated promenade.
    if (hover && isCity(hover)) {
      const c = cityDef(hover);
      const views = VIEWS[hover];
      y += 3;
      y += Math.ceil(m.text(lx, y, wrap(c.country, w - lx - 8), 'fog').height) + 1;
      if (views) {
        const line = t('wmap.views', { list: views.map(key => VIEW_NAMES[key]).join(' · ') });
        y += Math.ceil(m.text(lx, y, wrap(line, w - lx - 8), 'stone').height) + 1;
      }
    }
    // A place whose pioneer goal is pending: what to do there in person (M2).
    if (hover && hasRule(hover) && sim.areaOpen(hover) && !infraBought(sim.business, hover) && !sim.local.goalDone(hover)) {
      y += 3;
      y += Math.ceil(m.text(lx, y, wrap(t('tree.inPerson', { move: capMove(hover) }), w - lx - 8), 'orange').height) + 1;
    }
    // La Guía: the place pointed at, its link and everything its lock misses.
    if (guia && hover) {
      const origins = originsFor(hover);
      const steps = lockSteps(sim, hover);
      const lines: [string, PaletteName][] = [];
      for (const prev of origins) lines.push([t('guia.linkFrom', { place: t(`area.${prev}` as StringKey), link: linkName(prev, hover) }), 'fog']);
      if (steps.length) lines.push([t('tree.missing', { list: steps.join(', ') }), 'slate']);
      y += 3;
      for (const [txt, col] of lines) {
        const o = m.text(lx, y, wrap(txt, w - lx - 8), col);
        y += Math.ceil(o.height) + 1;
      }
    }
    m.text(art.x, top + MAP_H + 4, wrap(t(canTravelNow(sim) ? 'wmap.hint' : 'wmap.hintStop'), MAP_W), 'fog');
  }

  return modal;
}
