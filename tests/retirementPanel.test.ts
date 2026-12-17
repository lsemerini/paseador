import type Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setLang, t } from '../src/i18n/strings';
import { PRESTIGE } from '../src/config/empire';
import { SimWorld } from '../src/sim/world';
import { WORLD } from '../src/world/map';
import { restore, retiredSave } from '../src/sim/save';
import { openEmpire } from '../src/ui/EmpirePanel';
import { openStats, type GameApi } from '../src/ui/panels';

// Exercise both panels' actual callbacks without starting Phaser or a browser.
const ui = vi.hoisted(() => ({ lines: [] as string[], buttons: new Map<string, () => void>() }));
vi.mock('../src/ui/Celu', () => ({}));
vi.mock('../src/ui/text', () => ({ measureText: (s: string) => 4 * s.length }));
vi.mock('../src/ui/kit', () => ({
  C: () => 0, wrap: (text: string) => text,
  Modal: class {
    constructor(_: unknown, __: string, readonly w: number, h: number, private build: (panel: unknown) => void) { this.refresh(); }
    refresh() { ui.lines.length = 0; ui.buttons.clear(); this.build(this); }
    button(x: number, y: number, w: number, text: string, click: () => void, enabled = true) {
      if (enabled) ui.buttons.set(text, click);
    }
    text(x: number, y: number, text: string) { ui.lines.push(text); return { x, y, width: text.length * 4 }; }
    add() {}
  },
}));

const sprite = { setOrigin() { return this; }, setTintFill() {} };
const scene = {
  sys: { settings: { key: 'hud' } }, scale: { width: 1000, height: 700 },
  add: { image: () => sprite, rectangle: () => sprite },
  input: { on() {}, off() {} },
} as unknown as Phaser.Scene;

afterEach(() => setLang('es'));

describe('retirement preview and diploma', () => {
  it.each(['es', 'en'] as const)('previews the real next generation and supports cancel in %s', lang => {
    setLang(lang);
    const sim = new SimWorld(WORLD, 1);
    sim.openStage(PRESTIGE.minStage);
    sim.business.legacy.bones = 3;
    sim.business.legacy.retirements = 1;
    sim.business.totalEarned = PRESTIGE.scale * 100;
    const retire = vi.fn();
    const game = { sim, retire } as unknown as GameApi;
    openEmpire(scene, game, () => {});
    ui.buttons.get(t('retire.go'))!();
    expect(ui.lines).toContain(lang === 'es' ? 'Nueva partida · Generación 3' : 'New game · Generation 3');
    expect(ui.lines.join(' ')).toContain('3 + 2 = 5');
    expect(ui.lines.join(' ')).toContain('x1.5');
    expect(ui.lines).toEqual(expect.arrayContaining([t('retire.help'), t('retire.start'), t('retire.reset')]));
    expect(ui.lines.join(' ')).not.toMatch(/[{}]/);
    ui.buttons.get(t('rec.cancel'))!();
    expect(retire).not.toHaveBeenCalled();
    ui.buttons.get(t('retire.go'))!();
    ui.buttons.get(t('retire.confirm'))!();
    expect(retire).toHaveBeenCalledOnce();
    const next = new SimWorld(WORLD, 1);
    restore(next, retiredSave(sim));
    openStats(scene, { ...game, sim: next }, () => {});
    expect(ui.lines).toContain(lang === 'es' ? 'Diploma de paseador · Generación 3' : 'Dog walker diploma · Generation 3');
    expect(ui.lines).toContain('5');
  });
});
