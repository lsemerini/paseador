import { AUTOMATION, CLONE_LINE_MUL, EFFECT, FIRULAIS, SERVICE_PAY, isCloneLine, isFiru, upgradeCost, upgradeDef, type UpgradeId } from '../config/upgrades';
import { t, type StringKey } from '../i18n/strings';

const pct = (v: number) => Math.round(v * 100);

/** The effect of an upgrade at a level, as a short line ("Velocidad 118%"). */
export function effectText(id: UpgradeId, level: number): string {
  const key = `up.${id}.fx` as StringKey;
  const service = SERVICE_PAY[id];
  if (service !== undefined) return t(key, { v: level > 0 ? service : 1 });
  if (isCloneLine(id)) return t(key, { v: level > 0 ? CLONE_LINE_MUL : 1 });
  if (isFiru(id)) return t(key, { v: level > 0 ? FIRULAIS.mul : 1 });
  switch (id) {
    case 'zapatillas':
      return t(key, { v: pct(EFFECT.speed(level)) });
    case 'correas':
      return t(key, { v: EFFECT.capacity(level) });
    case 'premios':
      return t(key, { v: pct(EFFECT.walkDistance(level)) });
    case 'silbato':
      return t(key, { v: pct(EFFECT.reach(level) / EFFECT.reach(0)) });
    case 'propinas':
      return t(key, { v: pct(EFFECT.pay(level)), t: pct(EFFECT.tipBonus(level)) });
    case 'volantes':
      return t(key, { v: pct(EFFECT.cooldown(level)), t: pct(EFFECT.referrals(level)) });
    case 'reputacion':
      return t(key, { v: EFFECT.tier(level) });
    case 'mochila':
      return t(key, { v: EFFECT.employeeCapacity(level) });
    case 'capacitacion':
      return t(key, { v: pct(EFFECT.employeeSpeed(level) / EFFECT.employeeSpeed(0)) });
    case 'vip':
      return t(key, { v: pct(EFFECT.vip(level)) });
    case 'tarifa':
      return t(key, { v: pct(EFFECT.tarifa(level)) });
    case 'coordinador':
      return t(key, { v: AUTOMATION.slotsPerArea + (level > 0 ? AUTOMATION.coordinadorSlots : 0) });
    case 'bicicleta':
      return t(key, { v: level > 0 ? AUTOMATION.bikeCapacity : 0 });
    case 'galpon':
      return t(key, { v: money(EFFECT.robotModel(level)) });
    case 'fabrica':
      return t(key, { v: EFFECT.robotCapacity(level) });
    case 'clonacion':
      return t(key, { v: money(EFFECT.clones(level)) });
    case 'cohete':
      return t(key, { v: money(EFFECT.rockets(level)) });
    case 'combustible':
      return t(key, { v: money(EFFECT.spaceFuel(level)) });
    case 'escotilla':
      return t(key, { v: EFFECT.hatch(level) });
    case 'propulsores':
      return t(key, { v: EFFECT.boosters(level) });
    case 'domo':
      return t(key, { n: level });
    case 'marte':
      return t(key);
    default:
      return '';
  }
}

export interface UpgradeInfo {
  name: string;
  desc: string;
  level: number;
  max: boolean;
  now: string;
  next: string | null;
  cost: number | null;
}

export function upgradeInfo(id: UpgradeId, level: number, maxLevel = upgradeDef(id).maxLevel): UpgradeInfo {
  const max = level >= maxLevel;
  return {
    name: t(`up.${id}` as StringKey),
    desc: t(`up.${id}.desc` as StringKey),
    level,
    max,
    now: effectText(id, level),
    next: max ? null : effectText(id, level + 1),
    cost: max ? null : upgradeCost(id, level),
  };
}

/** Compact money: 950, 1.2k, 34k, 2.5M, 1.2B. */
/** Short-scale suffixes after k: million, billion, trillion, quadrillion... */
const SUFFIXES = ['M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc'];

/** Compact money: 9999, 12.3k, 456k, 1.23M, 45.6M, 789B, 1.50Qa ... then 1.2e51. */
export function money(n: number): string {
  if (!Number.isFinite(n)) return '∞';
  if (n < 0) return `-${money(-n)}`;
  if (n < 10000) return String(Math.floor(n));
  if (n < 100000) return `${(n / 1000).toFixed(1)}k`;
  if (n < 1e6) return `${Math.floor(n / 1000)}k`;
  let tier = Math.floor(Math.log10(n) / 3) - 2;
  let v = n / 10 ** (3 * (tier + 2));
  const digits = (x: number) => (x < 10 ? 2 : x < 100 ? 1 : 0);
  // 999.6 would print as "1000": move up a suffix instead.
  if (Number(v.toFixed(digits(v))) >= 1000) {
    tier++;
    v /= 1000;
  }
  if (tier >= SUFFIXES.length) return n.toExponential(2).replace('e+', 'e');
  return `${v.toFixed(digits(v))}${SUFFIXES[tier]}`;
}
