import Phaser from 'phaser';
import { viewSize } from '../view';
import { TEX } from '../art/textures';
import { sfx } from '../audio/sfx';
import { STAGE, STAGES, placeCost } from '../config/stages';
import { FIRU_COUNTRIES, UPGRADES, firuId, isCloneLine, isFiru, upgradeCost, upgradeDef, type FiruId, type UpgradeId } from '../config/upgrades';
import { t, type StringKey } from '../i18n/strings';
import { employeeSlots, incomePerMinute } from '../sim/clients';
import { estimateGainPerMin } from '../sim/estimate';
import type { SimWorld } from '../sim/world';
import { standardOn } from './Celu';
import { DEVICES_BUILT, type DeviceId } from '../config/devices';
import { C, capture, label, wrap } from './kit';
import { cardRects, drawNotebook, drawShape, inkDot } from './paper';
import { money, upgradeInfo } from './upgradeInfo';
import { node as progressionNode } from '../config/progression';
import { infraCost } from '../config/local';
import { capDesc, capMove, capName, nodeName, partDesc, stepName, partIcon, partName, SERIE_A } from './tree';
import type { PaletteName } from '../art/palette';
import type { AreaId } from '../config/stages';

/**
 * Bottom bar: a dog-walker's notebook with a fixed handful of tabs that never
 * grows. Imperio acts directly; Paseo / Servicios / Equipo each open a list (a
 * notebook page) above the bar with one row per item: name, level, price. The
 * active tab is underlined in red; a red ink dot says something in there is
 * affordable. The next-stage gate is a small label in the bottom-right corner.
 * Hovering a row shows what it does and roughly how much it adds per minute.
 */

/** Bar height, tab padding, list rows. */
const BAR_H = 15;
const TAB_PAD = 5;
const ROW_H = 12;
const DRAWER_W = 172;
/** Space above the bottom edge of the screen. */
const MARGIN = 3;

type GroupId = 'paseo' | 'servicios' | 'equipo';
type TabId = GroupId | 'empire';
/**
 * 'catchup' buys, in one click, what's left of the upgrades of closed eras.
 * 'firu' stands for the eleven Firulaisear purchases (one per country): it
 * buys the cheapest one you can (the world map has them country by country).
 */
type RowId = UpgradeId | 'staff' | 'catchup' | 'firu' | 'device';

/** Which list each upgrade lives in. Anything not listed falls back by kind. */
const GROUP_OF: Partial<Record<UpgradeId, GroupId>> = {
  zapatillas: 'paseo',
  correas: 'paseo',
  premios: 'paseo',
  silbato: 'paseo',
  propinas: 'paseo',
  volantes: 'paseo',
  reputacion: 'paseo',
  mochila: 'equipo',
  capacitacion: 'equipo',
  coordinador: 'equipo',
  bicicleta: 'equipo',
  vip: 'servicios',
  tarifa: 'servicios',
  galpon: 'equipo',
  fabrica: 'equipo',
  clonacion: 'servicios',
  cohete: 'servicios',
  domo: 'servicios',
  combustible: 'servicios',
};

/** The icon of a row (several upgrades share one). */
const iconOf = (id: RowId, stage: number): string =>
  id === 'domo' ? 'marte' :
  id === 'catchup' ? 'stage' : id === 'device' ? 'celu' : id === 'staff' && robotEra(stage) ? 'robot' : id === 'firu' ? 'firu' : isCloneLine(id) ? 'clonLine' : id;

/**
 * The device ladder (07 §4.4): the next step on offer (celu, guía, compu,
 * oficina), or null while the next one is locked or every step is owned.
 */
function nextDevice(sim: SimWorld): DeviceId | null {
  const id = DEVICES_BUILT.find((d) => !sim.hasDevice(d));
  if (!id) return null;
  const r = sim.canBuyDevice(id);
  return r === 'ok' || r === 'money' ? id : null;
}

/** El celu keeps its own strings (celu.*); the rest are dev.<id>. */
const deviceName = (id: DeviceId): string => (id === 'celu' ? t('celu.title') : t(`dev.${id}` as StringKey));
const deviceDesc = (id: DeviceId): string => (id === 'celu' ? t('celu.desc') : t(`dev.${id}.desc` as StringKey));

/** A list's rows as a signature (the device row changes with the step on offer). */
const rowsSig = (sim: SimWorld, rows: { id: RowId; locked: boolean }[]): string =>
  rows.map((r) => `${r.id}${r.id === 'device' ? nextDevice(sim) : ''}${r.locked ? '?' : ''}`).join(',');

/** Firulaisear purchases still to make in inaugurated countries, cheapest first. */
function firuOpen(sim: SimWorld): FiruId[] {
  const b = sim.business;
  return FIRU_COUNTRIES.map(firuId)
    .filter((id) => b.upgrades[id] === 0 && sim.canBuy(id) !== 'locked')
    .sort((a, z) => upgradeCost(a, 0) - upgradeCost(z, 0));
}

/**
 * Eras close: once the business is two stages past an upgrade's stage (from
 * the Robots era on), that upgrade leaves the lists. Its levels keep working;
 * it just isn't what moves the needle any more.
 */
const retired = (upgradeStage: number, stage: number): boolean => stage >= STAGE.robots && upgradeStage + 2 < stage;
/**
 * From the Robots era the team is robots: the tab, its staff row and the panel say
 * "Robots", and the gear for people (mochila, capacitación, coordinador, bici) leaves
 * the bar (it keeps working).
 */
const robotEra = (stage: number): boolean => stage >= STAGE.robots;
const humanGear = (u: { stage: number }, group: GroupId, stage: number): boolean =>
  group === 'equipo' && robotEra(stage) && u.stage < STAGE.robots;
