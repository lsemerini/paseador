import type Phaser from 'phaser';
import { hexToInt, PALETTE, type PaletteName } from '../art/palette';
import type { AreaId } from '../config/stages';

/**
 * The HUD's paper things, drawn pixel by pixel: everyday objects of the city.
 *
 *   receipt   a cash-register ticket with a torn, perforated bottom (money)
 *   boleto    an old colectivo ticket: notched ends, perforated stub (objective)
 *   sign      an enamelled street sign: rounded, white fillet, two screws (where you are)
 *   notebook  a dog-walker's notebook: cream page, red margin, ruled line (tab bar, lists, menus)
 *   ink dot   a small red ink dot (something new in there)
 *
 * Every shape is a list of rectangles. An outline is the same rectangles grown
 * by one pixel in a cross (so corners come out rounded), and the drop shadow is
 * that outline moved one pixel down and right.
 *
 * Each place has its own look (LOOK): the colour of its signs and its tickets.
 */

const C = (n: PaletteName) => hexToInt(PALETTE[n]);

export type Rect = readonly [x: number, y: number, w: number, h: number];

// --- the look of each place -------------------------------------------------------------

export interface Look {
  /** Street-sign enamel. */
  sign: PaletteName;
  /** Letters and fillet of the sign. */
  signInk: PaletteName;
  /** Ticket card and its printing. */
  ticket: PaletteName;
  ticketInk: PaletteName;
}

/** Buenos Aires: green enamel signs, salmon colectivo tickets. */
const CABA: Look = { sign: 'leaf', signInk: 'paper', ticket: 'peach', ticketInk: 'ink' };

const LOOK: Partial<Record<AreaId, Look>> = {
  // The train to Tigre: blue station signs, the yellowish card ticket.
  tigre: { sign: 'navy', signInk: 'paper', ticket: 'sand', ticketInk: 'ink' },
  // Nordelta: a gated community's black sign, a white remís receipt.
  nordelta: { sign: 'night', signInk: 'paper', ticket: 'bone', ticketInk: 'ink' },
  // Countries: the street signs and bus or plane tickets of each one.
  argentina: { sign: 'brown', signInk: 'paper', ticket: 'celeste', ticketInk: 'ink' },
  uruguay: { sign: 'blue', signInk: 'paper', ticket: 'yellow', ticketInk: 'ink' },
  chile: { sign: 'navy', signInk: 'paper', ticket: 'rose', ticketInk: 'ink' },
  paraguay: { sign: 'brickDk', signInk: 'paper', ticket: 'lime', ticketInk: 'ink' },
  bolivia: { sign: 'grassDk', signInk: 'paper', ticket: 'orange', ticketInk: 'ink' },
  brasil: { sign: 'blue', signInk: 'paper', ticket: 'lime', ticketInk: 'ink' },
  peru: { sign: 'brickDk', signInk: 'paper', ticket: 'cream', ticketInk: 'ink' },
  ecuador: { sign: 'navy', signInk: 'yellow', ticket: 'yellow', ticketInk: 'ink' },
  colombia: { sign: 'leaf', signInk: 'yellow', ticket: 'yellow', ticketInk: 'ink' },
  venezuela: { sign: 'navy', signInk: 'paper', ticket: 'orange', ticketInk: 'ink' },
  guianas: { sign: 'grassDk', signInk: 'paper', ticket: 'pink', ticketInk: 'ink' },
  // Space: boarding passes for the rocket.
  luna: { sign: 'ink', signInk: 'fog', ticket: 'lilacLt', ticketInk: 'ink' },
  marte: { sign: 'brickDk', signInk: 'sand', ticket: 'teja', ticketInk: 'ink' },
};

export const lookOf = (area: AreaId | null | undefined): Look => (area ? (LOOK[area] ?? CABA) : CABA);

let currentLook: Look = CABA;
/** The look of the place the player is in (menus take their header from it). */
export const uiLook = (): Look => currentLook;
export function setUiLook(look: Look): void {
  currentLook = look;
}

// --- drawing ----------------------------------------------------------------------------

export interface ShapeStyle {
  fill: PaletteName;
  outline?: PaletteName | null;
  shadow?: boolean;
  alpha?: number;
}

/** Fill a shape (a list of rectangles) with an optional outline and drop shadow. */
export function drawShape(g: Phaser.GameObjects.Graphics, rects: readonly Rect[], style: ShapeStyle): void {
  const outline = style.outline === undefined ? 'ink' : style.outline;
  const grow = outline ? 1 : 0;
  if (style.shadow ?? true) {
    g.fillStyle(C('ink'), 0.4);
    for (const [x, y, w, h] of rects) {
      g.fillRect(x - grow + 1, y + 1, w + grow * 2, h);
      g.fillRect(x + 1, y - grow + 1, w, h + grow * 2);
    }
  }
  if (outline) {
    g.fillStyle(C(outline), 1);
    for (const [x, y, w, h] of rects) {
      g.fillRect(x - 1, y, w + 2, h);
      g.fillRect(x, y - 1, w, h + 2);
    }
  }
  g.fillStyle(C(style.fill), style.alpha ?? 1);
  for (const [x, y, w, h] of rects) g.fillRect(x, y, w, h);
}

