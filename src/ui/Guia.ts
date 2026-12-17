import type Phaser from 'phaser';
import { hexToRgb, PALETTE, type PaletteName } from '../art/palette';
import { sfx } from '../audio/sfx';
import { PLACE_CHAIN, type AreaId } from '../config/stages';
import { originsFor } from '../config/network';
import { t, type StringKey } from '../i18n/strings';
import { standardCircuits, type Circuit } from '../sim/circuits';
import { starList, STAR_KEYS } from '../sim/stars';
import type { Employee, SimWorld } from '../sim/world';
import { vehicleFor } from '../world/atlas';
import { TILE, type TileRect } from '../world/types';
import { viewSize } from '../view';
import { canTravelNow } from './Celu';
import { C, label, Modal, wrap } from './kit';
import type { GameApi } from './panels';
import { measureText } from './text';
import { capName, nodeName, stepName } from './tree';
import { ruleLines } from './capInfo';

/**
 * La Guía (docs/core/07-proposal.md §4.4, docs/core/05-compu.md §9.3): a
 * pocket street guide. Two parts:
 *  - the map as the tree (ui/WorldMap.ts reads the helpers below): the link
 *    from each origin is named ("en tren"), and every
 *    locked place says what it misses (sim.missing on its node);
 *  - the plano of a place: the place drawn small, its standard circuits as
 *    pencil lines, the doors attended / asking / without service, the robots
 *    moving and you as @; beside it the circuits, the crew, the meter and
 *    the ruta de autor with its 60 s trial.
 */

// --- the map as the tree -----------------------------------------------------------

/** Display order for the map. The network supplies each place's incoming links. */
export const GUIA_CHAIN: readonly AreaId[] = ['villa', ...PLACE_CHAIN, 'luna', 'marte'];

/** "en tren": how you get from a place to the next one (Uruguay: the Buquebus across the river). */
export function linkName(from: AreaId, to: AreaId): string {
  if (from === 'caballito' && to === 'microcentro') return t('guia.link.subte');
  if (from === 'palermo' && to === 'belgrano') return t('guia.link.subte');
  if (from === 'microcentro' && to === 'puertomadero') return t('guia.link.taxi');
  if (from === 'argentina' && to === 'paraguay') return t('guia.link.tren');
  if (to === 'uruguay') return t('guia.link.buquebus');
  return t(`guia.link.${vehicleFor(from, to)}` as StringKey);
}

/** The progression node that opens a place (null: it opens by itself). */
function openNode(sim: SimWorld, a: AreaId): string | null {
  if (sim.hasNode(`city:${a}`)) return `city:${a}`;
  if (a === 'palermo') return 'stage:palermo';
  if (a === 'luna' || a === 'marte') return `infra:${a}`;
  return null;
}

/**
 * What a locked place still misses, as steps the player can take:
 * "inaugurar Tigre (LANCHAS)", "pasear en Caballito 12/80", a gate's part...
 * Empty: nothing but money (or it is open).
 */
export function lockSteps(sim: SimWorld, a: AreaId): string[] {
  if (sim.areaOpen(a)) return [];
  const node = openNode(sim, a);
  if (!node) return [];
  // A first visit to Mars allows either means of transport. The dome needs both.
  if (a === 'marte') {
    const stage = sim.missing(node).find(id => id.startsWith('stage:'));
    return [
      ...(stage ? [t('guia.step.stage', { name: nodeName(stage) })] : []),
      t('wmap.marsAccess'),
    ];
  }
  return sim.missing(node).map((id) => {
    if (id.startsWith('stage:')) return t('guia.step.stage', { name: nodeName(id) });
    const origins = originsFor(a);
    if (origins.length > 1 && origins.some(o => id === `infra:${o}`))
      return origins.map(o => stepName(sim, `infra:${o}`)).join(' / ');
    const s = stepName(sim, id);
    const cap = id.startsWith('infra:') ? capName(id.slice('infra:'.length)) : null;
    return cap && !s.includes(cap) ? `${s} (${cap})` : s;
  });
}

// --- opening it on a place ---------------------------------------------------------

/** The place the next openGuia shows (the map's "Plano" button), else where you stand. */
let nextPlace: AreaId | null = null;

type HudLike = Phaser.Scene & { openMenu?: (name: string) => void };

/** Open a menu through the HUD (so it tracks and refreshes it); `fallback` if it can't. */
function openMenu(scene: Phaser.Scene, name: string, fallback: () => void): void {
  const hud = scene as HudLike;
  if (typeof hud.openMenu === 'function') {
    try {
      hud.openMenu(name);
      return;
    } catch {
      // The HUD doesn't know this menu yet.
    }
  }
  fallback();
}