/** String key prefix for a tab: shop.equipo becomes shop.robots in the robot era. */
const shopKey = (id: TabId, stage: number): string => (id === 'equipo' && robotEra(stage) ? 'shop.robots' : `shop.${id}`);
const closed = (u: { stage: number }, group: GroupId, stage: number): boolean => retired(u.stage, stage) || humanGear(u, group, stage);

/**
 * Upgrades of closed eras still not finished (they keep working: zapatillas still
 * speed you up). They leave the list, but a single "ponerte al día" row buys them.
 */
function pending(sim: SimWorld, group: GroupId): UpgradeId[] {
  const b = sim.business;
  return UPGRADES.filter((u) => groupOf(u.id) === group && u.stage <= b.stage && closed(u, group, b.stage) && b.upgrades[u.id] < sim.maxLevel(u.id)).map((u) => u.id);
}

/** What every pending level costs together. */
function pendingCost(sim: SimWorld, ids: UpgradeId[]): number {
  let sum = 0;
  for (const id of ids) for (let l = sim.business.upgrades[id]; l < sim.maxLevel(id); l++) sum += upgradeCost(id, l);
  return sum;
}

const groupOf = (id: UpgradeId): GroupId => GROUP_OF[id] ?? (upgradeDef(id).kind === 'service' ? 'servicios' : 'paseo');

const TAB_ICON: Record<TabId, string> = {
  paseo: 'zapatillas',
  servicios: 'paseoLargo',
  equipo: 'staff',
  empire: 'empire',
};

interface Tab {
  id: TabId;
  hit: Phaser.GameObjects.Zone;
  icon: Phaser.GameObjects.Image;
  text: Phaser.GameObjects.Text;
  x: number;
  w: number;
  dot: boolean;
}

interface Row {
  id: RowId;
  locked: boolean;
  bg: Phaser.GameObjects.Rectangle;
  icon: Phaser.GameObjects.Image;
  name: Phaser.GameObjects.Text;
  level: Phaser.GameObjects.Text;
  cost: Phaser.GameObjects.Text;
  dot: boolean;
}

interface Drawer {
  group: GroupId;
  signature: string;
  x: number;
  top: number;
  h: number;
  page: Phaser.GameObjects.Graphics;
  /** Red ink dots in the margin, redrawn every frame. */
  dots: Phaser.GameObjects.Graphics;
  frame: Phaser.GameObjects.Zone;
  title: Phaser.GameObjects.Text;
  rows: Row[];
}

/** The gate's card: what the next stage asks for, ticked when done; its parts are bought here. */
const CARD_W = 200;

interface CardRow {
  /** Progression node id: 'infra:caballito', 'part:clones:pabellon'. */
  id: string;
  bg: Phaser.GameObjects.Rectangle;
  icon: Phaser.GameObjects.Image;
  name: Phaser.GameObjects.Text;
  right: Phaser.GameObjects.Text;
  /** A button drawn behind the right column ("Firmar"). */
  deco: Phaser.GameObjects.Graphics | null;
}

interface GateCard {
  signature: string;
  x: number;
  top: number;
  page: Phaser.GameObjects.Graphics;
  frame: Phaser.GameObjects.Zone;
  title: Phaser.GameObjects.Text;
  rows: CardRow[];
}

/** The next-stage gate: a small label in the bottom-right corner, like a vet's sign. */
interface Gate {
  g: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Image;
  text: Phaser.GameObjects.Text;
  hit: Phaser.GameObjects.Zone;
  x: number;
  y: number;
  w: number;
  over: boolean;
}

