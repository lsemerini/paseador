import Phaser from 'phaser';
import { hexToInt, PALETTE } from '../art/palette';
import { COLLAR_COLORS } from '../art/sprites/dogs';
import { employeeColor, TEX } from '../art/textures';
import type { SimWorld } from '../sim/world';
import type { Client, ClientStatus } from '../sim/clients';
import { DEPTH } from './layers';

interface Marker {
  /** Floating dog face: "this house has a dog for you". */
  icon: Phaser.GameObjects.Image;
  /** Bobbing arrow: "bring my dog back here". */
  home: Phaser.GameObjects.Image;
  /** Small house: "a hire is bringing a dog back here". */
  hireHome: Phaser.GameObjects.Image;
  last: ClientStatus;
}

/** Edge pointers keep off-screen goals discoverable. */
const EDGE_INSET = 10;
/** Height of the top-left HUD panel, in world pixels. */
const HUD_TOP = 48;

/**
 * Per-client door markers. Available clients float a dog face over their
 * door; homes waiting for a finished dog show an arrow in the dog's collar
 * colour. Doors a hire is returning a dog to get a small house in that
 * hire's colour instead, with no edge pointer. When the nearest one is off-screen, a small copy sits at the edge
 * of the view, pointing the way.
 */
export class ClientMarkers {
  private markers = new Map<number, Marker>();
  private edgeClient: Phaser.GameObjects.Image;
  private edgeHome: Phaser.GameObjects.Image;

  constructor(private readonly scene: Phaser.Scene, sim: SimWorld) {
    for (const c of sim.clients) {
      const icon = scene.add.image(c.door.x, c.door.y - 22, TEX.emote('client')).setOrigin(0.5, 1).setDepth(DEPTH.marker);
      const home = scene.add.image(c.door.x, c.door.y - 18, TEX.homeArrow).setOrigin(0.5, 1).setDepth(DEPTH.marker);
      icon.setVisible(false);
      home.setVisible(false).setTint(hexToInt(PALETTE[COLLAR_COLORS[c.collar % COLLAR_COLORS.length]!]));
      const hireHome = scene.add.image(c.door.x, c.door.y - 14, TEX.hireHome).setOrigin(0.5, 1).setDepth(DEPTH.marker);
      hireHome.setVisible(false).setAlpha(0.8);
      this.markers.set(c.id, { icon, home, hireHome, last: c.status });
    }
    this.edgeClient = scene.add.image(0, 0, TEX.emote('client')).setDepth(DEPTH.marker + 1).setAlpha(0.85).setVisible(false);
    this.edgeHome = scene.add.image(0, 0, TEX.homeArrow).setDepth(DEPTH.marker + 1).setAlpha(0.9).setVisible(false);
  }

  update(sim: SimWorld, time: number): void {
    const full = sim.clientDogs() >= sim.business.capacity;
    const bob = Math.round(Math.sin(time * 4) * 1.5);
    const waitingHome = new Set<number>();
    for (const d of sim.dogs) if (d.done && d.clientId !== null) waitingHome.add(d.clientId);
    // Doors a hire is heading to, and which hire (for the colour).
    const hireHome = new Map<number, number>();
    sim.employees.forEach((e, i) => {
      for (const d of e.dogs) if (d.done && d.clientId !== null) hireHome.set(d.clientId, i);
    });

    let nearestAvail: Client | null = null;
    let nearestHome: Client | null = null;
    let da = Infinity;
    let dh = Infinity;
    const w = sim.walker.pos;

    for (const c of sim.clients) {
      const m = this.markers.get(c.id)!;
      const avail = c.status === 'available';
      if (avail && m.last !== 'available') this.popIn(m.icon);
      m.last = c.status;
      m.icon.setVisible(avail);
      if (avail) {
        m.icon.setTexture(TEX.emote(full ? 'wait' : 'client'));
        m.icon.setAlpha(full ? 0.55 : 1);
        m.icon.y = c.door.y - 22 + (full ? 0 : bob);
        const d = Math.hypot(c.door.x - w.x, c.door.y - w.y);
        if (!full && d < da) {
          da = d;
          nearestAvail = c;
        }
      }
      const hire = hireHome.get(c.id);
      if (hire !== undefined && !m.hireHome.visible) this.popIn(m.hireHome);
      m.hireHome.setVisible(hire !== undefined);
      if (hire !== undefined) m.hireHome.setTint(hexToInt(PALETTE[employeeColor(hire)]));
      const home = waitingHome.has(c.id);
      if (home && !m.home.visible) this.popIn(m.home);
      m.home.setVisible(home);
      if (home) {
        m.home.y = c.door.y - 18 + bob;
        const d = Math.hypot(c.door.x - w.x, c.door.y - w.y);
        if (d < dh) {
          dh = d;
          nearestHome = c;
        }
      }
    }

    // Finished dogs take priority: getting paid is the next thing to do.
    this.edge(this.edgeHome, nearestHome, time);
    this.edge(this.edgeClient, nearestHome ? null : nearestAvail, time);
    if (nearestHome) {
      const c = COLLAR_COLORS[nearestHome.collar % COLLAR_COLORS.length]!;
      this.edgeHome.setTint(hexToInt(PALETTE[c]));
    }
  }

  private edge(img: Phaser.GameObjects.Image, c: Client | null, time: number): void {
    const view = this.scene.cameras.main.worldView;
    if (!c || view.contains(c.door.x, c.door.y - 10)) {
      img.setVisible(false);
      return;
    }
    const x = Phaser.Math.Clamp(c.door.x, view.left + EDGE_INSET, view.right - EDGE_INSET);
    // Stay clear of the money panel (top-left) and the bottom HUD line.
    const y = Phaser.Math.Clamp(c.door.y - 10, view.top + HUD_TOP, view.bottom - EDGE_INSET - 18);
    const pulse = Math.round(Math.sin(time * 5));
    img.setPosition(Math.round(x), Math.round(y) + pulse).setVisible(true);
  }

  private popIn(img: Phaser.GameObjects.Image): void {
    img.setScale(0.3);
    this.scene.tweens.add({ targets: img, scale: 1, duration: 260, ease: 'Back.easeOut' });
  }
}
