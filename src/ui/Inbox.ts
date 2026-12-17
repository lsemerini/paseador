import type Phaser from 'phaser';
import type { PaletteName } from '../art/palette';
import { TEX } from '../art/textures';
import { sfx } from '../audio/sfx';
import { breedName } from '../config/breeds';
import type { AreaId } from '../config/stages';
import { t, type StringKey } from '../i18n/strings';
import { INBOX, type InboxItem, type Verb } from '../sim/inbox';
import { button, C, capture, label, wrap } from './kit';
import { cardRects, dots, drawNotebook, drawShape, receiptRects } from './paper';
import type { GameApi } from './panels';
import { money } from './upgradeInfo';

/**
 * GuauSap on screen (docs/core/07-proposal.md §4.6; 05 §9.1): the papelitos
 * under the street sign (at most three, sim.inbox.slips) and the shared view
 * of a message that El celu's chat list also prints.
 *
 *   estado        a plain note from the notebook, with its one verb
 *   pedido        a comanda ticket: the order, its clock, Aceptar
 *   oportunidad   an airmail envelope: two answers, from here or in person
 *   fiesta        the same envelope: the host, its fiesta, the clock, Ir
 *
 * Only the top slip takes keys: E does its first answer, Q puts it off. An
 * answer that spends money (hire, equip, inaugurate) needs E held 0.3 s, its
 * button filling up meanwhile (05 §10.1); free answers stay instant.
 */

/** Width of a slip (art px). */
export const SLIP_W = 142;
const PAD = 5;
const BTN_H = 11;
const GAP = 3;
/** ms E must be held on an answer that spends money. */
export const HOLD_MS = 300;

// --- one message, as text and answers ---------------------------------------------------

export interface MsgAction {
  label: string;
  enabled: boolean;
  fill: PaletteName;
  run: () => void;
  /** It spends money: E must be held (HOLD_MS). */
  spends?: boolean;
}

export interface MsgView {
  id: number;
  kind: InboxItem['kind'];
  /** Still asks for something (closed ones print grey, without answers). */
  open: boolean;
  sender: string;
  /** Printed header of the paper (COMANDA 12, the oportunidad's title). */
  head: string | null;
  text: string;
  meta: string | null;
  /** First answer in person to this type: x2 and a figurita (or the first fiesta in its place). */
  first: boolean;
  /** What the first-time mark says. */
  firstLabel: string;
  /** How a closed message ended (paid, expired). */
  status: string | null;
  statusColor: PaletteName;
  /** The first one is the main answer (E). */
  actions: MsgAction[];
}

/** m:ss */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const place = (a: AreaId) => t(`area.${a}` as StringKey);

export function senderOf(item: InboxItem): string {
  return t(`inbox.home.${item.from.home}` as StringKey, { breed: breedName(item.from.breed) });
}

/** The button of an estado's verb, with its price. */
function verbLabel(game: GameApi, v: Verb): string {
  const cost = money(game.sim.inbox.verbCost(v));
  switch (v.do) {
    case 'go':
      return t('inbox.verb.go');
    case 'inaugurate':
      return t('inbox.verb.inaugurate', { cost });
    case 'hire':
      return t('inbox.verb.hire', { cost });
    case 'equip':
      return t('inbox.verb.equip', { cost });
    default:
      return t('inbox.verb.go');
  }
}

function deny(): void {
  sfx.play('deny');
}

