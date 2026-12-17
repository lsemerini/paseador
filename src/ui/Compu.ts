import type Phaser from 'phaser';
import { TEX } from '../art/textures';
import { breedName } from '../config/breeds';
import { PLACE_CHAIN, type AreaId } from '../config/stages';
import { t, type StringKey } from '../i18n/strings';
import { infraBought } from '../sim/clients';
import { companyIncome, INBOX, type PedidoItem } from '../sim/inbox';
import { STAR_KEYS, starList } from '../sim/stars';
import { POLICIES, type SimWorld } from '../sim/world';
import { viewSize } from '../view';
import { button, C, Modal } from './kit';
import { drawShape, receiptRects } from './paper';
import type { GameApi } from './panels';
import { measureText } from './text';
import { money } from './upgradeInfo';
import { ruleLines } from './capInfo';
import { fitText } from './Guia';
import { bestMode, modeGain } from '../sim/caps/premium';
import { CAP_RULE_LIST } from '../sim/caps';

/**
 * La compu (docs/core/05-compu.md §9.4–9.6; 07 §4.1, §4.4, M4 item 7): a wide
 * notebook page with two tabs.
 *
 * Planilla: one row per place you can be in (inaugurated first, then the ones
 * you are pioneering, greyed: "andá vos"). Its stars, Equipo n/N, $/min, the
 * atendida bar, the next robot (price: click to hire one), what it adds and
 * when it pays itself back; "<<" marks where the next robot pays best. The
 * Coordinador's policy per place and "Completar". The footer adds it all up,
 * holds el ahorro and the big "Contratar todo lo que alcance".
 *
 * Pedidos: the active and offered pedidos as comandas, with punched dots like
 * the boleto, the reward in seconds of company income and the clock.
 *
 * Live: the HUD calls refresh() twice a second.
 */

type Tab = 'planilla' | 'pedidos' | 'reglas';

/** Kept between openings. */
let tab: Tab = 'planilla';
let page = 0;
let rulesPage = 0;

const ROW_H = 14;
const TABS_H = 16;
const HEAD_H = 12;
const FOOT_H = 44;

const BAR_W = 40;
const ROBOT_W = 44;
const GAP = 8;

/** Columns (left edges, body coordinates), sized to their header and widest content. */
interface Cols {
  name: number;
  stars: number;
  crew: number;
  /** $/min is right-aligned at income + incomeW. */
  income: number;
  incomeW: number;
  bar: number;
  /** The atendida % is right-aligned here. */
  pctRight: number;
  robot: number;
  gain: number;
  payback: number;
  best: number;
  policy: number;
  policyW: number;
  complete: number;
  completeW: number;
  width: number;
}

function layoutCols(sim: SimWorld): Cols {
  const mw = (...ss: string[]) => Math.max(...ss.map((x) => measureText(x)));
  const name = 6;
  const stars = name + mw(t('compu.col.place'), ...places(sim).map((p) => areaName(p.area))) + GAP;
  const crew = stars + Math.max(45, mw(t('compu.col.stars'))) + GAP;
  const income = crew + mw(t('compu.col.crew'), '40/40') + GAP;
  const incomeW = mw(t('compu.col.income'), '$999.9M');
  const bar = income + incomeW + GAP;
  const pctRight = bar + Math.max(BAR_W + 4 + mw('100%'), mw(t('compu.col.served')));
  const robot = pctRight + GAP;
  const gain = robot + Math.max(ROBOT_W, mw(t('compu.col.robot'))) + 6;
  const payback = gain + mw(t('compu.col.gain'), t('compu.gain', { n: '999.9M' })) + 6;
  const best = payback + mw(t('compu.col.payback'), t('compu.payback', { n: '9.9' }), t('compu.paybackH', { n: 99 }));
  const policy = best + mw('<<') + 6;
  const policyW = mw(t('compu.col.policy'), ...POLICIES.map((p) => t(`policy.${p}` as StringKey))) + 12;
  const complete = policy + policyW + 4;
  const completeW = mw(t('compu.completeN', { n: 12 }), t('compu.complete')) + 12;
  return { name, stars, crew, income, incomeW, bar, pctRight, robot, gain, payback, best, policy, policyW, complete, completeW, width: complete + completeW + 6 };
}

