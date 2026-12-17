import type Phaser from 'phaser';
import type { AreaId } from '../config/stages';
import { t, type StringKey } from '../i18n/strings';
import { infraBought } from '../sim/clients';
import type { PlaceDemand } from '../sim/demand';
import type { BuyResult, Employee, SimWorld } from '../sim/world';
import { viewSize } from '../view';
import { TEX } from '../art/textures';
import { sfx } from '../audio/sfx';
import { STAR_KEYS, starList } from '../sim/stars';
import { button, C, capture, label, wrap } from './kit';
import { msgView, tinyStar } from './Inbox';
import { cardRects, drawShape, drawSign, uiLook } from './paper';
import { measureText } from './text';
import type { GameApi } from './panels';
import { money } from './upgradeInfo';

/**
 * El celu (docs/core/07-proposal.md §4.3, §4.4; 05 §7 "Pocket"): a phone that
 * pops over the top-right corner without dimming the world. One card per
 * inaugurated place: its bar (demand atendida), staffed circuits n/N, what
 * it earns of what it could ("$136K de $175K/min", M3), "Contratar $X" (a
 * flat price per place; once every circuit is staffed, "+1 circuito" when a
 * circuit capability is on offer there) and "Ir". Hiring and travelling work
 * from anywhere with it.
 *
 * M4: two tabs. Lugares (every open place with its five stars; one not
 * inaugurated yet only says "pioneer first") and GuauSap (n): the inbox as a
 * chat, newest first, each message with its answers, and "No molestar".
 */

/** The pocket: 124x176 art px. */
export const CELU_W = 124;
export const CELU_H = 176;
const HEAD_H = 16;
/** The tab strip under the status bar: Lugares | GuauSap (n). */
const TAB_H = 11;
const BODY_Y = HEAD_H + TAB_H + 1;
const ROW_H = 37;
const FOOT_H = 14;
const PER_PAGE = Math.floor((CELU_H - BODY_Y - FOOT_H - 4) / ROW_H);

// --- what the UI reads from the sim (M1 API, sim/world.ts) ---------------------------

export function hasCelu(sim: SimWorld): boolean {
  return sim.hasDevice('celu');
}

/** Travel from where you stand: at the stop, or anywhere with the celu. */
export function canTravelNow(sim: SimWorld): boolean {
  return sim.canTravelNow();
}

/** LA LÍNEA: hires come with a standard circuit (nobody has to record one). */
export function standardOn(sim: SimWorld): boolean {
  return sim.standardCircuitsOn();
}

/** The celu's offer: 'locked' until LA LÍNEA, 'max' once owned. */
export function celuOffer(sim: SimWorld): BuyResult {
  return sim.canBuyDevice('celu');
}

export function buyCelu(sim: SimWorld): BuyResult {
  return sim.buyDevice('celu');
}

export function celuPrice(sim: SimWorld): number {
  return sim.devicePrice('celu');
}

/** Price of the next hire in a place. */
export function nextHireCost(sim: SimWorld, area: AreaId): number {
  return sim.hireCost(area);
}

export function placeDemand(sim: SimWorld, area: AreaId): PlaceDemand {
  return sim.demand.of(area);
}

/** The standard circuit an employee walks (null: recorded by hand, or none yet). */
export function circuitOf(e: Employee): string | null {
  return e.circuit;
}

/** Places the celu lists: every inaugurated place you can be in. */
export function inauguratedPlaces(sim: SimWorld): AreaId[] {
  return sim.openAreas().filter((a) => infraBought(sim.business, a));
}

// --- the pop-over --------------------------------------------------------------------

export type CeluTab = 'places' | 'inbox';

