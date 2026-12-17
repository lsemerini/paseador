import { parseSave, serialize, type SaveData } from '../sim/save';
import type { SimWorld } from '../sim/world';
import type { Lang } from '../i18n/strings';

/** LocalStorage wrapper: game progress and player settings, stored separately. */
const SAVE_KEY = 'paseador.save';
const SETTINGS_KEY = 'paseador.settings';

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? parseSave(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeSave(sim: SimWorld): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(serialize(sim)));
    return true;
  } catch {
    return false;
  }
}

/** Write a ready-made save (Jubilarse writes the next run's). */
export function writeSaveData(data: SaveData): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Reset progress (settings are kept). */
export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear.
  }
}

export interface Settings {
  lang: Lang;
}

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    return { lang: raw.lang === 'en' ? 'en' : 'es' };
  } catch {
    return { lang: 'es' };
  }
}

export function writeSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Ignore: settings just won't stick.
  }
}
