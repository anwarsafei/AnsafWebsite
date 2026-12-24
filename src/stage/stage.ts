import { Box3, CylinderGeometry, Group, MathUtils, Matrix3, Mesh, Plane, Vector3, type Object3D } from 'three';
import { EXHIBITS, type Exhibit, type ExhibitId } from './exhibits';
import { createLotoTask, LOTO_CLOSE_UP, type LotoTask } from './loto';
import { placeLabels } from './labels';
import { material } from './materials';
import { loadModel } from './models';
import { nextLevel, tooSlow } from './quality';
import { createRenderer } from './renderer';
import { clampTurn, hashFor, isForStage, viewFromHash, visibleExhibits, type View } from './stage-state';

export interface StageOptions {
  /** `?3d=always`: start at once and keep going on slow devices. */
  always: boolean;
  /** `?fps`: show the frame time and quality level. */
  fps: boolean;
  /** `?level=`: start at this quality level. */
  level?: number | undefined;
}

/** The words stand above and below the object instead of beside it. */
const NARROW = '(max-width: 767.98px), (orientation: portrait)';
/** One object at a time, drawn a little lighter: also for a phone on its side. */
const SMALL = `${NARROW}, (max-height: 500px) and (pointer: coarse)`;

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
  /** The same with all its parts apart, or its arm stretched out. */
  openBox: Box3;
  /** From 0, closed, to 1. */
  open: number;
  /** Moves the parts to where the slider wants them. */
  apply?: (open: number) => void;
  /** The middle of each labelled part. */
  points: Map<string, { node: Object3D; at: Vector3 }>;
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

/** The point of a part's surface that faces the visitor, near its middle. A label points at it. */
function frontOf(part: Object3D, { yaw, openYaw = 0 }: Exhibit) {
  const middle = new Box3().setFromObject(part, true).getCenter(new Vector3());
  const visitor = new Vector3(0, 0.13, 1).normalize().applyAxisAngle(new Vector3(0, 1, 0), -yaw - openYaw);
  const best = { point: middle, score: Infinity };
  const from = new Vector3();
  part.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const { position } = object.geometry.attributes;
    for (let i = 0; i < position!.count; i += 3) {
      const point = new Vector3().fromBufferAttribute(position!, i).applyMatrix4(object.matrixWorld);
      from.copy(point).sub(middle);
      const score = from.length() - 1.25 * from.dot(visitor);
      if (score < best.score) Object.assign(best, { point, score });
    }
  });
  return best.point;
}

/** Prepares the parts that the slider moves. The model is scaled to its place, but not on the stage yet. */
function openable(model: Group, { id, parts, links = [] }: Exhibit) {
  const node = (name: string) => {
    const found = model.getObjectByName(name);
    if (!found) throw new Error(`The model "${id}" has no part called "${name}"`);
    return found;
  };
  const moving = parts.map(({ node: name, move = [0, 0, 0], bend = 0 }) => {
    const object = node(name);
    // From the units of the stage to those of the model, whatever they are.
    const inside = new Matrix3().setFromMatrix4(object.parent!.matrixWorld).invert();
    return { object, rest: object.position.clone(), turned: object.rotation.z, move: new Vector3(...move).applyMatrix3(inside), bend };
  });
  const pairs = links.map(([a, b]) => [node(a), node(b)] as const);
  return (open: number) => {
    for (const { object, rest, turned, move, bend } of moving) {
      object.position.copy(rest).addScaledVector(move, open);
      object.rotation.z = turned + bend * open;
    }
    model.updateWorldMatrix(true, true);
    for (const [a, b] of pairs) {
      a.lookAt(b.getWorldPosition(new Vector3()));
      b.lookAt(a.getWorldPosition(new Vector3()));
    }
  };
}

