import Phaser from 'phaser';
import { sectionAt } from '../world/countries/sectionAt';
import { TILE } from '../world/types';
import { fixCamera, hudPixelZoom, pointerXY, viewSize } from '../view';
import { TEX } from '../art/textures';
import { registerSheet } from '../art/textureFactory';
import { sfx } from '../audio/sfx';
import { OBJECTIVES, objectiveStale } from '../config/objectives';
import { PLACE_CHAIN, STAGE, STAGES, type AreaId } from '../config/stages';
import { INFRA, LOCAL, hasRule, infraCost } from '../config/local';
import { CRATERS, craterInfraCost } from '../config/craters';
import { cratersNeedingInfra } from '../sim/local';
import { t, type StringKey } from '../i18n/strings';
import { TRIAL, type SimWorld } from '../sim/world';
import type { GameEvent } from '../sim/events';
import { button, C, capture, ICON_BTN, iconButton, label, wrap, type Button, type IconButton, type Modal } from '../ui/kit';
import { boletoRects, cardRects, dots, drawShape, drawSign, inkDot, lookOf, receiptRects, setUiLook, stampFrame, type Look } from '../ui/paper';
import { openCollection, openSettings, openStaff, openStats } from '../ui/panels';
import { money } from '../ui/upgradeInfo';
import { UpgradeBar } from '../ui/UpgradeBar';
import { openEmpire } from '../ui/EmpirePanel';
import { openWorldMap, transport } from '../ui/WorldMap';
import { Celu, canTravelNow, hasCelu } from '../ui/Celu';
import { openGuia } from '../ui/Guia';
import { openCompu } from '../ui/Compu';
import { Slips } from '../ui/Inbox';
import { ClockStrips } from '../ui/ClockStrips';
import { capMove, capName, goalOf } from '../ui/tree';
import type { WorldScene } from './WorldScene';

const LOCAL_BTN_W = 112;
/** Gap to the screen edge. */
const M = 4;
/** One printed line of the receipt. */
const LINE = 9;
/** Merge payments closer than this into one printed line (robots pay all the time). */
const MERGE_MS = 400;
/** The printed tail is torn off after this long without payments. */
const TEAR_MS = 1800;
const BOLETO_H = 13;
const SIGN_H = 23;

/** A sausage dog for the receipt (ink silhouette). */
const DACHSHUND_TEX = 'ui-dachshund';
const DACHSHUND = ['..........k.', '.........kkk', 'k.kkkkkkkkk.', '.kkkkkkkkkk.', '..kkkkkkkk..', '..k.k...k.k.'];

interface PackButton {
  bg: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  value: number;
}

/** The objective, printed on a colectivo ticket. */
interface Boleto {
  root: Phaser.GameObjects.Container;
  g: Phaser.GameObjects.Graphics;
  text: Phaser.GameObjects.Text;
  count: Phaser.GameObjects.Text;
  star: Phaser.GameObjects.Image;
  objective: number;
  look: Look;
  w: number;
  /** Punched and stamped: leaving. */
  done: boolean;
}

/** Where you are, on an enamelled street sign. */
interface Sign {
  root: Phaser.GameObjects.Container;
  g: Phaser.GameObjects.Graphics;
  name: Phaser.GameObjects.Text;
  stage: Phaser.GameObjects.Text;
  area: AreaId;
  section?: string;
  w: number;
}

/** A line printed on the receipt's tail. */
interface Printed {
  text: Phaser.GameObjects.Text;
  amount: number;
  at: number;
}

/**
 * Compact pixel HUD drawn at native resolution on top of the world, made of
 * the city's everyday paper (ui/paper.ts):
 *
 *   top-left    cash-register receipt: money, $/min, dogs; prints each payment
 *   top-centre  colectivo ticket: the objective; punched and stamped CUMPLIDO
 *   top-right   enamelled street sign (the barrio, the stage) and square buttons
 *   bottom      the notebook tab bar (UpgradeBar) and the next-stage label
 */
export class HudScene extends Phaser.Scene {
  // top-left: the receipt
  private receiptG!: Phaser.GameObjects.Graphics;
  private moneyText!: Phaser.GameObjects.Text;
  private perMinText!: Phaser.GameObjects.Text;
  private dogIcon!: Phaser.GameObjects.Image;
  private dogText!: Phaser.GameObjects.Text;
  private receiptW = 56;
  /** Bottom of the receipt (with its printed tail and teeth). */
  private receiptBottom = 0;
  private shownMoney = 0;
  private printed: Printed[] = [];
  /** Height of the printed tail right now (it feeds out a pixel at a time). */
  private feed = 0;
  private lastPay = 0;
  private callG!: Phaser.GameObjects.Graphics;
  private callLabel!: Phaser.GameObjects.Text;
  // top-right: toolbar and street sign
  private tools: IconButton[] = [];
  private speaker!: IconButton;
  /** The world map (from the moment the first place can be bought) and El celu (once owned). */
  private mapBtn!: IconButton;
  private celuBtn!: IconButton;
  /** M4: La Guía and La compu (once owned). */
  private guiaBtn!: IconButton;
  private compuBtn!: IconButton;
  /** Red ink dot on the celu: GuauSap has messages that still ask for something. */
  private celuDot!: Phaser.GameObjects.Graphics;
  private celu!: Celu;
  /** GuauSap's papelitos under the street sign (ui/Inbox.ts). */
  private slips!: Slips;
  /** M5a: the mediodía and fiesta clocks, strips under the ticket. */
  private clocks!: ClockStrips;
  /** Stars earned this frame (toasted together). */
  private newStars: Extract<GameEvent, { type: 'star' }>[] = [];
  // top-centre, under the ticket: the ruta de autor trial strip
  private trialG!: Phaser.GameObjects.Graphics;
  private trialText!: Phaser.GameObjects.Text;
  private trialVs!: Phaser.GameObjects.Text;
  /** Which toolbar buttons show: re-laid out when it changes. */
  private toolsSig = '';
  private sign: Sign | null = null;
  private signLeft = 0;
  // top-centre: objective / recording
  private boleto: Boleto | null = null;
  private leaving: Boleto[] = [];
  private boletoBottom = 0;
  private recG!: Phaser.GameObjects.Graphics;
  private recTitle!: Phaser.GameObjects.Text;
  private recHint!: Phaser.GameObjects.Text;
  private recFinish!: Button;
  private recCancel!: Button;
  // above the bar: colectivo
  private travelBtn!: Button;
  // local rule of the place you're in: pioneer pay and its infrastructure
  private localG!: Phaser.GameObjects.Graphics;
  private localText!: Phaser.GameObjects.Text;
  /** M2: the pioneer goal (dog-points) and the capability it earns. */
  private localGoal!: Phaser.GameObjects.Text;
  private localHow!: Phaser.GameObjects.Text;
  private localBtn!: Button;
  // centre: hint and toasts
  private hint!: Phaser.GameObjects.Text;
  private hintG!: Phaser.GameObjects.Graphics;
  /** Null until the first frame, so an empty hint still hides the box. */
  private hintText: string | null = null;
  private toastQueue: string[] = [];
  private toastBusy = false;
  // bottom
  private bar!: UpgradeBar;
  private packButtons: PackButton[] = [];
  private packLabel!: Phaser.GameObjects.Text;
  private packPanel!: Phaser.GameObjects.Rectangle;
  private sandbox = false;
  private modal: Modal | null = null;
  /** Which menu the modal is (its key closes it again). */
  private modalName: string | null = null;
  private modalRefresh = 0;
  private paw!: Phaser.GameObjects.Image;
  private loading!: Phaser.GameObjects.Text;