/** Show a place's plano (from the world map): closes what is open and opens La Guía there. */
export function showPlano(scene: Phaser.Scene, game: GameApi, area: AreaId): void {
  nextPlace = area;
  openMenu(scene, 'guia', () => openGuia(scene, game, () => {}));
}

/** Places with a plano: every place you can be in, in the order they open. */
function planoPlaces(sim: SimWorld): AreaId[] {
  return GUIA_CHAIN.filter((a) => sim.areaOpen(a));
}

// --- the plano ---------------------------------------------------------------------

const DOOR_SERVED: PaletteName = 'grassDk';
const DOOR_ASKING: PaletteName = 'orange';

/** Pencil colours of the standard circuits (on paper). */
const PENCILS: readonly PaletteName[] = ['blue', 'teja', 'leaf', 'lilacDk', 'brown', 'navy', 'pink', 'olive', 'asphalt'];

/** Ground key (world/map.ts) to guide colours. */
function groundColor(ch: string, s: number): PaletteName | null {
  switch (ch) {
    case '#':
    case '-':
    case '|':
    case 'z':
    case 'Z':
      return 'paper';
    case '.':
      return s >= 2 ? 'bone' : 'paper';
    case 'B':
      // At 1 px a tile blocks have no edge: a darker cream instead.
      return s >= 2 ? 'cream' : 'creamDk';
    case 'g':
    case 'f':
    case 'v':
      return 'lime';
    case 'p':
    case 's':
      return 'tile';
    case 'W':
    case 'w':
      return 'celeste';
    case 'R':
      return 'stone';
    case 'x':
      return 'bone';
    case 'k':
    case 'o':
      return 'fog';
    case 'M':
    case 'C':
      return 'tileDk';
    default:
      return 'bone';
  }
}

/** Tiles per plano pixel: 2 px a tile for barrios and the small places, 1 for countries. */
const scaleOf = (r: TileRect): number => (r.w <= 96 && r.h <= 64 ? 2 : 1);

function areaRectOf(sim: SimWorld, a: AreaId): TileRect {
  return sim.location.areas.find((x) => x.id === a)!.rect;
}

/** Bake a place's ground once: streets white, blocks cream with an ink edge, parks green, water blue. */
function bakePlano(scene: Phaser.Scene, sim: SimWorld, a: AreaId): string {
  const key = `guia-plano-${a}`;
  if (scene.textures.exists(key)) return key;
  const r = areaRectOf(sim, a);
  const s = scaleOf(r);
  const canvas = document.createElement('canvas');
  canvas.width = r.w * s;
  canvas.height = r.h * s;
  const ctx = canvas.getContext('2d')!;
  const fill = (c: PaletteName, x: number, y: number, w: number, h: number) => {
    const [cr, cg, cb] = hexToRgb(PALETTE[c]);
    ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
    ctx.fillRect(x, y, w, h);
  };
  const ground = sim.location.ground;
  for (let y = 0; y < r.h; y++) {
    const row = ground[r.y + y] ?? '';
    for (let x = 0; x < r.w; x++) fill(groundColor(row[r.x + x] ?? 'M', s) ?? 'bone', x * s, y * s, s, s);
  }
  // Block edges in ink (at 2 px a tile; at 1 px they would be all edge).
  if (s >= 2) {
    const [cr, cg, cb] = hexToRgb(PALETTE.tileLn);
    ctx.strokeStyle = `rgb(${cr},${cg},${cb})`;
    ctx.lineWidth = 1;
    for (const b of sim.location.blocks) {
      if (b.x < r.x || b.y < r.y || b.x + b.w > r.x + r.w || b.y + b.h > r.y + r.h) continue;
      ctx.strokeRect((b.x - r.x) * s + 0.5, (b.y - r.y) * s + 0.5, b.w * s - 1, b.h * s - 1);
    }
  }
  scene.textures.addCanvas(key, canvas);
  return key;
}

