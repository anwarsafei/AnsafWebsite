import { CanvasTexture, Color, MathUtils, Mesh, MeshPhysicalMaterial, Object3D, Plane, PlaneGeometry, SRGBColorSpace, Vector3, type Group } from 'three';
import { LOTO_START, lotoNext, type LotoAction, type LotoState } from './loto-state';
import type { StageRenderer } from './renderer';

type Point = [number, number];

/** The part of the machine that matters most, for small screens: its middle and its size, in units of the stage. */
export const LOTO_CLOSE_UP = { middle: [1.32, 0.79, 0.26], size: [1.455, 1.27] } as const;

/** The size at which our own machine stands on the stage. The points on its parts below are measured in its units. */
const OWN_SCALE = 0.529;

/** How far the lever turns towards the visitor and down, in radians. */
const DOWN = 2.6;
/** Full speed of the fan, in radians per second. */
const SPEED = 11;
const STOPPING = 1200;
/** Pixels around a part that count as touching it. */
const REACH = 30;
const SNAP = 60;
/** From this share of the way, the lever falls into place by itself. */
const ENOUGH = 0.6;

export interface LotoTask {
  /** Whether the task has begun. */
  readonly active: boolean;
  /** Something is on its way to its place. The turning fan does not count. */
  readonly moving: boolean;
  leave(): void;
  /** Moves the parts. Returns whether another picture is needed. */
  tick(now: number): boolean;
  /** Tries to take hold of a part at this point of the canvas. */
  grab(x: number, y: number): boolean;
  drag(x: number, y: number): void;
  drop(): void;
  cancel(): void;
  over(x: number, y: number): boolean;
  /** Where the parts are on the canvas. */
  targets(): Record<string, Point>;
}

interface Options {
  /** Already scaled to its place, but not on the stage yet. */
  model: Group;
  panel: HTMLElement;
  marker: HTMLElement;
  stage: StageRenderer;
  calm: () => boolean;
  /** Something moved. With `step`, the task moved on and its words changed. */
  onChange(step: boolean): void;
}

