import Phaser from 'phaser';
import { getLang, t } from './i18n/strings';
import { mountCalls } from './ui/StoryPhone';

/** The HTML screen is already visible while Phaser downloads and boots. */
export function mountStartScreen(game: Phaser.Game, save?: () => void): void {
  const screen = document.getElementById('start-screen')!;
  const loading = document.getElementById('loading')!;
  const progress = document.querySelector<HTMLProgressElement>('#load-progress')!;
  const percent = document.getElementById('load-percent')!;
  const menu = document.getElementById('main-menu')!;
  const play = document.getElementById('play')!;
  const controls = document.getElementById('controls')!;
  const dialog = document.querySelector<HTMLDialogElement>('#controls-dialog')!;
  const pause = document.querySelector<HTMLButtonElement>('#pause')!;
  const paused = document.querySelector<HTMLDialogElement>('#pause-dialog')!;
  const resume = document.getElementById('resume')!;
  const back = document.getElementById('return-menu')!;

  document.documentElement.lang = getLang();
  loading.querySelector('label')!.textContent = t('start.loading');
  play.textContent = t('start.play');
  controls.textContent = t('start.controls');
  document.getElementById('controls-title')!.textContent = t('start.controls');
  document.getElementById('keys-help')!.textContent = t('start.keys');
  document.getElementById('pointer-help')!.textContent = t('start.pointer');
  document.getElementById('pause-help')!.textContent = t('start.pauseHelp');
  document.getElementById('back')!.textContent = t('start.back');
  pause.title = t('start.pause') + ' (Esc)';
  pause.setAttribute('aria-label', t('start.pause'));
  document.getElementById('pause-title')!.textContent = t('start.paused');
  resume.textContent = t('start.resume');
  back.textContent = t('start.menu');
  controls.addEventListener('click', () => dialog.showModal());

  function updateProgress(fraction: number): void {
    const value = Math.floor(fraction * 100);
    if (value <= progress.value) return;
    progress.value = value;
    percent.textContent = value + '%';
  }

  function freeze(): void {
    game.pause();
    // The keyboard listens on window even when the game loop is paused.
    game.input.keyboard!.enabled = false;
    game.input.enabled = false;
    for (const scene of game.scene.getScenes(true)) scene.input.keyboard?.resetKeys();
    for (const pointer of game.input.pointers) if (pointer.isDown) pointer.reset();
    game.registry.set('uiCapture', false);
  }

  function continueWalk(): void {
    if (paused.open) paused.close();
    pause.blur();
    game.input.keyboard!.enabled = true;
    game.input.enabled = true;
    game.resume();
    game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      screen.hidden = true;
      pause.hidden = false;
    });
  }

  function pauseWalk(): void {
    if (game.isPaused || !screen.hidden) return;
    freeze();
    paused.showModal();
  }

  pause.addEventListener('click', pauseWalk);
  resume.addEventListener('click', continueWalk);
  paused.addEventListener('cancel', (event) => {
    event.preventDefault();
    continueWalk();
  });
  back.addEventListener('click', () => {
    save?.();
    paused.close();
    pause.hidden = true;
    screen.hidden = false;
    play.textContent = t('start.resume');
    play.focus();
  });
  play.addEventListener('click', continueWalk);

  // Boot can draw empty frames while waiting for assets or the gallery import.
  function onRender(): void {
    const gallery = import.meta.env.DEV && game.scene.isActive('gallery');
    if (!gallery && !(game.scene.isActive('world') && game.scene.isActive('hud'))) return;
    game.events.off(Phaser.Core.Events.POST_RENDER, onRender);
    game.events.off('boot-progress', updateProgress);
    updateProgress(1);
    if (gallery) {
      screen.remove();
      return;
    }

    freeze();
    if (!game.registry.get('sandbox')) {
      mountCalls(game, {
        playing: () => screen.hidden && !game.isPaused,
        freeze, resume: continueWalk, paused, save: () => save?.(),
      });
    }
    game.events.on('pause-request', pauseWalk);
    loading.hidden = true;
    menu.hidden = false;
    play.focus({ preventScroll: true });
  }
  game.events.on('boot-progress', updateProgress);
  game.events.on(Phaser.Core.Events.POST_RENDER, onRender);
}
