import { CITIES } from '../config/cities';
import { viewSize } from '../view';
import { EFFECT } from '../config/upgrades';
import { cityInaugurated, robotPayMul } from '../sim/clients';
import type Phaser from 'phaser';
import { measureText } from './text';
import { pointerXY } from '../view';
import { TEX } from '../art/textures';
import { MILESTONES, PRESTIGE, UNITS, unitDef, type UnitId } from '../config/empire';
import { STAGES } from '../config/stages';
import { t, type StringKey } from '../i18n/strings';
import { empireRates, legacyMul, nextMilestone, unitRate } from '../sim/empire';
import { C, Modal, wrap } from './kit';
import type { GameApi } from './panels';
import { money } from './upgradeInfo';

/**
 * The Empire panel (stage Nordelta onwards): one row per unit kind, buy x1 /
 * x10 / max, milestone progress, and the Jubilarse (retire) section.
 *
 * Layout (body coordinates): a totals line with the pager, a two-line info
 * area (help text, or the hovered unit's description), a page of unit rows
 * (open units, then the next stage's units greyed out), and the retire strip.
 * Rows per page come from the screen height, so it always fits.
 */

const ROW_H = 18;
const LIST_Y = 30;
const RETIRE_H = 28;
const BAR_W = 52;

type Row = { id: UnitId; locked: boolean };

const unitName = (id: UnitId) => t(`unit.${id}` as StringKey);
const stageName = (i: number) => t(`stage.${STAGES[i]!.id}` as StringKey);

/** Small rates (producers build 0.05/s) need decimals; big ones use money(). */
function rate(n: number): string {
  if (n >= 10000) return money(n);
  if (n >= 100) return String(Math.floor(n));
  return n.toFixed(2).replace(/\.?0+$/, '') || '0';
}

function mulText(m: number): string {
  return m >= 1000 ? money(m) : m.toFixed(m >= 100 ? 0 : 1).replace(/\.0$/, '');
}