/** The warning on the tag, in the language of the page. */
function tagPicture(text: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 250;
  canvas.height = 360;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#f4f4f0';
  context.fillRect(0, 0, 250, 360);
  context.fillStyle = '#b8261d';
  context.fillRect(0, 62, 250, 168);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#ffffff';
  const words = text.toUpperCase().split(' ');
  const lines = words.length > 2 ? [words.slice(0, -1).join(' '), words.at(-1)!] : words;
  let size = 60;
  const font = () => (context.font = `700 ${size}px "Sora Variable", Sora, sans-serif`);
  for (font(); lines.some((line) => context.measureText(line).width > 226); font()) size--;
  lines.forEach((line, i) => context.fillText(line, 125, 146 + (i - (lines.length - 1) / 2) * 54));
  context.fillStyle = '#8b9094';
  for (const y of [268, 300, 332]) context.fillRect(28, y, 194, 3);
  context.beginPath();
  context.arc(125, 30, 13, 0, Math.PI * 2);
  context.fill();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createLotoTask({ model, panel, marker, stage, calm, onChange }: Options): LotoTask {
  const node = (name: string) => {
    const found = model.getObjectByName(name);
    if (!found) throw new Error(`The lockout model has no part called "${name}"`);
    return found;
  };
  const fan = node('fan');
  const lever = node('lever');
  const padlock = node('padlock');
  const start = node('start');
  /** One unit of our own machine, in the units of a part of this one. */
  const unit = (part: Object3D) => OWN_SCALE / part.getWorldScale(new Vector3()).x;
  const root = panel.querySelector<HTMLElement>('[data-loto]')!;
  const texts = JSON.parse(root.dataset.texts!) as Record<string, string>;
  const status = root.querySelector<HTMLElement>('[data-loto-text]')!;
  const controls = [...root.querySelectorAll<HTMLElement>('[data-steps]')];

  // The lamp shows whether there is power. The text beside it always says the same.
  const light = new MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6 });
  node('lamp').traverse((object) => object instanceof Mesh && (object.material = light));
  const paint = new MeshPhysicalMaterial({ map: tagPicture(root.dataset.tag!), roughness: 0.6 });
  const label = new Mesh(new PlaneGeometry(0.25, 0.36), paint);
  const tag = node('tag');
  label.position.set(0.07, -0.32, 0.088).multiplyScalar(unit(tag));
  label.scale.setScalar(unit(tag));
  tag.add(label);

  /** Points on the parts, measured from their hinges. */
  const handle = new Vector3(0, 0.42, 0.08).multiplyScalar(unit(lever));
  const eye = new Vector3(0, 0.62, 0.05).multiplyScalar(unit(lever));
  const lockBody = new Vector3(0, -0.4, 0.07).multiplyScalar(unit(padlock));
  const button = new Vector3(0, 0, 0.05).multiplyScalar(unit(start));
  const press = 0.04 * unit(start);
  const hook = padlock.position.clone();
  const hasp = eye.clone().applyAxisAngle(new Vector3(1, 0, 0), DOWN).add(lever.position);
  const startRest = start.position.z;

  let active = false;
  let state: LotoState = LOTO_START;
  let speed = 0;
  let angle = 0;
  let pressed = 0;
  let last = 0;
  let moving = false;
  let held: { part: 'lever'; y: number; way: number; angle: number } | { part: 'lock'; plane: Plane; offset: Vector3; near: boolean } | null = null;

  const world = (object: Object3D, point: Vector3) => object.localToWorld(point.clone());
  const onScreen = (object: Object3D, point: Vector3): Point => stage.toScreen(world(object, point));
  const away = (a: Point, x: number, y: number) => Math.hypot(a[0] - x, a[1] - y);
  /** The lever's handle on screen when it is turned to an angle. */
  const handleAt = (turned: number) => onScreen(lever.parent!, handle.clone().applyAxisAngle(new Vector3(1, 0, 0), turned).add(lever.position));

  function show() {
    const step = active ? state.step : 'intro';
    if (active) panel.dataset.lotoStep = step;
    else delete panel.dataset.lotoStep;
    status.textContent = texts[step] ?? '';
    const hadFocus = root.contains(document.activeElement) && document.activeElement;
    for (const control of controls) control.hidden = !control.dataset.steps!.split(' ').includes(step);
    // A button that disappears hands the focus to the next one.
    if (hadFocus && (hadFocus as HTMLElement).hidden) controls.find((each) => !each.hidden && each.matches('a, button'))?.focus({ preventScroll: true });
    light.color.set(!active ? 0xe9ebea : state.powered ? 0x2fbf68 : 0xd83a2c);
    light.emissive = new Color(!active ? 0 : state.powered ? 0x1d9c4e : 0xb3241a);
  }

  function act(action: LotoAction) {
    const before = state;
    active = true;
    state = lotoNext(state, action);
    if (action === 'press-start') pressed = 1;
    const next = state !== before || action === 'restart';
    if (next) show();
    onChange(next);
  }

  root.addEventListener('click', (event) => {
    const action = (event.target as HTMLElement).closest<HTMLElement>('[data-loto-do]')?.dataset.lotoDo;
    if (action) act(action as LotoAction);
  });

  /** What can be used right now at this point, nearest first. */
  function partAt(x: number, y: number): 'lever' | 'lock' | 'start' | null {
    const near: ['lever' | 'lock' | 'start', number][] = [];
    if (!active || state.powered) near.push(['lever', away(handleAt(angle), x, y)]);
    if (active && state.step === 'lock') near.push(['lock', away(onScreen(padlock, lockBody), x, y)]);
    if (active && (state.step === 'lock' || state.step === 'test')) near.push(['start', away(onScreen(start, button), x, y)]);
    const [best] = near.filter(([, distance]) => distance <= REACH).sort((a, b) => a[1] - b[1]);
    return best?.[0] ?? null;
  }

  show();
  return {
    get active() {
      return active;
    },
    get moving() {
      return moving;
    },
    leave() {
      active = false;
      held = null;
      state = LOTO_START;
      speed = angle = pressed = 0;
      padlock.position.copy(hook);
      marker.hidden = true;
      show();
    },
    tick(now) {
      const dt = Math.min(now - last, 50);
      last = now;
      const still = calm();
      /** Closes in on a target, quickly at first. */
      const follow = (from: number, to: number, pace: number) => (still || Math.abs(to - from) < 0.002 ? to : to + (from - to) * Math.exp(-dt / pace));

      const goal = active && state.powered && !still ? SPEED : 0;
      speed = still ? 0 : goal > speed ? Math.min(goal, speed + (dt / 500) * SPEED) : Math.max(goal, speed - (dt / STOPPING) * SPEED);
      fan.rotation.x += (speed * dt) / 1000;

      const leverGoal = active && !state.powered ? DOWN : 0;
      if (held?.part !== 'lever') angle = follow(angle, leverGoal, 80);
      lever.rotation.x = angle;

      const place = state.locked || (held?.part === 'lock' && held.near) ? hasp : hook;
      if (held?.part !== 'lock' || held.near) {
        for (const axis of ['x', 'y', 'z'] as const) padlock.position[axis] = follow(padlock.position[axis], place[axis], 70);
      }
      pressed = follow(pressed, 0, 90);
      start.position.z = startRest - pressed * press;
      moving = Boolean(held) || angle !== leverGoal || pressed > 0 || !padlock.position.equals(place);

      // A quiet ring shows where to begin.
      const { step } = state;
      const point = !active || step === 'done' || held?.part === 'lever' ? null
        : state.powered ? handleAt(angle)
        : step === 'test' ? onScreen(start, button)
        : held ? onScreen(padlock.parent!, hasp)
        : onScreen(padlock, lockBody);
      marker.hidden = !point;
      if (point) marker.style.translate = `${point[0]}px ${point[1]}px`;
      return moving || speed > 0;
    },
    grab(x, y) {
      const part = partAt(x, y);
      if (!part) return false;
      if (part === 'start') act('press-start');
      else if (part === 'lever') {
        if (!active) act('restart');
        const way = handleAt(DOWN)[1] - handleAt(0)[1];
        held = { part, y, way, angle };
      } else {
        const at = padlock.getWorldPosition(new Vector3());
        const plane = new Plane().setFromNormalAndCoplanarPoint(stage.camera.getWorldDirection(new Vector3()).negate(), at);
        const hit = stage.rayAt(x, y).intersectPlane(plane, new Vector3()) ?? at;
        held = { part, plane, offset: at.clone().sub(hit), near: false };
      }
      onChange(false);
      return true;
    },
    drag(x, y) {
      if (held?.part === 'lever') {
        angle = MathUtils.clamp(held.angle + ((y - held.y) / held.way) * DOWN, 0, DOWN);
        if (angle >= DOWN * ENOUGH) {
          held = null;
          act('pull-lever');
        }
      } else if (held?.part === 'lock') {
        const hit = stage.rayAt(x, y).intersectPlane(held.plane, new Vector3());
        if (hit) {
          const to = padlock.parent!.worldToLocal(hit.add(held.offset));
          held.near = away(onScreen(padlock.parent!, to.clone().add(lockBody)), ...onScreen(padlock.parent!, hasp.clone().add(lockBody))) < SNAP
            || away(onScreen(padlock.parent!, hasp), x, y) < SNAP;
          if (!held.near) padlock.position.copy(to);
        }
      }
      onChange(false);
    },
    drop() {
      const fits = held?.part === 'lock' && held.near;
      held = null;
      if (fits) act('place-lock');
      onChange(false);
    },
    cancel() {
      held = null;
      onChange(false);
    },
    over: (x, y) => partAt(x, y) !== null,
    targets: () => ({
      lever: handleAt(angle),
      leverEnd: handleAt(DOWN),
      padlock: onScreen(padlock, lockBody),
      hook: onScreen(padlock.parent!, hook),
      hasp: onScreen(padlock.parent!, hasp),
      start: onScreen(start, button),
    }),
  };
}
