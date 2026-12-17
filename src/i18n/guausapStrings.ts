/**
 * M4 UI strings (docs/core/07-proposal.md §10.4 M4): guausap. Spread into
 * i18n/strings.ts. Rioplatense Spanish first; every key in both languages.
 * The sim's own GuauSap keys (inbox.*, star.*, trial.*) are in deskStrings.ts.
 */
export const GUAUSAP_STRINGS = {
  es: {
    // El celu's tabs.
    'gs.tab.places': 'Lugares',
    'gs.tab.inbox': 'GuauSap ({n})',
    'gs.tab.inboxNone': 'GuauSap',
    'gs.empty': 'Nada nuevo en el grupo.',
    'gs.pioneer': 'Sin inaugurar',
    'gs.quietOn': '[x] No molestar',
    'gs.quietOff': '[ ] No molestar',
    // Slips and chat lines.
    'gs.comanda': 'COMANDA {n}',
    'gs.pedido.progress': '{done}/{n} · quedan {t}',
    'gs.op.left': 'quedan {t}',
    'gs.fiesta.starts': 'empieza en {t}',
    'gs.fiesta.now': '¡Fiesta! quedan {t}',
    'gs.estado.stale': 'Ya está.',
    // Toasts.
    'gs.figurita': 'Figurita nueva: {name}',
    'gs.trialStars': '{n} de 3 estrellas',
    'gs.starsMany': '¡{n} estrellas nuevas! Mirá el celu',
    // The ruta de autor trial strip.
    'gs.trial.vs': 'circuito ${a} · tu ruta ${b}',
  },
  en: {
    'gs.tab.places': 'Places',
    'gs.tab.inbox': 'GuauSap ({n})',
    'gs.tab.inboxNone': 'GuauSap',
    'gs.empty': 'Nothing new in the group.',
    'gs.pioneer': 'Not inaugurated',
    'gs.quietOn': '[x] Do not disturb',
    'gs.quietOff': '[ ] Do not disturb',
    'gs.comanda': 'ORDER {n}',
    'gs.pedido.progress': '{done}/{n} · {t} left',
    'gs.op.left': '{t} left',
    'gs.fiesta.starts': 'starts in {t}',
    'gs.fiesta.now': 'Party! {t} left',
    'gs.estado.stale': 'Done.',
    'gs.figurita': 'New sticker: {name}',
    'gs.trialStars': '{n} of 3 stars',
    'gs.starsMany': '{n} new stars! Check the phone',
    'gs.trial.vs': 'circuit ${a} · your route ${b}',
  },
} as const;