/** Everything a slip or a chat line shows of a message, and what its answers do. */
export function msgView(game: GameApi, item: InboxItem): MsgView {
  const sim = game.sim;
  const inbox = sim.inbox;
  const open = inbox.isOpen(item);
  const now = sim.time;
  const v: MsgView = {
    id: item.id, kind: item.kind, open, sender: senderOf(item), head: null, text: '', meta: null, first: false, firstLabel: t('inbox.op.first'),
    status: null, statusColor: 'stone', actions: [],
  };
  switch (item.kind) {
    case 'estado': {
      const vars: Record<string, string | number> = { ...item.vars, place: place(item.area) };
      if (typeof item.vars.cap === 'string') vars.cap = t(`cap.${item.vars.cap}` as StringKey);
      v.text = t(item.text, vars);
      const st = item.verb ? inbox.verbState(item.verb) : null;
      // Nothing left to do (the place filled up meanwhile): it just says so.
      if (!open || st === 'max') v.status = t('gs.estado.stale');
      else if (item.verb) {
        const verb = item.verb;
        v.actions.push({
          label: verbLabel(game, verb),
          enabled: st === 'ok' || st === 'travel',
          fill: verb.do === 'go' ? 'navy' : 'grassDk',
          spends: verb.do !== 'go' && inbox.verbCost(verb) > 0,
          run: () => {
            const r = inbox.act(item.id);
            if (r === 'travel') game.travel(verb.area);
            else if (r !== 'ok') deny();
          },
        });
      }
      break;
    }
    case 'pedido': {
      v.head = t('gs.comanda', { n: item.id });
      const vars = { n: item.count, place: place(item.area), breed: item.breed ? breedName(item.breed) : '' };
      v.text = t(item.breed ? 'inbox.pedido.breed' : 'inbox.pedido.any', vars);
      if (item.state === 'offered') {
        v.meta = `${t('inbox.pedido.window', { m: Math.round(item.window / 60) })} · ${t('inbox.pedido.reward', { s: item.reward.seconds })}`;
        const full = inbox.pedidos('active').length >= INBOX.pedidosActive;
        v.actions.push({
          label: full ? t('inbox.pedido.full') : t('inbox.pedido.accept'),
          enabled: !full,
          fill: 'grassDk',
          run: () => {
            if (!inbox.accept(item.id)) deny();
          },
        });
      } else if (item.state === 'active') {
        v.meta = t('gs.pedido.progress', { done: item.done, n: item.count, t: clock(item.deadline - now) });
      } else if (item.state === 'done') {
        v.status = t('inbox.pedido.done', { amount: money(item.paid ?? 0) });
        v.statusColor = 'grassDk';
      } else v.status = t('inbox.pedido.expired');
      break;
    }
    case 'oportunidad': {
      v.head = t(`inbox.op.${item.type}` as StringKey);
      v.text = t(`inbox.op.${item.type}.text` as StringKey, { place: place(item.area), breed: breedName(item.from.breed) });
      if (open) {
        v.meta = t('gs.op.left', { t: clock(item.deadline - now) });
        v.first = inbox.firstHere(item.type);
        v.actions.push({
          label: t('inbox.op.afar', { s: item.reward.seconds }),
          enabled: true,
          fill: 'grassDk',
          run: () => {
            if (inbox.answer(item.id, 'afar') === null) deny();
          },
        });
        const here = inbox.canAnswerHere(item.id);
        v.actions.push({
          label: here ? t('inbox.op.hereNow') : t('inbox.op.here'),
          enabled: here || (sim.canTravelNow() && sim.areaOpen(item.area)),
          fill: 'navy',
          run: () => {
            if (inbox.canAnswerHere(item.id)) {
              if (inbox.answer(item.id, 'here') === null) deny();
            } else game.travel(item.area);
          },
        });
      } else if (item.answered) {
        v.status = t(item.first ? 'inbox.op.paidFirst' : 'inbox.op.paid', { amount: money(item.paid ?? 0) });
        v.statusColor = 'grassDk';
      }
      break;
    }
    case 'fiesta': {
      v.head = t(item.name);
      v.text = t('gs.fiesta.host', { place: place(item.area) });
      v.meta = now < item.starts ? t('gs.fiesta.starts', { t: clock(item.starts - now) }) : now < item.ends ? t('gs.fiesta.now', { t: clock(item.ends - now) }) : null;
      if (open) {
        // Never there before: the first fiesta you attend in a place pays +45 s and its figurita.
        v.first = !item.attended && !sim.business.legacy.firsts.fiestas.includes(item.area);
        v.firstLabel = t('gs.fiesta.first');
        if (sim.area === item.area) {
          v.status = t(item.attended ? 'gs.fiesta.attended' : 'gs.fiesta.here');
          v.statusColor = 'lilacDk';
        } else {
          // The estado's 'go' verb: travel there (the colectivo, the remís, the plane).
          const go = { do: 'go' as const, area: item.area };
          v.actions.push({
            label: t('gs.fiesta.go'),
            enabled: inbox.verbState(go) === 'travel',
            fill: 'navy',
            run: () => {
              if (inbox.verbState(go) !== 'travel') return deny();
              inbox.dismiss(item.id);
              game.travel(item.area);
            },
          });
        }
      } else if (item.paid !== undefined) {
        v.status = t('gs.fiesta.paid', { amount: money(item.paid) });
        v.statusColor = 'grassDk';
      }
      break;
    }
  }
  return v;
}