  constructor() {
    super('hud');
  }

  private get world(): WorldScene {
    return this.scene.get('world') as WorldScene;
  }

  private get sim(): SimWorld | null {
    return this.world?.sim ?? null;
  }

  get freeForCall(): boolean {
    return !this.modal && !this.celu.isOpen && !this.bar.expanded && !this.sim?.recording && !this.sim?.trial;
  }

  create(): void {
    // Screen-fixed, zoomed like the world: the HUD is laid out in art pixels.
    fixCamera(this.cameras.main);
    this.sandbox = this.registry.get('sandbox') === true;
    this.shownMoney = this.sim?.business.money ?? 0;
    this.printed = [];
    this.feed = 0;
    this.sign = null;
    this.boleto = null;
    this.leaving = [];
    registerSheet(this, DACHSHUND_TEX, [DACHSHUND], { k: 'ink' });

    // Top-left: the receipt.
    this.receiptG = this.add.graphics();
    this.moneyText = label(this, M + 4, M + 3, '$0', 'ink');
    this.perMinText = label(this, 0, M + 3, '', 'grassDk');
    this.dogIcon = this.add.image(M + 4, M + 15, DACHSHUND_TEX).setOrigin(0);
    this.dogText = label(this, M + 19, M + 14, '0/1', 'ink');
    this.callG = this.add.graphics();
    this.callLabel = label(this, 0, 0, t('hud.call'), 'asphalt');

    // Top-right toolbar: square paper buttons.
    const open = (fn: typeof openStats) => () => this.openModal(fn);
    this.celu = new Celu(this, () => (this.sim ? this.world : null), () => M + ICON_BTN + 4);
    this.celuBtn = iconButton(this, 0, 0, TEX.icon('celu'), () => this.celu.toggle());
    this.celuDot = this.add.graphics();
    inkDot(this.celuDot, ICON_BTN - 2, 0);
    this.celuBtn.root.add(this.celuDot);
    this.guiaBtn = iconButton(this, 0, 0, TEX.icon('guia'), () => this.openMenu('guia'));
    this.compuBtn = iconButton(this, 0, 0, TEX.icon('compu'), () => this.openMenu('compu'));
    this.mapBtn = iconButton(this, 0, 0, TEX.icon('map'), () => this.openMenu('map'));
    for (const b of [this.celuBtn, this.guiaBtn, this.compuBtn, this.mapBtn]) b.root.setVisible(false);
    this.toolsSig = '';
    this.slips = new Slips(this, () => (this.sim ? this.world : null));
    this.clocks = new ClockStrips(this);
    this.tools = [
      this.celuBtn,
      this.guiaBtn,
      this.compuBtn,
      this.mapBtn,
      iconButton(this, 0, 0, TEX.icon('collection'), open(openCollection)),
      iconButton(this, 0, 0, TEX.icon('stats'), open(openStats)),
      iconButton(this, 0, 0, TEX.icon('settings'), open(openSettings)),
    ];
    this.speaker = iconButton(this, 0, 0, sfx.muted ? TEX.speakerOff : TEX.speaker, () => {
      sfx.unlock();
      sfx.setMuted(!sfx.muted);
      this.speaker.img.setTexture(sfx.muted ? TEX.speakerOff : TEX.speaker);
    });
    this.speaker.img.setTint(C('ink'));
    this.tools.push(this.speaker);

    // Local rule: "Pionero: $X/paseo  [Pasarelas $Y]" while the place has no infrastructure.
    this.localG = this.add.graphics();
    this.localText = label(this, 0, 0, '', 'brickDk');
    this.localGoal = label(this, 0, 0, '', 'orange');
    this.localHow = label(this, 0, 0, '', 'ink');
    this.localBtn = button(this, 0, 0, LOCAL_BTN_W, 12, '', () => {
      const sim = this.sim;
      if (!sim) return;
      // On the Moon, once it's inaugurated: the crater base you're pioneering.
      const crater = sim.local.pioneering(sim.area) ? null : pioneerCrater(sim);
      if ((crater ? sim.buyCraterInfra(crater) : sim.buyInfra(sim.area)) !== 'ok') sfx.play('deny');
    }, 'grassDk');

    // Colectivo: shown while standing at the stop once Palermo is open.
    this.travelBtn = button(this, 0, 0, 150, 13, '', () => {
      sfx.play('ui');
      this.onTravel();
    }, 'navy');

    // Recording card (replaces the objective while recording).
    this.recG = this.add.graphics();
    this.recTitle = label(this, 0, 7, '', 'red').setOrigin(0.5, 0);
    this.recHint = label(this, 0, 17, '', 'ink').setOrigin(0.5, 0);
    this.recFinish = button(this, 0, 28, 60, 12, t('rec.finish'), () => this.sim?.finishRecording(), 'grassDk');
    this.recCancel = button(this, 0, 28, 60, 12, t('rec.cancel'), () => this.sim?.cancelRecording(), 'slate');

    // A ruta de autor on its 60 s trial: a strip under the ticket.
    this.trialG = this.add.graphics();
    this.trialText = label(this, 0, 0, '', 'ink');
    this.trialVs = label(this, 0, 0, '', 'asphalt');

    // Bottom: upgrades + automation.
    this.bar = new UpgradeBar(this, () => this.sim, () => this.openModal(openStaff), () => this.openModal(openEmpire));

    // Sandbox only: pack-size selector.
    this.packPanel = this.add.rectangle(0, 0, 100, 30, C('paper')).setOrigin(0).setStrokeStyle(1, C('ink'));
    this.packLabel = label(this, 6, 0, `${t('hud.pack')} (${t('hud.prototype').toLowerCase()})`, 'ink');
    [1, 5, 10, 20].forEach((value) => {
      const bg = this.add.rectangle(0, 0, 18, 12, C('bone')).setOrigin(0).setStrokeStyle(1, C('ink')).setInteractive();
      const lbl = label(this, 0, 0, String(value), 'ink');
      bg.on('pointerdown', () => {
        capture(this);
        this.world.setPackSize(value);
      });
      this.packButtons.push({ bg, label: lbl, value });
    });
    for (const o of [this.packPanel, this.packLabel, ...this.packButtons.flatMap((b) => [b.bg, b.label])]) o.setVisible(this.sandbox);

    this.input.on('pointerup', () => this.registry.set('uiCapture', false));
    this.input.on('pointerupoutside', () => this.registry.set('uiCapture', false));

    // Goal hint for the very first loop.
    this.hintG = this.add.graphics();
    this.hint = label(this, 0, 0, '', 'ink').setOrigin(0.5, 0);

    this.game.events.on('toast', this.onToast, this);
    this.game.events.on('money', this.onMoney, this);
    // M4: the sim's events, relayed by WorldScene as it drains them (toasts of GuauSap, stars, the desk).
    this.game.events.on('simEvent', this.onSimEvent, this);
    this.input.keyboard?.on('keydown', this.onKey, this);
    // E held on a slip that spends money (05 §10.1): letting go before 0.3 s cancels.
    this.input.keyboard?.on('keyup', (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'e') this.slips.releaseTop();
    });
    this.events.once('shutdown', () => {
      this.game.events.off('toast', this.onToast, this);
      this.game.events.off('money', this.onMoney, this);
      this.game.events.off('simEvent', this.onSimEvent, this);
    });

