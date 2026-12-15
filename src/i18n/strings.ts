/** Tiny translation dictionary. Spanish (Argentina) is the default. */
export type Lang = 'es' | 'en';

const STRINGS = {
  es: {
    'hint.walk': 'Mantené apretado el click para caminar',
    'hud.pack': 'Perros',
    'hud.prototype': 'Prototipo',
    'debug.title': 'Debug',
  },
  en: {
    'hint.walk': 'Hold the mouse button to walk',
    'hud.pack': 'Dogs',
    'hud.prototype': 'Prototype',
    'debug.title': 'Debug',
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type StringKey = keyof (typeof STRINGS)['es'];

let current: Lang = 'es';

export function setLang(lang: Lang): void {
  current = lang;
}

export function getLang(): Lang {
  return current;
}

export function t(key: StringKey): string {
  return STRINGS[current][key] ?? STRINGS.es[key];
}