export function openEmpire(scene: Phaser.Scene, game: GameApi, onClose: () => void): Modal {
  const w = Math.min(400, viewSize(scene).width - 8);
  // Body may use the whole screen minus the frame's margins and title bar.
  const bodyMax = viewSize(scene).height - 8 - 24;
  const maxRows = Math.max(3, Math.floor((bodyMax - LIST_Y - RETIRE_H - 2) / ROW_H));
  /** Rows per page, balanced so every page is the same height (the panel doesn't jump). */
  const pageSize = (n: number) => Math.max(1, Math.ceil(n / Math.max(1, Math.ceil(n / maxRows))));

  const rows = (): Row[] => {
    const b = game.sim.business;
    const open: Row[] = game.sim.unitsOpen().map((id) => ({ id, locked: game.sim.canBuyUnit(id) === 'locked' }));
    const next = b.stage + 1;
    const soon: Row[] = UNITS.filter((u) => u.stage === next).map((u) => ({ id: u.id, locked: true }));
    return [...open, ...soon];
  };

  // Start on the page holding the newest stage's units: that's what the player is buying.
  const initial = rows();
  const firstNew = initial.findIndex((r) => !r.locked && unitDef(r.id).stage === game.sim.business.stage);
  let page = Math.floor(Math.max(0, firstNew) / pageSize(initial.length));
  let confirmRetire = false;
  let hovered: UnitId | null = null;
  /** Row hit boxes in screen coordinates, rebuilt every refresh. */
  let hits: { id: UnitId; x0: number; y0: number; x1: number; y1: number }[] = [];

  const hoverAt = (x: number, y: number): UnitId | null =>
    hits.find((h) => x >= h.x0 && x < h.x1 && y >= h.y0 && y < h.y1)?.id ?? null;

  const guessH = 18 + LIST_Y + pageSize(initial.length) * ROW_H + RETIRE_H + 8;

  const modal: Modal = new Modal(scene, t('emp.title'), w, guessH, (m) => {
    const sim = game.sim;
    const b = sim.business;
    const mul = legacyMul(b.legacy);
    const gain = sim.bonesNow();
    const after = legacyMul({ bones: b.legacy.bones + gain });
    if (confirmRetire) {
      // No shop actions while reviewing the reset. The commit button is on
      // the opposite side from the opener so a double click cannot retire.
      hits = [];
      m.add(scene.add.image(10, 6, TEX.goldBone).setOrigin(0.5));
      m.text(20, 2, t('retire.next', { n: b.legacy.retirements + 2 }), 'yellow');
      let y = 15;
      const line = (text: string, color: 'grass' | 'bone' | 'red') => {
        const s = wrap(text, w - 16);
        m.text(8, y, s, color);
        y += 10 * s.split('\n').length + 3;
      };
      line(t('retire.total', { before: b.legacy.bones, gain, total: b.legacy.bones + gain, mul: mulText(after) }), 'grass');
      line(t('retire.help'), 'bone');
      line(t('retire.start'), 'bone');
      line(t('retire.reset'), 'red');
      const yes = t('retire.confirm');
      const cancel = t('rec.cancel');
      m.button(8, y, measureText(yes) + 14, yes, () => game.retire(), sim.canRetire(), 'red');
      const bw = measureText(cancel) + 14;
      m.button(w - bw - 8, y, bw, cancel, () => {
        confirmRetire = false;
        modal.refresh();
      });
      return;
    }
    const all = rows();
    const perPage = pageSize(all.length);
    const pages = Math.max(1, Math.ceil(all.length / perPage));
    page = Math.min(page, pages - 1);
    const inner = w - 8;

    // Show paid work, the ground-service limit and unused production separately.
    const tot = empireRates(b.empire, mul);
    const limit = sim.airLimit();
    const capacity = tot.incomePerSec * 60;
    const utilization = capacity > 0 ? Math.min(1, limit / capacity) : 0;
    m.text(4, 1, t('emp.air', { paid: money(Math.min(capacity, limit)), limit: money(limit), capacity: money(capacity) }), 'bone');
    const lockText = (id: UnitId) => {
      const unit = unitDef(id);
      if (unit.stage <= b.stage && unit.makes) return t('emp.first', { name: unitName(unit.makes.unit) });
      return t('emp.locked', { name: stageName(unit.stage) });
    };
    let rx = w - 4;
    if (pages > 1) {
      m.button(rx - 12, 0, 12, '>', () => {
        page = (page + 1) % pages;
        modal.refresh();
      });
      const pg = m.text(0, 1, `${page + 1}/${pages}`, 'fog');
      pg.x = rx - 14 - 2 - pg.width;
      m.button(pg.x - 2 - 12, 0, 12, '<', () => {
        page = (page + pages - 1) % pages;
        modal.refresh();
      });
      rx = pg.x - 2 - 12 - 6;
    }
    if (b.legacy.bones > 0) {
      const mt = m.text(0, 1, `x${mulText(mul)}`, 'yellow');
      mt.x = rx - mt.width;
      m.add(scene.add.image(mt.x - 7, 4, TEX.goldBone).setOrigin(0.5));
    }

    // Info: the hovered unit's description, otherwise how the empire works.
    const hov = hovered ? all.find((r) => r.id === hovered) : undefined;
    const info = hov
      ? hov.locked
        ? `${unitName(hov.id)}: ${t(`unit.${hov.id}.desc` as StringKey)} (${lockText(hov.id)})`
        : `${unitName(hov.id)}: ${t(`unit.${hov.id}.desc` as StringKey)}`
      : b.stage >= unitDef('globo').stage ? t('emp.demand') : t('emp.summary', {
          r: sim.robotCount(),
          m: money(robotPayMul(b)),
          c: Object.keys(b.cities).length,
          o: CITIES.filter((c) => cityInaugurated(b, c.id)).length,
          n: CITIES.length,
          k: money(EFFECT.clones(b.upgrades.clonacion ?? 0)),
        });
    m.text(4, 11, wrap(info, inner).split('\n').slice(0, 2).join('\n'), hov ? 'celeste' : 'fog');

    // Unit rows.
    const shown = all.slice(page * perPage, (page + 1) * perPage);
    // "Máx" says how many it buys, so it never looks like x1.
    const btn = (n: number | 'max', id?: UnitId) =>
      n === 'max' ? `${t('emp.buyMax')} ${id ? sim.unitPrice(id, 'max').n : 999}` : t('emp.buy', { n });
    // Button widths fit the widest label of this page so columns line up.
    const amounts = [1, 10, 'max'] as const;
    const widths = amounts.map((n) =>
      Math.max(30, ...shown.filter((r) => !r.locked).map((r) => measureText(`${btn(n, r.id)} $${money(sim.unitPrice(r.id, n).cost)}`) + 6)),
    );
    const buttonsW = widths.reduce((a, x) => a + x + 2, 0);
    const textRight = w - 4 - buttonsW - 4;
    hits = [];

    shown.forEach((r, i) => {
      const y = LIST_Y + i * ROW_H;
      const st = b.empire.units[r.id];
      const def = unitDef(r.id);
      if (r.id === hovered) m.add(scene.add.rectangle(2, y - 1, w - 4, ROW_H, C('cream'), 0.7).setOrigin(0));
      if (i > 0) m.add(scene.add.rectangle(4, y - 1, inner, 1, C('creamDk')).setOrigin(0));
      hits.push({ id: r.id, x0: m.x + 2, y0: m.y + 18 + y - 1, x1: m.x + w - 2, y1: m.y + 18 + y - 1 + ROW_H });

      const icon = scene.add.image(9, y + 8, TEX.icon(r.id)).setOrigin(0.5);
      if (r.locked) icon.setTintFill(C('fog'));
      m.add(icon);

      if (r.locked) {
        m.text(18, y + 1, unitName(r.id), 'stone');
        m.text(18, y + 9, lockText(r.id), 'stone');
        return;
      }

      // Line 1: name and how many you own. Line 2: what they produce.
      const name = m.text(18, y + 1, unitName(r.id), 'yellow');
      m.text(name.x + name.width + 6, y + 1, t('emp.owned', { n: Math.floor(st.count) }), 'bone');
      const out = unitRate(b.empire, r.id, mul);
      const outText = def.makes
        ? t('emp.makes', { n: rate(out.makesPerSec), name: unitName(def.makes.unit) })
        : t('emp.earns', { n: money(out.incomePerSec * utilization) });
      m.text(18, y + 9, outText, def.makes ? 'celeste' : 'grass');

      // Milestone progress, right-aligned before the buttons.
      const count = Math.floor(st.count);
      const next = nextMilestone(count);
      const prev = [...MILESTONES].reverse().find((c) => c <= count) ?? 0;
      const bx = textRight - BAR_W;
      const frac = next === null ? 1 : (count - prev) / (next - prev);
      m.add(scene.add.rectangle(bx, y + 11, BAR_W, 3, C('creamDk')).setOrigin(0));
      if (frac > 0) m.add(scene.add.rectangle(bx, y + 11, Math.max(1, Math.round(BAR_W * frac)), 3, C('red')).setOrigin(0));
      if (next !== null) {
        const nt = m.text(0, y + 1, t('emp.next', { n: next }), 'fog');
        nt.x = textRight - nt.width;
      }

      // Buy buttons: disabled (not hidden) while unaffordable.
      let bxx = w - 4 - buttonsW + 2;
      amounts.forEach((n, k) => {
        const p = sim.unitPrice(r.id, n);
        // Máx only makes sense when it buys more than one.
        const enabled = sim.canBuyUnit(r.id, n) === 'ok' && (n !== 'max' || p.n > 1);
        m.button(bxx, y + 2, widths[k]!, `${btn(n, r.id)} $${money(p.cost)}`, () => {
          if (sim.buyUnit(r.id, n) === 'ok') modal.refresh();
        }, enabled, 'grassDk');
        bxx += widths[k]! + 2;
      });
    });

    // Jubilarse.
    const ry = LIST_Y + shown.length * ROW_H + 2;
    m.add(scene.add.rectangle(3, ry, w - 6, 1, C('tileLn')).setOrigin(0));
    m.add(scene.add.image(9, ry + 8, TEX.icon('retire')).setOrigin(0.5));
    const title = m.text(18, ry + 4, t('retire.title'), 'yellow');
    if (b.stage < PRESTIGE.minStage) {
      m.text(title.x + title.width + 8, ry + 4, t('retire.locked'), 'stone');
      return;
    }
    m.text(title.x + title.width + 8, ry + 4, t('retire.bones', { n: b.legacy.bones, mul: mulText(mul) }), 'bone');
    m.text(18, ry + 13, `${t('retire.gain', { n: gain })}  ·  ${t('retire.after', { mul: mulText(after) })}`, gain > 0 ? 'grass' : 'stone');
    const label = t('retire.go');
    const bw = measureText(label) + 10;
    m.button(w - 4 - bw, ry + 6, bw, label, () => {
      hovered = null;
      confirmRetire = true;
      modal.refresh();
    }, sim.canRetire(), 'brickDk');
  }, () => {
    scene.input.off('pointermove', onMove);
    onClose();
  });

  function onMove(p: Phaser.Input.Pointer): void {
    const at = pointerXY(p);
    const id = hoverAt(at.x, at.y);
    if (id !== hovered) {
      hovered = id;
      modal.refresh();
    }
  }
  scene.input.on('pointermove', onMove);
  return modal;
}
