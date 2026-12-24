import { Box3, BoxGeometry, CylinderGeometry, Group, MathUtils, Mesh, Plane, Vector3 } from 'three';
import { EXHIBITS, type Exhibit, type ExhibitId } from './exhibits';
import { createLotoTask, LOTO_CLOSE_UP, type LotoTask } from './loto';
import { material } from './materials';
import { loadModel } from './models';
import { nextLevel, tooSlow } from './quality';
import { createRenderer } from './renderer';
import { clampTurn, hashFor, viewFromHash, visibleExhibits, type View } from './stage-state';

export interface StageOptions {
  /** `?3d=always`: start at once and keep going on slow devices. */
  always: boolean;
  /** `?fps`: show the frame time and quality level. */
  fps: boolean;
  /** `?level=`: start at this quality level. */
  level?: number | undefined;
}

export const NARROW = '(max-width: 767.98px), (orientation: portrait)';

/** The other objects stand on a ring behind the headset. */
const RING = { z: -3.2, radius: 3.9 };
const FLIGHT = 1100;
/** Radians per pixel dragged. */
const DRAG = 0.006;
const FIELD = 2 * Math.tan(MathUtils.degToRad(27 / 2));

/** Where an object stands, how large it is and which way it faces. */
interface Pose {
  x: number;
  z: number;
  scale: number;
  yaw: number;
}

interface Actor {
  exhibit: Exhibit;
  group: Group;
  from: Pose;
  now: Pose;
  ready: boolean;
  /** The space the object takes up, inside its group. */
  box: Box3;
  loading?: Promise<void>;
}

/** The part of the scene to show, and the part of the stage it may fill. */
interface Shot {
  look: Vector3;
  distance: number;
  shift: [number, number];
  reach: number;
  tilt: number;
}

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

