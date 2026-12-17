import Phaser from 'phaser';
import { portrait } from '../art/callPortrait';
import { sfx } from '../audio/sfx';
import { breedName } from '../config/breeds';
import { STAGE, STAGES } from '../config/stages';
import { CLONE_LINES, type UpgradeId } from '../config/upgrades';
import { getLang, t, type StringKey } from '../i18n/strings';
import type { WorldScene } from '../scenes/WorldScene';
import type { HudScene } from '../scenes/HudScene';
import { DOMES, packDistance, type CallId } from '../sim/story';
import type { SimWorld } from '../sim/world';
import { availableCalls, incoming, scriptFor, signName } from './calls';
import { nodeName, stepName } from './tree';
import { money } from './upgradeInfo';
import './storyPhone.css';

interface PauseControls {
  playing(): boolean;
  freeze(): void;
  resume(): void;
  save(): void;
  paused: HTMLDialogElement;
}

const say = (es: string, en: string) => getLang() === 'es' ? es : en;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}
function button(text: string, action: () => void, cls = '') {
  const b = el('button', cls, text);
  b.type = 'button';
  b.onclick = action;
  return b;
}
function avatar(voice: Parameters<typeof portrait>[0]) {
  const img = el('img');
  img.src = portrait(voice);
  img.alt = '';
  return img;
}

/** Live directions sit outside the recorded dialogue, so replaying an old call
 * never sends you after a purchase you already made. */
export function direction(sim: SimWorld): string {
  const b = sim.business;
  const s = b.story;
  if (s.walk === 'done') return say('Imperio → Jubilarse, cuando quieras empezar de nuevo.', 'Empire → Retire when you want to start again.');
  if (b.upgrades.marte) {
    if (sim.area !== 'marte') return say('Volvé a Marte para el último paseo.', 'Return to Mars for the last walk.');
    if (s.walk === 'walking') return s.distance >= packDistance(b.discovered.length)
      ? say('¡Todos juntos! Acercate a cualquier puerta de Marte.', 'All together! Walk up to any door on Mars.')
      : say('Seguí caminando por Marte', 'Keep walking on Mars') + ' · ' + sim.dogs.length + '/' + b.discovered.length;
    if (sim.dogs.length) return say('Devolvé los perros que llevás para empezar la última vuelta.', 'Bring your dogs home before starting the last walk.');
    return say('Abrí Llamadas para salir a dar la última vuelta.', 'Open Calls to set out on the last walk.');
  }
  if (b.stage === STAGE.clones && !s.lab) return t('story.help.lab');
  if (b.stage >= STAGE.espacio && !b.upgrades.cohete) return t('story.help.launch');
  if (b.stage >= STAGE.espacio) {
    for (const a of ['luna', 'marte'] as const) {
      if (sim.infraBought(a)) continue;
      if (sim.area !== a && !sim.local.goalDone(a)) return say('Viajá a ', 'Visit ') + t(`area.${a}`);
      return stepName(sim, 'infra:' + a);
    }
    if (s.domes.length < DOMES) return t('story.help.domes');
    return t('up.marte') + ' · $' + money(sim.purchasePrice('marte'));
  }
  if (!b.totalWalks) return say('Caminá hasta la puerta con un perrito. Dale una vuelta y volvé a esa puerta.', 'Walk to the door with a dog. Take it for a walk and bring it back to that door.');
  if (!b.upgrades.zapatillas && !b.stage) return say('Paseo → Zapatillas. Cada vuelta se cobra al volver a la puerta.', 'Walking → Trainers. Each walk pays when you return to the door.');
  const next = STAGES[b.stage + 1];
  const missing = sim.gateMissing();
  if (missing.length) return stepName(sim, missing[0]!);
  if (next) return say('Próxima etapa', 'Next stage') + ' · ' + nodeName('stage:' + next.id) + ' · $' + money(next.gateCost);
  return '';
}

