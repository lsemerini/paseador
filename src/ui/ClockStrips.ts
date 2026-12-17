import type Phaser from 'phaser';
import type { PaletteName } from '../art/palette';
import type { StringKey } from '../i18n/strings';
import { t } from '../i18n/strings';
import type { SimWorld } from '../sim/world';
import { expressTaken } from './capInfo';
import { clock } from './Inbox';
import { C, label } from './kit';
import { drawShape } from './paper';

/**
 * The company's clocks on the HUD (docs/core/07-proposal.md §4.6: "Clocks are
 * not messages: mediodía and storms are strips on the HUD and ask for
 * nothing"). Two little paper strips side by side under the ticket:
 *
 *   mediodía (HORA PICO)  sun · "Mediodía en 1:12"; warm in the 8 s before;
 *                         during it "MEDIODÍA 0:24 · exprés 5" on yellow
 *   fiesta (FESTEJOS)     only while it is announced or on: "Fiesta en
 *                         Recoleta en 1:40", then "¡FIESTA! Recoleta · ... 2:10"
 *
 * The HUD calls update() every frame; it returns the strips' bottom edge.
 */
const H = 11;
const GAP = 4;

interface Strip {
  g: Phaser.GameObjects.Graphics;
  text: Phaser.GameObjects.Text;
  sig: string;
}

export class ClockStrips {
  private readonly sun: Strip;
  private readonly party: Strip;

  constructor(private readonly scene: Phaser.Scene) {
    this.sun = this.make();
    this.party = this.make();
  }

  private make(): Strip {
    const g = this.scene.add.graphics().setDepth(39);
    const text = label(this.scene, 0, 0, '', 'ink').setDepth(39);
    return { g, text, sig: '' };
  }

  /** Lay out under `top`, centred on `cx`; returns the bottom (null when nothing shows). */
  update(sim: SimWorld | null, cx: number, top: number, hidden: boolean, maxRight = Infinity): number | null {
    const shown: { s: Strip; w: number; paint: (x: number, y: number) => void }[] = [];
    const time = this.scene.time.now / 1000;
    if (sim && !hidden) {
      const caps = sim.caps;
      if (caps.earned('horaPico')) {
        const md = caps.mediodia();
        const on = md.phase === 'on';
        const warn = md.phase === 'warn';
        const txt = on ? t('clock.mediodia.on', { t: clock(md.left), n: expressTaken(sim).taken }) : t('clock.mediodia.in', { t: clock(md.left) });
        const blink = warn && Math.floor(time * 4) % 2 === 0;
        const fill: PaletteName = on ? 'yellow' : warn ? (blink ? 'orange' : 'peach') : 'paper';
        const ink: PaletteName = on || warn ? 'ink' : 'asphalt';
        const s = this.sun;
        this.setText(s, txt, ink);
        const w = 14 + Math.ceil(s.text.width) + 5;
        shown.push({ s, w, paint: (x, y) => this.paintSun(s, x, y, w, fill, on, time) });
      }
      const f = sim.inbox.fiesta();
      if (caps.earned('festejos') && f) {
        const now = sim.time;
        const on = now >= f.starts;
        const place = t(`area.${f.area}` as StringKey);
        const txt = on ? t('clock.fiesta.on', { place, name: t(f.name), t: clock(f.ends - now) }) : t('clock.fiesta.in', { place, t: clock(f.starts - now) });
        const s = this.party;
        this.setText(s, txt, on ? 'ink' : 'lilacDk');
        const w = 14 + Math.ceil(s.text.width) + 5;
        shown.push({ s, w, paint: (x, y) => this.paintParty(s, x, y, w, on, time) });
      }
    }
    for (const s of [this.sun, this.party]) {
      const vis = shown.some((x) => x.s === s);
      s.g.setVisible(vis);
      s.text.setVisible(vis);
    }
    if (shown.length === 0) return null;
    const total = shown.reduce((a, x) => a + x.w, 0) + GAP * (shown.length - 1);
    // Side by side; one under the other when the row would run into the street sign.
    if (cx + total / 2 > maxRight) {
      let y = top;
      for (const it of shown) {
        const x = Math.round(Math.min(cx - it.w / 2, maxRight - it.w));
        this.place(it, x, y);
        y += H + 2;
      }
      return y;
    }
    let x = Math.round(cx - total / 2);
    for (const it of shown) {
      this.place(it, x, top);
      x += it.w + GAP;
    }
    return top + H + 2;
  }

