import { CAP_RULES } from '../../config/capRules';
import type { AreaId } from '../../config/stages';
import type { Caps, CapBlock } from './index';
import type { CapRule } from './types';
import { payAbonos } from './contratos';

/**
 * HORA PICO (Microcentro, key; flat x1.3). The company clock: every 180 s a
 * 36 s **mediodía** (8 s of warning). At each one, in every inaugurated
 * place, each block with a shop or an edificio orders one **paseo exprés**
 * worth its share of 60 s of the place's walk income. The first walker whose line passes the block
 * during the window takes it (your pack too, with a dog on the leash); orders
 * nobody takes lapse, with no penalty. So a place captures the orders of the
 * blocks its lines pass: "Capturado 78%". The clock is a strip on the HUD.
 */
const H = CAP_RULES.horaPico;

const nearBlock = (b: CapBlock, x: number, y: number): boolean =>
  x >= b.rect.x - H.reach && x <= b.rect.x + b.rect.w + H.reach && y >= b.rect.y - H.reach && y <= b.rect.y + b.rect.h + H.reach;

/** Open the orders of a new mediodía, in every inaugurated place. */
function openOrders(caps: Caps): void {
  const sim = caps.sim;
  caps.orders = new Map();
  for (const [area, blocks] of caps.blocks) {
    if (!caps.live(area) || !sim.areaOpen(area)) continue;
    const m = new Map<number, boolean>();
    for (const b of blocks) if (b.orders) m.set(b.index, false);
    if (m.size) caps.orders.set(area, m);
  }
}

/** Close a mediodía: what each place captured, and the abonos (CONTRATOS). */
function closeOrders(caps: Caps): void {
  for (const [area, m] of caps.orders) {
    let taken = 0;
    for (const v of m.values()) if (v) taken++;
    caps.captured.set(area, { taken, of: m.size });
  }
  payAbonos(caps);
  caps.orders = new Map();
}

export const HORA_PICO: CapRule = {
  id: 'horaPico',
  step(caps, sim) {
    const phase = caps.mediodia().phase;
    if (phase === 'on' && caps.lastPhase !== 'on') openOrders(caps);
    if (phase !== 'on' && caps.lastPhase === 'on') closeOrders(caps);
    if (phase !== 'on') return;
    for (const [area, m] of caps.orders) {
      const blocks = caps.blocks.get(area)!;
      const value = ((H.mediodiaSeconds / 60) * caps.walkIncome(area)) / Math.max(1, m.size);
      if (value <= 0) continue;
      const take = (x: number, y: number, auto: boolean) => {
        for (const b of blocks) {
          if (m.get(b.index) !== false || !nearBlock(b, x, y)) continue;
          m.set(b.index, true);
          caps.pay('horaPico', area, value, { x: b.rect.x + b.rect.w / 2, y: b.rect.y + b.rect.h }, auto);
        }
      };
      for (const e of sim.employees) if (e.area === area && e.route) take(e.walker.pos.x, e.walker.pos.y, true);
      if (sim.area === area && sim.clientDogs() > 0) take(sim.walker.pos.x, sim.walker.pos.y, false);
    }
  },
  estimate(caps) {
    return caps.recentFactor('horaPico');
  },
};

/** A place's capture at the last mediodía (null: none yet). */
export function capturedIn(caps: Caps, area: AreaId): { taken: number; of: number } | null {
  return caps.captured.get(area) ?? null;
}

/** The orders open now in a place (during a mediodía). */
export function openOrdersIn(caps: Caps, area: AreaId): number {
  let n = 0;
  for (const v of caps.orders.get(area)?.values() ?? []) if (!v) n++;
  return n;
}