export function mountCalls(game: Phaser.Game, controls: PauseControls): void {
  const world = game.scene.getScene('world') as WorldScene;
  const hud = game.scene.getScene('hud') as HudScene;
  const sim = world.sim, b = sim.business, s = b.story;
  const dlg = el('dialog', 'story-phone');
  dlg.setAttribute('aria-labelledby', 'story-heading');
  const alert = button('', () => show(incoming(sim)), 'story-ring');
  alert.hidden = true;
  document.body.append(alert, dlg);
  const archive = button(say('Llamadas', 'Calls'), () => show(undefined, true));
  controls.paused.insertBefore(archive, document.getElementById('return-menu'));
  let fromPause = false;
  let active: CallId | undefined;
  let lastAlert = '';
  let firstFrame = true;
  let nextCheck = 0;

  function show(id?: CallId, paused = false): void {
    if (dlg.open || (!paused && !controls.playing())) return;
    fromPause = paused;
    if (!paused) controls.freeze();
    alert.hidden = true;
    sfx.unlock();
    if (id) play(id);
    else history();
    dlg.showModal();
    focusNext();
  }

  function acknowledge(): void {
    if (!active || s.read.includes(active)) return;
    s.read.push(active);
    controls.save();
  }
  function close(playNow = false): void {
    acknowledge();
    active = undefined;
    dlg.close();
    nextCheck = performance.now() + 350;
    if (fromPause && !playNow) archive.focus();
    else controls.resume();
  }
  function focusNext() {
    if (dlg.open) dlg.querySelector<HTMLElement>('.primary:not(:disabled), .choices button')?.focus({ preventScroll: true });
  }
  dlg.addEventListener('cancel', e => {
    e.preventDefault();
    close();
  });
  dlg.addEventListener('keydown', e => {
    if (e.repeat && ['Enter', ' '].includes(e.key)) e.preventDefault();
  });

  function header(label: string, title: string, right: string) {
    const strip = el('div', 'story-strip');
    strip.append(el('span', '', '☎  ' + label), el('span', '', right));
    const heading = el('h2', '', title);
    heading.id = 'story-heading';
    dlg.replaceChildren(strip, heading);
    dlg.scrollTop = 0;
  }

  function play(id: CallId, page = 0, replay = false, reply?: 'work' | 'personal'): void {
    active = id;
    const { title, lines, choice: fork, signAfter } = scriptFor(id, getLang(), s.sign, reply);
    const line = lines[page]!;
    if (line.relay) sfx.play('relay');
    const last = page === lines.length - 1;
    const naming = page === signAfter && !s.sign;
    const choice = naming || fork?.after === page;
    header(say('En línea', 'On the line'), title, fork && !reply ? '•••' : (page + 1) + ' / ' + lines.length);
    dlg.dataset.scene = id;
    const scene = el('div', 'story-scene');
    const photo = el('div', 'story-photo');
    photo.dataset.voice = line.voice;
    photo.append(avatar(line.voice));
    const speech = el('div', 'story-speech');
    speech.setAttribute('aria-live', 'polite');
    speech.append(el('strong', '', line.name), el('p', '', line.text));
    scene.append(photo, speech);
    dlg.append(scene);
    if (fork && choice) {
      const choices = el('div', 'choices');
      for (const path of ['work', 'personal'] as const) {
        choices.append(button(fork[path], () => play(id, page + 2, replay, path)));
      }
      dlg.append(choices);
    } else if (naming) {
      const names = el('div', 'choices');
      for (const sign of ['round', 'home'] as const) names.append(button(signName(sign, getLang()), () => {
        s.sign = sign;
        controls.save();
        play(id, page + 1, replay, reply);
      }));
      dlg.append(names);
    } else if (last && !replay) {
      dlg.append(el('p', 'story-tip', direction(sim)));
    }
    const actions = el('div', 'story-actions');
    if (last && !replay) actions.append(button(say('Llamadas', 'Calls'), history, 'quiet'));
    else actions.append(button(replay ? say('Volver', 'Back') : say('Saltar llamada', 'Skip call'), replay ? history : () => close(), 'quiet'));
    if (!choice) {
      if (!last) actions.append(button(say('Seguir ▸', 'Next ▸'), () => {
        sfx.play('ui');
        play(id, page + 1, replay, reply);
      }, 'primary'));
      else if (replay) actions.append(button(say('Cerrar', 'Close'), () => close(), 'primary'));
      else if (id === 'colony' && canWalk()) actions.append(walkButton());
      else actions.append(button(id === 'home' ? say('Salir a pasear', 'Go for a walk') : say('Colgar', 'Hang up'), () => close(), 'primary'));
    }
    dlg.append(actions);
    focusNext();
  }

  function canWalk() {
    return s.read.includes('red') && !!b.upgrades.marte && sim.area === 'marte' && !sim.dogs.length && !sim.recording && !sim.trial && s.walk === 'ready';
  }
  function walkButton() {
    return button(say('Salir con Miga', 'Walk with Miga'), () => {
      if (sim.startHomecoming()) {
        controls.save();
        close(true);
      }
    }, 'primary');
  }

  function history(): void {
    acknowledge();
    active = undefined;
    dlg.dataset.scene = 'history';
    header(say('Llamadas', 'Calls'), s.sign ? signName(s.sign, getLang()) : 'Paseador', t(`area.${sim.area}` as StringKey));
    const body = el('div', 'story-log');
    body.append(el('p', 'story-tip', direction(sim)));
    if (canWalk()) body.append(walkButton());
    if (b.stage >= STAGE.globos) operations(body);
    body.append(el('h3', '', say('Historial', 'Call history')));
    for (const id of availableCalls(sim).reverse()) {
      const call = scriptFor(id, getLang(), s.sign);
      const row = button('', () => play(id, 0, true), 'entry');
      row.append(avatar(call.lines[0]!.voice), el('span', '', call.title), el('small', '', s.read.includes(id) ? '↺' : say('Nueva', 'New')));
      body.append(row);
    }
    const foot = el('div', 'story-actions');
    foot.append(button(say('Volver al juego', 'Resume game'), () => close(true), 'primary'));
    dlg.append(body, foot);
    focusNext();
  }

  function operations(body: HTMLElement): void {
    const panel = el('section', 'story-desk');
    function refresh() {
      const y = dlg.scrollTop;
      const expanded = Array.from(panel.querySelectorAll('details'), d => d.open);
      controls.save();
      history();
      dlg.querySelectorAll('details').forEach((d, i) => { d.open = !!expanded[i]; });
      dlg.scrollTop = y;
    }
    panel.append(el('h3', '', say('Sala de control', 'Control room')));
    const toggle = button((s.autoOrders ? '✓ ' : '○ ') + say('Aceptar pedidos en lugares cubiertos', 'Accept orders in covered places'), () => {
      s.autoOrders = !s.autoOrders;
      refresh();
    });
    toggle.disabled = !sim.hasDevice('oficina');
    if (toggle.disabled) toggle.textContent = say('Necesitás La oficina para automatizar pedidos.', 'Get the Office to automate orders.');
    panel.append(toggle);
    const purchase = (id: UpgradeId, label: string) => {
      const status = sim.canBuy(id);
      const btn = button(label + (status === 'max' ? ' ✓' : status === 'locked' ? ' · —' : ' · $' + money(sim.purchasePrice(id))), () => {
        if (sim.buy(id) === 'ok') refresh();
      });
      btn.disabled = status !== 'ok';
      return btn;
    };
    if (s.lab) {
      const shelf = el('details');
      shelf.append(el('summary', '', say('Laboratorio de Villa del Parque', 'Villa del Parque lab')));
      const lines: UpgradeId[] = ['clonacion', ...Object.keys(CLONE_LINES) as UpgradeId[]];
      for (const id of lines) shelf.append(purchase(id, nodeName('up:' + id)));
      panel.append(shelf);
    }
    if (b.stage >= STAGE.espacio) {
      panel.append(el('h3', '', say('Control de misión', 'Mission control')));
      if (!b.upgrades.cohete) panel.append(purchase('cohete', say('Despegar de Kourou', 'Launch from Kourou')));
      const checklist = sim.countdown();
      const done = checklist.filter(id => sim.nodeDone(id)).length;
      const list = el('details');
      list.append(el('summary', '', say('Cuenta regresiva', 'Countdown') + ' · ' + done + '/6' + (done ? ' · −' + done * 5 + '%' : '')));
      for (const id of checklist) list.append(el('div', '', (sim.nodeDone(id) ? '✓ ' : '○ ') + nodeName(id)));
      panel.append(list);
      if (sim.infraBought('marte') && s.domes.length < DOMES) {
        const select = el('select');
        select.setAttribute('aria-label', say('Raza del domo', 'Dome breed'));
        select.append(new Option(say('Raza de la casa', 'Resident breed'), ''));
        for (const breed of b.discovered) select.append(new Option(breedName(breed), breed));
        const buy = button(say('Domo ', 'Dome ') + (s.domes.length + 1) + '/' + DOMES + ' · $' + money(sim.purchasePrice('domo')), () => {
          const breed = b.discovered.find(id => id === select.value);
          if (sim.buy('domo', breed) === 'ok') refresh();
        });
        buy.disabled = sim.canBuy('domo') !== 'ok';
        panel.append(select, buy);
      }
      if (s.domes.length === DOMES && !b.upgrades.marte) panel.append(purchase('marte', t('up.marte')));
    }
    body.append(panel);
  }

  function check(): void {
    const now = performance.now();
    if (!controls.playing() || now < nextCheck) return;
    nextCheck = now + 225;
    if (world.travelling || !hud.freeForCall || game.registry.get('uiCapture')) {
      alert.hidden = true;
      return;
    }
    const id = incoming(sim);
    if (firstFrame) {
      firstFrame = false;
      if (id === 'home' && !b.totalWalks && !b.stage && !b.legacy.retirements && b.stats.playTime < 3) {
        show(id);
        return;
      }
    }
    const walk = s.walk === 'walking' || (s.walk === 'ready' && !!b.upgrades.marte);
    const status = walk ? direction(sim) : '';
    const key = (id ?? '') + status;
    alert.hidden = !key;
    if (key === lastAlert) return;
    lastAlert = key;
    if (id) {
      const call = scriptFor(id, getLang(), s.sign);
      const caller = call.lines[0]!;
      const label = el('span');
      label.append(el('small', '', '☎  ' + say('Contestar', 'Answer')), el('strong', '', call.title));
      alert.replaceChildren(avatar(caller.voice), label);
      sfx.play('discover');
    } else alert.textContent = status;
  }
  game.events.on(Phaser.Core.Events.POST_RENDER, check);
  const hideAlert = () => { alert.hidden = true; };
  game.events.on(Phaser.Core.Events.PAUSE, hideAlert);
  world.events.once('shutdown', () => {
    game.events.off(Phaser.Core.Events.POST_RENDER, check);
    game.events.off(Phaser.Core.Events.PAUSE, hideAlert);
    alert.remove();
    archive.remove();
    dlg.remove();
  });
}