/** A dashed pencil line along a closed loop (solid: someone walks it). */
function pencil(g: Phaser.GameObjects.Graphics, pts: { x: number; y: number }[], color: PaletteName, solid: boolean, alpha = 1): void {
  if (pts.length < 2) return;
  g.lineStyle(1, C(color), alpha);
  const dash = 3;
  const gap = 2;
  let on = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % pts.length]!;
    if (solid) {
      g.lineBetween(p.x, p.y, q.x, q.y);
      continue;
    }
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    for (let d = 0; d < len; ) {
      const phase = on % (dash + gap);
      const step = Math.min(len - d, phase < dash ? dash - phase : dash + gap - phase);
      if (phase < dash) {
        const k0 = d / len;
        const k1 = (d + step) / len;
        g.lineBetween(p.x + (q.x - p.x) * k0, p.y + (q.y - p.y) * k0, p.x + (q.x - p.x) * k1, p.y + (q.y - p.y) * k1);
      }
      d += step;
      on += step;
    }
  }
}

/** A tiny star (7x6): filled when earned. */
function star(g: Phaser.GameObjects.Graphics, x: number, y: number, on: boolean): void {
  const rows = ['...x...', '..xxx..', 'xxxxxxx', '.xxxxx.', '.xx.xx.', 'x.....x'];
  g.fillStyle(C(on ? 'orange' : 'fog'), 1);
  rows.forEach((row, j) => [...row].forEach((ch, i) => ch === 'x' && g.fillRect(x + i, y + j, 1, 1)));
}

/** Graphics have no bounds: Modal.fit() measures the body by `frame`. */
function boundedGraphics(scene: Phaser.Scene, frame: Phaser.GameObjects.Rectangle): Phaser.GameObjects.Graphics {
  return Object.assign(scene.add.graphics(), { getBounds: () => frame.getBounds() });
}

/** Cut a line of text to `max` px with an ellipsis. */
export function fitText(s: string, max: number): string {
  if (measureText(s) <= max) return s;
  let out = s;
  while (out.length > 1 && measureText(`${out}…`) > max) out = out.slice(0, -1);
  return `${out.trimEnd()}…`;
}

/** Width of the side column (circuits, crew, actions). */
const SIDE_W = 196;

const placeName = (a: AreaId) => t(`area.${a}` as StringKey);

/** Doors of a place by how they are served: on someone's route, on a circuit nobody walks, on no circuit at all. */
function doorStates(sim: SimWorld, a: AreaId, circuits: readonly Circuit[]): Map<number, 'served' | 'asking' | 'none'> {
  const served = new Set<number>();
  for (const e of sim.employees) if (e.area === a && e.route) for (const id of e.eligible) served.add(id);
  const onCircuit = new Set<number>(served);
  for (const c of circuits) for (const id of c.doors) onCircuit.add(id);
  const out = new Map<number, 'served' | 'asking' | 'none'>();
  for (const c of sim.clients) {
    if (c.area !== a || c.status === 'locked') continue;
    out.set(c.id, served.has(c.id) ? 'served' : onCircuit.has(c.id) ? 'asking' : 'none');
  }
  return out;
}

/**
 * La Guía: opens on the place you stand in (or the one the map asked for),
 * with a pager over every place you can be in.
 */