/** A key cap: a little bone key with its letter (the slip that takes keys). */
export function keyCap(scene: Phaser.Scene, x: number, y: number, letter: string): Phaser.GameObjects.GameObject[] {
  const g = scene.add.graphics();
  drawShape(g, cardRects(x, y, 7, 9), { fill: 'bone', shadow: false });
  g.fillStyle(C('fog'), 1).fillRect(x, y + 8, 7, 1);
  const l = label(scene, 0, y, letter, 'ink');
  l.x = Math.round(x + (7 - l.width) / 2);
  return [g, l];
}

// --- the slips ---------------------------------------------------------------------------

interface SlipView {
  root: Phaser.GameObjects.Container;
  h: number;
  /** y it is going to. */
  ty: number;
  top: boolean;
}

/**
 * The papelitos stacked under the street sign, oldest on top. The HUD calls
 * update() every frame (arrivals, departures, the stack) and refresh() twice
 * a second (clocks and prices).
 */
export class Slips {
  private readonly views = new Map<number, SlipView>();
  private visible = true;
  private right = 0;
  private topY = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly game: () => GameApi | null,
  ) {}

  /** Bottom of the stack (art px; the top edge when there are none). */
  get bottom(): number {
    let y = this.topY;
    for (const v of this.views.values()) y = Math.max(y, v.ty + v.h + 2);
    return y;
  }

  get count(): number {
    return this.views.size;
  }

  update(right: number, top: number, visible: boolean): void {
    const game = this.game();
    const ids = game ? game.sim.inbox.slips.map((s) => s.item) : [];
    const moved = right !== this.right || top !== this.topY;
    this.right = right;
    this.topY = top;
    if (visible !== this.visible) {
      this.visible = visible;
      for (const v of this.views.values()) v.root.setVisible(visible);
    }
    let changed = moved;
    // Gone: slide back out to the right.
    for (const [id, v] of this.views) {
      if (ids.includes(id)) continue;
      this.views.delete(id);
      changed = true;
      this.scene.tweens.killTweensOf(v.root);
      this.scene.tweens.add({ targets: v.root, x: v.root.x + 30, alpha: 0, duration: 200, ease: 'Quad.easeIn', onComplete: () => v.root.destroy(true) });
    }
    // New: slide in from the right edge.
    for (const id of ids) {
      if (this.views.has(id) || !game) continue;
      const item = game.sim.inbox.item(id);
      if (!item) continue;
      const root = this.scene.add.container(right - SLIP_W + 40, 0).setDepth(40).setAlpha(0).setVisible(this.visible);
      const v: SlipView = { root, h: 0, ty: -1, top: false };
      this.views.set(id, v);
      this.build(game, item, v, ids[0] === id);
      this.scene.tweens.add({ targets: root, x: right - SLIP_W, alpha: 1, duration: 260, ease: 'Back.easeOut' });
      if (this.visible) sfx.play('unlock');
      changed = true;
    }
    if (game) for (const id of ids) {
      const v = this.views.get(id);
      if (v && v.top !== (ids[0] === id)) {
        const item = game.sim.inbox.item(id);
        if (item) this.build(game, item, v, ids[0] === id);
        changed = true;
      }
    }
    if (changed) this.stack(ids);
  }

  /** Clocks and prices: rebuild every slip. */
  refresh(): void {
    const game = this.game();
    if (!game) return;
    const ids = game.sim.inbox.slips.map((s) => s.item);
    for (const [id, v] of this.views) {
      const item = game.sim.inbox.item(id);
      if (item) this.build(game, item, v, ids[0] === id);
    }
    this.stack(ids);
  }

  /** E: the top slip's main answer. */
  answerTop(): boolean {
    const a = this.topView()?.actions[0];
    if (!a) return false;
    if (!a.enabled) {
      deny();
      return true;
    }
    sfx.play('ui');
    a.run();
    return true;
  }

  /** E held: a hold in progress on the top slip (05 §10.1: 0.3 s when it spends money). */
  private hold: { item: number; timer: Phaser.Time.TimerEvent; bar: Phaser.GameObjects.Graphics; tween: Phaser.Tweens.Tween } | null = null;

  /** E pressed: answer at once, or start the 0.3 s hold when the answer spends money. */
  pressTop(): boolean {
    if (this.hold) return true; // key repeat while held
    const game = this.game();
    const top = game?.sim.inbox.slips[0];
    const item = top ? game!.sim.inbox.item(top.item) : undefined;
    const spends = item?.kind === 'estado' && !!item.verb && (item.verb.do === 'hire' || item.verb.do === 'equip' || item.verb.do === 'inaugurate');
    if (!spends || !top) return this.answerTop();
    const a = this.topView()?.actions[0];
    if (!a) return false;
    if (!a.enabled) {
      deny();
      return true;
    }
    const v = this.views.get(top.item);
    const bar = this.scene.add.graphics().setDepth(41);
    const p = { t: 0 };
    const draw = () => {
      bar.clear();
      if (!v) return;
      bar.fillStyle(0x2e7d32, 0.85).fillRect(v.root.x + 2, v.root.y + v.h - 3, Math.round((SLIP_W - 4) * p.t), 2);
    };
    const tween = this.scene.tweens.add({ targets: p, t: 1, duration: HOLD_MS, onUpdate: draw });
    const timer = this.scene.time.delayedCall(HOLD_MS, () => {
      this.clearHold();
      this.answerTop();
    });
    this.hold = { item: top.item, timer, bar, tween };
    return true;
  }

  /** E released: a hold not yet complete is cancelled. */
  releaseTop(): void {
    this.clearHold();
  }

  private clearHold(): void {
    const h = this.hold;
    if (!h) return;
    this.hold = null;
    h.timer.remove(false);
    h.tween.stop();
    h.bar.destroy();
  }

  /** Q: put the top slip off (its message stays in GuauSap). */
  dismissTop(): boolean {
    const game = this.game();
    const top = game?.sim.inbox.slips[0];
    if (!game || !top) return false;
    sfx.play('ui');
    game.sim.inbox.dismiss(top.item);
    return true;
  }

  private topView(): MsgView | null {
    const game = this.game();
    const top = game?.sim.inbox.slips[0];
    const item = top ? game!.sim.inbox.item(top.item) : undefined;
    return game && item ? msgView(game, item) : null;
  }

  private stack(ids: number[]): void {
    let y = this.topY;
    for (const id of ids) {
      const v = this.views.get(id);
      if (!v) continue;
      if (v.ty !== y) {
        const first = v.ty < 0;
        v.ty = y;
        if (first) v.root.y = y;
        else this.scene.tweens.add({ targets: v.root, y, duration: 180, ease: 'Quad.easeOut' });
      }
      if (!this.scene.tweens.isTweening(v.root)) v.root.x = this.right - SLIP_W;
      y += v.h + GAP + 2;
    }
  }

  /** Paint one slip: its paper, the sender, the message and its answers. */
  private build(game: GameApi, item: InboxItem, sv: SlipView, top: boolean): void {
    const scene = this.scene;
    const root = sv.root;
    root.removeAll(true);
    sv.top = top;
    const m = msgView(game, item);
    const g = scene.add.graphics();
    root.add(g);
    const objs: Phaser.GameObjects.GameObject[] = [];
    const inner = SLIP_W - PAD * 2;
    let y = 3;

    // Sender: the chat bubble and who writes. Put off: x (Q on the top slip).
    objs.push(scene.add.image(PAD + 4, y + 4, TEX.icon('guausap')));
    objs.push(label(scene, PAD + 11, y, m.sender, 'asphalt'));
    const close = label(scene, SLIP_W - PAD - 5, y, 'x', 'stone').setInteractive({ useHandCursor: true });
    close.on('pointerover', () => close.setTint(C('red')));
    close.on('pointerout', () => close.setTint(C('stone')));
    close.on('pointerdown', () => {
      capture(scene);
      sfx.play('ui');
      game.sim.inbox.dismiss(item.id);
    });
    objs.push(close);
    if (top) objs.push(...keyCap(scene, SLIP_W - PAD - 15, y, 'Q'));
    y += 11;

    // The paper's printed header.
    let headY = -1;
    if (m.head) {
      const ink: PaletteName = m.kind === 'oportunidad' ? 'red' : m.kind === 'pedido' ? 'ink' : 'brickDk';
      objs.push(label(scene, PAD, y, m.head.toUpperCase(), ink, 'sign'));
      headY = y + 10;
      y += 12;
    }
    const body = wrap(m.text, inner).split('\n');
    objs.push(label(scene, PAD, y, body.join('\n'), 'ink'));
    y += body.length * 10;
    if (m.meta) {
      objs.push(label(scene, PAD, y, m.meta, 'asphalt'));
      y += 10;
    }
    if (m.first) {
      objs.push(scene.add.image(PAD + 4, y + 4, TEX.icon('figurita')));
      objs.push(label(scene, PAD + 11, y, m.firstLabel, 'teja'));
      y += 10;
    }
    if (m.status) {
      objs.push(label(scene, PAD, y, m.status, m.statusColor));
      y += 10;
    }
    // Answers: side by side, the main one first (E on the top slip).
    const textBottom = y;
    if (m.actions.length > 0) {
      y += 2;
      let x = PAD;
      if (top) {
        objs.push(...keyCap(scene, x, y + 1, 'E'));
        x += 10;
      }
      const n = m.actions.length;
      const w = Math.floor((SLIP_W - PAD - x - (n - 1) * 3) / n);
      m.actions.forEach((a, i) => {
        const b = button(scene, x + i * (w + 3), y, w, BTN_H, a.label, () => a.run(), a.fill);
        b.setEnabled(a.enabled);
        objs.push(b.root);
      });
      y += BTN_H + 2;
    }
    const h = y + 4;
    sv.h = h + (m.kind === 'pedido' ? 2 : 0);

    // The paper under it all.
    if (m.kind === 'pedido') {
      // A comanda: white thermal paper, torn at the bottom, a dotted line under its number.
      drawShape(g, receiptRects(0, 0, SLIP_W, h), { fill: 'paper' });
      if (headY > 0) dots(g, PAD, headY + 1, inner, false, 'stone');
      g.fillStyle(C('ink'), 0.12).fillRect(0, 0, SLIP_W, 2);
    } else if (m.kind === 'oportunidad' || m.kind === 'fiesta') {
      // An airmail envelope: red and blue stripes around the edge.
      drawShape(g, cardRects(0, 0, SLIP_W, h), { fill: 'paper' });
      airmail(g, 0, 0, SLIP_W, h);
    } else {
      // A note torn from the notebook, taped on.
      drawNotebook(g, 0, 0, SLIP_W, h, 0, false);
      // Ruled lines under each written line.
      g.fillStyle(C('celeste'), 0.35);
      for (let ly = 13; ly <= textBottom; ly += 10) g.fillRect(1, ly, SLIP_W - 2, 1);
      g.fillStyle(C('rose'), 0.8).fillRect(2, 0, 1, h);
      g.fillStyle(C('yellow'), 0.7).fillRect(Math.floor(SLIP_W / 2) - 6, -2, 13, 4);
    }
    root.add(objs);
  }
}