let COL: Cols;

const areaName = (a: AreaId): string => t(`area.${a}` as StringKey);

/** "3:05" */
const clock = (s: number): string => {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
};

/** Places of the planilla: inaugurated first (in the order they opened), then the ones still being pioneered. */
function places(sim: SimWorld): { area: AreaId; open: boolean }[] {
  // Villa, then the order they open in (PLACE_CHAIN), then anything else (the Moon, Mars).
  const rank = (a: AreaId) => (a === 'villa' ? -1 : PLACE_CHAIN.includes(a) ? PLACE_CHAIN.indexOf(a) : PLACE_CHAIN.length);
  const all = [...sim.openAreas()].sort((x, y) => rank(x) - rank(y));
  const inaug = all.filter((a) => infraBought(sim.business, a));
  const pioneer = all.filter((a) => !infraBought(sim.business, a));
  return [...inaug.map((area) => ({ area, open: true })), ...pioneer.map((area) => ({ area, open: false }))];
}

/** The place where the next robot pays itself back soonest (the "<<"). */
function bestPlace(sim: SimWorld): AreaId | null {
  let best: AreaId | null = null;
  let bestPay = Infinity;
  for (const a of sim.openAreas()) {
    const r = sim.canHire(a);
    if (r !== 'ok' && r !== 'money') continue;
    const gain = sim.nextRobotGain(a);
    if (gain <= 0) continue;
    const pay = sim.hireCost(a) / gain;
    if (pay < bestPay) {
      bestPay = pay;
      best = a;
    }
  }
  return best;
}

function payback(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes > 99 * 60) return '—';
  if (minutes >= 60) return t('compu.paybackH', { n: Math.round(minutes / 60) });
  if (minutes < 1) return t('compu.paybackSec', { n: Math.max(1, Math.round(minutes * 60)) });
  return t('compu.payback', { n: minutes < 10 ? minutes.toFixed(1).replace(/\.0$/, '') : Math.round(minutes) });
}