export class Celu {
  private root: Phaser.GameObjects.Container | null = null;
  private tab: CeluTab = 'places';
  private readonly page: Record<CeluTab, number> = { places: 0, inbox: 0 };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly game: () => (GameApi & { sim: SimWorld }) | null,
    /** Top edge (under the toolbar). */
    private readonly top: () => number,
  ) {}

  get isOpen(): boolean {
    return this.root !== null;
  }

  toggle(): void {
    if (this.root) this.close();
    else this.open();
  }

  open(tab?: CeluTab): void {
    this.close();
    if (tab) this.tab = tab;
    this.root = this.scene.add.container(0, 0).setDepth(150);
    this.build();
  }

  close(): void {
    this.root?.destroy(true);
    this.root = null;
  }

  /** Live numbers: rebuilt a couple of times a second by the HUD. */
  refresh(): void {
    if (!this.root) return;
    this.root.removeAll(true);
    this.build();
  }

  private setTab(tab: CeluTab): void {
    if (tab === this.tab) return;
    this.tab = tab;
    this.refresh();
  }

  private build(): void {
    const game = this.game();
    const root = this.root;
    if (!game || !root) return;
    const sim = game.sim;
    const scene = this.scene;
    const x = viewSize(scene).width - 4 - CELU_W;
    const y = this.top();
    root.setPosition(x, y);
    const add = (...o: Phaser.GameObjects.GameObject[]) => root.add(o);

    // The phone: a dark case, a paper screen, a status bar in the place's colours.
    const g = scene.add.graphics();
    drawShape(g, cardRects(0, 0, CELU_W, CELU_H), { fill: 'night' });
    g.fillStyle(C('paper'), 1).fillRect(3, 3, CELU_W - 6, CELU_H - 6);
    drawSign(g, 3, 3, CELU_W - 6, HEAD_H - 3, uiLook());
    // Swallow clicks on the phone: they must not walk you there.
    const hit = scene.add.zone(0, 0, CELU_W, CELU_H).setOrigin(0).setInteractive();
    hit.on('pointerdown', () => capture(scene));
    add(g, hit);
    const look = uiLook();
    add(label(scene, 7, 5, t('celu.title'), look.signInk, 'sign'));
    const close = label(scene, CELU_W - 12, 5, 'x', look.signInk).setInteractive();
    close.on('pointerdown', () => {
      capture(scene);
      this.close();
    });
    add(close);

    // The tabs: Lugares | GuauSap (n), like two folder tabs on the screen.
    const n = sim.inbox.openCount();
    const tabs: { id: CeluTab; text: string }[] = [
      { id: 'places', text: t('gs.tab.places') },
      { id: 'inbox', text: n > 0 ? t('gs.tab.inbox', { n }) : t('gs.tab.inboxNone') },
    ];
    const tw = Math.floor((CELU_W - 6) / 2);
    tabs.forEach((tb, i) => {
      const tx = 3 + i * tw;
      const on = tb.id === this.tab;
      g.fillStyle(C(on ? 'paper' : 'creamDk'), 1).fillRect(tx, HEAD_H, tw + (i === 1 ? CELU_W - 6 - 2 * tw : 0), TAB_H);
      if (!on) g.fillStyle(C('ink'), 0.25).fillRect(tx, HEAD_H + TAB_H - 1, tw + (i === 1 ? 1 : 0), 1);
      const l = label(scene, 0, HEAD_H + 1, tb.text, on ? 'ink' : 'asphalt');
      l.x = Math.round(tx + (tw - l.width) / 2);
      const z = scene.add.zone(tx, HEAD_H, tw, TAB_H).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => {
        capture(scene);
        sfx.play('ui');
        this.setTab(tb.id);
      });
      add(l, z);
    });
    g.fillStyle(C('ink'), 0.6).fillRect(3 + tw, HEAD_H, 1, TAB_H);

    if (this.tab === 'places') this.buildPlaces(game, g, add);
    else this.buildInbox(game, g, add);
  }

  /** A pager at the foot of the screen. */
  private pager(pages: number, add: (...o: Phaser.GameObjects.GameObject[]) => void): void {
    if (pages <= 1) return;
    const scene = this.scene;
    const py = CELU_H - FOOT_H;
    const tab = this.tab;
    const prev = button(scene, 7, py, 14, 10, '<', () => {
      this.page[tab] = (this.page[tab] + pages - 1) % pages;
      this.refresh();
    });
    const next = button(scene, CELU_W - 7 - 14, py, 14, 10, '>', () => {
      this.page[tab] = (this.page[tab] + 1) % pages;
      this.refresh();
    });
    const pg = label(scene, 0, py + 1, `${this.page[tab] + 1}/${pages}`, 'asphalt');
    pg.x = Math.round(CELU_W / 2 - pg.width / 2);
    add(prev.root, next.root, pg);
  }

  /** Lugares: every open place, its five stars; hire and go from the inaugurated ones. */
  private buildPlaces(game: GameApi & { sim: SimWorld }, g: Phaser.GameObjects.Graphics, add: (...o: Phaser.GameObjects.GameObject[]) => void): void {
    const sim = game.sim;
    const scene = this.scene;
    const text = (tx: number, ty: number, s: string, color: Parameters<typeof label>[4] = 'ink') => {
      const o = label(scene, tx, ty, s, color);
      add(o);
      return o;
    };
    const places = sim.openAreas();
    if (places.length === 0) {
      text(7, BODY_Y + 2, t('celu.none'), 'stone');
      return;
    }
    const pages = Math.max(1, Math.ceil(places.length / PER_PAGE));
    this.page.places = Math.min(this.page.places, pages - 1);
    const shown = places.slice(this.page.places * PER_PAGE, (this.page.places + 1) * PER_PAGE);
    const inner = CELU_W - 14;
    shown.forEach((a, i) => {
      const ry = BODY_Y + 2 + i * ROW_H;
      const here = a === sim.area;
      if (i > 0) g.fillStyle(C('creamDk'), 1).fillRect(5, ry - 2, CELU_W - 10, 1);
      // Line 1: the place and its staffed circuits.
      text(7, ry, t(`area.${a}` as StringKey), here ? 'brickDk' : 'ink');
      const sl = starList(sim, a);
      const starsW = STAR_KEYS.length * 6 - 1;
      if (!infraBought(sim.business, a)) {
        // Not inaugurated: no actions, the list says "pioneer first" (05 §9.2).
        STAR_KEYS.forEach((k, j) => tinyStar(g, CELU_W - 7 - starsW + j * 6, ry + 3, sl[k]));
        // Robots wait for the pioneer goal, walked by you in person (hireLock 'goal').
        const hint = !sim.local.goalDone(a) ? t('hire.goal') : t('gs.pioneer');
        text(7, ry + 10, wrap(hint, inner - 32), 'stone');
        const gb = button(scene, CELU_W - 7 - 26, ry + 12, 26, 11, here ? t('celu.here') : t('celu.go'), () => {
          if (here) return;
          this.close();
          game.travel(a);
        }, 'navy');
        gb.setEnabled(!here && canTravelNow(sim));
        add(gb.root);
        return;
      }
      const d = placeDemand(sim, a);
      const nn = text(0, ry, `${d.staffed}/${d.circuits}`, d.circuits > 0 && d.staffed >= d.circuits ? 'leaf' : 'asphalt');
      nn.x = CELU_W - 7 - nn.width;
      const pct = text(0, ry, `${Math.round(Math.max(0, Math.min(1, d.atendida)) * 100)}%`, 'stone');
      pct.x = nn.x - 5 - pct.width;
      // The bar: green is served, amber is demand still waiting.
      const by = ry + 9;
      const served = Math.max(0, Math.min(1, d.atendida));
      g.fillStyle(C('ink'), 1).fillRect(6, by - 1, inner + 2, 4);
      g.fillStyle(C('orange'), 1).fillRect(7, by, inner, 2);
      if (served > 0) g.fillStyle(C('grass'), 1).fillRect(7, by, Math.max(1, Math.round(inner * served)), 2);
      // Line 2: what it earns of what it could (M3), and its five stars.
      text(7, ry + 13, t('celu.of', { n: money(d.income), m: money(Math.max(d.income, d.ceiling)) }), 'stone');
      STAR_KEYS.forEach((k, j) => tinyStar(g, CELU_W - 7 - starsW + j * 6, ry + 16, sl[k]));
      // Line 3: hire there (once full: a capability circuit on offer), go there.
      const can = sim.canHire(a);
      const full = can === 'max';
      const cap = full ? sim.capCircuitsOffered(a)[0] : undefined;
      const hireW = 80;
      const hireLabel = cap ? t('celu.capCircuit', { cost: money(nextHireCost(sim, a)) }) : full ? t('celu.full') : t('celu.hire', { cost: money(nextHireCost(sim, a)) });
      const hb = button(scene, 7, ry + 23, hireW, 11, hireLabel, () => {
        if ((cap ? sim.buyCapCircuit(a, cap) : sim.hire(a)) === 'ok') this.refresh();
      }, 'grassDk');
      hb.setEnabled(cap ? sim.canBuyCapCircuit(a, cap) === 'ok' : can === 'ok');
      add(hb.root);
      const goW = CELU_W - 7 - (7 + hireW + 3);
      const gb = button(scene, 7 + hireW + 3, ry + 23, goW, 11, here ? t('celu.here') : t('celu.go'), () => {
        if (here) return;
        this.close();
        game.travel(a);
      }, 'navy');
      gb.setEnabled(!here && canTravelNow(sim));
      add(gb.root);
    });
    this.pager(pages, add);
  }

  /** GuauSap: the chat, newest first, each line with its answers; "No molestar" on top. */
  private buildInbox(game: GameApi & { sim: SimWorld }, g: Phaser.GameObjects.Graphics, add: (...o: Phaser.GameObjects.GameObject[]) => void): void {
    const sim = game.sim;
    const scene = this.scene;
    const inner = CELU_W - 14;
    const quiet = label(scene, 0, BODY_Y + 1, t(sim.inbox.quiet ? 'gs.quietOn' : 'gs.quietOff'), sim.inbox.quiet ? 'brickDk' : 'asphalt').setInteractive({ useHandCursor: true });
    quiet.x = CELU_W - 7 - quiet.width;
    quiet.on('pointerdown', () => {
      capture(scene);
      sfx.play('ui');
      sim.inbox.quiet = !sim.inbox.quiet;
      this.refresh();
    });
    add(quiet);
    const top = BODY_Y + 13;
    g.fillStyle(C('creamDk'), 1).fillRect(5, top - 2, CELU_W - 10, 1);
    const items = [...sim.inbox.items].reverse();
    if (items.length === 0) {
      add(label(scene, 7, top + 2, t('gs.empty'), 'stone'));
      return;
    }
    // Lay every message out once, then cut pages by height.
    const bottom = CELU_H - FOOT_H - 3;
    const views = items.map((it) => {
      const m = msgView(game, it);
      // Done with: one line of what it was, and how it ended.
      if (!m.open) return { m, h: 10 + (m.status && m.kind !== 'estado' ? 10 : 0) + 3 };
      const body = wrap(m.text, inner).split('\n').length;
      const h = 10 + (m.head ? 10 : 0) + body * 10 + (m.meta ? 10 : 0) + (m.first ? 10 : 0) + (m.status ? 10 : 0) + (m.actions.length > 0 ? 13 : 0) + 3;
      return { m, h };
    });
    const pages: (typeof views)[] = [[]];
    let used = 0;
    for (const v of views) {
      if (used + v.h > bottom - top && pages[pages.length - 1]!.length > 0) {
        pages.push([]);
        used = 0;
      }
      pages[pages.length - 1]!.push(v);
      used += v.h;
    }
    this.page.inbox = Math.min(this.page.inbox, pages.length - 1);
    let y = top;
    pages[this.page.inbox]!.forEach(({ m, h }, i) => {
      if (i > 0) g.fillStyle(C('creamDk'), 1).fillRect(5, y - 2, CELU_W - 10, 1);
      const dim = !m.open;
      // A little colour bar by kind: estado note, pedido comanda, oportunidad envelope.
      g.fillStyle(C(m.kind === 'pedido' ? 'stone' : m.kind === 'oportunidad' ? 'red' : m.kind === 'fiesta' ? 'lilac' : 'grass'), dim ? 0.35 : 1).fillRect(4, y, 1, h - 4);
      let ly = y;
      if (dim) {
        add(label(scene, 7, ly, clip(m.head ? `${m.head}: ${m.text}` : m.text, inner), 'stone'));
        if (m.status && m.kind !== 'estado') add(label(scene, 7, ly + 10, clip(m.status, inner), m.statusColor));
        y += h;
        return;
      }
      add(label(scene, 7, ly, m.sender, 'asphalt'));
      ly += 10;
      if (m.head) {
        add(label(scene, 7, ly, m.head, dim ? 'stone' : m.kind === 'oportunidad' ? 'red' : 'brickDk'));
        ly += 10;
      }
      const body = wrap(m.text, inner);
      add(label(scene, 7, ly, body, dim ? 'stone' : 'ink'));
      ly += body.split('\n').length * 10;
      if (m.meta) {
        add(label(scene, 7, ly, m.meta, 'asphalt'));
        ly += 10;
      }
      if (m.first) {
        add(scene.add.image(11, ly + 4, TEX.icon('figurita')), label(scene, 18, ly, clip(m.firstLabel, inner - 11), 'teja'));
        ly += 10;
      }
      if (m.status) {
        add(label(scene, 7, ly, m.status, m.statusColor));
        ly += 10;
      }
      if (m.actions.length > 0) {
        ly += 1;
        const n = m.actions.length;
        const w = Math.floor((inner - (n - 1) * 3) / n);
        m.actions.forEach((a, j) => {
          const b = button(scene, 7 + j * (w + 3), ly, w, 11, a.label, () => {
            a.run();
            this.refresh();
          }, a.fill);
          b.setEnabled(a.enabled);
          add(b.root);
        });
      }
      y += h;
    });
    this.pager(pages.length, add);
  }
}

/** Cut a line to a width, with an ellipsis. */
function clip(s: string, w: number): string {
  if (measureText(s) <= w) return s;
  let out = s;
  while (out.length > 1 && measureText(`${out}…`) > w) out = out.slice(0, -1);
  return `${out.trimEnd()}…`;
}
