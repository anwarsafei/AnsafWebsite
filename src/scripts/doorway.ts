import { reduce, type DoorwayEvent, type DoorwayState } from './doorway-state';

const INTERVAL = 6000;
const HALF_CHANGE = 350;
/** Large enough for the triangle to cover the whole opening. */
const COVER = 'scale(8.5)';

const root = document.querySelector<HTMLElement>('[data-doorway]');
if (root) start(root);

function start(root: HTMLElement) {
  const scenes = [...root.querySelectorAll<SVGGElement>('[data-scene]')];
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-scene-button]')];
  const portal = root.querySelector<SVGGElement>('[data-portal]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-doorway-toggle]')!;
  const caption = root.querySelector<HTMLAnchorElement>('[data-scene-caption]')!;
  const captionTitle = root.querySelector<HTMLElement>('[data-scene-title]')!;
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let state: DoorwayState = { index: 0, playing: !lessMotion.matches };
  let shown = 0;
  let changing = false;
  let onScreen = true;
  let captionInUse = false;
  let timer: number | undefined;

  function dispatch(event: DoorwayEvent) {
    const before = state;
    state = reduce(state, event, scenes.length);
    showControls();
    if (state.index !== before.index) stopTimer();
    syncTimer();
    void openWorld();
  }

  function showControls() {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === state.index)));
    toggle.textContent = (state.playing ? toggle.dataset.pause : toggle.dataset.play)!;
    root.toggleAttribute('data-playing', state.playing);
    const current = buttons[state.index]!;
    caption.href = current.dataset.href!;
    captionTitle.textContent = current.dataset.title!;
  }

  function swap() {
    shown = state.index;
    scenes.forEach((scene, i) => scene.toggleAttribute('data-active', i === shown));
  }

  /** Closes and reopens the doorway until it shows the world that was asked for last. */
  async function openWorld() {
    if (changing) return;
    changing = true;
    while (shown !== state.index) {
      if (lessMotion.matches) {
        swap();
        continue;
      }
      const grow = portal.animate([{ transform: 'scale(1)' }, { transform: COVER }], {
        duration: HALF_CHANGE,
        easing: 'cubic-bezier(0.7, 0, 0.84, 0)',
        fill: 'forwards',
      });
      await grow.finished;
      swap();
      const shrink = portal.animate([{ transform: COVER }, { transform: 'scale(1)' }], {
        duration: HALF_CHANGE,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      });
      grow.cancel();
      await shrink.finished;
    }
    changing = false;
  }

  function stopTimer() {
    clearTimeout(timer);
    timer = undefined;
  }

  /** The six seconds only run while someone can see the doorway and is not about to use its link. */
  function syncTimer() {
    const run = state.playing && onScreen && !captionInUse && !document.hidden;
    if (!run) stopTimer();
    else if (timer === undefined) {
      timer = window.setTimeout(() => {
        timer = undefined;
        dispatch({ type: 'tick' });
      }, INTERVAL);
    }
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => dispatch({ type: 'pick', index })));
  toggle.addEventListener('click', () => dispatch({ type: 'toggle' }));
  document.addEventListener('visibilitychange', syncTimer);
  for (const type of ['focus', 'blur', 'pointerenter', 'pointerleave']) {
    caption.addEventListener(type, () => {
      captionInUse = type === 'focus' || type === 'pointerenter';
      syncTimer();
    });
  }
  new IntersectionObserver((entries) => {
    onScreen = entries.at(-1)!.isIntersecting;
    syncTimer();
  }).observe(root);

  for (const control of [...buttons, toggle]) control.hidden = false;
  showControls();
  syncTimer();
}
