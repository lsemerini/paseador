import Phaser from 'phaser';
import { viewSize } from '../view';
import { hexToInt, PALETTE, type PaletteName } from '../art/palette';
import { TEX } from '../art/textures';
import { sfx } from '../audio/sfx';
import { t } from '../i18n/strings';
import { measureText, smoothText, type FontKind } from './text';
import { buttonFill, drawNotebook, drawShape, drawSign, onPaper, uiLook } from './paper';

/**
 * Small pixel-UI toolkit for the HUD scene: text, buttons, modal panels.
 * Everything is paper (see paper.ts): cards with an ink outline and a drop
 * shadow, menus are notebook pages under an enamelled street sign.
 */

export const C = (n: PaletteName) => hexToInt(PALETTE[n]);

/** Clicks on UI must not make the walker move. */
export function capture(scene: Phaser.Scene): void {
  scene.registry.set('uiCapture', true);
}

/** Smooth text (ui/text.ts) tinted with a palette colour. */
export function label(scene: Phaser.Scene, x: number, y: number, text: string, color: PaletteName = 'bone', kind: FontKind = 'body'): Phaser.GameObjects.Text {
  return smoothText(scene, Math.round(x), Math.round(y), text, C(color), kind);
}

/** Greedy word wrap using the pixel font's metrics. */
export function wrap(text: string, maxWidth: number): string {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && measureText(next) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.join('\n');
}

export interface Button {
  root: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text | null;
  setEnabled(on: boolean): void;
  setText(s: string): void;
}

/**
 * A paper button: a light card with an ink outline and a shadow under it.
 * `fill` names the old dark colour (slate, grassDk, red...): paper.ts turns it
 * into its light card colour. Hover inks the outline red; pressing sinks it.
 */
export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  onClick: () => void,
  fill: PaletteName = 'slate',
): Button {
  const root = scene.add.container(Math.round(x), Math.round(y));
  const card = buttonFill(fill);
  const shadow = scene.add.rectangle(1, 1, w, h, C('ink'), 0.45).setOrigin(0);
  const bg = scene.add.rectangle(0, 0, w, h, C(card)).setOrigin(0).setStrokeStyle(1, C('ink'));
  const txt = label(scene, 0, Math.round(h / 2) - 4, text, 'ink');
  const center = () => (txt.x = Math.floor((w - txt.width) / 2));
  center();
  root.add([shadow, bg, txt]);
  let enabled = true;
  let over = false;
  const paint = () => {
    bg.setFillStyle(C(enabled ? card : 'bone'));
    bg.setStrokeStyle(1, C(!enabled ? 'stone' : over ? 'red' : 'ink'));
    txt.setTint(C(enabled ? 'ink' : 'stone'));
    shadow.setVisible(enabled);
  };
  bg.setInteractive();
  bg.on('pointerover', () => {
    over = true;
    paint();
  });
  bg.on('pointerout', () => {
    over = false;
    bg.setPosition(0, 0);
    txt.y = Math.round(h / 2) - 4;
    paint();
  });
  bg.on('pointerdown', () => {
    capture(scene);
    if (!enabled) {
      sfx.play('deny');
      return;
    }
    // Pressed: the card sinks onto its shadow for a moment.
    bg.setPosition(1, 1);
    txt.y = Math.round(h / 2) - 3;
    scene.time.delayedCall(90, () => {
      bg.setPosition(0, 0);
      txt.y = Math.round(h / 2) - 4;
    });
    sfx.play('ui');
    onClick();
  });
  return {
    root,
    bg,
    text: txt,
    setEnabled(on: boolean) {
      if (on === enabled) return;
      enabled = on;
      paint();
    },
    setText(s: string) {
      txt.setText(s);
      center();
    },
  };
}

export interface IconButton {
  root: Phaser.GameObjects.Container;
  img: Phaser.GameObjects.Image;
}

export const ICON_BTN = 13;

/** A square paper button with an icon (top-right toolbar). */
export function iconButton(scene: Phaser.Scene, x: number, y: number, icon: string, onClick: () => void): IconButton {
  const s = ICON_BTN;
  const root = scene.add.container(Math.round(x), Math.round(y));
  const g = scene.add.graphics();
  drawShape(g, [[0, 0, s, s]], { fill: 'paper' });
  const img = scene.add.image(Math.floor(s / 2) + 0.5, Math.floor(s / 2) + 0.5, icon);
  const hit = scene.add.zone(-1, -1, s + 2, s + 2).setOrigin(0).setInteractive();
  root.add([g, img, hit]);
  hit.on('pointerover', () => img.setY(Math.floor(s / 2) - 0.5));
  hit.on('pointerout', () => img.setY(Math.floor(s / 2) + 0.5));
  hit.on('pointerdown', () => {
    capture(scene);
    sfx.play('ui');
    onClick();
  });
  return { root, img };
}