/** Turns the still picture into live 3D. Rejects when that is not possible. */
export async function startStage(root: HTMLElement, { always, fps, level: asked }: StageOptions): Promise<void> {
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const hero = find('[data-hero]');
  const actions = find('[data-actions]');
  const picks = [...root.querySelectorAll<HTMLAnchorElement>('[data-pick]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const labels = [...root.querySelectorAll<HTMLElement>('[data-label]')];
  const lines = root.querySelector<SVGElement>('[data-lines]')!;
  const sliders = [...root.querySelectorAll<HTMLInputElement>('[data-open]')];
  const projectLinks = picks.map((link) => link.getAttribute('href')!);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia(NARROW);
  const small = matchMedia(SMALL);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  find('[data-picture]').append(canvas);
  const firstLevel = asked ?? (small.matches ? 1 : 0);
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
    for (const label of labels) label.hidden = true;
    lines.replaceChildren();
    picks.forEach((link, i) => link.setAttribute('href', projectLinks[i]!));
    task?.leave();
  };
  const meter = fps ? root.appendChild(Object.assign(document.createElement('output'), { className: 'meter' })) : null;

  const stage = createRenderer(canvas, {
    level,
    small: small.matches,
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
      if (asked !== undefined) return;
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
      return [exhibit.id, { exhibit, group, from: pose, now: pose, ready: false, box: new Box3(), openBox: new Box3(), open: 0, points: new Map() }];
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

  /** Nothing in a panel can be used before its object is there. */
  function showProgress(id: ExhibitId, state: 'loading' | 'failed' | 'ready') {
    const panel = panels.find((each) => each.dataset.panel === id)!;
    const text = panel.querySelector<HTMLElement>('[data-progress]')!;
    text.textContent = state === 'ready' ? '' : text.dataset[state]!;
    for (const control of panel.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button')) control.disabled = state !== 'ready';
  }

  function load(id: ExhibitId): Promise<void> {
    const actor = actors.get(id)!;
    if (!actor.loading) showProgress(id, 'loading');
    actor.loading ??= loadModel(id)
      .then((model) => {
        const { holder, place } = fitted(model, actor.exhibit);
        holder.updateWorldMatrix(true, true);
        const apply = openable(model, actor.exhibit);
        for (const { node, label } of actor.exhibit.parts) {
          const object = model.getObjectByName(node)!;
          if (label) actor.points.set(node, { node: object, at: object.worldToLocal(frontOf(object, actor.exhibit)) });
          else if (actor.exhibit.links) actor.points.set(node, { node: object, at: new Vector3() });
        }
        apply(1);
        actor.openBox = new Box3().setFromObject(holder, true);
        apply(0);
        if (id === 'loto') prepareTask(model);
        actor.group.add(holder);
        actor.box = place;
        actor.apply = apply;
        actor.ready = true;
        showProgress(id, 'ready');
      })
      .catch((error: unknown) => {
        delete actor.loading;
        showProgress(id, 'failed');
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
    for (const id of visibleExhibits(view, small.matches)) {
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

  function poseFor({ exhibit, ready, now, open }: Actor): Pose {
    const shown = ready && visibleExhibits(view, small.matches).includes(exhibit.id);
    if (!shown) return { ...now, scale: 0 };
    const yaw = exhibit.yaw + turn + (view === exhibit.id ? open * (exhibit.openYaw ?? 0) : 0);
    if (view !== 'all' || small.matches) return { x: 0, z: 0, scale: 1, yaw };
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
    const alone = next !== 'all' || small.matches;
    const { exhibit, box: space, openBox, open } = actors.get(next === 'all' ? 'headset' : next)!;
    const { fit, lift, yaw } = exhibit;
    // The front is closer to the camera than the middle, so it looks larger and further to the side.
    const depth = alone && !space.isEmpty() ? space.max.z - space.min.z : 0;
    // Room for the object turned sideways, and a little of the plinth or floor below it.
    let [width, height, middle] = alone ? [fit[0] * 1.12, fit[1] * 1.12 + 0.35, lift + fit[1] / 2 - 0.12] : [8.8, 3.1, 1.42];
    const centre = new Vector3();
    if (next !== 'all' && open && !space.isEmpty()) {
      // Step back while the object grows, and leave room for the labels around it.
      const facing = yaw + open * (exhibit.openYaw ?? 0);
      const [closed, wide] = [space, openBox].map((each) => each.getSize(new Vector3()));
      const across = (size: Vector3, angle: number) => Math.abs(Math.cos(angle)) * size.x + Math.abs(Math.sin(angle)) * size.z;
      const room = exhibit.parts.some(({ label }) => label) ? 1.12 : 1.02;
      width *= mix(1, Math.max(1, across(wide!, facing) / across(closed!, yaw)) * room, open);
      height *= mix(1, Math.max(1, wide!.y / closed!.y) * room, open);
      centre.copy(openBox.getCenter(new Vector3())).sub(space.getCenter(new Vector3())).multiplyScalar(open).applyAxisAngle(new Vector3(0, 1, 0), facing);
      middle += centre.y;
    }
    const [w, h] = [Math.max(80, free.right - free.left), Math.max(80, free.bottom - free.top)];
    const shift: [number, number] = [0.5 - (free.left + w / 2) / box.width, 0.5 - (free.top + h / 2) / box.height];
    if (next === 'loto' && small.matches && task?.active) {
      // On a small screen the lever and the padlock would be too small to grab, so come closer.
      const { position } = actors.get('loto')!.group.getObjectByName('holder')!;
      const { middle: at, size } = LOTO_CLOSE_UP;
      return {
        look: new Vector3(...at).add(position).applyAxisAngle(new Vector3(0, 1, 0), yaw),
        distance: box.height / (FIELD * Math.min(w / size[0], h / size[1])) + 0.3,
        shift,
        reach: Math.max(...fit) * 0.75 + 0.6,
        tilt: 0.1,
      };
    }
    const scale = Math.min(w / width, h / height);
    return {
      look: alone ? new Vector3(Math.sin(yaw) * depth * 0.16 + centre.x, middle, centre.z) : new Vector3(-0.12, middle, 0.2),
      distance: box.height / (FIELD * scale) + depth * 0.5,
      shift,
      reach: alone ? Math.max(...fit, open * Math.max(...openBox.getSize(new Vector3()).toArray())) * 0.75 + 0.6 : 5.6,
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
    drawLabels();
    if (always) report();
    root.dataset.moving = String(moving || pending > 0);
    return moving || working || Boolean(meter);
  }

  /** Shows the names of the parts once an object is more than half open. */
  function drawLabels() {
    const actor = view === 'all' ? null : actors.get(view)!;
    const shown = actor && actor.open > 0.6 && began === null ? actor : null;
    const mine = labels.filter((label) => {
      const [id, node] = label.dataset.label!.split(' ') as [ExhibitId, string];
      label.hidden = shown?.exhibit.id !== id || !shown.points.has(node);
      return !label.hidden;
    });
    if (!mine.length) return lines.replaceChildren();
    const { width, height } = canvas.getBoundingClientRect();
    const placed = mine.map((label) => ({ at: pointOf(shown!, label.dataset.label!.split(' ')[1]!), width: label.offsetWidth, height: label.offsetHeight }));
    const stageTop = root.getBoundingClientRect().top;
    const panel = panels.find((each) => each.dataset.panel === view)!.getBoundingClientRect();
    const area = narrow.matches
      ? { left: 8, top: 8, right: width - 8, bottom: panel.top - stageTop - 4 }
      : { left: panel.right - root.getBoundingClientRect().left + 8, top: 8, right: width - 8, bottom: height - 8 };
    const places = placeLabels(placed, area);
    lines.replaceChildren(
      ...mine.flatMap((label, i) => {
        const [x, y] = places[i]!;
        const { at, width: w, height: h } = placed[i]!;
        label.style.translate = `${x}px ${y}px`;
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        const ends = { x1: at[0], y1: at[1], x2: MathUtils.clamp(at[0], x, x + w), y2: MathUtils.clamp(at[1], y, y + h) };
        for (const [name, value] of Object.entries(ends)) line.setAttribute(name, value.toFixed(1));
        for (const [name, value] of Object.entries({ cx: at[0], cy: at[1], r: 2.5 })) dot.setAttribute(name, String(value));
        return [line, dot];
      }),
    );
  }

  function pointOf({ points }: Actor, name: string): [number, number] {
    const { node, at } = points.get(name)!;
    node.updateWorldMatrix(true, false);
    return stage.toScreen(node.localToWorld(at.clone()));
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
    if (view !== 'all') {
      const actor = actors.get(view)!;
      for (const name of actor.points.keys()) {
        const [x, y] = pointOf(actor, name);
        targets[`part ${name}`] = [Math.round(x + left), Math.round(y + top)];
      }
    }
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
    closeAll();
    task?.leave();
    moveController(null);
    showWords(next);
    loadShown();
    fly();
    const focus = next === 'all' ? picks.find((link) => link.dataset.pick === last) : find(`[data-panel="${next}"] h2`);
    focus?.focus({ preventScroll: true });
  }

  function closeAll() {
    for (const slider of sliders) {
      slider.value = '0';
      slider.closest('[data-panel]')!.removeAttribute('data-opened');
    }
    for (const actor of actors.values()) {
      if (actor.open) actor.apply?.(0);
      actor.open = 0;
    }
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
    for (const slider of sliders) {
      const actor = actors.get(slider.closest<HTMLElement>('[data-panel]')!.dataset.panel as ExhibitId)!;
      const move = () => {
        actor.open = Number(slider.value) / 100;
        actor.apply?.(actor.open);
        slider.closest<HTMLElement>('[data-panel]')!.toggleAttribute('data-opened', actor.open > 0);
        settle();
      };
      slider.addEventListener('input', move, { signal });
    }
    addEventListener('hashchange', () => isForStage(location.hash) && open(viewFromHash(location.hash)), { signal });
    small.addEventListener('change', () => (loadShown(), fly()), { signal });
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
    const first = visibleExhibits(view, small.matches).filter((id) => Math.abs(actors.get(id)!.exhibit.angle) < 90 || view !== 'all');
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