/** Airmail border: short diagonal-ish dashes of red and blue all around. */
function airmail(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number): void {
  const cols: PaletteName[] = ['red', 'paper', 'blue', 'paper'];
  for (let i = 0; i < w; i += 3) {
    const c = cols[Math.floor(i / 3) % 4]!;
    if (c === 'paper') continue;
    g.fillStyle(C(c), 0.9);
    const len = Math.min(3, w - i);
    g.fillRect(x + i, y, len, 2);
    g.fillRect(x + w - i - len, y + h - 2, len, 2);
  }
  for (let j = 2; j < h - 2; j += 3) {
    const c = cols[Math.floor(j / 3) % 4]!;
    if (c === 'paper') continue;
    g.fillStyle(C(c), 0.9);
    const len = Math.min(3, h - 2 - j);
    g.fillRect(x, y + j, 2, len);
    g.fillRect(x + w - 2, y + h - j - len, 2, len);
  }
}

/** A tiny 5x4 star (the stars of a place, where a 9x9 icon would not fit). */
export function tinyStar(g: Phaser.GameObjects.Graphics, x: number, y: number, on: boolean): void {
  g.fillStyle(C(on ? 'orange' : 'fog'), 1);
  g.fillRect(x + 2, y, 1, 1);
  g.fillRect(x, y + 1, 5, 1);
  g.fillRect(x + 1, y + 2, 3, 1);
  g.fillRect(x + 1, y + 3, 1, 1);
  g.fillRect(x + 3, y + 3, 1, 1);
  if (on) g.fillStyle(C('yellow'), 1).fillRect(x + 1, y + 1, 3, 1).fillRect(x + 2, y + 2, 1, 1);
}