export function openGuia(scene: Phaser.Scene, game: GameApi, onClose: () => void): Modal {
  const sim = game.sim;
  const area: AreaId = nextPlace ?? sim.area;
  nextPlace = null;
  // The page: the plano (and its legend), the side column beside it.
  const r0 = areaRectOf(sim, area);
  const w = Math.min(viewSize(scene).width - 8, 4 + Math.max(r0.w * scaleOf(r0), 150) + 10 + SIDE_W + 6);
  const modal: Modal = new Modal(scene, t('guia.title', { place: placeName(area) }), w, 200, (m) => build(m), onClose);

  /** The title sign is drawn once: on paging, reopen on the new place. */
  function page(to: AreaId): void {
    if (to === area) return;
    nextPlace = to;
    modal.close();
    openMenu(scene, 'guia', () => openGuia(scene, game, () => {}));
  }

  function build(m: Modal): void {
    const places = planoPlaces(sim);
    if (!places.includes(area)) places.push(area);
    const k = places.indexOf(area);

    // Header: < place > and its five stars; the map on the right.
    let x = 4;
    m.button(x, 0, 12, '<', () => page(places[(k + places.length - 1) % places.length]!), places.length > 1);
    x += 16;
    const nm = m.text(x, 2, placeName(area), area === sim.area ? 'yellow' : 'bone');
    x += Math.ceil(nm.width) + 4;
    m.button(x, 0, 12, '>', () => page(places[(k + 1) % places.length]!), places.length > 1);
    x += 18;
    const sg = scene.add.graphics();
    m.add(sg);
    const st = starList(sim, area);
    STAR_KEYS.forEach((key, i) => star(sg, x + i * 9, 3, st[key]));
    const mapText = t('guia.map');
    const mw = measureText(mapText) + 12;
    m.button(w - 4 - mw, 0, mw, mapText, () => {
      modal.close();
      openMenu(scene, 'map', () => {});
    });

    // The plano.
    const r = areaRectOf(sim, area);
    const s = scaleOf(r);
    const pw = r.w * s;
    const ph = r.h * s;
    const px = 4;
    const py = 16;
    const frame = scene.add.rectangle(px - 1, py - 1, pw + 2, ph + 2, C('ink'), 0).setOrigin(0);
    m.add(scene.add.rectangle(px + 1, py + 1, pw + 1, ph + 1, C('ink'), 0.35).setOrigin(0));
    m.add(scene.add.image(px, py, bakePlano(scene, sim, area)).setOrigin(0));
    const g = boundedGraphics(scene, frame);
    m.add(frame, g);
    g.lineStyle(1, C('ink'), 1).strokeRect(px - 0.5, py - 0.5, pw + 1, ph + 1);
    const at = (v: { x: number; y: number }) => ({ x: Math.round(px + (v.x / TILE - r.x) * s) + 0.5, y: Math.round(py + (v.y / TILE - r.y) * s) + 0.5 });

    // Fenced districts (not open yet): hatched.
    for (const c of sim.closedRects()) {
      const q = c.rect;
      const x0 = Math.max(q.x, r.x);
      const y0 = Math.max(q.y, r.y);
      const x1 = Math.min(q.x + q.w, r.x + r.w);
      const y1 = Math.min(q.y + q.h, r.y + r.h);
      if (x1 <= x0 || y1 <= y0) continue;
      g.fillStyle(C('fog'), 0.55).fillRect(px + (x0 - r.x) * s, py + (y0 - r.y) * s, (x1 - x0) * s, (y1 - y0) * s);
    }

    // Circuits: one pencil each, solid when someone walks it.
    const circuits = standardCircuits(sim, area);
    const here = sim.employeesIn(area);
    const onCircuit = (c: Circuit) => here.filter((e) => e.circuit === c.id && e.route).length;
    circuits.forEach((c, i) => pencil(g, c.points.map(at), PENCILS[i % PENCILS.length]!, onCircuit(c) > 0, onCircuit(c) > 0 ? 1 : 0.7));
    // Routes recorded by hand (a ruta de autor, one on trial, Villa's first loops): red pencil.
    const trialEmp = sim.trial && sim.trial.area === area ? sim.trial.employee : null;
    for (const e of here) if (e.route && e.circuit === null) pencil(g, e.route.map(at), e.id === trialEmp ? 'orange' : 'red', true);

    // Doors: a dot each, by how they are served.
    const doors = doorStates(sim, area, circuits);
    let noService = 0;
    for (const c of sim.clients) {
      if (c.area !== area) continue;
      const d = doors.get(c.id);
      const p = at(c.door);
      // A door whose client hasn't heard of you yet: a pencil dot.
      if (!d) {
        g.fillStyle(C('stone'), 1).fillRect(Math.floor(p.x), Math.floor(p.y), 1, 1);
        continue;
      }
      const x0 = Math.floor(p.x);
      const y0 = Math.floor(p.y);
      if (d === 'none') {
        noService++;
        g.fillStyle(C('red'), 1).fillRect(x0 - 1, y0 - 1, 1, 1).fillRect(x0 + 1, y0 - 1, 1, 1).fillRect(x0, y0, 1, 1).fillRect(x0 - 1, y0 + 1, 1, 1).fillRect(x0 + 1, y0 + 1, 1, 1);
      } else g.fillStyle(C(d === 'served' ? DOOR_SERVED : DOOR_ASKING), 1).fillRect(x0 - 1, y0 - 1, 3, 3);
    }

    // Robots: moving squares in their circuit's colour; you: @.
    for (const e of here) {
      const p = at(e.walker.pos);
      const ci = circuits.findIndex((c) => c.id === e.circuit);
      const col: PaletteName = ci >= 0 ? PENCILS[ci % PENCILS.length]! : 'red';
      const x0 = Math.floor(p.x);
      const y0 = Math.floor(p.y);
      if (e.id === trialEmp) g.fillStyle(C('yellow'), 1).fillRect(x0 - 3, y0 - 3, 7, 7);
      g.fillStyle(C('ink'), 1).fillRect(x0 - 2, y0 - 2, 5, 5);
      g.fillStyle(C(col), 1).fillRect(x0 - 1, y0 - 1, 3, 3);
    }
    if (sim.area === area) {
      const p = at(sim.walker.pos);
      const you = label(scene, 0, 0, '@', 'red');
      you.setPosition(Math.round(p.x - you.width / 2), Math.round(p.y - 6));
      m.add(scene.add.rectangle(you.x - 1, you.y + 1, you.width + 2, 8, C('paper'), 0.85).setOrigin(0), you);
    }

    // Legend under the plano, flowed into its width.
    const items: [string, (lx: number, ly: number) => void][] = [
      [t('guia.legend.served'), (lx, ly) => g.fillStyle(C(DOOR_SERVED), 1).fillRect(lx, ly, 3, 3)],
      [t('guia.legend.asking'), (lx, ly) => g.fillStyle(C(DOOR_ASKING), 1).fillRect(lx, ly, 3, 3)],
      [t('guia.legend.none'), (lx, ly) => g.fillStyle(C('red'), 1).fillRect(lx, ly, 1, 1).fillRect(lx + 2, ly, 1, 1).fillRect(lx + 1, ly + 1, 1, 1).fillRect(lx, ly + 2, 1, 1).fillRect(lx + 2, ly + 2, 1, 1)],
      [t('guia.legend.robot'), (lx, ly) => g.fillStyle(C('ink'), 1).fillRect(lx - 1, ly - 1, 5, 5).fillStyle(C('blue'), 1).fillRect(lx, ly, 3, 3)],
      [`@ ${t('guia.legend.you')}`, () => {}],
    ];
    const legendW = Math.max(pw, 150);
    let lx = px;
    let ly = py + ph + 5;
    for (const [txt, mark] of items) {
      const isYou = txt.startsWith('@');
      const iw = (isYou ? 0 : 6) + measureText(txt) + 8;
      if (lx > px && lx + iw > px + legendW) {
        lx = px;
        ly += 10;
      }
      if (!isYou) mark(lx + 1, ly + 3);
      m.text(lx + (isYou ? 0 : 6), ly, txt, isYou ? 'red' : 'fog');
      lx += iw;
    }

    // The side: circuits, crew, meter, the ruta de autor.
    const sx = px + legendW + 10;
    const sw = w - sx - 6;
    let y = py - 1;
    m.text(sx, y, t('guia.routes'), 'yellow');
    y += 11;
    m.add(scene.add.rectangle(sx, y - 1, sw, 1, C('tileLn')).setOrigin(0));
    y += 2;
    const right = (yy: number, s2: string, col: PaletteName) => {
      const o = m.text(0, yy, s2, col);
      o.x = sx + sw - Math.ceil(o.width);
    };
    const maxRows = 8;
    if (circuits.length === 0) {
      m.text(sx, y, t('guia.noCircuits'), 'stone');
      y += 10;
    }
    circuits.slice(0, circuits.length > maxRows ? maxRows - 1 : maxRows).forEach((c, i) => {
      g.fillStyle(C(PENCILS[i % PENCILS.length]!), 1).fillRect(sx, y + 4, 6, 2);
      const n = onCircuit(c);
      m.text(sx + 9, y, `${t('guia.circuit', { n: i + 1 })} · ${t('guia.doors', { n: c.doors.length })}`, n > 0 ? 'bone' : 'fog');
      right(y, n > 1 ? t('guia.inUseN', { n }) : n === 1 ? t('guia.inUse') : t('guia.free'), n > 0 ? 'grass' : 'stone');
      y += 10;
    });
    if (circuits.length > maxRows) {
      m.text(sx + 9, y, t('guia.more', { n: circuits.length - (maxRows - 1) }), 'stone');
      y += 10;
    }
    // The ruta de autor: its stars, its gain, or on trial.
    const author = here.find((e) => e.author) as (Employee & { author: { stars: 1 | 2 | 3; gain: number } }) | undefined;
    const ag = scene.add.graphics();
    m.add(ag);
    for (let i = 0; i < 3; i++) star(ag, sx + i * 8, y + 2, author !== undefined && i < author.author.stars);
    m.text(sx + 26, y, t('star.autor'), author || trialEmp !== null ? 'bone' : 'fog');
    if (trialEmp !== null) right(y, t('guia.onTrial'), 'orange');
    else if (author) right(y, `+${Math.round((sim.authorBonus(author) - 1) * 100)}%`, 'grass');
    else right(y, t('guia.authorNone'), 'stone');
    y += 13;
    m.add(scene.add.rectangle(sx, y - 2, sw, 1, C('tileLn')).setOrigin(0));
    y += 1;

    // Crew, meter, doors without service.
    const dm = sim.demand.of(area);
    m.text(sx, y, t('guia.crew', { n: here.length, m: sim.slotsIn(area) }), 'bone');
    y += 10;
    const pct = Math.round(dm.atendida * 100);
    m.text(sx, y, t('guia.atendida', { n: pct }), 'bone');
    const bx = sx + 70;
    const bw2 = Math.max(20, sw - 70);
    g.fillStyle(C('ink'), 1).fillRect(bx, y + 2, bw2, 5);
    g.fillStyle(C('bone'), 1).fillRect(bx + 1, y + 3, bw2 - 2, 3);
    g.fillStyle(C(pct >= 50 ? 'grass' : pct >= 25 ? 'orange' : 'red'), 1).fillRect(bx + 1, y + 3, Math.round((bw2 - 2) * dm.atendida), 3);
    y += 10;
    m.text(sx, y, noService > 0 ? t('guia.noService', { n: noService }) : t('guia.noServiceNone'), noService > 0 ? 'red' : 'grass');
    y += 13;
    m.add(scene.add.rectangle(sx, y - 2, sw, 1, C('tileLn')).setOrigin(0));
    y += 2;

    // M5a: the capability rules that apply here, one short line each.
    const rules = sim.infraBought(area) ? ruleLines(sim, area) : [];
    if (rules.length > 0) {
      m.text(sx, y, t('rule.title'), 'yellow');
      y += 10;
      for (const r of rules) {
        m.text(sx + 4, y, fitText(r.long, sw - 4), 'bone');
        y += 10;
      }
      y += 3;
      m.add(scene.add.rectangle(sx, y - 2, sw, 1, C('tileLn')).setOrigin(0));
      y += 2;
    }
    // Canils on the plano: a brown fenced square in each plaza that has one.
    if (sim.caps.bought('caniles', area))
      for (const c of sim.caps.canilsIn(area)) {
        const a0 = at({ x: c.x, y: c.y });
        const a1 = at({ x: c.x + c.w, y: c.y + c.h });
        g.lineStyle(1, C('brownDk'), 1).strokeRect(Math.floor(a0.x), Math.floor(a0.y), Math.max(2, Math.round(a1.x - a0.x)), Math.max(2, Math.round(a1.y - a0.y)));
      }

    // The trial's countdown, wherever it runs.
    const tr = sim.trial;
    if (tr) {
      const left = Math.ceil(sim.trialLeft());
      m.text(sx, y, tr.area === area ? t('guia.trial', { s: left }) : t('guia.trialElse', { place: placeName(tr.area), s: left }), 'orange');
      y += 10;
      const k2 = 1 - sim.trialLeft() / 60;
      g.fillStyle(C('ink'), 1).fillRect(sx, y, sw, 5);
      g.fillStyle(C('bone'), 1).fillRect(sx + 1, y + 1, sw - 2, 3);
      g.fillStyle(C('orange'), 1).fillRect(sx + 1, y + 1, Math.round((sw - 2) * Math.min(1, k2)), 3);
      y += 9;
    }

    // [Grabar ruta de autor] here; [Ir a grabar] from anywhere else.
    if (area === sim.area) {
      const ok = sim.canRecordAuthor(area);
      m.button(sx, y, sw, t('guia.record'), () => {
        const e = sim.authorCandidate(area);
        if (!e) return;
        modal.close();
        game.startRecording(e.id, true);
      }, ok, 'red');
      y += 15;
      const why = ok
        ? t('guia.recordHelp')
        : sim.trial
          ? t('guia.why.trial')
          : !sim.infraBought(area) || !sim.local.goalDone(area)
            ? t('guia.why.inaug', { place: placeName(area) })
            : here.length === 0
              ? t('guia.why.robot')
              : '';
      if (why) m.text(sx, y, wrap(why, sw), ok ? 'fog' : 'stone');
    } else {
      const ok = canTravelNow(sim) && sim.areaOpen(area);
      m.button(sx, y, sw, t('guia.goRecord'), () => {
        modal.close();
        sfx.play('call');
        game.travel(area);
      }, ok, 'navy');
      y += 15;
      if (!canTravelNow(sim)) m.text(sx, y, wrap(t('guia.why.stop'), sw), 'stone');
      else m.text(sx, y, wrap(t('guia.recordHelp'), sw), 'fog');
    }
  }

  return modal;
}
