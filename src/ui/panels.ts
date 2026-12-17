import type Phaser from 'phaser';
import { BREED_IDS } from '../art/sprites/dogs';
import { employeeTexture, TEX } from '../art/textures';
import { sfx } from '../audio/sfx';
import { breedName } from '../config/breeds';
import { STAGE, STAGES, type AreaId } from '../config/stages';
import { starsEver } from '../sim/stars';
import { employeeSlots } from '../sim/clients';
import { getLang, t, type Lang, type StringKey } from '../i18n/strings';
import type { Employee, SimWorld } from '../sim/world';
import { viewSize } from '../view';
import { buyCelu, celuOffer, celuPrice, circuitOf, nextHireCost, standardOn } from './Celu';
import { measureText } from './text';
import { C, Modal, wrap } from './kit';
import { money } from './upgradeInfo';

/** What the panels need from the game (implemented by WorldScene). */
export interface GameApi {
  sim: SimWorld;
  /** Record a route for an employee; `author`: a ruta de autor, which then runs its 60 s trial (M4). */
  startRecording(employee: number, author?: boolean): void;
  travel(to?: AreaId): void;
  retire(): void;
  resetProgress(): void;
  setLang(lang: Lang): void;
}

type Opener = (scene: Phaser.Scene, game: GameApi, onClose: () => void) => Modal;

const COL_W = 210;
const COL_N = 2;
const COL_ROWS = 6;
const COL_ROW_H = 26;
const COL_PAGE = COL_N * COL_ROWS;
/** Collection page, kept between openings. */
let colPage = 0;

export const openCollection: Opener = (scene, game, onClose) => {
  const pages = Math.ceil(BREED_IDS.length / COL_PAGE);
  colPage = Math.min(colPage, pages - 1);
  const modal: Modal = new Modal(scene, `${t('col.title')}  ${game.sim.business.discovered.length}/${BREED_IDS.length}`, COL_W * COL_N, COL_ROWS * COL_ROW_H + 16, (m) => {
    const b = game.sim.business;
    BREED_IDS.slice(colPage * COL_PAGE, (colPage + 1) * COL_PAGE).forEach((breed, j) => {
      const x = Math.floor(j / COL_ROWS) * COL_W;
      const y = (j % COL_ROWS) * COL_ROW_H;
      const known = b.discovered.includes(breed);
      // Each breed on its dog tag: brass once you've met it, blank until then.
      const tag = scene.add.graphics();
      tag.fillStyle(C('ink'), 0.35).fillCircle(x + 15, y + 13, 10);
      tag.fillStyle(C('ink'), 1).fillCircle(x + 14, y + 12, 10);
      tag.fillStyle(C(known ? 'sand' : 'bone'), 1).fillCircle(x + 14, y + 12, 9);
      tag.fillStyle(C(known ? 'yellow' : 'paper'), 0.6).fillCircle(x + 12, y + 9, 4);
      tag.fillStyle(C('ink'), 1).fillCircle(x + 14, y + 3, 2);
      tag.fillStyle(C('paper'), 1).fillRect(x + 13, y + 2, 2, 2);
      m.add(tag);
      const img = scene.add.image(x + 14, y + 18, TEX.dog(breed, 0), 0).setOrigin(0.5, 1);
      if (!known) img.setTintFill(C('ink'));
      m.add(img);
      m.text(x + 30, y + 2, known ? breedName(breed) : t('col.unknown'), known ? 'yellow' : 'stone');
      if (known) {
        const walks = game.sim.clients.filter((c) => c.breed === breed).reduce((a, c) => a + c.walks, 0);
        const w = m.text(0, y + 2, t('col.walks', { n: walks }), 'stone');
        w.x = x + COL_W - 6 - w.width;
        m.text(x + 30, y + 12, t(`col.${breed}` as StringKey), 'fog');
      }
    });
    // Pages: < 1/3 >
    const y = COL_ROWS * COL_ROW_H + 2;
    const mid = (COL_W * COL_N) / 2;
    m.button(mid - 44, y, 20, '<', () => {
      colPage = (colPage + pages - 1) % pages;
      modal.refresh();
    });
    const label = m.text(0, y + 2, `${colPage + 1}/${pages}`, 'bone');
    label.x = Math.round(mid - label.width / 2);
    m.button(mid + 24, y, 20, '>', () => {
      colPage = (colPage + 1) % pages;
      modal.refresh();
    });
  }, onClose);
  return modal;
};