function plinth(height: number) {
  const mesh = new Mesh(new CylinderGeometry(0.92, 0.92, height, 96), material('dark'));
  mesh.position.y = height / 2;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Scales a model to its place and stands it in the middle, so a studio model can replace any file. */
function fitted(model: Group, { fit, lift }: Exhibit) {
  const box = new Box3().setFromObject(model, true);
  const size = box.getSize(new Vector3());
  const middle = box.getCenter(new Vector3());
  const scale = Math.min(fit[0] / size.x, fit[1] / size.y);
  const holder = new Group();
  holder.name = 'holder';
  holder.scale.setScalar(scale);
  holder.position.set(-middle.x * scale, lift - box.min.y * scale, -middle.z * scale);
  holder.add(model);
  const place = new Box3().setFromCenterAndSize(new Vector3(0, lift + (size.y * scale) / 2, 0), size.multiplyScalar(scale));
  return { holder, place };
}

/** Turns the still picture into live 3D. Rejects when that is not possible. */
export async function startStage(root: HTMLElement, { always, fps, level: asked }: StageOptions): Promise<void> {
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const hero = find('[data-hero]');
  const actions = find('[data-actions]');
  const picks = [...root.querySelectorAll<HTMLAnchorElement>('[data-pick]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const projectLinks = picks.map((link) => link.getAttribute('href')!);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia(NARROW);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  find('[data-picture]').append(canvas);
  const firstLevel = asked ?? (narrow.matches ? 1 : 0);
  let level = firstLevel;
  let times: number[] = [];
  let started = false;
  const listeners = new AbortController();

  const stop = () => {
    root.dataset.state = 'still';
    for (const key of ['settled', 'moving', 'targets', 'camera']) delete root.dataset[key];
    listeners.abort();
    seen.disconnect();
    sized.disconnect();
    stage.dispose();
    canvas.remove();
    meter?.remove();
    // Back to a plain page: the headline, and links to the projects.
    showWords('all');
    picks.forEach((link, i) => link.setAttribute('href', projectLinks[i]!));
    task?.leave();
  };
  const meter = fps ? root.appendChild(Object.assign(document.createElement('output'), { className: 'meter' })) : null;

  const stage = createRenderer(canvas, {
    level,
    small: narrow.matches,
    hardwareOnly: !always,
    tick,
    onFrame(ms) {
      if (!started) return;
      times.push(ms);
      if (meter && times.length % 10 === 0) {
        const recent = times.slice(-20).sort((a, b) => a - b);
        meter.textContent = `${recent[recent.length >> 1]!.toFixed(0)} ms, level ${level}`;
      }
      if (!always && times.length === 5 && level === firstLevel && tooSlow(times)) return stop();
      const next = nextLevel(level, times);
      if (next !== level) {
        level = next;
        times = [];
        stage.setLevel(level);
      }
    },
    onSettled: (settled) => (root.dataset.settled = String(settled)),
    onLost: stop,
  });
  const seen = new IntersectionObserver(([entry]) => stage.setVisible(entry!.isIntersecting));
  const sized = new ResizeObserver(() => {
    stage.resize();
    settle();
  });

  const actors = new Map<ExhibitId, Actor>(
    EXHIBITS.map((exhibit) => {
      const group = new Group();
      group.visible = false;
      if (exhibit.lift) group.add(plinth(Math.min(exhibit.lift, 0.5)));
      stage.scene.add(group);
      const pose = { x: 0, z: 0, scale: 0, yaw: exhibit.yaw };
      return [exhibit.id, { exhibit, group, from: pose, now: pose, ready: false, box: new Box3() }];
    }),
  );

  let view: View = viewFromHash(location.hash);
  let turn = 0;
  let pending = 0;
  let task: LotoTask | null = null;
  let controller: Group | null = null;
  /** When the current flight began. Null when everything stands still. */
  let began: number | null = null;
  let shot = shotFor(view);
  let shotFrom = shot;
  let shotNow = shot;

  function load(id: ExhibitId): Promise<void> {
    const actor = actors.get(id)!;
    actor.loading ??= loadModel(id)
      .catch((error: unknown) => {
        // Until every model exists, a plain block takes its place.
        if (id === 'headset' || id === 'loto') throw error;
        const mesh = new Mesh(new BoxGeometry(actor.exhibit.fit[0] * 0.6, actor.exhibit.fit[1], 1), material('steel'));
        mesh.castShadow = mesh.receiveShadow = true;
        return new Group().add(mesh);
      })
      .then((model) => {
        const { holder, place } = fitted(model, actor.exhibit);
        actor.group.add(holder);
        actor.box = place;
        if (id === 'loto') prepareTask(model);
        actor.ready = true;
      })
      .catch((error: unknown) => {
        delete actor.loading;
        throw error;
      });
    return actor.loading;
  }

  function prepareTask(model: Group) {
    task = createLotoTask({
      model,
      panel: panels.find((panel) => panel.dataset.panel === 'loto')!,
      marker: find('[data-loto-marker]'),
      stage,
      calm: () => calm.matches,
      onChange: (step) => (step && started ? fly() : changed()),
    });
    // In VR you hold a controller. Here it follows the mouse.
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      loadModel('controller')
        .then((hand) => {
          hand.scale.setScalar(0.42);
          hand.rotation.set(0.32, 0.5, 0);
          controller = new Group().add(hand);
          controller.visible = false;
          actors.get('loto')!.group.add(controller);
        })
        .catch((error: unknown) => console.info('The controller could not be loaded:', error));
    }
  }

  /** Holds the controller's tip at the mouse, a little in front of the panel. */
  function moveController(event: PointerEvent | null) {
    if (!controller) return;
    const shown = Boolean(event && event.pointerType === 'mouse' && view === 'loto' && task?.active);
    if (!shown && !controller.visible) return;
    controller.visible = shown;
    if (shown) {
      const { group, box } = actors.get('loto')!;
      const { left, top } = canvas.getBoundingClientRect();
      const front = new Plane(new Vector3(0, 0, 1), -(box.max.z + 0.12)).applyMatrix4(group.matrixWorld);
      const at = stage.rayAt(event!.clientX - left, event!.clientY - top).intersectPlane(front, new Vector3());
      if (at) controller.position.copy(group.worldToLocal(at)).add(new Vector3(0.05, -0.09, 0.14));
    }
    changed();
  }

  /** Loads what the view needs. Whatever arrives later grows into its place. */
  function loadShown() {
    for (const id of visibleExhibits(view, narrow.matches)) {
      if (actors.get(id)!.ready) continue;
      pending++;
      load(id)
        .then(() => !listeners.signal.aborted && fly())
        .catch((error: unknown) => console.info(`The 3D object "${id}" could not be loaded:`, error))
        .finally(() => {
          pending--;
          stage.invalidate();
        });
    }
  }

  function poseFor({ exhibit, ready, now }: Actor): Pose {
    const shown = ready && visibleExhibits(view, narrow.matches).includes(exhibit.id);
    if (!shown) return { ...now, scale: 0 };
    const yaw = exhibit.yaw + turn;
    if (view !== 'all' || narrow.matches) return { x: 0, z: 0, scale: 1, yaw };
    if (exhibit.id === 'headset') return { x: 0, z: 1.2, scale: 1, yaw };
    const angle = MathUtils.degToRad(exhibit.angle) + turn;
    return { x: Math.sin(angle) * RING.radius, z: RING.z + Math.cos(angle) * RING.radius, scale: 1, yaw };
  }

  /** Fits the view into the free space between the words and the buttons. */
  function shotFor(next: View): Shot {
    const box = root.getBoundingClientRect();
    const free = { left: 0, right: box.width, top: 0, bottom: actions.offsetHeight ? actions.getBoundingClientRect().top - box.top : box.height };
    if (next === 'all') free.top = hero.getBoundingClientRect().bottom - box.top;
    else {
      const panel = panels.find((each) => each.dataset.panel === next)!.getBoundingClientRect();
      if (narrow.matches) free.bottom = panel.top - box.top;
      else free.left = panel.right - box.left;
    }
    const alone = next !== 'all' || narrow.matches;
    const { exhibit, box: space } = actors.get(next === 'all' ? 'headset' : next)!;
    const { fit, lift, yaw } = exhibit;
    // The front is closer to the camera than the middle, so it looks larger and further to the side.
    const depth = alone && !space.isEmpty() ? space.max.z - space.min.z : 0;
    // Room for the object turned sideways, and a little of the plinth or floor below it.
    const [width, height, middle] = alone ? [fit[0] * 1.12, fit[1] * 1.12 + 0.35, lift + fit[1] / 2 - 0.12] : [8.8, 3.1, 1.42];
    const [w, h] = [Math.max(80, free.right - free.left), Math.max(80, free.bottom - free.top)];
    const shift: [number, number] = [0.5 - (free.left + w / 2) / box.width, 0.5 - (free.top + h / 2) / box.height];
    if (next === 'loto' && narrow.matches && task?.active) {
      // On a narrow screen the lever and the padlock would be too small to grab, so come closer.
      const { scale: s, position } = actors.get('loto')!.group.getObjectByName('holder')!;
      const { middle: at, size } = LOTO_CLOSE_UP;
      return {
        look: new Vector3(...at).multiplyScalar(s.x).add(position).applyAxisAngle(new Vector3(0, 1, 0), yaw),
        distance: box.height / (FIELD * Math.min(w / (size[0] * s.x), h / (size[1] * s.x))) + 0.3,
        shift,
        reach: Math.max(...fit) * 0.75 + 0.6,
        tilt: 0.1,
      };
    }
    const scale = Math.min(w / width, h / height);
    return {
      look: alone ? new Vector3(Math.sin(yaw) * depth * 0.16, middle, 0) : new Vector3(-0.12, middle, 0.2),
      distance: box.height / (FIELD * scale) + depth * 0.5,
      shift,
      reach: alone ? Math.max(...fit) * 0.75 + 0.6 : 5.6,
      tilt: alone ? 0.13 : 0.075,
    };
  }

  function mixShots(a: Shot, b: Shot, t: number): Shot {
    return {
      look: a.look.clone().lerp(b.look, t),
      distance: mix(a.distance, b.distance, t),
      shift: [mix(a.shift[0], b.shift[0], t), mix(a.shift[1], b.shift[1], t)],
      reach: Math.max(a.reach, b.reach),
      tilt: mix(a.tilt, b.tilt, t),
    };
  }

  function aim() {
    const { look, distance, shift, reach, tilt } = shotNow;
    stage.setView({ look, shift, reach, eye: new Vector3(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(distance).add(look) });
  }

  /** Moves everything from where it is now to where the view wants it. */
  function fly() {
    shotFrom = shotNow;
    shot = shotFor(view);
    for (const actor of actors.values()) {
      const target = poseFor(actor);
      // The shortest way round, however often the stage was turned.
      const extra = Math.round((actor.now.yaw - target.yaw) / (2 * Math.PI)) * 2 * Math.PI;
      actor.from = actor.now.scale ? { ...actor.now, yaw: actor.now.yaw - extra } : { ...target, scale: 0 };
      actor.now = actor.from;
    }
    began = performance.now();
    changed();
  }

  /** Everything at its place at once, for a new window size. */
  function settle() {
    if (!started) return;
    if (began !== null) return fly();
    shot = shotFor(view);
    shotNow = shot;
    aim();
    changed();
  }

  function changed() {
    root.dataset.moving = 'true';
    stage.invalidate();
  }

  function tick(now: number): boolean {
    if (!started) return false;
    // The meter needs something that keeps moving.
    if (meter) turn = clampTurn(view, Math.sin(now / 1500) * 0.5);
    const t = began === null || calm.matches ? 1 : MathUtils.clamp((now - began) / FLIGHT, 0, 1);
    const ease = 1 - (1 - t) ** 4;
    for (const actor of actors.values()) {
      const to = poseFor(actor);
      const { from, group } = actor;
      actor.now =
        t === 1 ? to : { x: mix(from.x, to.x, ease), z: mix(from.z, to.z, ease), scale: mix(from.scale, to.scale, ease), yaw: mix(from.yaw, to.yaw, ease) };
      group.position.set(actor.now.x, 0, actor.now.z);
      group.rotation.y = actor.now.yaw;
      group.visible = actor.now.scale > 0.001;
      group.scale.setScalar(Math.max(actor.now.scale, 0.001));
    }
    if (began !== null) {
      shotNow = t === 1 ? { ...shot } : mixShots(shotFrom, shot, ease);
      aim();
      if (t === 1) began = null;
    }
    const working = view === 'loto' && Boolean(task?.tick(now));
    const moving = began !== null || (view === 'loto' && Boolean(task?.moving));
    if (always) report();
    root.dataset.moving = String(moving || pending > 0);
    return moving || working || Boolean(meter);
  }

  /** For tests: where the objects are on the page. */
  function report() {
    const { left, top } = canvas.getBoundingClientRect();
    const targets: Record<string, number[]> = {};
    for (const { exhibit, now, group } of actors.values()) {
      if (!group.visible) continue;
      const [x, y] = stage.toScreen(new Vector3(now.x, (exhibit.lift + exhibit.fit[1] / 2) * now.scale, now.z));
      targets[exhibit.id] = [Math.round(x + left), Math.round(y + top)];
    }
    if (view === 'loto' && task) for (const [name, [x, y]] of Object.entries(task.targets())) targets[name] = [Math.round(x + left), Math.round(y + top)];
    root.dataset.targets = JSON.stringify(targets);
    root.dataset.camera = stage.camera.position.toArray().map((n) => n.toFixed(3)).join();
  }

  function showWords(next: View) {
    hero.hidden = next !== 'all';
    for (const panel of panels) panel.hidden = panel.dataset.panel !== next;
    for (const link of picks) {
      if (link.dataset.pick === next) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  function open(next: View) {
    if (next === view) return;
    const last = view;
    view = next;
    turn = 0;
    task?.leave();
    moveController(null);
    showWords(next);
    loadShown();
    fly();
    const focus = next === 'all' ? picks.find((link) => link.dataset.pick === last) : find(`[data-panel="${next}"] h2`);
    focus?.focus({ preventScroll: true });
  }

  /** The object under a point of the canvas, nearest first. */
  function objectAt(event: PointerEvent): ExhibitId | null {
    const { left, top } = canvas.getBoundingClientRect();
    const ray = stage.rayAt(event.clientX - left, event.clientY - top);
    let nearest: { id: ExhibitId; distance: number } | null = null;
    for (const { exhibit, group, box } of actors.values()) {
      if (!group.visible) continue;
      const hit = ray.clone().applyMatrix4(group.matrixWorld.clone().invert()).intersectBox(box, new Vector3());
      const distance = hit ? group.localToWorld(hit).distanceTo(ray.origin) : Infinity;
      if (distance < (nearest?.distance ?? Infinity)) nearest = { id: exhibit.id, distance };
    }
    return nearest?.id ?? null;
  }

  function listen() {
    const { signal } = listeners;
    /** The pointer that holds a part of the lockout machine. */
    let working: number | null = null;
    const place = (event: PointerEvent): [number, number] => {
      const { left, top } = canvas.getBoundingClientRect();
      return [event.clientX - left, event.clientY - top];
    };
    let drag: { id: number; x: number; turn: number; far: boolean } | null = null;
    addEventListener('hashchange', () => open(viewFromHash(location.hash)), { signal });
    narrow.addEventListener('change', () => (loadShown(), fly()), { signal });
    addEventListener(
      'keydown',
      (event) => {
        moveController(null);
        if (event.key === 'Escape' && view !== 'all') location.hash = hashFor('all');
        const inStage = root.contains(document.activeElement) && !(document.activeElement instanceof HTMLInputElement);
        const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!way || !inStage || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        turn = clampTurn(view, turn + way * 0.15);
        changed();
      },
      { signal },
    );
    canvas.addEventListener(
      'pointerdown',
      (event) => {
        if (!event.isPrimary || event.button !== 0) return;
        canvas.setPointerCapture(event.pointerId);
        if (view === 'loto' && task?.grab(...place(event))) working = event.pointerId;
        else drag = { id: event.pointerId, x: event.clientX, turn, far: false };
      },
      { signal },
    );
    canvas.addEventListener(
      'pointermove',
      (event) => {
        moveController(event);
        if (event.pointerId === working) return task!.drag(...place(event));
        if (!drag) {
          const usable = view === 'all' ? objectAt(event) : view === 'loto' && task?.over(...place(event));
          if (event.pointerType === 'mouse') canvas.style.cursor = usable ? 'pointer' : 'grab';
          return;
        }
        if (event.pointerId !== drag.id) return;
        const distance = event.clientX - drag.x;
        if (!drag.far && Math.abs(distance) < 6) return;
        drag.far = true;
        canvas.style.cursor = 'grabbing';
        turn = clampTurn(view, drag.turn + distance * DRAG);
        changed();
      },
      { signal },
    );
    canvas.addEventListener(
      'pointerup',
      (event) => {
        if (event.pointerId === working) {
          working = null;
          return task!.drop();
        }
        if (event.pointerId !== drag?.id) return;
        const id = drag.far || view !== 'all' ? null : objectAt(event);
        drag = null;
        canvas.style.cursor = 'grab';
        if (id) location.hash = hashFor(id);
      },
      { signal },
    );
    canvas.addEventListener(
      'pointercancel',
      () => {
        drag = null;
        if (working !== null) task!.cancel();
        working = null;
      },
      { signal },
    );
    canvas.addEventListener('pointerleave', () => moveController(null), { signal });
    // A finger that holds a part may not scroll the page. Everywhere else it still does.
    canvas.addEventListener('touchstart', (event) => working !== null && event.cancelable && event.preventDefault(), { signal, passive: false });
  }

  try {
    // The still picture stays until the objects in front are ready.
    const first = visibleExhibits(view, narrow.matches).filter((id) => Math.abs(actors.get(id)!.exhibit.angle) < 90 || view !== 'all');
    const [main, ...others] = first.map(load);
    await main;
    await Promise.allSettled(others);
  } catch (error) {
    stop();
    throw error;
  }
  if (listeners.signal.aborted) return;
  view = viewFromHash(location.hash);
  showWords(view);
  picks.forEach((link) => link.setAttribute('href', hashFor(link.dataset.pick as ExhibitId)));
  for (const actor of actors.values()) actor.now = poseFor(actor);
  started = true;
  settle();
  loadShown();
  listen();
  seen.observe(root);
  sized.observe(root);
  root.dataset.state = 'live';
}