export class UpgradeBar {
  get expanded(): boolean { return !!this.drawer || !!this.card; }
  private tabs: Tab[] = [];
  private signature = '';
  private drawer: Drawer | null = null;
  private card: GateCard | null = null;
  private hoverCard: CardRow | null = null;
  private bar: Phaser.GameObjects.Graphics;
  private gate: Gate;
  private tip: Phaser.GameObjects.Container;
  private tipG: Phaser.GameObjects.Graphics;
  private tipText: Phaser.GameObjects.Text;
  private hoverTab: Tab | null = null;
  private hoverRow: Row | null = null;
  private screen = { width: 0, height: 0 };
  /** Top edge of the bar (the HUD stacks things above it). */
  y = 0;
  /** Left and right ends of the bar. */
  left = 0;
  right = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly sim: () => SimWorld | null,
    private readonly openStaff: () => void,
    private readonly openEmpire: () => void,
  ) {
    this.bar = scene.add.graphics();
    this.tipG = scene.add.graphics();
    this.tipText = label(scene, 0, 0, '', 'ink').setOrigin(0, 1);
    this.tip = scene.add.container(0, 0, [this.tipG, this.tipText]).setDepth(160).setVisible(false);
    const gate: Gate = {
      g: scene.add.graphics(),
      icon: scene.add.image(0, 0, TEX.icon('stage')),
      text: label(scene, 0, 0, '', 'ink'),
      hit: scene.add.zone(0, 0, 10, 10).setOrigin(0).setInteractive(),
      x: 0,
      y: 0,
      w: 0,
      over: false,
    };
    gate.hit.on('pointerover', () => (gate.over = true));
    gate.hit.on('pointerout', () => (gate.over = false));
    gate.hit.on('pointerdown', () => {
      capture(scene);
      this.clickGate();
    });
    this.gate = gate;
    // A click anywhere that isn't the bar or the open list closes the list.
    scene.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.drawer && over.length === 0) this.closeDrawer();
      if (this.card && over.length === 0) this.closeCard();
    });
  }

  // --- what to show ------------------------------------------------------------------

  private wantedTabs(sim: SimWorld): TabId[] {
    const b = sim.business;
    const ids: TabId[] = [];
    for (const g of ['paseo', 'servicios', 'equipo'] as GroupId[]) if (this.rowsFor(sim, g).some((r) => !r.locked)) ids.push(g);
    if (b.stage >= STAGE.nordelta) ids.push('empire');
    return ids;
  }

  /** Open items first (maxed ones last), then a peek at the next stage's. */
  private rowsFor(sim: SimWorld, group: GroupId): { id: RowId; locked: boolean }[] {
    const b = sim.business;
    const open: { id: RowId; locked: boolean; maxed: boolean }[] = [];
    const next: { id: RowId; locked: boolean }[] = [];
    if (group === 'equipo') {
      if (b.stage >= STAGE.empleados) open.push({ id: 'staff', locked: false, maxed: false });
      else if (b.stage + 1 === STAGE.empleados) next.push({ id: 'staff', locked: true });
      // The device ladder: El celu from LA LÍNEA, then La Guía, La compu, La oficina.
      if (nextDevice(sim)) open.push({ id: 'device', locked: false, maxed: false });
    }
    if (pending(sim, group).length > 0) open.push({ id: 'catchup', locked: false, maxed: false });
    if (group === 'servicios' && b.stage >= STAGE.clones && firuOpen(sim).length > 0) open.push({ id: 'firu', locked: false, maxed: false });
    if (group === 'servicios' && b.stage + 1 === STAGE.clones) next.push({ id: 'firu', locked: true });
    for (const u of UPGRADES) {
      if (isFiru(u.id)) continue;
      if (groupOf(u.id) !== group) continue;
      if (closed(u, group, b.stage)) continue;
      if (u.stage <= b.stage) {
        if (u.kind === 'service' && b.upgrades[u.id] > 0) continue;
        const maxed = u.kind === 'level' && b.upgrades[u.id] >= sim.maxLevel(u.id);
        open.push({ id: u.id, locked: false, maxed });
      } else if (u.stage === b.stage + 1) {
        next.push({ id: u.id, locked: true });
      }
    }
    open.sort((a, b2) => Number(a.maxed) - Number(b2.maxed));
    return [...open.map(({ id, locked }) => ({ id, locked })), ...next];
  }

  // --- tabs ----------------------------------------------------------------------------

  private rebuildTabs(ids: TabId[]): void {
    for (const tab of this.tabs) [tab.hit, tab.icon, tab.text].forEach((o) => o.destroy());
    this.tabs = [];
    this.hoverTab = null;
    for (const id of ids) {
      const robo = id === 'equipo' && robotEra(this.sim()?.business.stage ?? 0);
      const icon = this.scene.add.image(0, 0, TEX.icon((robo ? 'robot' : TAB_ICON[id]) as never));
      const text = label(this.scene, 0, 0, '', 'ink');
      const hit = this.scene.add.zone(0, 0, 10, BAR_H).setOrigin(0).setInteractive();
      const tab: Tab = { id, hit, icon, text, x: 0, w: 0, dot: false };
      hit.on('pointerover', () => (this.hoverTab = tab));
      hit.on('pointerout', () => this.hoverTab === tab && (this.hoverTab = null));
      hit.on('pointerdown', () => {
        capture(this.scene);
        this.clickTab(tab);
      });
      this.tabs.push(tab);
    }
    if (this.drawer && !ids.includes(this.drawer.group)) this.closeDrawer();
  }

  layout(width: number, height: number): void {
    this.screen = { width, height };
    if (this.drawer) this.openDrawer(this.drawer.group);
  }

  /** Tabs side by side, centred (left of the gate label when they'd touch). */
  private place(): void {
    const { width, height } = this.screen;
    this.y = height - BAR_H - MARGIN;
    for (const tab of this.tabs) tab.w = TAB_PAD + 11 + 3 + tab.text.width + TAB_PAD + 1;
    const total = this.tabs.reduce((a, tb) => a + tb.w, 0) + 4;
    const gate = this.gate;
    gate.w = gate.text.visible ? 4 + 11 + 2 + gate.text.width + 5 : 0;
    gate.x = width - MARGIN - 1 - gate.w;
    let left = Math.round((width - total) / 2);
    if (gate.w > 0 && left + total + 6 > gate.x) left = gate.x - 6 - total;
    gate.y = this.y + 1;
    if (left < MARGIN + 1) {
      // No room side by side: the gate climbs above the bar's right end.
      left = Math.max(MARGIN + 1, Math.round((width - total) / 2));
      gate.y = this.y - BAR_H - 2;
    }
    this.left = left;
    this.right = left + total;
    let x = left + 3;
    for (const tab of this.tabs) {
      tab.x = x;
      tab.hit.setPosition(x, this.y).setSize(tab.w, BAR_H);
      if (tab.hit.input) tab.hit.input.hitArea.setSize(tab.w, BAR_H);
      tab.icon.setPosition(x + TAB_PAD + 5.5, this.y + Math.floor(BAR_H / 2) + 0.5);
      tab.text.setPosition(x + TAB_PAD + 11 + 3, this.y + 3);
      x += tab.w;
    }
  }

  private clickTab(tab: Tab): void {
    const sim = this.sim();
    if (!sim) return;
    if (tab.id === 'empire') {
      this.closeDrawer();
      sfx.play('ui');
      this.openEmpire();
      return;
    }
    sfx.play('ui');
    this.closeCard();
    if (this.drawer?.group === tab.id) this.closeDrawer();
    else this.openDrawer(tab.id);
  }

  private clickGate(): void {
    const sim = this.sim();
    if (!sim || sim.nextStageCost() === null) return;
    this.closeDrawer();
    // Something besides money is missing: the gate's card says what (and sells the parts).
    if (sim.gateMissing().length > 0) {
      sfx.play('ui');
      if (this.card) this.closeCard();
      else this.openCard(sim);
      return;
    }
    this.closeCard();
    if (sim.advance() !== 'ok') this.deny(this.gate.icon);
  }

  // --- the gate's card ---------------------------------------------------------------------

  /** What the next stage's gate asks for besides the previous stage: places and parts. */
  private gateReqs(sim: SimWorld): string[] {
    const next = STAGES[sim.business.stage + 1];
    if (!next) return [];
    return progressionNode(`stage:${next.id}`).requires.filter((r) => !r.startsWith('stage:'));
  }

  /** A requirement's state, for the card's signature and its right column. */
  private reqState(sim: SimWorld, id: string): { done: boolean; right: string; color: PaletteName; buy: 'ok' | 'money' | null } {
    if (sim.nodeDone(id)) return { done: true, right: '', color: 'grassDk', buy: null };
    const [kind, rest = ''] = id.split(/:(.*)/s) as [string, string?];
    if (kind === 'part') {
      const r = sim.canBuyPart(rest);
      // The Serie A card: free; "Firmar" once five places are Cubiertos, else how many are.
      if (rest === SERIE_A) {
        if (r === 'ok') return { done: false, right: t('tree.sign'), color: 'ink', buy: 'ok' };
        const need = sim.missing(id).find((m) => !m.startsWith('stage:'));
        if (need) return { done: false, right: t('tree.needs', { name: capName(need.slice(need.indexOf(':') + 1)) ?? nodeName(need) }), color: 'fog', buy: null };
        const s = sim.serieA();
        return { done: false, right: t('compu.serieA', { n: s.have, m: s.need }), color: 'teja', buy: null };
      }
      if (r === 'ok' || r === 'money') return { done: false, right: `$${money(sim.partPrice(rest))}`, color: r === 'ok' ? 'leaf' : 'stone', buy: r };
      const need = sim.missing(id).find((m) => !m.startsWith('stage:'));
      return { done: false, right: need ? t('tree.needs', { name: capName(need.slice(need.indexOf(':') + 1)) ?? nodeName(need) }) : '', color: 'fog', buy: null };
    }
    if (kind === 'infra') {
      const area = rest as AreaId;
      // Not opened yet: it is bought on the map (say so, with its price, instead of a blank).
      if (!sim.areaOpen(area)) {
        const r = sim.canBuyPlace(area);
        const right = r === 'ok' || r === 'money' ? t('tree.onMap', { cost: money(placeCost(area)) }) : '';
        return { done: false, right, color: r === 'ok' ? 'leaf' : 'stone', buy: null };
      }
      if (area !== 'villa' && !sim.local.goalDone(area)) {
        const g = sim.local.goalProgress(area as Exclude<AreaId, 'villa'>);
        return { done: false, right: t('tree.goalShort', { n: g.points, m: g.need }), color: 'orange', buy: null };
      }
      const r = sim.local.canBuyInfra(area);
      if (r === 'ok' || r === 'money') return { done: false, right: `$${money(infraCost(area as Exclude<AreaId, 'villa'>))}`, color: r === 'ok' ? 'leaf' : 'stone', buy: r };
    }
    return { done: false, right: '', color: 'fog', buy: null };
  }

  private cardSignature(sim: SimWorld): string {
    return this.gateReqs(sim).map((id) => {
      const st = this.reqState(sim, id);
      return `${id}${st.done ? '+' : ''}${st.buy ?? ''}`;
    }).join(',') + `@${sim.business.stage}`;
  }

  private openCard(sim: SimWorld): void {
    this.closeCard();
    const reqs = this.gateReqs(sim);
    if (reqs.length === 0) return;
    const h = 13 + reqs.length * ROW_H + 3;
    const gate = this.gate;
    const x = Phaser.Math.Clamp(Math.round(gate.x + gate.w - CARD_W), 3, this.screen.width - CARD_W - 3);
    const top = gate.y - 4 - h;
    const page = this.scene.add.graphics().setDepth(140);
    drawNotebook(page, x, top, CARD_W, h, 0, true);
    page.fillStyle(C('celeste'), 0.4);
    for (let i = 0; i < reqs.length; i++) page.fillRect(x + 1, top + 12 + (i + 1) * ROW_H, CARD_W - 2, 1);
    page.fillStyle(C('rose'), 0.9).fillRect(x + 1, top + 11, CARD_W - 2, 1);
    const frame = this.scene.add.zone(x, top, CARD_W, h).setOrigin(0).setInteractive().setDepth(140);
    const next = STAGES[sim.business.stage + 1]!;
    const title = label(this.scene, x + 6, top + 2, t('stage.gate', { name: t(`stage.${next.id}` as StringKey) }), 'brickDk').setDepth(141);
    const rows = reqs.map((id, i): CardRow => {
      const y = top + 13 + i * ROW_H;
      const st = this.reqState(sim, id);
      const part = id.startsWith('part:') ? id.slice('part:'.length) : null;
      const bg = this.scene.add.rectangle(x + 4, y, CARD_W - 6, ROW_H - 1, C('cream'), 0).setOrigin(0).setInteractive().setDepth(141);
      // A part's own icon; one without art (the Serie A card) shows the lock until it can be signed.
      const own = part ? TEX.icon(partIcon(part)) : TEX.icon('stage');
      const iconKey = st.done ? TEX.check : this.scene.textures.exists(own) ? own : TEX.icon(st.buy === 'ok' ? 'stage' : 'lock');
      const icon = this.scene.add.image(x + 10, y + 5.5, iconKey).setScale(st.done ? 1 : 0.75).setDepth(142);
      const name = label(this.scene, x + 18, y + 2, part ? partName(part) : nodeName(id), st.done ? 'grassDk' : 'ink').setDepth(142);
      const right = label(this.scene, 0, y + 2, st.right, st.color).setDepth(142);
      right.x = x + CARD_W - 5 - right.width;
      let deco: Phaser.GameObjects.Graphics | null = null;
      if (part === SERIE_A && st.buy === 'ok') {
        // "Firmar": a small paper button in the right column.
        right.x -= 6;
        deco = this.scene.add.graphics().setDepth(141.5);
        drawShape(deco, cardRects(right.x - 4, y, right.width + 8, ROW_H - 2), { fill: 'lime' });
      }
      const row: CardRow = { id, bg, icon, name, right, deco };
      bg.on('pointerover', () => (this.hoverCard = row));
      bg.on('pointerout', () => this.hoverCard === row && (this.hoverCard = null));
      bg.on('pointerdown', () => {
        capture(this.scene);
        this.clickCardRow(row);
      });
      return row;
    });
    this.card = { signature: this.cardSignature(sim), x, top, page, frame, title, rows };
  }

  private closeCard(): void {
    const c = this.card;
    if (!c) return;
    for (const r of c.rows) [r.bg, r.icon, r.name, r.right, r.deco].forEach((o) => o?.destroy());
    c.page.destroy();
    c.frame.destroy();
    c.title.destroy();
    this.card = null;
    this.hoverCard = null;
  }

  /** A part: buy it. A place whose goal is done: inaugurate it from here. */
  private clickCardRow(row: CardRow): void {
    const sim = this.sim();
    if (!sim) return;
    const st = this.reqState(sim, row.id);
    if (st.done) return;
    const [kind, rest = ''] = row.id.split(/:(.*)/s) as [string, string?];
    const r = st.buy !== 'ok' ? 'locked' : kind === 'part' ? sim.buyPart(rest) : kind === 'infra' ? sim.buyInfra(rest as AreaId) : 'locked';
    if (r !== 'ok') this.deny(row.icon);
  }

  private updateCard(sim: SimWorld): void {
    const c = this.card;
    if (!c) return;
    // Rebuilt when a line changes (a part bought, a goal done, money enough); gone with the stage.
    if (this.gateReqs(sim).length === 0) return this.closeCard();
    if (this.cardSignature(sim) !== c.signature) this.openCard(sim);
    for (const r of this.card!.rows) r.bg.setFillStyle(C('cream'), this.hoverCard === r ? 1 : 0);
  }

  private deny(target: Phaser.GameObjects.Components.Transform): void {
    sfx.play('deny');
    this.scene.tweens.add({ targets: target, x: target.x + 2, duration: 40, yoyo: true, repeat: 2 });
  }

  // --- the list ------------------------------------------------------------------------

  private openDrawer(group: GroupId): void {
    this.closeDrawer();
    const sim = this.sim();
    const tab = this.tabs.find((tb) => tb.id === group);
    if (!sim || !tab) return;
    const items = this.rowsFor(sim, group);
    const h = 13 + items.length * ROW_H + 3;
    const x = Phaser.Math.Clamp(Math.round(tab.x + tab.w / 2 - DRAWER_W / 2), 3, this.screen.width - DRAWER_W - 3);
    const top = this.y - 4 - h;
    const page = this.scene.add.graphics().setDepth(140);
    drawNotebook(page, x, top, DRAWER_W, h, 0, true);
    // Ruled lines under every row, the title underlined twice.
    page.fillStyle(C('celeste'), 0.4);
    for (let i = 0; i < items.length; i++) page.fillRect(x + 1, top + 12 + (i + 1) * ROW_H, DRAWER_W - 2, 1);
    page.fillStyle(C('rose'), 0.9).fillRect(x + 1, top + 11, DRAWER_W - 2, 1);
    const dots = this.scene.add.graphics().setDepth(142);
    const frame = this.scene.add.zone(x, top, DRAWER_W, h).setOrigin(0).setInteractive().setDepth(140);
    const title = label(this.scene, x + 6, top + 2, t(shopKey(group, this.sim()?.business.stage ?? 0) as StringKey), 'brickDk').setDepth(141);
    const rows = items.map((it, i): Row => {
      const y = top + 13 + i * ROW_H;
      const bg = this.scene.add.rectangle(x + 4, y, DRAWER_W - 6, ROW_H - 1, C('cream'), 0).setOrigin(0).setInteractive().setDepth(141);
      const icon = this.scene.add.image(x + 10, y + 5.5, this.rowIcon(sim, it.id)).setScale(0.75).setDepth(142);
      const name = label(this.scene, x + 18, y + 2, this.rowName(it.id), 'ink').setDepth(142);
      const level = label(this.scene, 0, y + 2, '', 'asphalt').setDepth(142);
      const cost = label(this.scene, 0, y + 2, '', 'stone').setDepth(142);
      const row: Row = { id: it.id, locked: it.locked, bg, icon, name, level, cost, dot: false };
      bg.on('pointerover', () => (this.hoverRow = row));
      bg.on('pointerout', () => this.hoverRow === row && (this.hoverRow = null));
      bg.on('pointerdown', () => {
        capture(this.scene);
        this.clickRow(row);
      });
      return row;
    });
    this.drawer = { group, signature: rowsSig(sim, items), x, top, h, page, dots, frame, title, rows };
  }

  private closeDrawer(): void {
    const d = this.drawer;
    if (!d) return;
    for (const r of d.rows) [r.bg, r.icon, r.name, r.level, r.cost].forEach((o) => o.destroy());
    d.page.destroy();
    d.dots.destroy();
    d.frame.destroy();
    d.title.destroy();
    this.drawer = null;
    this.hoverRow = null;
  }

  private rowName(id: RowId): string {
    if (id === 'catchup') return t('shop.catchup');
    if (id === 'firu') return t('shop.firu');
    if (id === 'device') {
      const sim = this.sim();
      const dev = sim ? nextDevice(sim) : null;
      return dev ? deviceName(dev) : t('celu.title');
    }
    return id === 'staff' ? t(robotEra(this.sim()?.business.stage ?? 0) ? 'robot.title' : 'auto.title') : t(`up.${id}` as StringKey);
  }

  /** A row's icon: the device's own (props.ts) when its texture exists, else the celu's. */
  private rowIcon(sim: SimWorld, id: RowId): string {
    if (id === 'device') {
      const key = TEX.icon(nextDevice(sim) ?? 'celu');
      return this.scene.textures.exists(key) ? key : TEX.icon('celu');
    }
    return TEX.icon(iconOf(id, sim.business.stage));
  }

  private clickRow(row: Row): void {
    const sim = this.sim();
    if (!sim) return;
    if (row.locked) return this.deny(row.icon);
    if (row.id === 'staff') {
      sfx.play('ui');
      this.closeDrawer();
      this.openStaff();
      return;
    }
    if (row.id === 'device') {
      const dev = nextDevice(sim);
      if (!dev || sim.buyDevice(dev) !== 'ok') this.deny(row.icon);
      return;
    }
    if (row.id === 'firu') {
      // The cheapest country you can Firulaisear now.
      const id = firuOpen(sim).find((x) => sim.canBuy(x) === 'ok');
      if (!id || sim.buy(id) !== 'ok') this.deny(row.icon);
      return;
    }
    if (row.id === 'catchup') {
      // Everything left of the closed eras, cheapest first, as far as the money goes.
      const group = this.drawer?.group;
      if (!group) return;
      let bought = 0;
      for (;;) {
        const ids = pending(sim, group).filter((id) => sim.canBuy(id) === 'ok');
        if (ids.length === 0) break;
        ids.sort((a, z) => upgradeCost(a, sim.business.upgrades[a]) - upgradeCost(z, sim.business.upgrades[z]));
        if (sim.buy(ids[0]!) !== 'ok') break;
        bought++;
      }
      if (bought === 0) this.deny(row.icon);
      return;
    }
    if (sim.buy(row.id) !== 'ok') this.deny(row.icon);
  }

  // --- per frame -----------------------------------------------------------------------

  update(time: number, blocked = false): void {
    if (blocked) {
      this.hoverTab = null;
      this.closeDrawer();
      this.closeCard();
    }
    const sim = this.sim();
    if (!sim) return;
    const ids = this.wantedTabs(sim);
    const sig = ids.join(',') + (robotEra(sim.business.stage) ? ':robots' : '');
    if (sig !== this.signature) {
      this.signature = sig;
      this.rebuildTabs(ids);
    }
    // The list follows purchases (a service bought disappears, maxed goes last).
    if (this.drawer) {
      const items = this.rowsFor(sim, this.drawer.group);
      const dsig = rowsSig(sim, items);
      if (dsig !== this.drawer.signature) this.openDrawer(this.drawer.group);
    }
    const b = sim.business;
    for (const tab of this.tabs) {
      let affordable = 0;
      let text: string;
      if (tab.id === 'empire') {
        affordable = sim.unitsOpen().filter((u) => sim.canBuyUnit(u) === 'ok').length;
        text = t('shop.empire');
      } else {
        affordable = this.rowsFor(sim, tab.id).filter((r) => this.rowState(sim, r.id, r.locked, tab.id as GroupId).affordable).length;
        text = t(shopKey(tab.id, b.stage) as StringKey);
      }
      tab.text.setText(text);
      tab.dot = affordable > 0;
    }
    this.updateGate(sim, time);
    this.place();
    this.drawBar(time);
    if (this.drawer) this.updateRows(sim);
    this.updateCard(sim);
    this.drawTip(sim);
  }

  /** "Abrir: Robots · $1.50B" with a red line filling towards the price; the last stage just says so. */
  private updateGate(sim: SimWorld, time: number): void {
    const b = sim.business;
    const gate = this.gate;
    const cur = STAGES[b.stage]!;
    const next = STAGES[b.stage + 1];
    const cost = sim.nextStageCost();
    const missing = next ? sim.gateMissing() : [];
    let text = next && cost !== null
      ? `${t('stage.gate', { name: t(`stage.${next.id}` as StringKey) })} · $${money(cost)}`
      : `${t(`stage.${cur.id}` as StringKey)} · ${t('stage.last')}`;
    if (missing.length > 0) {
      // "Falta: LA LÍNEA (Caballito)": all of it if it fits, else the first and how many more.
      const all = t('tree.missing', { list: missing.map((m) => stepName(sim, m)).join(', ') });
      gate.text.setText(all);
      text = gate.text.width <= Math.min(240, this.screen.width / 2) ? all : `${t('tree.missing', { list: stepName(sim, missing[0]!) })} +${missing.length - 1}`;
    }
    gate.text.setText(text);
    const locked = missing.length > 0;
    const ready = !locked && cost !== null && b.money >= cost;
    // A part you can buy now, or a place of the gate you can inaugurate: a red dot on the gate.
    const buyable = locked && this.gateReqs(sim).some((id) => this.reqState(sim, id).buy === 'ok');
    const g = gate.g;
    g.clear();
    gate.icon.setVisible(true);
    gate.text.setPosition(gate.x + 4 + 11 + 2, gate.y + 2);
    gate.icon.setPosition(gate.x + 4 + 5.5, gate.y + 6.5 - (ready ? Math.round((Math.sin(time / 160) + 1) / 2) : 0));
    gate.icon.setTexture(TEX.icon(cost === null ? 'star' : locked ? 'lock' : 'stage'));
    gate.hit.setPosition(gate.x - 1, gate.y - 1).setSize(gate.w + 2, BAR_H - 1);
    if (gate.hit.input) gate.hit.input.hitArea.setSize(gate.w + 2, BAR_H - 1);
    const h = BAR_H - 3;
    drawShape(g, cardRects(gate.x, gate.y, gate.w, h), { fill: ready ? 'lime' : (gate.over || this.card) && cost !== null ? 'bone' : 'paper' });
    if (buyable) inkDot(g, gate.x + gate.w - 2, gate.y - 1 + (Math.floor(time / 600) % 6 === 0 ? -1 : 0));
    if (cost !== null && !locked) {
      const f = Math.min(1, b.money / cost);
      g.fillStyle(C('creamDk'), 1).fillRect(gate.x + 2, gate.y + h - 2, gate.w - 4, 1);
      g.fillStyle(C(ready ? 'leaf' : 'red'), 1).fillRect(gate.x + 2, gate.y + h - 2, Math.round((gate.w - 4) * f), 1);
      if (ready) inkDot(g, gate.x + gate.w - 2, gate.y - 1);
    }
    gate.text.setTint(C(cost === null ? 'asphalt' : locked ? 'brickDk' : 'ink'));
  }

  /** The notebook strip: cream paper, a red margin, dividers, the open tab underlined in red. */
  private drawBar(time: number): void {
    const g = this.bar;
    g.clear();
    if (this.tabs.length === 0) return;
    const w = this.right - this.left;
    drawNotebook(g, this.left, this.y, w, BAR_H, 0, true);
    // Ruled line along the bottom.
    g.fillStyle(C('celeste'), 0.45).fillRect(this.left + 1, this.y + BAR_H - 2, w - 2, 1);
    this.tabs.forEach((tab, i) => {
      const open = this.drawer?.group === tab.id;
      if (this.hoverTab === tab && !open) g.fillStyle(C('bone'), 1).fillRect(tab.x, this.y + 1, tab.w, BAR_H - 2);
      if (i > 0) g.fillStyle(C('creamDk'), 1).fillRect(tab.x, this.y + 3, 1, BAR_H - 6);
      if (open) g.fillStyle(C('red'), 1).fillRect(tab.x + 3, this.y + BAR_H - 2, tab.w - 6, 2);
      tab.text.setTint(C(open ? 'brickDk' : 'ink'));
      tab.icon.y = this.y + Math.floor(BAR_H / 2) + 0.5;
      if (tab.dot && !open) inkDot(g, tab.text.x + tab.text.width + 1, this.y + 2 + (Math.floor(time / 600) % 6 === 0 ? -1 : 0));
    });
  }

  private rowState(sim: SimWorld, id: RowId, locked: boolean, group: GroupId): { affordable: boolean; cost: string; level: string; maxed: boolean } {
    const b = sim.business;
    if (id === 'catchup') {
      const ids = pending(sim, group);
      const cost = pendingCost(sim, ids);
      return { affordable: b.money >= cost, cost: `$${money(cost)}`, level: `${ids.length}`, maxed: false };
    }
    if (id === 'firu') {
      const ids = firuOpen(sim);
      if (locked || ids.length === 0) return { affordable: false, cost: '', level: locked ? t('stage.clones') : '', maxed: false };
      const cost = upgradeCost(ids[0]!, 0);
      return { affordable: b.money >= cost, cost: `$${money(cost)}`, level: `${ids.length}`, maxed: false };
    }
    if (id === 'device') {
      const dev = nextDevice(sim);
      if (!dev) return { affordable: false, cost: '', level: '', maxed: false };
      return { affordable: sim.canBuyDevice(dev) === 'ok', cost: `$${money(sim.devicePrice(dev))}`, level: '', maxed: false };
    }
    if (locked) {
      const def = id === 'staff' ? null : upgradeDef(id);
      const stage = def ? def.stage : STAGE.empleados;
      return { affordable: false, cost: '', level: t(`stage.${STAGES[stage]!.id}` as StringKey), maxed: false };
    }
    if (id === 'staff') {
      return {
        affordable: sim.canHire(sim.area) === 'ok',
        cost: '',
        level: `${sim.employeesIn(sim.area).length}/${sim.slotsIn(sim.area)}`,
        maxed: false,
      };
    }
    const def = upgradeDef(id);
    const info = upgradeInfo(id, b.upgrades[id], sim.maxLevel(id));
    const level = def.kind === 'service' ? '' : `${info.level}/${sim.maxLevel(id)}`;
    if (info.max) return { affordable: false, cost: t('up.max'), level, maxed: true };
    const lock = sim.storyLock(id);
    if (lock) return { affordable: false, cost: t(`story.lock.${lock}`), level, maxed: false };
    const cost = sim.purchasePrice(id);
    return { affordable: sim.canBuy(id) === 'ok', cost: `$${money(cost)}`, level, maxed: false };
  }

  private updateRows(sim: SimWorld): void {
    const d = this.drawer!;
    const right = d.x + DRAWER_W - 5;
    const g = d.dots;
    g.clear();
    for (const r of d.rows) {
      const st = this.rowState(sim, r.id, r.locked, d.group);
      r.cost.setText(r.locked ? '' : st.cost).setTint(C(st.affordable ? 'leaf' : st.maxed ? 'grassDk' : 'stone'));
      r.cost.x = right - r.cost.width;
      r.level.setText(st.level).setTint(C(r.locked ? 'fog' : 'asphalt'));
      r.level.x = right - 50 - r.level.width;
      r.name.setTint(C(r.locked ? 'fog' : 'ink'));
      r.icon.setAlpha(r.locked ? 0.35 : 1);
      r.bg.setFillStyle(C('cream'), this.hoverRow === r ? 1 : 0);
      r.dot = st.affordable;
    }
    // Red ink dots on the margin next to what you can buy now.
    d.rows.forEach((r, i) => r.dot && inkDot(g, d.x + 2, d.top + 13 + i * ROW_H + 4));
  }

  // --- tooltip ---------------------------------------------------------------------------

  private tipLines(sim: SimWorld): { lines: string[]; x: number; bottom: number } | null {
    const b = sim.business;
    const row = this.hoverRow;
    if (row && this.drawer) {
      const anchor = { x: this.drawer.x + DRAWER_W / 2, bottom: this.drawer.top - 3 };
      if (row.id === 'catchup') {
        const names = pending(sim, this.drawer.group).map((id) => t(`up.${id}` as StringKey));
        return { lines: [t('shop.catchup'), wrap(t('shop.catchup.desc'), 160), wrap(names.join(', '), 160)], ...anchor };
      }
      if (row.id === 'firu') {
        const ids = firuOpen(sim);
        const lines = [t('shop.firu'), wrap(t('shop.firu.desc'), 160)];
        if (ids[0]) {
          lines.push(t('shop.firu.next', { name: t(`up.${ids[0]}` as StringKey) }));
          const gain = estimateGainPerMin(sim, ids[0]);
          if (gain >= 1) lines.push(t('up.gain', { n: money(gain) }));
        }
        return { lines, ...anchor };
      }
      if (row.id === 'device') {
        const dev = nextDevice(sim);
        if (dev) return { lines: [deviceName(dev), wrap(deviceDesc(dev), 160)], ...anchor };
        return null;
      }
      if (row.id === 'staff') {
        const robo = robotEra(b.stage);
        const std = standardOn(sim);
        const help: StringKey = robo ? (std ? 'robot.helpStd' : 'robot.help') : std ? 'auto.helpStd' : 'auto.help';
        return { lines: [t(robo ? 'robot.title' : 'auto.title'), wrap(t(help), 160)], ...anchor };
      }
      const info = upgradeInfo(row.id, b.upgrades[row.id], sim.maxLevel(row.id));
      if (row.locked) {
        const stage = STAGES[upgradeDef(row.id).stage]!.id;
        return { lines: [info.name, wrap(info.desc, 160), t('stage.locked', { name: t(`stage.${stage}` as StringKey) })], ...anchor };
      }
      const service = upgradeDef(row.id).kind === 'service';
      const lock = sim.storyLock(row.id);
      if (lock) return { lines: [info.name, wrap(t(`story.help.${lock}`), 160)], ...anchor };
      const lines = [service ? info.name : `${info.name} · ${t('up.level', { n: info.level })}`, wrap(info.desc, 160)];
      if (service) lines.push(t('up.service'), info.next ?? info.now);
      else lines.push(info.now);
      if (info.next) {
        if (!service) lines.push(t('up.next', { fx: info.next }));
        const gain = estimateGainPerMin(sim, row.id);
        if (gain >= 1 && incomePerMinute(b, sim.time) > 0) lines.push(t('up.gain', { n: money(gain) }));
      } else lines.push(t('up.max'));
      return { lines, ...anchor };
    }
    if (this.hoverCard && this.card) {
      const id = this.hoverCard.id;
      const anchor = { x: this.card.x + CARD_W / 2, bottom: this.card.top - 3 };
      if (id.startsWith('part:')) {
        const part = id.slice('part:'.length);
        const lines = [partName(part), wrap(partDesc(part), 170)];
        const need = sim.missing(id).filter((m) => !m.startsWith('stage:'));
        if (need.length > 0) lines.push(t('tree.missing', { list: need.map((m) => stepName(sim, m)).join(', ') }));
        else if (part === SERIE_A && !sim.nodeDone(id) && sim.canBuyPart(part) !== 'ok') lines.push(t('tree.missing', { list: stepName(sim, id) }));
        return { lines, ...anchor };
      }
      if (id.startsWith('infra:')) {
        const area = id.slice('infra:'.length);
        const desc = capDesc(area);
        const lines = [nodeName(id)];
        if (desc) lines.push(wrap(desc, 170));
        if (!sim.nodeDone(id) && area !== 'villa' && !sim.local.goalDone(area as AreaId)) {
          lines.push(wrap(t('tree.inPerson', { move: capMove(area) }), 170), wrap(t('tree.points'), 170));
        }
        return { lines, ...anchor };
      }
      return null;
    }
    if (this.gate.over && !this.card) {
      const next = STAGES[b.stage + 1];
      if (!next) return null;
      const missing = sim.gateMissing();
      return {
        lines: [
          t('stage.gate', { name: t(`stage.${next.id}` as StringKey) }),
          wrap(t(`stage.${next.id}.desc` as StringKey), 170),
          t('up.cost', { cost: money(next.gateCost) }),
          ...(missing.length > 0 ? [wrap(t('tree.missing', { list: missing.map((m) => stepName(sim, m)).join(', ') }), 170), t('tree.gateHelp')] : []),
        ],
        x: this.gate.x + this.gate.w / 2,
        bottom: this.gate.y - 3,
      };
    }
    const tab = this.hoverTab;
    if (!tab || this.drawer?.group === tab.id) return null;
    const anchor = { x: tab.x + tab.w / 2, bottom: this.y - 4 };
    if (tab.id === 'empire') return { lines: [t('emp.title'), wrap(t('emp.help'), 170)], ...anchor };
    const key = shopKey(tab.id, sim.business.stage);
    return { lines: [t(key as StringKey), wrap(t(`${key}.desc` as StringKey), 150)], ...anchor };
  }

  /** A paper slip: the first line in red-brown ink, the rest in ink. */
  private drawTip(sim: SimWorld): void {
    const tip = this.tipLines(sim);
    if (!tip) {
      this.tip.setVisible(false);
      return;
    }
    this.tipText.setText(tip.lines.join('\n'));
    const w = this.tipText.width + 9;
    const h = this.tipText.height + 6;
    const x = Phaser.Math.Clamp(tip.x - w / 2, 3, viewSize(this.scene).width - w - 3);
    const g = this.tipG;
    g.clear();
    drawShape(g, cardRects(0, -h, w, h), { fill: 'paper' });
    g.fillStyle(C('rose'), 0.8).fillRect(2, -h, 1, h);
    // Never off the top of the screen: overlap the list instead.
    this.tip.setPosition(Math.round(x), Math.round(Math.max(tip.bottom, h + 3)));
    this.tipText.setPosition(5, -3);
    this.tip.setVisible(true);
  }
}