const clock = (s: number) => {
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m ${Math.floor(s % 60)}s`;
};

export const openStats: Opener = (scene, game, onClose) =>
  new Modal(scene, t('stats.title'), Math.min(218, viewSize(scene).width - 8), 186, (m) => {
    const b = game.sim.business;
    const s = b.stats;
    const routes = new Set(Object.keys(b.legacy.routes ?? {}));
    for (const e of game.sim.employees) if (e.author) routes.add(e.area);
    m.add(scene.add.image(10, 6, TEX.goldBone).setOrigin(0.5));
    m.text(20, 2, t('stats.diploma', { n: b.legacy.retirements + 1 }), 'yellow');
    const detail = wrap(t('stats.legacy', { breeds: b.discovered.length, stars: starsEver(game.sim), routes: routes.size }), m.w - 14);
    m.text(7, 13, detail, 'bone');
    const top = 19 + 10 * detail.split('\n').length;
    m.add(scene.add.rectangle(5, top - 4, m.w - 10, 1, C('tileLn')).setOrigin(0));
    const rows: [StringKey, string][] = [
      ['stats.earned', `$${money(b.totalEarned)}`],
      ['stats.walks', String(b.totalWalks)],
      ['stats.tips', `$${money(b.totalTips)}`],
      ['stats.auto', `$${money(s.autoEarned)} (${s.autoWalks})`],
      ['stats.stage', `${b.stage + 1}/${STAGES.length} ${t(`stage.${STAGES[b.stage]!.id}` as StringKey)}`],
      ['stats.best', `$${money(s.bestPerMin)}`],
      ['stats.bestWalk', `$${money(s.bestWalk)}`],
      ['stats.distance', `${Math.round(s.distance / 16)} m`],
      ['stats.plaza', `${Math.round(s.plazaDistance / 16)} m`],
      ['stats.maxPack', String(s.maxPack)],
      ['stats.time', clock(s.playTime)],
      ['stats.bones', String(b.legacy.bones)],
      ['stats.retirements', String(b.legacy.retirements)],
    ];
    rows.forEach(([k, v], i) => {
      m.text(7, top + i * 11, t(k), 'fog');
      const val = m.text(0, top + i * 11, v, 'bone');
      val.x = m.w - 7 - val.width;
    });
  }, onClose);

export function openSettings(scene: Phaser.Scene, game: GameApi, onClose: () => void): Modal {
  let confirmReset = false;
  const modal: Modal = new Modal(scene, t('set.title'), 180, 104, (m) => {
    m.text(4, 2, t('set.lang'), 'fog');
    const langs: [Lang, string][] = [['es', 'Español'], ['en', 'English']];
    langs.forEach(([l, name], i) => {
      m.button(70 + i * 52, 0, 48, name, () => l !== getLang() && game.setLang(l), true, l === getLang() ? 'blue' : 'slate');
    });
    m.text(4, 20, t('set.volume'), 'fog');
    m.button(70, 18, 14, '-', () => {
      sfx.setVolume(sfx.volume - 0.1);
      modal.refresh();
    });
    m.text(90, 20, `${Math.round(sfx.volume * 100)}%`, 'bone');
    m.button(118, 18, 14, '+', () => {
      sfx.setVolume(sfx.volume + 0.1);
      modal.refresh();
    });
    m.text(4, 38, t('set.mute'), 'fog');
    m.button(70, 36, 48, sfx.muted ? t('set.on') : t('set.off'), () => {
      sfx.setMuted(!sfx.muted);
      modal.refresh();
    }, true, sfx.muted ? 'red' : 'slate');
    m.button(4, 58, 172 - 4, confirmReset ? t('set.resetConfirm') : t('set.reset'), () => {
      if (confirmReset) game.resetProgress();
      confirmReset = true;
      modal.refresh();
    }, true, confirmReset ? 'red' : 'brickDk');
    m.text(4, 76, t('set.saved'), 'stone');
  }, onClose);
  return modal;
}

/** One line of the staff panel: an employee of the place you're in, or a summary of another place. */
type StaffRow = { kind: 'emp'; e: Employee } | { kind: 'place'; area: AreaId; n: number };

const STAFF_ROW_H = 16;

/**
 * The team: rows only for the employees of the place you are in (only they can
 * be routed from here), one summary line per other place, and the hire button
 * pinned under the title so it is on screen however big the team gets.
 * Rows per page come from the screen height (pager as in EmpirePanel).
 */
export function openStaff(scene: Phaser.Scene, game: GameApi, onClose: () => void): Modal {
  const robots = () => game.sim.business.stage >= STAGE.robots;
  const w = Math.min(300, viewSize(scene).width - 8);
  const bodyMax = viewSize(scene).height - 8 - 24;
  /** Body above the list: help (2 lines), the hire button, the celu's offer. */
  const head = () => 24 + 16 + (celuShown() ? 26 : 0) + 12;
  const celuShown = () => {
    const r = celuOffer(game.sim);
    return r === 'ok' || r === 'money';
  };
  const maxRows = () => Math.max(3, Math.floor((bodyMax - head() - 4) / STAFF_ROW_H));
  let page = 0;

  const rows = (): StaffRow[] => {
    const sim = game.sim;
    const here = sim.area;
    const out: StaffRow[] = sim.employeesIn(here).map((e) => ({ kind: 'emp', e }));
    const seen = new Set<AreaId>([here]);
    for (const e of sim.employees) {
      if (seen.has(e.area)) continue;
      seen.add(e.area);
      out.push({ kind: 'place', area: e.area, n: sim.employeesIn(e.area).length });
    }
    return out;
  };

  const modal: Modal = new Modal(scene, t(robots() ? 'robot.title' : 'auto.title'), w, Math.min(bodyMax, head() + rows().length * STAFF_ROW_H + 8), (m) => {
    const sim = game.sim;
    const here = sim.area;
    const areaName = t(`area.${here}` as StringKey);
    const std = standardOn(sim);
    const helpKey: StringKey = robots() ? (std ? 'robot.helpStd' : 'robot.help') : std ? 'auto.helpStd' : 'auto.help';
    m.text(4, 0, wrap(t(helpKey), w - 10).split('\n').slice(0, 2).join('\n'), 'fog');

    // The hire button, pinned under the title.
    let y = 24;
    const can = sim.canHire(here);
    if (sim.hireLock(here) === 'goal') {
      // M4: the pioneer goal is walked by you; no robots here until it is done.
      m.text(4, y + 2, t('hire.goal'), 'orange');
    } else if (can === 'max') {
      m.text(4, y + 2, t('auto.fullIn', { area: areaName }), 'stone');
    } else {
      const cost = nextHireCost(sim, here);
      // After the Robots era new walkers come out of the factory.
      const text = robots() ? t('robot.build', { cost: money(cost) }) : t('auto.hireIn', { area: areaName, cost: money(cost) });
      const bw = Math.max(150, measureText(text) + 10);
      m.button(4, y, bw, text, () => {
        if (sim.hire(here) === 'ok') modal.refresh();
      }, can === 'ok', 'grassDk');
      m.text(bw + 10, y + 2, `${sim.employeesIn(here).length}/${sim.slotsIn(here)}`, 'stone');
    }
    y += 16;

    // El celu: on offer from LA LÍNEA until you own it.
    if (celuShown()) {
      const cost = celuPrice(sim);
      const text = t('celu.buy', { cost: money(cost) });
      const bw = Math.max(80, measureText(text) + 10);
      m.add(scene.add.image(10, y + 6, TEX.icon('celu')).setOrigin(0.5));
      m.button(18, y, bw, text, () => {
        if (buyCelu(sim) === 'ok') modal.refresh();
      }, celuOffer(sim) === 'ok', 'navy');
      m.text(18, y + 14, t('celu.desc'), 'fog');
      y += 26;
    }

    // The list, paged.
    const all = rows();
    const per = maxRows();
    const pages = Math.max(1, Math.ceil(all.length / per));
    page = Math.min(page, pages - 1);
    m.add(scene.add.rectangle(3, y + 4, w - 6, 1, C('tileLn')).setOrigin(0));
    if (pages > 1) {
      const rx = w - 4;
      m.button(rx - 12, y + 7, 12, '>', () => {
        page = (page + 1) % pages;
        modal.refresh();
      });
      const pg = m.text(0, y + 8, `${page + 1}/${pages}`, 'fog');
      pg.x = rx - 14 - 2 - pg.width;
      m.button(pg.x - 2 - 12, y + 7, 12, '<', () => {
        page = (page + pages - 1) % pages;
        modal.refresh();
      });
      y += 21;
    } else y += 8;

    const recordText = std ? t('auto.recordAutor') : '';
    const recW = measureText(recordText) + 10;
    all.slice(page * per, (page + 1) * per).forEach((r, row) => {
      const ry = y + row * STAFF_ROW_H;
      if (r.kind === 'place') {
        m.text(20, ry + 2, t(robots() ? (r.n === 1 ? 'staff.elsewhereRobot' : 'staff.elsewhereRobots') : r.n === 1 ? 'staff.elsewhereOne' : 'staff.elsewhere', { area: t(`area.${r.area}` as StringKey), n: r.n }), 'stone');
        return;
      }
      const e = r.e;
      const i = sim.employees.indexOf(e);
      m.add(scene.add.sprite(10, ry + 12, employeeTexture(i, e.robot, e.route !== null), 0).setOrigin(0.5, 1).setScale(0.75));
      m.text(20, ry + 2, e.name, 'yellow');
      const circuit = circuitOf(e);
      const info = circuit !== null
        ? t('auto.standard', { n: e.eligible.size })
        : e.route
          ? t('auto.route', { m: Math.round(sim.routeLength(e) / 16), n: e.eligible.size, d: e.dogs.length })
          : t('auto.noRoute');
      m.text(56, ry + 2, info, e.route ? 'bone' : 'stone');
      // No route at all: it walks nowhere until you record one (red). Before LA LÍNEA that is every hire;
      // after it a hire comes with a standard circuit and a ruta de autor is optional.
      const autor = std && e.route !== null;
      // With La Guía a ruta de autor goes on its 60 s trial (it can never make the place worse).
      const trial = autor && sim.hasDevice('guia') && (circuit !== null || e.author !== undefined);
      const label = autor ? recordText : e.route ? t('auto.rerecord') : t('auto.record');
      const bw = autor ? recW : 48;
      m.button(w - 4 - bw, ry, bw, label, () => {
        modal.close();
        game.startRecording(e.id, trial);
      }, !trial || sim.canRecordAuthor(e.area), e.route ? 'slate' : 'red');
    });
  }, onClose);
  return modal;
}