/** Where a modal's body starts, below its sign (panels place hit boxes with it). */
export const MODAL_BODY_Y = 18;

/**
 * A centred modal: a notebook page over a dimmed screen, its title on an
 * enamelled street sign in the colours of the place you're in. Clicking
 * outside or on the x closes it. `build` fills it and is called again on refresh().
 * Text added with text() prints in ink (light colours map to their dark twin).
 */
export class Modal {
  readonly root: Phaser.GameObjects.Container;
  private body: Phaser.GameObjects.Container;
  private frame: Phaser.GameObjects.Zone;
  private page: Phaser.GameObjects.Graphics;
  private closed = false;
  readonly x: number;
  readonly y: number;

  constructor(
    private readonly scene: Phaser.Scene,
    title: string,
    readonly w: number,
    readonly h: number,
    private readonly build: (m: Modal) => void,
    private readonly onClose: () => void,
  ) {
    const { width, height } = viewSize(scene);
    this.x = Math.round((width - w) / 2);
    this.y = Math.max(4, Math.round((height - h) / 2) - 8);
    this.root = scene.add.container(0, 0).setDepth(200);
    const dim = scene.add.rectangle(0, 0, width, height, C('ink'), 0.55).setOrigin(0).setInteractive();
    dim.on('pointerdown', () => {
      capture(scene);
      this.close();
    });
    this.page = scene.add.graphics();
    const frame = scene.add.zone(this.x, this.y, w, h).setOrigin(0).setInteractive();
    this.frame = frame;
    frame.on('pointerdown', () => capture(scene));
    const look = uiLook();
    const ttl = label(scene, this.x + 8, this.y + 5, title, look.signInk, 'sign');
    const close = label(scene, this.x + w - 13, this.y + 5, 'x', look.signInk).setInteractive();
    close.on('pointerover', () => close.setTint(C('yellow')));
    close.on('pointerout', () => close.setTint(C(look.signInk)));
    close.on('pointerdown', () => {
      capture(scene);
      sfx.play('ui');
      this.close();
    });
    this.root.add([dim, this.page, frame, ttl, close]);
    this.body = scene.add.container(this.x, this.y + MODAL_BODY_Y);
    this.root.add(this.body);
    this.build(this);
    this.fit();
  }

  /** Shrink or grow the page to the body's content (h is only the initial guess). */
  private fit(): void {
    let bottom = 0;
    for (const o of this.body.list as unknown as Array<Phaser.GameObjects.Components.GetBounds>) {
      // Graphics have no bounds: they draw inside what the rest of the body spans.
      if (typeof o.getBounds !== 'function') continue;
      const b = o.getBounds();
      bottom = Math.max(bottom, b.bottom - this.body.y);
    }
    const h = Math.round(MODAL_BODY_Y + bottom + 6);
    this.frame.setSize(this.w, h);
    this.frame.input?.hitArea.setSize(this.w, h);
    const g = this.page;
    g.clear();
    drawNotebook(g, this.x, this.y, this.w, h, 0, false);
    // Spiral binding along the top edge.
    g.fillStyle(C('fog'), 1);
    for (let sx = this.x + 6; sx < this.x + this.w - 4; sx += 8) g.fillRect(sx, this.y - 2, 2, 3);
    drawSign(g, this.x + 3, this.y + 2, this.w - 6, 14, uiLook());
  }

  /** Add objects positioned relative to the panel body (below the title bar). */
  add(...objs: Phaser.GameObjects.GameObject[]): void {
    this.body.add(objs);
  }

  refresh(): void {
    if (this.closed) return;
    this.body.removeAll(true);
    this.build(this);
    this.fit();
  }

  get isOpen(): boolean {
    return !this.closed;
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.root.destroy();
    this.onClose();
  }

  /** Text helper scoped to the body: prints in ink (dark-theme colours map to paper ones). */
  text(x: number, y: number, s: string, color: PaletteName = 'bone'): Phaser.GameObjects.Text {
    const o = label(this.scene, x, y, s, onPaper(color));
    this.add(o);
    return o;
  }

  button(x: number, y: number, w: number, s: string, onClick: () => void, enabled = true, fill: PaletteName = 'slate'): Button {
    const b = button(this.scene, x, y, w, 12, s, onClick, fill);
    b.setEnabled(enabled);
    this.add(b.root);
    return b;
  }

  closeLabel(): string {
    return t('ui.close');
  }
}