/** A cash-register ticket: straight top, torn perforated bottom (two rows of teeth under y + h). */
export function receiptRects(x: number, y: number, w: number, h: number): Rect[] {
  const out: Rect[] = [[x, y, w, h]];
  for (let i = 0; i < w; i += 4) {
    out.push([x + i, y + h, Math.min(3, w - i), 1]);
    if (i + 1 < w) out.push([x + i + 1, y + h + 1, 1, 1]);
  }
  return out;
}

/** A colectivo ticket: rounded corners and a half-moon notch in the middle of each end. */
export function boletoRects(x: number, y: number, w: number, h: number): Rect[] {
  const out: Rect[] = [];
  const mid = (h - 1) / 2;
  for (let r = 0; r < h; r++) {
    const d = Math.abs(r - mid);
    const notch = d < 1 ? 3 : d < 2 ? 2 : d < 2.6 ? 1 : 0;
    const corner = r === 0 || r === h - 1 ? 1 : 0;
    const inset = Math.max(notch, corner);
    out.push([x + inset, y + r, w - inset * 2, 1]);
  }
  return out;
}

/** A plain card with rounded corners (labels, toasts, buttons). */
export function cardRects(x: number, y: number, w: number, h: number): Rect[] {
  return [[x, y, w, h]];
}

/** Dotted line (perforations, dividers). */
export function dots(g: Phaser.GameObjects.Graphics, x: number, y: number, len: number, vertical: boolean, color: PaletteName, alpha = 1): void {
  g.fillStyle(C(color), alpha);
  for (let i = 0; i < len; i += 2) g.fillRect(vertical ? x : x + i, vertical ? y + i : y, 1, 1);
}

/** An enamelled street sign: colour plate, white fillet inside, a screw at each end. */
export function drawSign(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, look: Look): void {
  drawShape(g, [[x + 1, y, w - 2, h], [x, y + 1, w, h - 2]], { fill: look.sign });
  g.fillStyle(C(look.signInk), 1);
  g.fillRect(x + 2, y + 1, w - 4, 1);
  g.fillRect(x + 2, y + h - 2, w - 4, 1);
  g.fillRect(x + 1, y + 2, 1, h - 4);
  g.fillRect(x + w - 2, y + 2, 1, h - 4);
  // Enamel shine on the top edge.
  g.fillStyle(C('paper'), 0.18).fillRect(x + 3, y + 2, w - 6, 1);
}

/** A small red ink dot: a notification. */
export function inkDot(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  g.fillStyle(C('red'), 1);
  g.fillRect(x, y - 1, 2, 4);
  g.fillRect(x - 1, y, 4, 2);
  g.fillStyle(C('brickDk'), 1).fillRect(x + 1, y + 2, 1, 1);
}

/** A notebook page: cream paper, a red margin on the left and faint ruled lines. */
export function drawNotebook(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, ruled = 0, margin = true): void {
  drawShape(g, [[x, y, w, h]], { fill: 'paper' });
  if (ruled > 0) {
    g.fillStyle(C('celeste'), 0.35);
    for (let ly = y + ruled - 1; ly < y + h - 1; ly += ruled) g.fillRect(x + 1, ly, w - 2, 1);
  }
  if (margin) g.fillStyle(C('rose'), 0.8).fillRect(x + 2, y, 1, h);
}

/** A rubber stamp's frame: a double ring of red ink. */
export function stampFrame(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, color: PaletteName = 'red'): void {
  g.lineStyle(1, C(color), 1);
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.fillStyle(C(color), 0.9);
  g.fillRect(x + 2, y + 2, w - 4, 1);
  g.fillRect(x + 2, y + h - 3, w - 4, 1);
}

// --- dark-theme colours on paper ----------------------------------------------------------

/**
 * Menus were drawn light-on-dark; on paper they print in ink. The same roles,
 * darker: body text in ink, highlights in red-brown, money in dark green...
 */
const ON_PAPER: Partial<Record<PaletteName, PaletteName>> = {
  bone: 'ink',
  paper: 'ink',
  fog: 'asphalt',
  slate: 'fog',
  yellow: 'brickDk',
  celeste: 'blue',
  grass: 'grassDk',
  orange: 'teja',
  lilacLt: 'lilacDk',
  lime: 'leaf',
  sand: 'brown',
};

export const onPaper = (c: PaletteName): PaletteName => ON_PAPER[c] ?? c;

/** Button fills: the old dark fills become light card colours. */
const BUTTON_ON_PAPER: Partial<Record<PaletteName, PaletteName>> = {
  slate: 'bone',
  night: 'bone',
  navy: 'celeste',
  blue: 'celeste',
  grassDk: 'lime',
  red: 'rose',
  brickDk: 'peach',
};

export const buttonFill = (c: PaletteName): PaletteName => BUTTON_ON_PAPER[c] ?? c;
