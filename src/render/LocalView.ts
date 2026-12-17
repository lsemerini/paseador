import Phaser from 'phaser';
import { hexToInt, PALETTE, type PaletteName } from '../art/palette';
import { TEX } from '../art/textures';
import { dogFrameIndex } from '../art/sprites/dogs';
import { sfx } from '../audio/sfx';
import { INFRA, LOCAL } from '../config/local';
import type { DistrictId } from '../config/stages';
import { t, type StringKey } from '../i18n/strings';
import { money } from '../ui/upgradeInfo';
import type { GameEvent } from '../sim/events';
import type { Employee, SimWorld } from '../sim/world';
import { districtAnchor, WORLD } from '../world/map';
import { TILE } from '../world/types';
import type { Fx } from './Fx';
import { DEPTH } from './layers';
import type { Props } from './Props';
import { smoothText } from '../ui/text';

const C = (n: PaletteName) => hexToInt(PALETTE[n]);
/** Area-local tile to world px. */
/** A point in a part of the map (Nordelta, an old city inside its country), in world px. */
const at = (d: DistrictId, x: number, y: number) => {
  const o = districtAnchor(WORLD, d);
  return { x: (o.x + x) * TILE, y: (o.y + y) * TILE };
};

export interface RobotSprite {
  e: Employee;
  sprite: Phaser.GameObjects.Sprite;
}

/**
 * What the local rules look like on the map (sim/local.ts): Palermo's canil
 * fences, Nordelta's lakeside flags and garita boom, the mate at a
 * Montevideo door, quiltros trotting after you, São Paulo's skywalks, robots
 * sinking in Rio's sand / rusting in Lima / out of battery in Bogotá /
 * floating off the Moon, the paraglider and crater hops, and Mars' storms.
 * The new places: Caballito's tram and Belgrano's dragon (where the sim has
 * them), Recoleta's route and cats, the green wave, the tango's notes, the
 * Puente de la Mujer swung open, Tigre's lanchas, rides (cable cars, the
 * Ávila, Lacerda), a progress bar while you wait at a spot, and every bonus
 * floating up as "<what> xN".
 */