  private place(it: { s: Strip; paint: (x: number, y: number) => void }, x: number, y: number): void {
    it.paint(x, y);
    it.s.text.setPosition(x + 13, y + 2);
  }

  private setText(s: Strip, txt: string, ink: PaletteName): void {
    const sig = `${txt}|${ink}`;
    if (sig === s.sig) return;
    s.sig = sig;
    s.text.setText(txt).setTint(C(ink));
  }

  /** A paper strip with a sun: plain, warm while warning, yellow during the mediodía. */
  private paintSun(s: Strip, x: number, y: number, w: number, fill: PaletteName, on: boolean, time: number): void {
    const g = s.g.clear();
    drawShape(g, [[x, y, w, H]], { fill });
    // The sun: a disc with four rays (turning while it is mediodía).
    const cx = x + 6;
    const cy = y + 5;
    g.fillStyle(C('orange'), 1);
    const r = on && Math.floor(time * 3) % 2 === 0;
    if (r) g.fillRect(cx - 4, cy - 4, 1, 1).fillRect(cx + 4, cy - 4, 1, 1).fillRect(cx - 4, cy + 4, 1, 1).fillRect(cx + 4, cy + 4, 1, 1);
    else g.fillRect(cx, cy - 5, 1, 2).fillRect(cx, cy + 4, 1, 2).fillRect(cx - 5, cy, 2, 1).fillRect(cx + 4, cy, 2, 1);
    g.fillStyle(C(on ? 'red' : 'orange'), 1).fillRect(cx - 2, cy - 3, 5, 7).fillRect(cx - 3, cy - 2, 7, 5);
    g.fillStyle(C('yellow'), 1).fillRect(cx - 1, cy - 2, 3, 5).fillRect(cx - 2, cy - 1, 5, 3);
    if (!on) g.fillStyle(C('yellow'), 1).fillRect(cx - 1, cy - 1, 3, 3);
  }

  /** A lilac strip with a paper lantern; confetti on it while the fiesta is on. */
  private paintParty(s: Strip, x: number, y: number, w: number, on: boolean, time: number): void {
    const g = s.g.clear();
    drawShape(g, [[x, y, w, H]], { fill: on ? 'lilacLt' : 'paper' });
    if (on) {
      const cols: PaletteName[] = ['red', 'yellow', 'celeste', 'grass', 'pink'];
      for (let i = 0; i < 9; i++) {
        const px = x + 12 + ((i * 37 + Math.floor(time * 6) * (i % 3 + 1)) % Math.max(1, w - 14));
        const py = y + 1 + ((i * 5 + Math.floor(time * 4)) % (H - 2));
        g.fillStyle(C(cols[i % cols.length]!), 0.55).fillRect(px, py, 1, 1);
      }
    }
    // The lantern: a string, a red paper body with a yellow band.
    const lx = x + 4;
    g.fillStyle(C('ink'), 1).fillRect(lx + 2, y + 1, 1, 1);
    g.fillStyle(C('red'), 1).fillRect(lx, y + 2, 5, 6).fillRect(lx - 1, y + 3, 7, 4);
    g.fillStyle(C('yellow'), 1).fillRect(lx, y + 4, 5, 1);
    g.fillStyle(C('ink'), 1).fillRect(lx + 1, y + 8, 3, 1);
    if (on && Math.floor(time * 2) % 2 === 0) g.fillStyle(C('yellow'), 0.5).fillRect(lx - 1, y + 2, 7, 6);
  }
}