    this.loading = label(this, 0, 0, t('start.loading'), 'bone').setOrigin(0.5).setVisible(false);
    // Both scenes have updated by render time, including the very first travel frame.
    this.events.on(Phaser.Scenes.Events.PRE_RENDER, () => this.loading.setVisible(this.world.loadingDestination));
    this.paw = this.add.image(0, 0, TEX.paw).setDepth(300);
    this.layout();
    this.scale.on('resize', () => this.layout());
  }

  /** Open a menu by name (debug panel and screenshot scripts). */
  openMenu(name: 'collection' | 'stats' | 'settings' | 'staff' | 'empire' | 'map' | 'guia' | 'compu'): void {
    const fns = {
      collection: openCollection, stats: openStats, settings: openSettings, staff: openStaff, empire: openEmpire, map: openWorldMap,
      guia: openGuia, compu: openCompu,
    };
    this.openModal(fns[name], name);
  }

  private openModal(open: typeof openStats, name: string | null = null): void {
    const sim = this.sim;
    if (!sim) return;
    this.modal?.close();
    // The desk's screens cover the corner: the phone goes back in the pocket.
    if (this.celu.isOpen) this.celu.close();
    const m = open(this, this.world, () => {
      if (this.modal === m) {
        this.modal = null;
        this.modalName = null;
      }
    });
    this.modal = m;
    this.modalName = name;
  }

  /**
   * Keys (05 §10.1): E answers the top slip, Q puts it off (or puts the phone
   * away), C the celu, G La Guía, P La compu (the planilla), M the map, Esc
   * closes. With a menu open only its own key and Esc work here: the menu
   * keeps the rest (La compu has its own E/Q).
   */
  private onKey(e: KeyboardEvent): void {
    const sim = this.sim;
    if (!sim || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') {
      if (this.modal) this.modal.close();
      else if (this.celu.isOpen) this.celu.close();
      else {
        e.preventDefault();
        this.game.events.emit('pause-request');
      }
      return;
    }
    const menu = (name: 'guia' | 'compu' | 'map', on: boolean) => {
      if (!on) return;
      sfx.play('ui');
      if (this.modalName === name) this.modal?.close();
      else this.openMenu(name);
    };
    switch (k) {
      case 'g':
        return menu('guia', this.guiaBtn.root.visible);
      case 'p':
        return menu('compu', this.compuBtn.root.visible);
      case 'm':
        return menu('map', this.mapBtn.root.visible);
    }
    if (this.modal) return;
    switch (k) {
      case 'c':
        if (!this.celuBtn.root.visible) return;
        sfx.play('ui');
        this.celu.toggle();
        return;
      case 'e':
        if (!this.celu.isOpen) this.slips.pressTop();
        return;
      case 'q':
        if (this.celu.isOpen) {
          sfx.play('ui');
          this.celu.close();
        } else this.slips.dismissTop();
        return;
    }
  }

  /** Leave room for the 40 CSS pixel pause button and its 8px inset. */
  private toolbarRight(): number {
    return viewSize(this).width - M - Math.ceil(48 * window.devicePixelRatio / hudPixelZoom());
  }

  private layout(): void {
    const { width, height } = viewSize(this);
    this.loading.setPosition(Math.round(width / 2), Math.round(height / 2));
    const right = this.toolbarRight();
    const shown = this.tools.filter((b) => b.root.visible);
    shown.forEach((b, i) => b.root.setPosition(right - ICON_BTN - (shown.length - 1 - i) * (ICON_BTN + 3), M));
    if (this.celu.isOpen) this.celu.refresh();
    const by = height - 72;
    this.packPanel.setPosition(4, by - 14);
    this.packLabel.setPosition(8, by - 11);
    this.packButtons.forEach((b, i) => {
      b.bg.setPosition(8 + i * 21, by);
      b.label.setPosition(8 + i * 21 + Math.floor((18 - b.label.width) / 2), by + 2);
    });
    const cx = Math.round(width / 2);
    this.recTitle.x = cx;
    this.recHint.x = cx;
    this.recFinish.root.x = cx - 64;
    this.recCancel.root.x = cx + 4;
    this.bar.layout(width, height);
    if (this.sign) this.sign.root.x = this.signX(this.sign.w);
    this.placeHint();
  }

  private placeHint(): void {
    const { width, height } = viewSize(this);
    const hy = Math.round(height * 0.66);
    this.hint.setPosition(Math.round(width / 2), hy);
    const w = this.hint.width + 12;
    const x = Math.round(width / 2 - w / 2);
    this.hintG.clear();
    drawShape(this.hintG, cardRects(x, hy - 3, w, 13), { fill: 'paper' });
    this.hintG.fillStyle(C('yellow'), 0.7).fillRect(x - 2, hy - 5, 7, 4);
  }

  // --- the receipt ---------------------------------------------------------------------------

  /** Money in: the receipt prints a line, like a thermal printer feeding paper. */
  private onMoney(amount?: number): void {
    if (!amount || amount <= 0) return;
    const now = this.time.now;
    this.lastPay = now;
    const last = this.printed[this.printed.length - 1];
    if (last && now - last.at < MERGE_MS) {
      last.amount += amount;
      last.text.setText(`+$${money(last.amount)}`);
      return;
    }
    const text = label(this, M + 4, 0, `+$${money(amount)}`, 'grassDk');
    this.printed.push({ text, amount, at: now });
    // Two lines at most: the oldest scrolls up under the dogs line and goes.
    while (this.printed.length > 2) this.printed.shift()!.text.destroy();
  }

  /** Tear off the printed tail: it falls away, the receipt is short again. */
  private tear(): void {
    if (this.printed.length === 0) return;
    const top = M + 23;
    const h = this.feed;
    const piece = this.add.container(0, 0);
    const g = this.add.graphics();
    drawShape(g, receiptRects(M, top, this.receiptW, h), { fill: 'paper' });
    piece.add(g);
    for (const p of this.printed) piece.add(p.text);
    this.printed = [];
    this.feed = 0;
    this.tweens.add({ targets: piece, y: 14, alpha: 0, duration: 380, ease: 'Quad.easeIn', onComplete: () => piece.destroy(true) });
  }

  private updateReceipt(sim: SimWorld, time: number, delta: number): void {
    const b = sim.business;
    // Money counts up instead of jumping.
    if (this.shownMoney !== b.money) {
      const diff = b.money - this.shownMoney;
      const step = Math.max(1, Math.ceil(Math.abs(diff) * Math.min(1, delta / 120)));
      this.shownMoney += Math.sign(diff) * Math.min(step, Math.abs(diff));
    }
    this.moneyText.setText(`$${money(this.shownMoney)}`);
    const perMin = (this.registry.get('perMin') as number | undefined) ?? 0;
    this.perMinText.setText(perMin > 0 ? `+$${money(perMin)}${t('hud.perMin')}` : '');
    this.perMinText.x = this.moneyText.x + this.moneyText.width + 5;
    const clientDogs = sim.clientDogs();
    const dogCount = sim.dogs.length;
    this.dogText.setText(this.sandbox ? `${clientDogs}/${b.capacity} +${dogCount - clientDogs}` : `${clientDogs}/${b.capacity}`);
    this.dogText.setTint(C(clientDogs >= b.capacity ? 'red' : 'ink'));
    const textW = Math.max(this.moneyText.width + (this.perMinText.text ? this.perMinText.width + 5 : 0), this.dogText.width + 15);
    this.receiptW = Math.max(52, 4 + textW + 5);

    // Printer: feed a pixel per frame towards the lines to show; tear after a pause.
    if (this.printed.length > 0 && time - this.lastPay > TEAR_MS) this.tear();
    const want = this.printed.length * LINE;
    if (this.feed < want) this.feed = Math.min(want, this.feed + Math.max(1, Math.round(delta / 16)));
    else if (this.feed > want) this.feed = want;
    const bodyH = 23 + this.feed;
    // Printed lines: the newest at the bottom edge, coming out of the printer.
    this.printed.forEach((p, i) => {
      const fromBottom = this.printed.length - 1 - i;
      p.text.setPosition(M + 4, M + 23 + this.feed - LINE * (fromBottom + 1) + 1);
      p.text.setVisible(p.text.y >= M + 23);
    });

    const g = this.receiptG;
    g.clear();
    drawShape(g, receiptRects(M, M, this.receiptW, bodyH), { fill: 'paper' });
    dots(g, M + 3, M + 12, this.receiptW - 6, false, 'stone');
    if (this.feed > 0) dots(g, M + 3, M + 22, this.receiptW - 6, false, 'creamDk');
    this.receiptBottom = M + bodyH + 2;

    // "Espacio o clic derecho: ¡vamos!" on a stub under the receipt.
    const showCall = dogCount >= 2;
    this.callLabel.setVisible(showCall);
    this.callG.clear();
    if (showCall) {
      const y = this.receiptBottom + 4;
      this.callLabel.setPosition(M + 4, y + 2);
      drawShape(this.callG, cardRects(M, y, this.callLabel.width + 8, 11), { fill: 'bone' });
      this.receiptBottom = y + 12;
    }
  }

  // --- the street sign -----------------------------------------------------------------------

  private signX(w: number): number {
    return this.toolbarRight() - this.tools.filter((b) => b.root.visible).length * (ICON_BTN + 3) - 2 - w;
  }

  private makeSign(area: AreaId, stageText: string, section?: string): Sign {
    const look = lookOf(area);
    const place = t(`area.${area}` as StringKey);
    const title = section ? place + ' · ' + section : place;
    const name = label(this, 0, 3, title.toUpperCase(), look.signInk, 'sign');
    if (section && name.width > 105) name.setText(section.toUpperCase());
    const stage = label(this, 0, 12, stageText.toUpperCase(), look.signInk, 'sign');
    const w = Math.max(name.width, stage.width) + 14;
    name.x = Math.floor((w - name.width) / 2);
    stage.x = Math.floor((w - stage.width) / 2);
    const g = this.add.graphics();
    drawSign(g, 0, 0, w, SIGN_H, look);
    // The screws.
    g.fillStyle(C(look.signInk), 0.8).fillRect(3, Math.floor(SIGN_H / 2), 1, 1).fillRect(w - 4, Math.floor(SIGN_H / 2), 1, 1);
    const root = this.add.container(this.signX(w), M, [g, name, stage]);
    return { root, g, name, stage, area, section, w };
  }

  /** New barrio: the old sign is unscrewed and goes up, the new one drops in. */
  private updateSign(sim: SimWorld): void {
    const area = sim.area;
    const { x, y } = sim.walker.pos;
    const section = sectionAt(area, x / TILE, y / TILE)?.name;
    const stageText = t('hud.stage', { n: sim.business.stage + 1, m: STAGES.length });
    const cur = this.sign;
    if (cur && cur.area === area) {
      if (cur.stage.text !== stageText.toUpperCase() || cur.section !== section) {
        // Repaint without a second arrival animation when crossing a city boundary.
        cur.root.destroy(true);
        this.sign = this.makeSign(area, stageText, section);
      }
    } else {
      const next = this.makeSign(area, stageText, section);
      setUiLook(lookOf(area));
      if (cur) {
        this.tweens.add({ targets: cur.root, y: -SIGN_H - 4, duration: 200, ease: 'Back.easeIn', onComplete: () => cur.root.destroy(true) });
        next.root.y = -SIGN_H - 4;
        this.tweens.add({ targets: next.root, y: M, delay: 220, duration: 320, ease: 'Bounce.easeOut' });
      }
      this.sign = next;
    }
    this.signLeft = this.sign!.root.x;
  }

  // --- the colectivo ticket ------------------------------------------------------------------

  private makeBoleto(objective: number, look: Look): Boleto {
    const g = this.add.graphics();
    const text = label(this, 0, 3, '', look.ticketInk);
    const count = label(this, 0, 3, '', look.ticketInk);
    const star = this.add.image(0, 6.5, TEX.icon('star'));
    const root = this.add.container(0, M, [g, text, count, star]);
    return { root, g, text, count, star, objective, look, w: 0, done: false };
  }

  /** Text and count of the current objective. */
  private objectiveText(sim: SimWorld): { text: string; count: string } {
    const b = sim.business;
    // The sim drops leftovers of past eras on its next tick; never print one meanwhile.
    let i = b.objective;
    while (OBJECTIVES[i] && objectiveStale(i, b.stage)) i++;
    const def = OBJECTIVES[i];
    if (!def) return { text: t('obj.allDone'), count: '' };
    const [cur, target] = def.progress(b, sim.objectiveContext());
    return { text: t(`obj.${def.id}` as StringKey), count: target > 1 ? `${money(cur)}/${money(target)}` : '' };
  }

  /** Lay out and paint a ticket: [text ¦ stub]. The stub has the count, or a star. */
  private paintBoleto(bo: Boleto, text: string, count: string): void {
    bo.text.setText(text);
    bo.count.setText(count);
    const stubW = count ? bo.count.width + 10 : 15;
    const w = 6 + bo.text.width + 5 + stubW;
    bo.w = w;
    bo.text.x = 6;
    const perf = 6 + bo.text.width + 4;
    bo.count.x = perf + 5;
    bo.count.setVisible(!!count);
    bo.star.setVisible(!count);
    bo.star.x = perf + 7.5;
    const g = bo.g;
    g.clear();
    drawShape(g, boletoRects(0, 0, w, BOLETO_H), { fill: bo.look.ticket });
    // Printed border and the perforated tear line before the stub.
    g.fillStyle(C('ink'), 0.25).fillRect(3, 2, w - 6, 1).fillRect(3, BOLETO_H - 3, w - 6, 1);
    dots(g, perf, 1, BOLETO_H - 2, true, 'ink', 0.6);
  }

  /** Mission complete: the ticket is punched, stamped CUMPLIDO, and goes. */
  private retireBoleto(bo: Boleto): void {
    bo.done = true;
    this.leaving.push(bo);
    const perf = 6 + bo.text.width + 4;
    const stubMid = Math.round(perf + (bo.w - perf) / 2);
    const hole = this.add.graphics();
    bo.root.add(hole);
    // Punch: a round hole in the stub (and the confetti it leaves).
    this.time.delayedCall(140, () => {
      if (!bo.root.active) return;
      hole.fillStyle(C('ink'), 0.85).fillRect(stubMid - 1, 4, 3, 5).fillRect(stubMid - 2, 5, 5, 3);
      bo.count.setVisible(false);
      bo.star.setVisible(false);
      sfx.play('ui');
      this.tweens.add({ targets: bo.root, y: bo.root.y + 1, duration: 50, yoyo: true });
      for (let i = 0; i < 4; i++) {
        const bit = this.add.rectangle(bo.root.x + stubMid, bo.root.y + 7, 1, 1, C(bo.look.ticket)).setDepth(5);
        this.tweens.add({ targets: bit, x: bit.x + (i - 1.5) * 3, y: bit.y + 10 + i * 2, alpha: 0, duration: 420, onComplete: () => bit.destroy() });
      }
    });
    // The stamp: comes down hard over the ticket.
    this.time.delayedCall(380, () => {
      if (!bo.root.active) return;
      const word = label(this, 0, 0, t('obj.stamp'), 'red', 'sign');
      const sw = word.width + 10;
      const sg = this.add.graphics();
      // Ink soaks the card: the stamp covers what's printed under it.
      sg.fillStyle(C(bo.look.ticket), 1).fillRect(-Math.floor(sw / 2), -8, sw, 16);
      sg.fillStyle(C('red'), 0.12).fillRect(-Math.floor(sw / 2), -8, sw, 16);
      stampFrame(sg, -Math.floor(sw / 2), -8, sw, 16);
      word.setPosition(-Math.floor(word.width / 2), -3);
      const stamp = this.add.container(Math.round(bo.w / 2), 6, [sg, word]).setScale(2).setAlpha(0);
      bo.root.add(stamp);
      this.tweens.add({
        targets: stamp,
        scale: 1,
        alpha: 0.92,
        duration: 110,
        ease: 'Quad.easeIn',
        onComplete: () => {
          stamp.setScale(1);
          this.tweens.add({ targets: bo.root, x: bo.root.x + 1, duration: 40, yoyo: true, repeat: 1 });
        },
      });
    });
    // Then off it goes, up and away.
    this.tweens.add({
      targets: bo.root,
      y: -BOLETO_H - 6,
      alpha: 0.4,
      delay: 1700,
      duration: 260,
      ease: 'Back.easeIn',
      onComplete: () => {
        this.leaving = this.leaving.filter((x) => x !== bo);
        bo.root.destroy(true);
      },
    });
  }

  /** Objective (normal play) or the recording controls. */
  private updateBanner(sim: SimWorld, time: number): void {
    const rec = sim.recording;
    const recParts = [this.recG, this.recTitle, this.recHint, this.recFinish.root, this.recCancel.root];
    recParts.forEach((o) => o.setVisible(!!rec));
    this.boletoBottom = M;
    if (rec) {
      const e = sim.employees.find((x) => x.id === rec.employee);
      this.recTitle.setText(t('rec.title', { name: e?.name ?? '' }));
      this.recTitle.setAlpha(Math.floor(time / 500) % 2 ? 1 : 0.6);
      this.recHint.setText(t('rec.hint', { m: Math.round(rec.length / 16) }));
      const w = Math.max(140, this.recHint.width + 16, this.recTitle.width + 16);
      const cx = Math.round(viewSize(this).width / 2);
      this.recG.clear();
      drawShape(this.recG, cardRects(cx - Math.floor(w / 2), 4, w, 40), { fill: 'paper' });
      inkDot(this.recG, cx - Math.floor(w / 2) + 5, 9);
      this.boletoBottom = 46;
    }
    const b = sim.business;
    const showObj = !rec && !this.sandbox && b.totalWalks > 0;
    if (this.boleto && (this.boleto.objective !== b.objective || !showObj)) {
      const old = this.boleto;
      this.boleto = null;
      // Moved on to the next objective: punch and stamp. Otherwise just hide it.
      const [cur, target] = OBJECTIVES[old.objective]?.progress(b, sim.objectiveContext()) ?? [0, 0];
      // (A leftover of a past era is dropped without its stamp.)
      if (showObj && b.objective > old.objective && cur >= target) {
        if (target > 1) this.paintBoleto(old, old.text.text, `${money(target)}/${money(target)}`);
        this.retireBoleto(old);
      } else old.root.destroy(true);
    }
    if (!showObj) return;
    const look = lookOf(sim.area);
    let bo = this.boleto;
    const fresh = !bo || bo.look !== look;
    if (fresh) {
      bo?.root.destroy(true);
      bo = this.makeBoleto(b.objective, look);
      this.boleto = bo;
    }
    const { text, count } = this.objectiveText(sim);
    this.paintBoleto(bo!, text, count);
    // Centred, or on a second row if it would touch the receipt or the sign.
    const width = viewSize(this).width;
    let x = Math.round(width / 2 - bo!.w / 2);
    const rightLimit = this.signLeft - 6;
    const leftLimit = M + this.receiptW + 8;
    let y = M;
    if (x < leftLimit || x + bo!.w > rightLimit) {
      x = Math.round(width / 2 - bo!.w / 2);
      y = M + SIGN_H + 5;
    }
    bo!.root.x = x;
    const waiting = this.leaving.length > 0;
    if (fresh && waiting) {
      // Wait for the old ticket to leave, then drop in.
      bo!.root.y = -BOLETO_H - 6;
      bo!.root.setAlpha(0);
      this.tweens.add({ targets: bo!.root, y, alpha: 1, delay: 2000, duration: 260, ease: 'Back.easeOut' });
    } else if (!this.tweens.isTweening(bo!.root)) bo!.root.y = y;
    this.boletoBottom = y + BOLETO_H + 2;
  }

  // --- toasts and hint -------------------------------------------------------------------

  private onToast(text: string): void {
    // The ticket's stamp already says it (and the receipt prints the reward).
    if (text.startsWith(t('obj.done'))) return;
    this.toastQueue.push(text);
    if (!this.toastBusy) this.nextToast();
  }

  /** A paper label taped under the ticket, one at a time. */
  private nextToast(): void {
    const text = this.toastQueue.shift();
    if (text === undefined) {
      this.toastBusy = false;
      return;
    }
    this.toastBusy = true;
    const x = Math.round(viewSize(this).width / 2);
    const top = Math.max(this.boletoBottom + 4, M + 4);
    const lbl = label(this, 0, 3, text, 'ink').setOrigin(0.5, 0);
    const w = lbl.width + 12;
    const g = this.add.graphics();
    drawShape(g, cardRects(-Math.floor(w / 2), 0, w, 13), { fill: 'paper' });
    // A bit of tape at each end.
    g.fillStyle(C('yellow'), 0.7).fillRect(-Math.floor(w / 2) - 2, -2, 7, 4).fillRect(Math.floor(w / 2) - 5, -2, 7, 4);
    const card = this.add.container(x, top - 14, [g, lbl]).setDepth(50).setAlpha(0);
    this.tweens.add({ targets: card, alpha: 1, duration: 120 });
    this.tweens.add({ targets: card, y: top, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: card,
      alpha: 0,
      delay: 2100,
      duration: 250,
      onComplete: () => {
        card.destroy(true);
        this.nextToast();
      },
    });
  }

  private swapHint(next: string): void {
    this.hintText = next;
    const parts = [this.hint, this.hintG];
    this.tweens.killTweensOf(parts);
    if (!next) {
      this.tweens.add({ targets: parts, alpha: 0, duration: 400 });
      return;
    }
    this.hint.setText(next);
    this.placeHint();
    parts.forEach((o) => o.setAlpha(0));
    this.tweens.add({ targets: parts, alpha: 1, duration: 250 });
  }

  // --- per frame -------------------------------------------------------------------------

  override update(time: number, delta: number): void {
    const sim = this.sim;
    if (!sim) return;
    const dogCount = sim.dogs.length;
    const clientDogs = sim.clientDogs();
    for (const pb of this.packButtons) {
      const active = pb.value === dogCount - clientDogs;
      pb.bg.setFillStyle(active ? C('orange') : C('bone'));
    }

    this.updateReceipt(sim, time, delta);
    this.updateSign(sim);
    this.flushStars();
    this.updateBanner(sim, time);
    this.bar.update(time, this.modal !== null);
    this.updateLocal(sim);
    this.updateTravel(sim);
    this.updateTools(sim);
    this.updateTrial(sim);
    this.updateClocks(sim);
    this.updateSlips();

    const hint = (this.registry.get('hint') as string | undefined) ?? '';
    if (hint !== this.hintText) this.swapHint(hint);

    // Panels with live numbers refresh twice a second.
    this.modalRefresh -= delta;
    if (this.modalRefresh <= 0) {
      this.modalRefresh = 500;
      this.modal?.refresh();
      this.celu.refresh();
      this.slips.refresh();
    }

    const p = this.input.activePointer;
    const at = pointerXY(p);
    this.paw.setPosition(Math.round(at.x), Math.round(at.y));
    this.paw.setScale(p.isDown ? 0.85 : 1);
  }

  /** The place's local rule: a notice card with what a pioneer walk pays here and its infrastructure. */
  private updateLocal(sim: SimWorld): void {
    const area = sim.area;
    const crater = hasRule(area) && !sim.local.pioneering(area) ? pioneerCrater(sim) : null;
    const show = !sim.recording && !this.sandbox && hasRule(area) && (sim.local.pioneering(area) || crater !== null);
    [this.localG, this.localText, this.localGoal, this.localHow, this.localBtn.root].forEach((o) => o.setVisible(show));
    if (!show || !hasRule(area)) return;
    // The pioneer goal first (in person); its capability unlocks the inauguration.
    const g = goalOf(sim, crater ?? area);
    const cap = crater ? null : capName(area);
    if (!g.done) this.localGoal.setText(`${t('tree.goalStrip', { n: g.points, m: g.need })}${cap ? ` · ${t('tree.earns', { name: cap })}` : ''}`).setTint(C('orange'));
    else this.localGoal.setText(cap ? t('tree.capReady', { name: cap }) : t('tree.baseReady')).setTint(C('grassDk'));
    // How the goal fills: dogs delivered by hand here, triple if they did the local thing.
    const how = g.done ? '' : t('local.goalHow', { move: capMove(crater ?? area) });
    const floor = sim.local.pioneerFloor();
    // Before the Robots era the automation there is your walkers.
    const robots = t(sim.business.stage >= STAGE.robots ? 'local.robots' : 'local.staff', { n: Math.round(LOCAL.preInfraAutoMul * 100) });
    this.localText.setText(floor >= 1 ? `${t('local.pioneer', { n: money(floor) })}  ${robots}` : robots);
    const cost = crater ? craterInfraCost(crater) : infraCost(area);
    this.localBtn.setText(`${t(crater ? CRATERS[crater].key : INFRA[area].key)} $${money(cost)}`);
    this.localBtn.setEnabled(g.done && sim.business.money >= cost);
    // Left column, under the receipt: clear of the toasts and tickets in the middle.
    // The hint wraps inside the card's other lines: it never widens it.
    const inner = Math.max(this.localText.width, this.localGoal.width, LOCAL_BTN_W);
    const howLines = how ? wrap(how, inner).split('\n') : [];
    this.localHow.setVisible(howLines.length > 0).setText(howLines.join('\n'));
    const howH = howLines.length * 10;
    const w = inner + 10;
    const y = this.receiptBottom + 5;
    this.localG.clear();
    drawShape(this.localG, cardRects(M, y, w, 39 + howH), { fill: 'paper' });
    this.localG.fillStyle(C('red'), 1).fillRect(M, y, w, 2);
    this.localText.setPosition(M + 5, y + 4);
    this.localGoal.setPosition(M + 5, y + 14);
    this.localHow.setPosition(M + 5, y + 24);
    this.localBtn.root.setPosition(M + 5, y + 24 + howH);
  }

  /** One place to go: straight there. More: the world map. */
  private onTravel(): void {
    const sim = this.sim;
    if (!sim) return;
    const dests = sim.destinations();
    if (dests.length === 1 && canTravelNow(sim)) this.world.travel(dests[0]);
    else this.openModal(openWorldMap);
  }

  /** The map icon from the moment the first place can be bought; the celu's, La Guía's and La compu's once you own them. */
  private updateTools(sim: SimWorld): void {
    const map = sim.canBuyPlace(PLACE_CHAIN[0]!) !== 'locked' || sim.canTravel();
    const celu = hasCelu(sim);
    const guia = sim.hasDevice('guia');
    const compu = sim.hasDevice('compu');
    if (!celu && this.celu.isOpen) this.celu.close();
    this.celuDot.setVisible(celu && sim.inbox.openCount() > 0);
    const sig = `${map}${celu}${guia}${compu}`;
    if (sig === this.toolsSig) return;
    this.toolsSig = sig;
    this.mapBtn.root.setVisible(map);
    this.celuBtn.root.setVisible(celu);
    this.guiaBtn.root.setVisible(guia);
    this.compuBtn.root.setVisible(compu);
    this.layout();
  }

  /** GuauSap's slips under the street sign; the phone pops over the same corner, so they hide while it is out. */
  private updateSlips(): void {
    const { width } = viewSize(this);
    this.slips.update(width - M, M + SIGN_H + 5, !this.celu.isOpen);
  }

  /** The company's clocks (mediodía, fiesta): strips under the ticket; toasts go under them. */
  private updateClocks(sim: SimWorld): void {
    const cx = Math.round(viewSize(this).width / 2);
    const bottom = this.clocks.update(sim, cx, this.boletoBottom + 1, this.sandbox, this.signLeft - 4);
    if (bottom !== null) this.boletoBottom = bottom;
  }

  /** Running revenue for the two matched routes in the 60 s trial. */
  private updateTrial(sim: SimWorld): void {
    const tr = sim.trial;
    const show = tr !== null && !sim.recording;
    [this.trialG, this.trialText, this.trialVs].forEach((o) => o.setVisible(show));
    if (!show || !tr) return;
    const left = sim.trialLeft();
    const now = tr.after;
    this.trialText.setText(t('trial.left', { place: t(`area.${tr.area}` as StringKey), s: Math.ceil(left) }));
    this.trialVs.setText(t('gs.trial.vs', { a: money(tr.before), b: money(now) }));
    this.trialVs.setTint(C(now >= tr.before ? 'grassDk' : 'brickDk'));
    const w = Math.max(this.trialText.width, this.trialVs.width) + 16;
    const cx = Math.round(viewSize(this).width / 2);
    const x = cx - Math.floor(w / 2);
    const y = this.boletoBottom + 3;
    this.trialText.setPosition(cx - Math.floor(this.trialText.width / 2), y + 3);
    this.trialVs.setPosition(cx - Math.floor(this.trialVs.width / 2), y + 13);
    const g = this.trialG;
    g.clear();
    drawShape(g, cardRects(x, y, w, 27), { fill: 'paper' });
    inkDot(g, x + 4, y + 5);
    // The 60 s running out.
    const k = Math.max(0, Math.min(1, left / TRIAL.seconds));
    g.fillStyle(C('creamDk'), 1).fillRect(x + 3, y + 23, w - 6, 2);
    g.fillStyle(C('red'), 1).fillRect(x + 3, y + 23, Math.round((w - 6) * k), 2);
    this.boletoBottom = y + 29;
  }

  // --- M4 events: toasts from GuauSap, stars, the desk, rutas de autor -----------------

  /** One toast per new star, or one for all of them when several come at once. */
  private flushStars(): void {
    const list = this.newStars;
    if (list.length === 0) return;
    this.newStars = [];
    sfx.play('discover');
    if (list.length > 2) {
      this.onToast(t('gs.starsMany', { n: list.length }));
      return;
    }
    for (const e of list) this.onToast(t('star.new', { place: t(`area.${e.area}` as StringKey), star: t(`star.${e.star}` as StringKey) }));
  }

  private onSimEvent(e: GameEvent): void {
    const toast = (s: string) => this.onToast(s);
    const area = (a: AreaId) => t(`area.${a}` as StringKey);
    switch (e.type) {
      case 'pedido':
        if (e.state === 'done') {
          sfx.play('coin');
          toast(t('inbox.pedido.done', { amount: money(e.amount) }));
          if (e.amount > 0) this.game.events.emit('money', e.amount);
        } else toast(t('inbox.pedido.expired'));
        break;
      case 'oportunidad':
        sfx.play(e.first ? 'discover' : 'coin');
        toast(t(e.first ? 'inbox.op.paidFirst' : 'inbox.op.paid', { amount: money(e.amount) }));
        if (e.first) toast(t('gs.figurita', { name: t(`inbox.op.${e.kind}` as StringKey) }));
        if (e.amount > 0) this.game.events.emit('money', e.amount);
        break;
      case 'star':
        // Many at once (a save from before the stars): one toast for the lot, in update().
        this.newStars.push(e);
        break;
      case 'fiesta':
        if (e.state === 'end') {
          if (e.amount <= 0) break;
          sfx.play('coin');
          toast(t('gs.fiesta.paidToast', { place: area(e.area), amount: money(e.amount) }));
          this.game.events.emit('money', e.amount);
        } else if (e.first) {
          sfx.play('discover');
          toast(t('gs.fiesta.firstToast', { name: t(`fiesta.${e.area}` as StringKey), amount: money(e.amount) }));
          if (e.amount > 0) this.game.events.emit('money', e.amount);
        }
        break;
      case 'semilla':
        sfx.play('discover');
        toast(t('gs.semilla', { amount: money(e.amount) }));
        this.game.events.emit('money', e.amount);
        break;
      case 'especialidad':
        toast(t('gs.especialidad', { place: area(e.area), mode: t(`compu.esp.${e.mode}`) }));
        break;
      case 'bulkHire':
        toast(t(e.policy ? 'desk.policyHire' : 'desk.bulk', { n: e.n, cost: money(e.cost) }));
        break;
      default:
        break;
    }
  }

  private updateTravel(sim: SimWorld): void {
    // At the stop, or from anywhere with the celu.
    const show = canTravelNow(sim) && !sim.recording && this.modal === null;
    this.travelBtn.root.setVisible(show);
    if (!show) return;
    const dests = sim.destinations();
    if (dests.length === 1) {
      const dest = dests[0]!;
      const mode = transport(sim.area, dest);
      const key = mode === 'remis' ? 'travel.remis' : mode === 'rocket' ? 'travel.rocket' : mode === 'tren' ? 'travel.train' : 'travel.go';
      this.travelBtn.setText(t(key, { name: t(`area.${dest}` as StringKey) }));
    } else this.travelBtn.setText(t('travel.map'));
    const cx = Math.round(viewSize(this).width / 2);
    this.travelBtn.root.setPosition(cx - 75, this.bar.y - 20);
  }
}

/** On the Moon: the crater base you are pioneering (founded, no infrastructure yet), if any. */
function pioneerCrater(sim: SimWorld) {
  return sim.area === 'luna' ? (cratersNeedingInfra(sim)[0] ?? null) : null;
}