export class LocalView {
  /** On the ground, under everyone. */
  private readonly ground: Phaser.GameObjects.Graphics;
  /** Over cars and people (skywalks, icons). */
  private readonly over: Phaser.GameObjects.Graphics;
  /** Screen space: the storm. */
  private readonly storm: Phaser.GameObjects.Graphics;
  private readonly quiltros: Phaser.GameObjects.Sprite[] = [];
  private sparkT = 0;
  /** Scene time until which the walker is drawn by the glide / hop animation instead. */
  private leapUntil = 0;
  /** The pier you're standing on without a boat (its hint shows once per visit). */
  private pierHint = -1;
  /** Caballito's tram and Belgrano's dragon, drawn where the sim has them. */
  private tram: { sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Image } | null = null;
  private dragon: { sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Image } | null = null;
  /** Puerto Madero: the Puente de la Mujer's deck (on the water, under shadows), its mast and the boat (y-sorted), the countdown. */
  private readonly deckG: Phaser.GameObjects.Graphics;
  private readonly mastG: Phaser.GameObjects.Graphics;
  private readonly boatG: Phaser.GameObjects.Graphics;
  private countdown: Phaser.GameObjects.Text | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly fx: Fx,
    private readonly props: Props,
  ) {
    this.ground = scene.add.graphics().setDepth(DEPTH.shadow + 1);
    this.over = scene.add.graphics().setDepth(DEPTH.marker - 5);
    this.storm = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.popup - 1);
    this.deckG = scene.add.graphics().setDepth(DEPTH.shadow - 1);
    this.mastG = scene.add.graphics();
    this.boatG = scene.add.graphics();
  }

  /** After the walker and robots were placed for this frame (they may be lifted / shaken here). */
  update(sim: SimWorld, dt: number, walker: Phaser.GameObjects.Sprite, robots: RobotSprite[]): void {
    const area = sim.area;
    const time = sim.time;
    const g = this.ground.clear();
    const o = this.over.clear();
    this.storm.clear();
    this.deckG.clear();
    this.mastG.clear();
    this.boatG.clear();
    this.countdown?.setVisible(false);
    this.sparkT -= dt;
    const spark = this.sparkT <= 0;
    if (spark) this.sparkT = 0.25;
    const infra = sim.local.infra(area);
    const here = robots.filter((r) => r.e.area === area && r.e.robot);
    walker.setVisible(this.scene.time.now >= this.leapUntil && !sim.local.away());
    this.syncMovers(sim);
    const wait = sim.local.waiting;
    if (wait) this.bar(o, sim.walker.pos.x, sim.walker.pos.y - 34, Math.min(1, wait.t / wait.need));
    this.drawCaps(sim, g, o, time);

    switch (area) {
      case 'palermo':
        for (const r of sim.local.canils) this.canil(g, o, r, sim.local.infra('palermo'));
        // Dogs loose in the canil kick up dust.
        if (spark)
          for (const d of sim.allDogs())
            if (sim.local.canils.some((r) => d.pos.x >= r.x && d.pos.x < r.x + r.w && d.pos.y >= r.y && d.pos.y < r.y + r.h)) this.fx.dust(d.pos.x, d.pos.y, Math.sign(d.vel.x));
        break;
      case 'nordelta': {
        const goal = sim.local.goal('nordelta');
        const seen = goal.kind === 'loop' ? goal.visited : [];
        sim.local.loopMarks.forEach((m, i) => this.pennant(o, m.x + 10, m.y, seen.includes(i), time + i));
        // The garita's boom: down for strangers, up for you (and for robots once they have the pass).
        const gate = at('nordelta', 8, 5.5);
        const near = Math.hypot(sim.walker.pos.x - gate.x - 24, sim.walker.pos.y - gate.y) < 60;
        this.boom(o, gate.x, gate.y, near || infra);
        break;
      }
      case 'uruguay': {
        const m = sim.local.mate;
        const c = m && sim.clients.find((x) => x.id === m.client);
        if (m && c) this.mate(o, c.door.x + 9, c.door.y - 16, Math.min(1, m.t / 1.2));
        if (infra) for (const r of here) this.mate(o, r.sprite.x + 6, r.sprite.y - 22, 1);
        break;
      }
      case 'chile':
        if (!infra && spark) for (const r of here) this.sparks(r.sprite.x, r.sprite.y - 10, 'yellow');
        break;
      case 'brasil':
        // San Pablo: skywalks over the Paulista, or robots stuck in the jam.
        if (infra) this.skywalks(o);
        else for (const r of here) if (sim.local.inDistrict(r.e.walker.pos, 'saopaulo')) r.sprite.x += Math.floor(time * 20) % 2 ? 1 : -1; // stuck, revving
        // Río: robots on the sand.
        for (const r of here) {
          const onSand = sim.location.ground[Math.floor(r.e.walker.pos.y / TILE)]?.[Math.floor(r.e.walker.pos.x / TILE)] === 's';
          if (!onSand || infra) r.sprite.setCrop();
          if (!onSand) continue;
          if (infra) {
            // Tracks: treads under the robot.
            g.fillStyle(C('ink'), 0.55).fillRect(r.sprite.x - 6, r.sprite.y - 3, 4, 3).fillRect(r.sprite.x + 2, r.sprite.y - 3, 4, 3);
            g.fillStyle(C('brownDk'), 0.35).fillRect(r.sprite.x - 6, r.sprite.y + 1, 4, 6).fillRect(r.sprite.x + 2, r.sprite.y + 1, 4, 6);
          } else {
            // Sinking: the legs disappear into a mound of sand.
            const sink = 6;
            r.sprite.y += sink;
            r.sprite.setCrop(0, 0, r.sprite.width, r.sprite.height - sink);
            o.fillStyle(C('sand'), 1).fillEllipse(r.sprite.x, r.sprite.y - sink, 16, 5);
            o.fillStyle(C('brown'), 0.5).fillRect(r.sprite.x - 6, r.sprite.y - sink + 1, 12, 1);
            if (spark) this.fx.dust(r.sprite.x, r.sprite.y - sink);
          }
        }
        break;
      case 'peru':
        for (const r of here) r.sprite.setTint(infra ? C('yellow') : 0xd0a080);
        if (!infra && spark) for (const r of here) this.sparks(r.sprite.x, r.sprite.y - 8, 'orange');
        break;
      case 'colombia':
        this.chargers(g, o, infra, time);
        if (!infra) for (const r of here) this.battery(o, r.sprite.x, r.sprite.y - 24, time);
        break;
      case 'luna':
      case 'marte': {
        // Low gravity: you bounce along.
        if (sim.walker.stepDist > 0) walker.y -= Math.round(Math.abs(Math.sin(sim.walker.odometer / 9)) * 3);
        if (area === 'luna' && !infra)
          for (const r of here) {
            r.sprite.y -= 6 + Math.round(Math.sin(time * 2 + r.e.id) * 3);
            r.sprite.setAlpha(0.85);
          }
        if (area === 'marte') this.drawStorm(sim, o, time);
        break;
      }
      case 'caballito': {
        // The parada where the tram stands (or is due next) lights up.
        const tr = sim.local.tram();
        sim.local.spots.caballito.stops.forEach((r, i) => {
          if (i === sim.local.spots.caballito.stops.length - 1) return;
          const on = tr?.stop === i;
          const due = tr && tr.stop === null && tr.x < r.x && !sim.local.spots.caballito.stops.slice(0, i).some((q) => q.x > tr.x);
          if (on || due) g.lineStyle(1, C('yellow'), on ? 0.6 + 0.4 * Math.sin(time * 8) : 0.4).strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
        });
        break;
      }
      case 'recoleta': {
        const s = sim.local.spots.recoleta;
        const goal = sim.local.goal('recoleta');
        const next = goal.kind === 'route' ? goal.next : 0;
        // A flower on Evita's vault: yellow when it's your next stop, green once you've been.
        const ev = s.evita;
        this.flower(o, ev.x + ev.w + 4, ev.y - 6, next === 1 ? 'yellow' : next === 2 ? 'grass' : 'paper', next === 1 ? time : 0);
        if (next === 2) o.lineStyle(1, C('grass'), 0.6 + 0.4 * Math.sin(time * 6)).strokeRect(s.portico.x, s.portico.y, s.portico.w, s.portico.h);
        if (!infra && time < sim.local.catPullUntil) this.alert(o, sim.walker.pos.x + 8, sim.walker.pos.y - 30, time);
        break;
      }
      case 'belgrano':
        // The Farolitos: lanterns lit under the arch.
        if (infra) {
          const a = sim.local.spots.belgrano.arco;
          for (const x of [a.x - 4, a.x + a.w + 4]) {
            o.fillStyle(C('orange'), 0.25 + 0.15 * Math.sin(time * 3 + x)).fillCircle(x, a.y - 22, 6);
            o.fillStyle(C('red'), 1).fillRect(x - 2, a.y - 25, 5, 6);
            o.fillStyle(C('yellow'), 1).fillRect(x - 1, a.y - 23, 3, 2);
          }
        }
        break;
      case 'microcentro': {
        // Under you while crossing the 9 de Julio: green while the wave holds, gone when it breaks.
        const wv = sim.local.playerWave();
        if (wv !== null) g.lineStyle(1, C(wv ? 'grass' : 'red'), 0.8).strokeEllipse(sim.walker.pos.x, sim.walker.pos.y, 18, 6);
        break;
      }
      case 'laboca':
        // Notes over the dancers (they stop your dogs until the pass).
        sim.local.spots.laboca.tango.forEach((p, i) => this.note(o, p.x + 10 + Math.sin(time * 2 + i) * 3, p.y - 34 - ((time * 8 + i * 5) % 8), infra ? 'grass' : 'yellow'));
        break;
      case 'puertomadero':
        this.bridge(g, o, sim, time);
        break;
      case 'tigre': {
        // No boat yet: standing on a pier says how to get one.
        if (!infra) {
          const w = sim.walker.pos;
          const on = sim.local.spots.tigre.piers.findIndex((pair) => pair.some((r) => w.x >= r.x - 4 && w.x <= r.x + r.w + 4 && w.y >= r.y - 4 && w.y <= r.y + r.h + 4));
          if (on >= 0 && on !== this.pierHint) this.scene.game.events.emit('toast', t('local.tigre.pier', { name: t('infra.tigre') }));
          this.pierHint = on;
        }
        // Your lanchas, moored at each pier once you have them.
        if (infra)
          for (const pair of sim.local.spots.tigre.piers)
            for (const r of pair) {
              const p = { x: r.x + r.w + 10, y: r.y + r.h / 2 + 4 };
              o.fillStyle(C('ink'), 0.25).fillEllipse(p.x, p.y + 1, 22, 5);
              o.fillStyle(C('ink'), 1).fillRect(p.x - 11, p.y - 5, 22, 5);
              o.fillStyle(C('brown'), 1).fillRect(p.x - 10, p.y - 4, 20, 3);
              o.fillStyle(C('paper'), 1).fillRect(p.x - 4, p.y - 9, 8, 4);
              o.fillStyle(C('red'), 1).fillRect(p.x + 3, p.y - 12, 1, 3);
            }
        break;
      }
      default:
        break;
    }
    if (area !== 'peru') for (const r of robots) if (r.e.area === 'peru') r.sprite.clearTint();
    this.syncQuiltros(sim);
  }

  onEvent(e: GameEvent, sim: SimWorld): void {
    if (e.type === 'capPay') return this.capPay(e, sim);
    if (e.type !== 'local') return;
    const yellow = C('yellow');
    switch (e.kind) {
      case 'canil':
        this.fx.dust(e.x, e.y, 1);
        this.fx.floatText(e.x, e.y - 12, `x${INFRA.palermo.ruleMul}`, yellow);
        break;
      case 'loopMark':
        sfx.play('ui');
        this.fx.heart(e.x, e.y - 18);
        break;
      case 'loopDone':
        sfx.play('objective');
        this.fx.celebrate(e.x, e.y - 6);
        this.fx.floatText(e.x, e.y - 22, `${t('local.loop')} x${INFRA.nordelta.ruleMul}`, yellow);
        break;
      case 'mate':
        this.fx.floatText(e.x, e.y - 30, t('local.mate'), C('paper'));
        break;
      case 'mateDone':
        sfx.play('tip');
        this.fx.heart(e.x, e.y - 24);
        break;
      case 'quiltroJoin':
        sfx.bark(1.1);
        this.fx.heart(e.x, e.y - 12);
        break;
      case 'adopt':
        sfx.play('discover');
        this.fx.celebrate(e.x, e.y);
        this.fx.coins(e.x, e.y, 4);
        this.fx.floatText(e.x, e.y - 24, `${t('local.adopt')} +$${money(e.amount ?? 0)}`, yellow);
        break;
      case 'tower':
        break;
      case 'beach':
        this.fx.floatText(e.x, e.y - 12, `x${INFRA[e.area].ruleMul}`, yellow);
        break;
      case 'glide':
      case 'hop':
        if (e.to) this.leap(e.x, e.y, e.to.x, e.to.y, e.kind === 'glide');
        break;
      case 'stormWarn':
        sfx.play('full');
        this.fx.floatText(sim.walker.pos.x, sim.walker.pos.y - 30, t('local.storm'), C('orange'));
        break;
      case 'storm':
        this.scene.cameras.main.shake(300, 0.004);
        break;
      case 'stormLoss':
        sfx.play('deny');
        for (let i = 0; i < (e.n ?? 1); i++) this.fx.puff(e.x + (i % 2 ? 1 : -1) * (6 + i * 3), e.y - 2);
        this.fx.floatText(e.x, e.y - 22, t('local.stormLoss', { n: e.n ?? 0 }), C('red'));
        break;
      case 'bonus':
        sfx.play('tip');
        this.fx.coins(e.x, e.y - 6, 2);
        this.fx.floatText(e.x, e.y - 22, `${t(`local.bonus.${e.label}` as StringKey)} x${Math.round((e.n ?? 1) * 100) / 100}`, yellow);
        break;
      case 'ride':
        if (e.to && e.label) this.rideFx(e.label, e.x, e.y, e.to.x, e.to.y);
        break;
      case 'cat':
        sfx.bark(1.2);
        this.fx.floatText(e.x, e.y - 14, t('local.cat'), C('paper'));
        break;
      case 'evita':
        sfx.play('ui');
        this.fx.heart(e.x, e.y - 20);
        break;
      case 'stall':
        this.fx.floatText(e.x, e.y - 16, '!', C('orange'));
        break;
      case 'pet':
        sfx.play('ui');
        break;
      case 'bridgeWarn':
        sfx.play('full');
        break;
      case 'bridgeOpen':
      case 'bridgeClose':
        sfx.play('ui');
        break;
      case 'bridgePush':
        sfx.play('deny');
        this.fx.puff(e.x, e.y - 2);
        break;
      default:
        break;
    }
  }

  // --- capability rules (M5a) -------------------------------------------------------

  /** CANILES bought here: its canils in the plazas (Palermo's own are drawn by its case); a fiesta here: confetti. */
  private drawCaps(sim: SimWorld, g: Phaser.GameObjects.Graphics, o: Phaser.GameObjects.Graphics, time: number): void {
    const area = sim.area;
    const caps = sim.caps;
    if (caps.earned('caniles') && caps.bought('caniles', area)) {
      const own = area === 'palermo' ? sim.local.canils : [];
      for (const r of caps.canilsIn(area)) {
        if (own.some((q) => q.x < r.x + r.w && r.x < q.x + q.w && q.y < r.y + r.h && r.y < q.y + q.h)) continue;
        this.canil(g, o, r, true);
      }
    }
    const f = sim.inbox.fiesta();
    if (f && f.area === area && sim.time >= f.starts && caps.earned('festejos')) {
      // Light confetti drifting down over the view.
      const v = this.scene.cameras.main.worldView;
      const cols: PaletteName[] = ['red', 'yellow', 'celeste', 'grass', 'pink', 'orange'];
      for (let i = 0; i < 36; i++) {
        const x = v.x + ((i * 89 + Math.sin(time * 1.3 + i) * 12) % v.width + v.width) % v.width;
        const y = v.y + ((i * 47 + time * (18 + (i % 4) * 6)) % v.height);
        o.fillStyle(C(cols[i % cols.length]!), 0.8).fillRect(Math.round(x), Math.round(y), (i % 3) + 1, 1 + (i % 2));
      }
    }
  }

  /** A rule paid a lump here: a camera flash for a postal, coins for an exprés or an abono. */
  private capPay(e: Extract<GameEvent, { type: 'capPay' }>, sim: SimWorld): void {
    if (e.area !== sim.area || !this.scene.cameras.main.worldView.contains(e.x, e.y)) return;
    const yellow = C('yellow');
    const amount = `+$${money(e.amount)}`;
    switch (e.cap) {
      case 'postal': {
        const flash = this.scene.add.rectangle(e.x, e.y - 18, 14, 14, C('paper'), 0.9).setDepth(DEPTH.emote);
        this.scene.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
        this.fx.floatText(e.x, e.y - 26, `${t('fx.postal')} ${amount}`, yellow);
        break;
      }
      case 'horaPico':
        this.fx.coins(e.x, e.y - 6, 2);
        this.fx.floatText(e.x, e.y - 22, `${t('fx.express')} ${amount}`, yellow);
        break;
      case 'contratos':
        this.fx.coins(e.x, e.y - 6, 3);
        this.fx.floatText(e.x, e.y - 22, `${t('fx.abono')} ${amount}`, C('orange'));
        break;
      default:
        this.fx.floatText(e.x, e.y - 22, amount, yellow);
    }
  }

  // --- pieces ---------------------------------------------------------------------

  /** A fenced dog run: dirt, posts and rails with a gate gap; a flag once it's yours. */
  private canil(g: Phaser.GameObjects.Graphics, o: Phaser.GameObjects.Graphics, r: { x: number; y: number; w: number; h: number }, own: boolean): void {
    g.fillStyle(C('sand'), 0.35).fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    g.lineStyle(1, C('brownDk'), 1);
    const gate = r.x + r.w / 2;
    g.lineBetween(r.x, r.y, r.x + r.w, r.y);
    g.lineBetween(r.x, r.y, r.x, r.y + r.h);
    g.lineBetween(r.x + r.w, r.y, r.x + r.w, r.y + r.h);
    g.lineBetween(r.x, r.y + r.h, gate - 9, r.y + r.h);
    g.lineBetween(gate + 9, r.y + r.h, r.x + r.w, r.y + r.h);
    g.fillStyle(C('brown'), 1);
    for (let x = r.x; x <= r.x + r.w; x += 8) {
      if (Math.abs(x - gate) < 8 && x !== r.x) continue;
      g.fillRect(x - 1, r.y + r.h - 4, 2, 4);
      g.fillRect(x - 1, r.y - 4, 2, 4);
    }
    // Sign by the gate: a paw; yellow flag on top when it's your own canil.
    o.fillStyle(C('brownDk'), 1).fillRect(gate - 13, r.y + r.h - 10, 1, 10);
    o.fillStyle(C('paper'), 1).fillRect(gate - 17, r.y + r.h - 14, 9, 6);
    o.fillStyle(C('ink'), 1).fillRect(gate - 14, r.y + r.h - 12, 3, 2);
    if (own) o.fillStyle(C('yellow'), 1).fillTriangle(gate - 12, r.y + r.h - 20, gate - 12, r.y + r.h - 15, gate - 7, r.y + r.h - 17);
  }

  /** A lakeside flag: orange until you pass it on this loop, then green. */
  private pennant(o: Phaser.GameObjects.Graphics, x: number, y: number, done: boolean, phase: number): void {
    const wave = Math.floor(phase * 3) % 2;
    o.fillStyle(C('ink'), 0.3).fillRect(x - 3, y - 1, 8, 2);
    o.fillStyle(C('ink'), 1).fillRect(x, y - 24, 2, 24);
    o.fillStyle(C('ink'), 1).fillTriangle(x + 1, y - 25, x + 1, y - 15, x + 12 + wave, y - 20);
    o.fillStyle(C(done ? 'grass' : 'orange'), 1).fillTriangle(x + 2, y - 23, x + 2, y - 17, x + 9 + wave, y - 20);
  }

  private boom(o: Phaser.GameObjects.Graphics, x: number, y: number, up: boolean): void {
    o.fillStyle(C('ink'), 1).fillRect(x - 2, y - 6, 4, 8);
    for (let i = 0; i < 6; i++) {
      o.fillStyle(C(i % 2 ? 'paper' : 'red'), 1);
      if (up) o.fillRect(x - 1, y - 7 - (i + 1) * 4, 2, 4);
      else o.fillRect(x + 2 + i * 6, y - 4, 6, 2);
    }
  }

  /** A mate gourd with its bombilla; the yellow bar fills while you share it. */
  private mate(o: Phaser.GameObjects.Graphics, x: number, y: number, k: number): void {
    o.fillStyle(C('ink'), 1).fillRect(x - 3, y - 1, 7, 7);
    o.fillStyle(C('brown'), 1).fillRect(x - 2, y, 5, 5);
    o.fillStyle(C('grassDk'), 1).fillRect(x - 1, y, 3, 1);
    o.fillStyle(C('fog'), 1).fillRect(x + 1, y - 4, 1, 4);
    if (k < 1) {
      o.fillStyle(C('ink'), 1).fillRect(x - 4, y + 7, 9, 3);
      o.fillStyle(C('yellow'), 1).fillRect(x - 3, y + 8, Math.round(7 * k), 1);
    }
  }

  private sparks(x: number, y: number, color: PaletteName): void {
    for (let i = 0; i < 2; i++) {
      const r = this.scene.add.rectangle(x + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 8, 1, 1, C(color)).setDepth(DEPTH.emote);
      this.scene.tweens.add({ targets: r, y: r.y - 6, alpha: 0, duration: 300, onComplete: () => r.destroy() });
    }
  }

  /** Footbridges over the Paulista at each cross street. */
  private skywalks(o: Phaser.GameObjects.Graphics): void {
    for (const cx of [23, 46]) {
      const a = at('saopaulo', cx, 17.4);
      const h = 6.2 * TILE;
      o.fillStyle(C('ink'), 0.35).fillRect(a.x + 4, a.y + 6, 3 * TILE, h); // shadow
      o.fillStyle(C('ink'), 1).fillRect(a.x - 1, a.y, 3 * TILE + 2, h);
      o.fillStyle(C('fog'), 1).fillRect(a.x, a.y, 3 * TILE, h);
      o.fillStyle(C('stone'), 1);
      for (let y = a.y + 3; y < a.y + h; y += 6) o.fillRect(a.x + 2, y, 3 * TILE - 4, 1);
      o.fillStyle(C('celeste'), 1).fillRect(a.x, a.y, 2, h).fillRect(a.x + 3 * TILE - 2, a.y, 2, h);
    }
  }

  /** Charging posts along the ciclovía: dead before, glowing green with a bolt after. */
  private chargers(g: Phaser.GameObjects.Graphics, o: Phaser.GameObjects.Graphics, on: boolean, time: number): void {
    for (let x = 6; x < 70; x += 11) {
      const p = at('bogota', x, 34.8);
      const pulse = 0.5 + 0.5 * Math.sin(time * 4 + x);
      g.fillStyle(C('ink'), 0.3).fillRect(p.x - 3, p.y - 1, 8, 2);
      if (on) o.fillStyle(C('yellow'), 0.2 + 0.2 * pulse).fillCircle(p.x + 1, p.y - 11, 9);
      o.fillStyle(C('ink'), 1).fillRect(p.x - 3, p.y - 17, 8, 17);
      o.fillStyle(C(on ? 'grassDk' : 'slate'), 1).fillRect(p.x - 2, p.y - 16, 6, 15);
      o.fillStyle(C(on ? 'grass' : 'night'), 1).fillRect(p.x - 1, p.y - 14, 4, 5);
      if (on) {
        // A lightning bolt on the screen.
        o.fillStyle(C('yellow'), 0.7 + 0.3 * pulse).fillRect(p.x + 1, p.y - 14, 1, 2).fillRect(p.x, p.y - 12, 2, 1).fillRect(p.x, p.y - 11, 1, 2);
      } else o.fillStyle(C('red'), 0.4 + 0.4 * pulse).fillRect(p.x, p.y - 12, 2, 1);
      // Cable to the ground.
      o.fillStyle(C('ink'), 1).fillRect(p.x + 5, p.y - 8, 1, 6).fillRect(p.x + 5, p.y - 2, 3, 1);
    }
  }

  /** A low battery over a robot (Bogotá before the chargers). */
  private battery(o: Phaser.GameObjects.Graphics, x: number, y: number, time: number): void {
    o.fillStyle(C('ink'), 1).fillRect(x - 5, y - 4, 10, 7).fillRect(x + 5, y - 2, 2, 3);
    o.fillStyle(C('paper'), 1).fillRect(x - 4, y - 3, 8, 5);
    if (Math.floor(time * 3) % 2) o.fillStyle(C('red'), 1).fillRect(x - 3, y - 2, 2, 3);
  }

  /** Mars: the cycle shows as a tinted screen with streaks; dome doors light up as shelter. */
  private drawStorm(sim: SimWorld, o: Phaser.GameObjects.Graphics, time: number): void {
    const phase = sim.local.stormPhase();
    if (phase === 'calm') return;
    const safe = sim.local.infra('marte');
    const { width, height } = this.scene.scale;
    const s = this.storm;
    const a = phase === 'warn' ? 0.1 + 0.08 * Math.sin(time * 8) : safe ? 0.2 : 0.45;
    s.fillStyle(C('brownDk'), a).fillRect(0, 0, width, height);
    if (phase === 'storm') {
      // Gusts of dust blowing across the screen.
      for (let i = 0; i < 70; i++) {
        const x = ((i * 97 + time * (240 + (i % 5) * 40)) % (width + 60)) - 30;
        const y = (i * 53 + Math.sin(i + time) * 20) % height;
        s.fillStyle(C(i % 3 ? 'peach' : 'bone'), safe ? 0.3 : 0.7);
        s.fillRect(Math.round(x), Math.round(y), 8 + (i % 4) * 4, 1 + (i % 7 === 0 ? 1 : 0));
      }
    }
    if (safe) return;
    const cam = this.scene.cameras.main.worldView;
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    for (const d of sim.local.shelters) {
      if (!cam.contains(d.x, d.y)) continue;
      o.lineStyle(1, C('yellow'), 0.5 + 0.5 * pulse).strokeRect(d.x - 7, d.y - 18, 14, 18);
    }
  }

  private leap(x0: number, y0: number, x1: number, y1: number, glide: boolean): void {
    const s = this.scene;
    sfx.play(glide ? 'discover' : 'ui');
    this.fx.puff(x0, y0);
    const img = glide ? s.add.image(x0, y0, TEX.paraglider(0)).setOrigin(0.5, 1) : s.add.sprite(x0, y0, TEX.walker, 0).setOrigin(0.5, 1);
    img.setDepth(DEPTH.marker - 4);
    const lift = glide ? 10 : 26;
    const state = { k: 0 };
    const duration = glide ? 900 : 420;
    this.leapUntil = s.time.now + duration;
    s.tweens.add({
      targets: state,
      k: 1,
      duration,
      ease: glide ? 'Sine.easeInOut' : 'Linear',
      onUpdate: () => {
        const k = state.k;
        const x = x0 + (x1 - x0) * k;
        const y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * lift + (glide ? Math.sin(k * 12) * 2 : 0);
        img.setPosition(Math.round(x), Math.round(y));
        if (Math.random() < 0.3) {
          const dot = s.add.rectangle(Math.round(x), Math.round(y), 1, 1, C('paper')).setDepth(DEPTH.marker - 5);
          s.tweens.add({ targets: dot, alpha: 0, duration: 500, onComplete: () => dot.destroy() });
        }
      },
      onComplete: () => {
        img.destroy();
        this.fx.puff(x1, y1);
        if (!glide) this.fx.dust(x1, y1);
      },
    });
  }

  /** A progress bar (waiting at a spot). */
  private bar(o: Phaser.GameObjects.Graphics, x: number, y: number, k: number): void {
    o.fillStyle(C('ink'), 1).fillRect(x - 9, y, 18, 4);
    o.fillStyle(C('yellow'), 1).fillRect(x - 8, y + 1, Math.round(16 * k), 2);
  }

  private flower(o: Phaser.GameObjects.Graphics, x: number, y: number, color: PaletteName, pulse: number): void {
    const r = pulse ? 3 + Math.round(Math.sin(pulse * 6)) : 3;
    o.fillStyle(C('ink'), 1).fillCircle(x, y, r + 1);
    o.fillStyle(C(color), 1).fillCircle(x, y, r);
    o.fillStyle(C('yellow'), 1).fillRect(x - 1, y - 1, 2, 2);
  }

  private alert(o: Phaser.GameObjects.Graphics, x: number, y: number, time: number): void {
    if (Math.floor(time * 6) % 2) return;
    o.fillStyle(C('ink'), 1).fillRect(x - 2, y - 7, 5, 10);
    o.fillStyle(C('orange'), 1).fillRect(x - 1, y - 6, 3, 5).fillRect(x - 1, y, 3, 2);
  }

  private note(o: Phaser.GameObjects.Graphics, x: number, y: number, color: PaletteName): void {
    o.fillStyle(C('ink'), 1).fillRect(x - 2, y + 2, 6, 5).fillRect(x + 2, y - 4, 2, 8).fillRect(x + 2, y - 4, 4, 2);
    o.fillStyle(C(color), 1).fillRect(x - 1, y + 3, 4, 3).fillRect(x + 3, y - 3, 2, 1);
  }

  /**
   * Puerto Madero: the Puente de la Mujer as the sim has it turned. The white
   * deck pivots on its pier (across the dique when closed, along it when
   * open) carrying its leaning mast and the fan of cables, all drawn from
   * one 3D frame so the turn reads as a turn. Signal lights at both ends:
   * green while you can cross, flashing with a 3-2-1 after the bell, red with
   * the barriers down while it's open. A sailboat waits, then goes through.
   */
  private bridge(g: Phaser.GameObjects.Graphics, o: Phaser.GameObjects.Graphics, sim: SimWorld, time: number): void {
    const s = sim.local.spots.puertomadero;
    const d = s.deck;
    const P = s.pivot;
    const B = LOCAL.bridge;
    const { phase, t } = sim.local.bridge;
    const a = (sim.local.bridgeTurn() * Math.PI) / 2;
    // u along the long (north) arm, v across the deck: a 3D frame turning on the pier.
    const u = { x: -Math.sin(a), y: -Math.cos(a) };
    const v = { x: Math.cos(a), y: -Math.sin(a) };
    const L1 = P.y - d.y;
    const L2 = d.y + d.h - P.y;
    const W = 11;
    const pt = (along: number, across: number, h = 0) => ({ x: P.x + u.x * along + v.x * across, y: P.y + u.y * along + v.y * across - h });
    const shift = (ps: { x: number; y: number }[], dx: number, dy: number) => ps.map((p) => ({ x: p.x + dx, y: p.y + dy }));
    const line = (gr: Phaser.GameObjects.Graphics, p: { x: number; y: number }, q: { x: number; y: number }) => gr.lineBetween(p.x, p.y, q.x, q.y);

    // --- the deck (under everyone's shadows) -----------------------------------------
    const G = this.deckG;
    const deck = [pt(L1, -W), pt(L1, W), pt(-L2, W), pt(-L2, -W)];
    G.fillStyle(C('ink'), 0.22).fillPoints(shift(deck, 4, 6), true);
    G.fillStyle(C('slate'), 1).fillPoints(shift(deck, 0, 4), true);
    G.fillStyle(C('stone'), 1).fillPoints(shift(deck, 0, 2), true);
    G.fillStyle(C('paper'), 1).fillPoints(deck, true);
    // Walkway: pale planks, a grey edge each side.
    G.lineStyle(1, C('bone'), 0.9);
    for (let k = -L2 + 6; k < L1 - 2; k += 6) line(G, pt(k, -W + 3), pt(k, W - 3));
    G.lineStyle(1, C('fog'), 1);
    for (const side of [-W + 2, W - 2]) line(G, pt(L1, side), pt(-L2, side));
    // Railings: posts and a rail each side.
    for (const side of [-W, W]) {
      G.lineStyle(1, C(side < 0 ? 'fog' : 'stone'), 1);
      line(G, pt(L1, side, 4), pt(-L2, side, 4));
      for (let k = -L2; k <= L1; k += 8) line(G, pt(k, side, 0), pt(k, side, 4));
    }

    // --- the mast and its cables (y-sorted with the walkers) --------------------------
    const M = this.mastG;
    // It leans back from the long arm and out to the side of its cables, so it
    // reads as the leaning blade both across the dique and along it.
    const Lb = 30;
    const H = 108;
    const Ls = -W - 26;
    const foot = pt(0, -W - 3, 0);
    const top = pt(-Lb, Ls, H);
    // Sorted at the mast's middle on the ground.
    M.setDepth(P.y + Math.max(0, -u.y * Lb) / 2 + 1);
    // Cables: a fan from the upper mast to the long arm's railing.
    const N = 9;
    for (let i = 0; i < N; i++) {
      const f = 0.3 + (0.68 * i) / (N - 1);
      const m = { x: foot.x + (top.x - foot.x) * f, y: foot.y + (top.y - foot.y) * f };
      const q = pt(10 + ((L1 - 12) * i) / (N - 1), -W, 4);
      M.lineStyle(1, C(i % 2 ? 'fog' : 'paper'), 0.95);
      line(M, m, q);
    }
    // Backstays to the short arm.
    M.lineStyle(1, C('fog'), 0.8);
    for (const k of [0.75, 0.9]) line(M, { x: foot.x + (top.x - foot.x) * k, y: foot.y + (top.y - foot.y) * k }, pt(-L2 + 4, -W, 4));
    // The mast: a white blade tapering up, its shaded side.
    const dx = top.x - foot.x;
    const dy = top.y - foot.y;
    const len = Math.hypot(dx, dy) || 1;
    const n = { x: -dy / len, y: dx / len };
    const blade = (w0: number, w1: number) => [
      { x: foot.x + n.x * w0, y: foot.y + n.y * w0 },
      { x: top.x + n.x * w1, y: top.y + n.y * w1 },
      { x: top.x - n.x * w1, y: top.y - n.y * w1 },
      { x: foot.x - n.x * w0, y: foot.y - n.y * w0 },
    ];
    M.fillStyle(C('slate'), 1).fillPoints(blade(4.5, 2), true);
    M.fillStyle(C('paper'), 1).fillPoints(blade(3.5, 1.2), true);
    M.lineStyle(1, C('fog'), 1);
    line(M, { x: foot.x - n.x * 2.5, y: foot.y - n.y * 2.5 }, { x: top.x - n.x * 0.6, y: top.y - n.y * 0.6 });
    M.fillStyle(C('stone'), 1).fillEllipse(foot.x, foot.y + 1, 12, 6);
    M.fillStyle(C('fog'), 1).fillEllipse(foot.x, foot.y, 10, 4);
    M.fillStyle(C('red'), Math.floor(time * 1.5) % 2 ? 1 : 0.4).fillRect(top.x - 1, top.y - 1, 2, 2);

    // --- signals at both ends -----------------------------------------------------------
    const warn = phase === 'warn';
    const shut = phase === 'turn' || phase === 'open' || phase === 'back';
    const blink = Math.floor(time * 5) % 2 === 0;
    for (const [y, north] of [[d.y - 5, true], [d.y + d.h + 5, false]] as const) {
      const px = d.x + d.w + 5;
      o.fillStyle(C('ink'), 1).fillRect(px - 1, y - 14, 3, 15);
      o.fillStyle(C('ink'), 1).fillRoundedRect(px - 4, y - 25, 9, 12, 2);
      const col: PaletteName = shut ? 'red' : warn ? (blink ? 'red' : 'orange') : 'grass';
      if (shut || blink || !warn) o.fillStyle(C(col), 0.25).fillCircle(px + 0.5, y - 19, 7);
      o.fillStyle(C(col), 1).fillCircle(px + 0.5, y - 19, 3);
      o.fillStyle(C('paper'), 0.7).fillRect(px - 1, y - 21, 1, 1);
      // Barrier across the walkway: down while it's turned away.
      const by = north ? y - 1 : y + 1;
      if (shut) for (let i = 0; i < 6; i++) o.fillStyle(C(i % 2 ? 'paper' : 'red'), 1).fillRect(px - 3 - (i + 1) * 6, by - 3, 6, 2);
    }
    // You on the deck: green under you while it's safe, orange after the bell.
    if (phase === 'closed' || warn) {
      const w = sim.walker.pos;
      if (w.x >= d.x && w.x < d.x + d.w && w.y >= d.y && w.y < d.y + d.h) g.lineStyle(1, C(warn ? 'orange' : 'grass'), 0.9).strokeEllipse(w.x, w.y, 18, 6);
    }
    // 3, 2, 1 on a round sign over the deck after the bell (a bell icon while the key holds it).
    if (warn) {
      const rest = B.warn - t;
      const left = Math.max(1, Math.ceil(rest));
      const k = rest > 0 ? 1 - (rest % 1) : 0;
      const cx = Math.round(d.x + d.w + 22);
      const cy = Math.round(d.y + 10);
      const r = 9 + (k < 0.15 ? 2 * (1 - k / 0.15) : 0);
      o.fillStyle(C('ink'), 1).fillCircle(cx, cy, r + 1.5);
      o.fillStyle(C(left === 1 ? 'red' : 'orange'), 1).fillCircle(cx, cy, r);
      o.lineStyle(1, C('yellow'), 1).strokeCircle(cx, cy, r - 2);
      if (!this.countdown) this.countdown = smoothText(this.scene, 0, 0, '', C('paper'), 'sign').setOrigin(0.5, 0.5).setDepth(DEPTH.marker);
      this.countdown.setVisible(true).setText(String(left)).setTint(C('paper')).setScale(1.5).setPosition(cx, cy);
    }

    // --- the boat that asked for it -----------------------------------------------------
    const before = B.warn + B.turn;
    const since = phase === 'warn' ? Math.min(t, B.warn) : phase === 'turn' ? B.warn + t : phase === 'open' ? before + t : phase === 'back' ? before + B.open + t : phase === 'closed' && t < 4 ? before + B.open + B.turn + t : -1;
    if (since >= 0) {
      const speed = 30;
      let x: number;
      if (since < before) {
        const e = since / before;
        x = P.x - 80 - 120 * (1 - e) * (1 - e);
      } else x = P.x - 80 + speed * (since - before);
      const fade = Math.min(1, since / 0.8, Math.max(0, (before + B.open + B.turn + 4 - since) / 1.5));
      this.sailboat(this.boatG, Math.round(x), Math.round(d.y + 25), fade, since >= before);
    }
  }

  /** A white sailboat heading east (waterline at y): hull, mast, mainsail and jib, a wake when moving. */
  private sailboat(b: Phaser.GameObjects.Graphics, x: number, y: number, alpha: number, moving: boolean): void {
    b.setDepth(y);
    b.fillStyle(C('ink'), 0.25 * alpha).fillEllipse(x, y + 2, 38, 5);
    if (moving) {
      b.lineStyle(1, C('paper'), 0.55 * alpha);
      b.lineBetween(x - 18, y + 1, x - 34, y - 2);
      b.lineBetween(x - 18, y + 2, x - 34, y + 5);
    }
    // Hull: white, a navy band, pointed bow to the east.
    b.fillStyle(C('navy'), alpha).fillPoints([{ x: x - 17, y: y - 6 }, { x: x + 19, y: y - 6 }, { x: x + 12, y: y + 1 }, { x: x - 15, y: y + 1 }], true);
    b.fillStyle(C('paper'), alpha).fillPoints([{ x: x - 17, y: y - 7 }, { x: x + 19, y: y - 7 }, { x: x + 16, y: y - 3 }, { x: x - 16, y: y - 3 }], true);
    b.fillStyle(C('bone'), alpha).fillRect(x - 8, y - 10, 10, 3);
    b.fillStyle(C('navy'), alpha).fillRect(x - 6, y - 9, 2, 1).fillRect(x - 2, y - 9, 2, 1);
    // Mast, mainsail aft, jib forward, the pennant.
    const mx = x + 3;
    const top = y - 52;
    b.fillStyle(C('paper'), alpha).fillTriangle(mx - 1, top + 3, mx - 1, y - 10, mx - 17, y - 10);
    b.fillStyle(C('fog'), alpha).fillTriangle(mx - 1, top + 3, mx - 1, y - 10, mx - 5, y - 10);
    b.fillStyle(C('bone'), alpha).fillTriangle(mx + 1, top + 8, mx + 1, y - 10, mx + 15, y - 9);
    b.fillStyle(C('ink'), alpha).fillRect(mx - 1, top, 2, y - 7 - top);
    b.fillStyle(C('celeste'), alpha).fillTriangle(mx + 1, top, mx + 1, top + 4, mx + 7, top + 2);
  }

  /** The tram and the dragon, where the sim says they are. */
  private syncMovers(sim: SimWorld): void {
    const s = this.scene;
    const tr = sim.area === 'caballito' ? sim.local.tram() : null;
    if (tr && !this.tram) {
      this.tram = { sprite: s.add.sprite(0, 0, 'caballito-tranvia', 0).setOrigin(0.5, 1), shadow: s.add.image(0, 0, TEX.shadow(66, 6)).setAlpha(0.28).setDepth(DEPTH.shadow) };
    }
    if (this.tram) {
      this.tram.sprite.setVisible(!!tr);
      this.tram.shadow.setVisible(!!tr);
      if (tr) {
        const y = Math.round(tr.y) + 3;
        this.tram.sprite.setPosition(Math.round(tr.x), y).setDepth(y).setFrame(Math.abs(Math.floor(tr.x / 3)) % 2);
        this.tram.shadow.setPosition(Math.round(tr.x), y - 1);
      }
    }
    const dr = sim.area === 'belgrano' ? sim.local.dragon() : null;
    if (dr && !this.dragon) {
      this.dragon = { sprite: s.add.sprite(0, 0, 'belgrano-dragon', 0).setOrigin(0.5, 1), shadow: s.add.image(0, 0, TEX.shadow(40, 6)).setAlpha(0.25).setDepth(DEPTH.shadow) };
    }
    if (this.dragon) {
      this.dragon.sprite.setVisible(!!dr);
      this.dragon.shadow.setVisible(!!dr);
      if (dr) {
        const y = Math.round(dr.y);
        this.dragon.sprite.setPosition(Math.round(dr.x), y + 1).setDepth(y).setFrame(Math.floor(sim.time * 7) % 4).setFlipX(sim.local.dragonUp());
        this.dragon.shadow.setPosition(Math.round(dr.x), y);
      }
    }
  }

  /** A ride: the vehicle carries you from one end to the other (the tram is drawn by the sim instead). */
  private rideFx(label: string, x0: number, y0: number, x1: number, y1: number): void {
    if (label === 'tram') {
      sfx.play('ui');
      return;
    }
    const s = this.scene;
    sfx.play('discover');
    const R = LOCAL.rideTime;
    const avila = label === 'avila';
    const duration = 1000 * (label === 'cable' ? R.cable : label === 'lancha' ? R.lancha : label === 'elevator' ? R.elevator : R.avila);
    if (!avila) this.leapUntil = s.time.now + duration;
    const box =
      label === 'lancha'
        ? s.add.image(x0, y0, TEX.lancha).setOrigin(0.5, 1)
        : s.add.rectangle(x0, y0, 12, 10, C(label === 'elevator' ? 'bone' : 'red')).setStrokeStyle(1, C('ink')).setOrigin(0.5, 1);
    // Under whoever is aboard (sprites sort by their feet's y); the cable car hangs above everything.
    box.setDepth(label === 'lancha' ? y0 - 6 : DEPTH.marker - 4);
    const up = 120;
    const state = { k: 0 };
    s.tweens.add({
      targets: state,
      k: 1,
      duration,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const k = state.k;
        // The Ávila: up the cable from the station's roof and back down. The rest: from one end to the other.
        const x = avila ? x0 + Math.sin(k * Math.PI) * up * 1.4 : x0 + (x1 - x0) * k;
        const y = avila ? y0 - 40 - Math.sin(k * Math.PI) * up * 0.45 : y0 + (y1 - y0) * k;
        // The cable car hangs from the cable, between the stations' roofs (4 tiles over their platforms).
        box.setPosition(Math.round(x), Math.round(y) - (label === 'cable' ? 4 * TILE - 10 : 0));
        if (label === 'lancha') box.setDepth(Math.round(y) - 6);
      },
      onComplete: () => {
        box.destroy();
        this.fx.puff(x1, y1);
      },
    });
  }

  /** Santiago's quiltros trotting after you; their napping prop hides meanwhile. */
  private syncQuiltros(sim: SimWorld): void {
    sim.local.quiltros.forEach((q, i) => {
      this.props.setSleeperVisible(q.home.x, q.home.y, q.state === 'nap');
      let s = this.quiltros[i];
      if (!s) {
        s = this.scene.add.sprite(0, 0, TEX.dog('mestizo', 0), 0).setOrigin(0.5, 1).setVisible(false);
        this.quiltros[i] = s;
      }
      const show = q.state === 'follow';
      s.setVisible(show);
      if (!show) return;
      const moving = Math.hypot(q.pos.x - s.x, q.pos.y - s.y) > 0.3;
      if (moving) s.setFlipX(q.pos.x < s.x);
      s.setPosition(Math.round(q.pos.x), Math.round(q.pos.y)).setDepth(q.pos.y);
      s.setFrame(dogFrameIndex(moving ? (Math.floor(sim.time * 8) % 2 ? 'walkA' : 'walkB') : 'standA'));
    });
  }
}