export function openCompu(scene: Phaser.Scene, game: GameApi, onClose: () => void): Modal {
  const view = viewSize(scene);
  COL = layoutCols(game.sim);
  const w = Math.min(COL.width, view.width - 8);
  const bodyMax = view.height - 8 - 24;
  const perPage = Math.max(3, Math.floor((bodyMax - TABS_H - HEAD_H - FOOT_H) / ROW_H));
  const rowsNow = places(game.sim).length;
  const rowsShown = Math.ceil(rowsNow / Math.max(1, Math.ceil(rowsNow / perPage)));
  const guessH = TABS_H + HEAD_H + Math.max(rowsShown, 6) * ROW_H + FOOT_H + 18;

  const modal: Modal = new Modal(scene, t('dev.compu'), w, guessH, (m) => {
    const sim = game.sim;
    if (!sim.hasDevice('compu')) {
      m.text(6, 4, t('compu.locked'), 'stone');
      return;
    }
    const g = scene.add.graphics();
    m.add(g);

    // Tabs: two paper tabs, the open one joined to the page; money on the right.
    const nPed = sim.inbox.pedidos('offered').length + sim.inbox.pedidos('active').length;
    const tabs: [Tab, string][] = [
      ['planilla', t('compu.tab.planilla')],
      ['pedidos', nPed > 0 ? t('compu.tab.pedidosN', { n: nPed }) : t('compu.tab.pedidos')],
    ];
    // M5a: the rules of each place; with La oficina also the fiesta calendar and the especialidades.
    const rulesOn = CAP_RULE_LIST.some((r) => sim.caps.earned(r.id));
    if (rulesOn) tabs.push(['reglas', t(sim.hasDevice('oficina') ? 'compu.tab.oficina' : 'compu.tab.reglas')]);
    else if (tab === 'reglas') tab = 'planilla';
    let tx = 6;
    for (const [id, name] of tabs) {
      const tw = measureText(name) + 14;
      const on = tab === id;
      const b = button(scene, tx, 0, tw, 12, name, () => {
        if (tab === id) return;
        tab = id;
        modal.refresh();
      }, on ? 'grassDk' : 'slate');
      m.add(b.root);
      if (on) g.fillStyle(C('red'), 1).fillRect(tx + 2, 13, tw - 4, 1);
      tx += tw + 4;
    }
    const totalIncome = places(sim).reduce((s, p) => s + (p.open ? sim.demand.of(p.area).income : 0), 0);
    const cash = m.text(0, 2, t('compu.cash', { n: money(sim.business.money), r: money(totalIncome) }), 'ink');
    cash.x = w - 6 - cash.width;

    if (tab === 'planilla') buildPlanilla(m, g, sim, w, perPage);
    else if (tab === 'pedidos') buildPedidos(m, g, sim, w);
    else buildReglas(m, g, sim, w, perPage);
  }, onClose);

  function buildPlanilla(m: Modal, g: Phaser.GameObjects.Graphics, sim: SimWorld, w: number, maxRows: number): void {
    const all = places(sim);
    const pages = Math.max(1, Math.ceil(all.length / maxRows));
    // Balanced pages: every page as tall as the others (the sheet doesn't jump).
    const perPage = Math.max(1, Math.ceil(all.length / pages));
    page = Math.min(page, pages - 1);
    const shown = all.slice(page * perPage, (page + 1) * perPage);
    const best = bestPlace(sim);
    const policyOn = sim.canSetPolicy();

    // Header.
    const hy = TABS_H;
    const head = (x: number, key: StringKey, right?: number) => {
      const o = m.text(x, hy, t(key), 'asphalt');
      if (right !== undefined) o.x = right - o.width;
    };
    head(COL.name, 'compu.col.place');
    head(COL.stars, 'compu.col.stars');
    head(COL.crew, 'compu.col.crew');
    head(COL.income, 'compu.col.income', COL.income + COL.incomeW);
    head(COL.bar, 'compu.col.served');
    head(COL.robot, 'compu.col.robot');
    head(COL.gain, 'compu.col.gain');
    head(COL.payback, 'compu.col.payback');
    head(COL.policy, 'compu.col.policy');
    g.fillStyle(C('rose'), 0.9).fillRect(3, hy + HEAD_H - 2, w - 6, 1);

    const top = TABS_H + HEAD_H;
    shown.forEach(({ area, open }, i) => {
      const y = top + i * ROW_H;
      const ty = y + 2;
      if (i > 0) g.fillStyle(C('celeste'), 0.4).fillRect(3, y - 1, w - 6, 1);
      if (area === best) g.fillStyle(C('lime'), 0.35).fillRect(3, y, w - 6, ROW_H - 1);
      const here = area === sim.area;
      m.text(COL.name, ty, areaName(area), !open ? 'stone' : here ? 'brickDk' : 'ink');

      // Five stars.
      const s = starList(sim, area);
      STAR_KEYS.forEach((k, j) => drawStar(m, g, COL.stars + j * 9, y + 2, s[k]));

      if (!open) {
        // Being pioneered: you walk the goal yourself.
        const goal = sim.local.goalDone(area) ? null : sim.local.goalProgress(area as Exclude<AreaId, 'villa'>);
        m.text(COL.crew, ty, '—', 'stone');
        if (goal) m.text(COL.bar, ty, t('compu.goal', { n: goal.points, m: goal.need }), 'teja');
        else m.text(COL.bar, ty, t('compu.inaug'), 'teja');
        m.text(COL.robot, ty, t('compu.goYou'), 'stone');
        return;
      }

      const d = sim.demand.of(area);
      const crew = sim.crew(area);
      m.text(COL.crew, ty, `${crew.staffed}/${crew.circuits}`, crew.circuits > 0 && crew.staffed >= crew.circuits ? 'leaf' : 'ink');
      const inc = m.text(0, ty, `$${money(d.income)}`, 'grassDk');
      inc.x = COL.income + COL.incomeW - inc.width;

      // Atendida: green is served, amber is demand waiting.
      const served = Math.max(0, Math.min(1, d.atendida));
      const by = y + 5;
      g.fillStyle(C('ink'), 1).fillRect(COL.bar - 1, by - 1, BAR_W + 2, 5);
      g.fillStyle(C('orange'), 1).fillRect(COL.bar, by, BAR_W, 3);
      if (served > 0) g.fillStyle(C('grass'), 1).fillRect(COL.bar, by, Math.max(1, Math.round(BAR_W * served)), 3);
      const pct = m.text(0, ty, `${Math.round(served * 100)}%`, 'asphalt');
      pct.x = COL.pctRight - pct.width;

      // The next robot: its price (click: hire one), what it adds, when it pays back.
      const can = sim.canHire(area);
      const gain = sim.nextRobotGain(area);
      if (can === 'max') {
        const capped = sim.slotsIn(area) < crew.circuits;
        m.text(COL.robot, ty, capped ? t('compu.cap', { n: sim.slotsIn(area) }) : t('compu.full'), capped ? 'asphalt' : 'leaf');
      } else if (can === 'locked') {
        m.text(COL.robot, ty, '—', 'stone');
      } else {
        const cost = sim.hireCost(area);
        const hb = button(scene, COL.robot, y, ROBOT_W, 12, `$${money(cost)}`, () => {
          if (sim.hire(area) === 'ok') modal.refresh();
        }, 'grassDk');
        hb.setEnabled(can === 'ok');
        m.add(hb.root);
        if (gain > 0) {
          m.text(COL.gain, ty, t('compu.gain', { n: money(gain) }), 'grassDk');
          m.text(COL.payback, ty, payback(cost / gain), 'asphalt');
        }
        if (area === best) m.text(COL.best, ty, '<<', 'red');
      }

      // Policy (the Coordinador) and "Completar".
      const p = sim.policy[area] ?? 'manual';
      const pb = button(scene, COL.policy, y, COL.policyW, 12, t(`policy.${p}` as StringKey), () => {
        const next = POLICIES[(POLICIES.indexOf(p) + 1) % POLICIES.length]!;
        if (sim.setPolicy(area, next)) modal.refresh();
      }, p === 'manual' ? 'slate' : 'navy');
      pb.setEnabled(policyOn);
      m.add(pb.root);
      const plan = sim.bulkPlan(area);
      const left = sim.slotsIn(area) - sim.employeesIn(area).length;
      const cb = button(scene, COL.complete, y, COL.completeW, 12, plan.n > 0 && plan.n < left ? t('compu.completeN', { n: plan.n }) : t('compu.complete'), () => {
        if (sim.hireAll(area) > 0) modal.refresh();
      }, 'grassDk');
      cb.setEnabled(plan.n > 0);
      m.add(cb.root);
    });

    // Footer: totals, el ahorro, the big button, the pager.
    const fy = top + perPage * ROW_H + 1;
    g.fillStyle(C('ink'), 1).fillRect(3, fy, w - 6, 1);
    let robots = 0;
    let circuits = 0;
    let income = 0;
    for (const { area, open } of all) {
      if (!open) continue;
      const c = sim.crew(area);
      robots += sim.employeesIn(area).length;
      circuits += c.circuits;
      income += sim.demand.of(area).income;
    }
    const ly = fy + 4;
    m.text(COL.name, ly, t('compu.total'), 'ink');
    m.text(COL.crew, ly, `${robots}/${circuits}`, robots >= circuits && circuits > 0 ? 'leaf' : 'ink');
    const ti = m.text(0, ly, `$${money(income)}`, 'grassDk');
    ti.x = COL.income + COL.incomeW - ti.width;
    // El ahorro: nothing, or the next stage's gate (nothing automatic spends it).
    const res = sim.reserve === 'gate' ? 'gate' : 'none';
    const resLabel = res === 'gate' ? `${t('reserve.gate')} $${money(sim.reserveAmount())}` : t('reserve.none');
    const rw = Math.max(measureText(resLabel), measureText(t('reserve.none'))) + 12;
    const rb = button(scene, COL.bar, fy + 3, rw, 12, resLabel, () => {
      sim.reserve = res === 'gate' ? 0 : 'gate';
      modal.refresh();
    }, res === 'gate' ? 'navy' : 'slate');
    m.add(rb.root);
    if (!policyOn) m.text(COL.policy, ly, t('compu.policyHint'), 'stone');

    // The big button.
    const plan = sim.bulkPlan();
    const by = fy + 20;
    const bigLabel = plan.n > 0 ? t('compu.hireAll', { n: plan.n, cost: money(plan.cost) }) : t('compu.hireNone');
    const bw = measureText(bigLabel) + 24;
    const big = button(scene, Math.round((w - bw) / 2), by, bw, 15, bigLabel, () => {
      if (sim.hireAll() > 0) modal.refresh();
    }, 'grassDk');
    big.setEnabled(plan.n > 0);
    m.add(big.root);

    if (pages > 1) {
      const px = w - 6;
      const next = button(scene, px - 14, by + 2, 14, 11, '>', () => {
        page = (page + 1) % pages;
        modal.refresh();
      });
      const pg = m.text(0, by + 3, `${page + 1}/${pages}`, 'asphalt');
      pg.x = px - 14 - 4 - pg.width;
      const prev = button(scene, pg.x - 4 - 14, by + 2, 14, 11, '<', () => {
        page = (page + pages - 1) % pages;
        modal.refresh();
      });
      m.add(next.root, prev.root);
    }
  }

  /**
   * Reglas / Oficina (M5a; 07 §4.4): with La oficina the fiesta calendar (now
   * or next, then three hosts) and per place the especialidad switch; always
   * the rule numbers of each inaugurated place ("canil 9/40 · exprés 7/9").
   */
  function buildReglas(m: Modal, g: Phaser.GameObjects.Graphics, sim: SimWorld, w: number, maxRows: number): void {
    const oficina = sim.hasDevice('oficina');
    let y = TABS_H + 2;
    const now = sim.time;
    if (oficina) {
      m.text(6, y, t('compu.cal.title'), 'brickDk');
      y += 11;
      if (!sim.caps.earned('festejos')) {
        m.text(10, y, t('compu.cal.locked'), 'stone');
        y += 11;
      } else {
        const cur = sim.inbox.fiesta();
        const fname = (a: AreaId) => t(`fiesta.${a}` as StringKey);
        let start: number;
        if (cur) {
          const on = now >= cur.starts;
          m.text(10, y, on
            ? t('compu.cal.now', { place: areaName(cur.area), name: fname(cur.area), t: clock(cur.ends - now) })
            : t('compu.cal.soon', { place: areaName(cur.area), name: fname(cur.area), t: clock(cur.starts - now) }), on ? 'lilacDk' : 'ink');
          start = cur.starts + INBOX.fiestaEvery;
        } else {
          start = now + (sim.inbox.fiestaIn() ?? 0);
          m.text(10, y, t('compu.cal.next', { t: clock(start - now) }), 'ink');
        }
        y += 11;
        const hosts = sim.inbox.nextHosts(3);
        if (hosts.length === 0) {
          m.text(10, y, t('compu.cal.none'), 'stone');
          y += 11;
        }
        const firsts = sim.business.legacy.firsts.fiestas;
        hosts.forEach((a, i) => {
          m.text(10, y, `${i + 1}. ${t('compu.cal.row', { place: areaName(a), name: fname(a) })}`, 'asphalt');
          const tt = m.text(0, y, t('compu.cal.in', { t: clock(start + i * INBOX.fiestaEvery - now) }), 'asphalt');
          tt.x = 230;
          if (!firsts.includes(a)) m.text(280, y, t('compu.cal.first'), 'teja');
          y += 10;
        });
      }
      g.fillStyle(C('celeste'), 0.5).fillRect(3, y + 1, w - 6, 1);
      y += 4;
    }
    const all = places(sim).filter((p) => p.open).map((p) => p.area);
    if (!CAP_RULE_LIST.some((r) => sim.caps.earned(r.id))) {
      m.text(6, y, t('compu.rules.none'), 'stone');
      return;
    }
    // Header.
    const espX = 100;
    const espW = 62;
    const rulesX = oficina ? espX + espW * 2 + 84 : espX;
    m.text(COL.name, y, t('compu.col.place'), 'asphalt');
    if (oficina) m.text(espX, y, t('compu.col.esp'), 'asphalt');
    m.text(rulesX, y, t('compu.col.rules'), 'asphalt');
    g.fillStyle(C('rose'), 0.9).fillRect(3, y + HEAD_H - 2, w - 6, 1);
    y += HEAD_H;
    const rows = Math.max(3, maxRows - Math.ceil((y - TABS_H - HEAD_H) / ROW_H));
    const pages = Math.max(1, Math.ceil(all.length / rows));
    rulesPage = Math.min(rulesPage, pages - 1);
    all.slice(rulesPage * rows, (rulesPage + 1) * rows).forEach((area, i) => {
      const ry = y + i * ROW_H;
      if (i > 0) g.fillStyle(C('celeste'), 0.4).fillRect(3, ry - 1, w - 6, 1);
      m.text(COL.name, ry + 2, areaName(area), area === sim.area ? 'brickDk' : 'ink');
      if (oficina) {
        if (sim.canSetEspecialidad(area, 'boutique')) {
          const e = sim.business.especialidad[area];
          const mode = e?.mode ?? 'volumen';
          const best = bestMode(sim, area);
          (['volumen', 'boutique'] as const).forEach((k, j) => {
            const gain = Math.round(modeGain(sim, area, k) * 100);
            const b = button(scene, espX + j * (espW + 3), ry, espW, 12, `${t(`compu.esp.${k}`)} ${gain >= 0 ? '+' : ''}${gain}%`, () => {
              if (sim.setEspecialidad(area, k)) modal.refresh();
            }, mode === k ? 'grassDk' : 'slate');
            m.add(b.root);
          });
          const ax = espX + espW * 2 + 8;
          if (e && now < e.ready) m.text(ax, ry + 2, t('compu.esp.reforma', { t: clock(e.ready - now) }), 'orange');
          else if (best !== mode) m.text(ax, ry + 2, t('compu.esp.best', { mode: t(`compu.esp.${best}`) }), 'red');
        } else m.text(espX, ry + 2, t('compu.esp.no'), 'stone');
      }
      const lines = ruleLines(sim, area).map((l) => l.short).join(' · ');
      m.text(rulesX, ry + 2, fitText(lines || '—', w - rulesX - 6), lines ? 'asphalt' : 'stone');
    });
    const fy = y + rows * ROW_H + 2;
    if (oficina) m.text(6, fy, t('compu.esp.help'), 'stone');
    if (pages > 1) {
      const px = w - 6;
      const next = button(scene, px - 14, fy, 14, 11, '>', () => {
        rulesPage = (rulesPage + 1) % pages;
        modal.refresh();
      });
      const prev = button(scene, px - 32, fy, 14, 11, '<', () => {
        rulesPage = (rulesPage + pages - 1) % pages;
        modal.refresh();
      });
      m.add(next.root, prev.root);
    }
  }

  /** A 9x9 star icon (props.ts), drawn by hand while it does not exist. */
  function drawStar(m: Modal, g: Phaser.GameObjects.Graphics, x: number, y: number, on: boolean): void {
    const key = TEX.icon(on ? 'star' : 'starOff');
    if (scene.textures.exists(key)) {
      m.add(scene.add.image(x, y, key).setOrigin(0));
      return;
    }
    g.fillStyle(C(on ? 'yellow' : 'creamDk'), 1);
    g.fillRect(x + 3, y + 1, 3, 1).fillRect(x, y + 2, 9, 1).fillRect(x + 1, y + 3, 7, 1).fillRect(x + 2, y + 4, 5, 1);
    g.fillRect(x + 1, y + 5, 3, 1).fillRect(x + 5, y + 5, 3, 1).fillRect(x + 4, y, 1, 1);
  }

  function buildPedidos(m: Modal, g: Phaser.GameObjects.Graphics, sim: SimWorld, w: number): void {
    const active = sim.inbox.pedidos('active');
    const offered = sim.inbox.pedidos('offered');
    const perMin = companyIncome(sim.business, sim.time);
    const cols = 3;
    const gap = 8;
    const cw = Math.floor((w - 12 - gap * (cols - 1)) / cols);
    const ch = 62;
    let y = TABS_H + 2;

    m.text(6, y, t('compu.ped.active', { n: active.length, m: INBOX.pedidosActive }), 'asphalt');
    y += 12;
    if (active.length === 0) {
      m.text(10, y, t('compu.ped.noneActive'), 'stone');
      y += 14;
    } else {
      active.forEach((p, i) => comanda(m, g, sim, p, 6 + i * (cw + gap), y, cw, ch, perMin));
      y += ch + 8;
    }
    g.fillStyle(C('celeste'), 0.5).fillRect(3, y - 3, w - 6, 1);
    m.text(6, y, t('compu.ped.offered'), 'asphalt');
    const hint = active.length >= INBOX.pedidosActive ? t('inbox.pedido.full') : t('compu.ped.every');
    const ht = m.text(0, y, hint, 'stone');
    ht.x = w - 6 - ht.width;
    y += 12;
    if (offered.length === 0) {
      m.text(10, y, t('compu.ped.noneOffered'), 'stone');
      return;
    }
    offered.forEach((p, i) => comanda(m, g, sim, p, 6 + i * (cw + gap), y, cw, ch, perMin));
  }

  /** One pedido as a kitchen order ticket: who, what, punched dots, the reward, the clock. */
  function comanda(m: Modal, g: Phaser.GameObjects.Graphics, sim: SimWorld, p: PedidoItem, x: number, y: number, w: number, h: number, perMin: number): void {
    const activeP = p.state === 'active';
    drawShape(g, receiptRects(x, y, w, h), { fill: activeP ? 'bone' : 'paper' });
    // The header band: "COMANDA 17" and the sender.
    g.fillStyle(C(activeP ? 'peach' : 'creamDk'), 1).fillRect(x, y, w, 11);
    g.fillStyle(C('ink'), 0.25).fillRect(x + 2, y + 11, w - 4, 1);
    m.text(x + 4, y + 1, t('compu.ped.comanda', { n: p.id }), activeP ? 'brickDk' : 'ink');
    const from = t(`inbox.home.${p.from.home}` as StringKey, { breed: breedName(p.from.breed) });
    const ft = m.text(0, y + 1, from, 'asphalt');
    ft.x = x + w - 4 - ft.width;
    if (ft.x < x + 60) ft.setVisible(false);
    // What: "12 paseos de Caniche en Recoleta".
    const what = p.breed
      ? t('inbox.pedido.breed', { n: p.count, breed: breedName(p.breed), place: areaName(p.area) })
      : t('inbox.pedido.any', { n: p.count, place: areaName(p.area) });
    m.text(x + 4, y + 13, what, 'ink');
    // Punched dots: one per walk (or per share of them when the count is big).
    const count = Math.max(1, p.count);
    const maxDots = Math.floor((w - 50) / 5);
    const n = Math.min(count, maxDots);
    const done = Math.floor((Math.min(p.done, count) / count) * n);
    for (let i = 0; i < n; i++) {
      const dx = x + 5 + i * 5;
      const dy = y + 26;
      if (i < done) g.fillStyle(C('ink'), 0.85).fillRect(dx, dy, 3, 3);
      else g.fillStyle(C('fog'), 1).fillRect(dx, dy, 3, 1).fillRect(dx, dy + 2, 3, 1).fillRect(dx, dy, 1, 3).fillRect(dx + 2, dy, 1, 3);
    }
    const cnt = m.text(0, y + 23, `${Math.min(p.done, p.count)}/${p.count}`, activeP ? 'ink' : 'asphalt');
    cnt.x = x + w - 4 - cnt.width;
    // Reward: seconds of company income (and what that is now).
    const amount = (p.reward.seconds / 60) * perMin;
    m.text(x + 4, y + 33, t('inbox.pedido.reward', { s: p.reward.seconds }), 'grassDk');
    if (amount > 0) {
      const am = m.text(0, y + 33, `≈ $${money(amount)}`, 'grassDk');
      am.x = x + w - 4 - am.width;
    }
    // The clock, and Aceptar on an offer.
    const by = y + h - 15;
    if (activeP) {
      const left = p.deadline - sim.time;
      m.text(x + 4, by + 2, t('inbox.pedido.left', { t: clock(left) }), left < 60 ? 'red' : 'asphalt');
    } else {
      m.text(x + 4, by + 2, t('inbox.pedido.window', { m: Math.round(p.window / 60) }), 'asphalt');
      const aw = measureText(t('inbox.pedido.accept')) + 14;
      const ab = button(scene, x + w - 4 - aw, by, aw, 12, t('inbox.pedido.accept'), () => {
        if (sim.inbox.accept(p.id)) modal.refresh();
      }, 'grassDk');
      ab.setEnabled(sim.inbox.pedidos('active').length < INBOX.pedidosActive);
      m.add(ab.root);
    }
  }

  return modal;
}
