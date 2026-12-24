import { CylinderGeometry, Group, Mesh, Vector3 } from 'three';
import { material } from './materials';
import { loadModel } from './models';
import { nextLevel, tooSlow } from './quality';
import { createRenderer } from './renderer';

export interface StageOptions {
  /** `?3d=always`: start at once and keep going on slow devices. */
  always: boolean;
  /** `?fps`: show the frame time and quality level. */
  fps: boolean;
  /** `?level=`: start at this quality level. */
  level?: number | undefined;
}

export const NARROW = '(max-width: 767.98px), (orientation: portrait)';

/** Turns the still picture into live 3D. Rejects when that is not possible. */
export async function startStage(root: HTMLElement, { always, fps, level: asked }: StageOptions): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  root.querySelector('[data-picture]')!.append(canvas);
  const narrow = matchMedia(NARROW).matches;
  let level = asked ?? (narrow ? 1 : 0);
  let times: number[] = [];
  let started = false;

  const stop = () => {
    root.dataset.state = 'still';
    delete root.dataset.settled;
    seen.disconnect();
    sized.disconnect();
    stage.dispose();
    canvas.remove();
  };
  const meter = fps ? root.appendChild(Object.assign(document.createElement('output'), { className: 'meter' })) : null;

  const headset = new Group();
  const stage = createRenderer(canvas, {
    level,
    small: narrow,
    hardwareOnly: !always,
    tick(now) {
      // The meter needs something that keeps moving.
      if (meter) headset.rotation.y = 0.56 + Math.sin(now / 1500) * 0.5;
      return Boolean(meter);
    },
    onFrame(ms) {
      if (!started) return;
      times.push(ms);
      if (meter && times.length % 10 === 0) {
        const recent = times.slice(-20).sort((a, b) => a - b);
        meter.textContent = `${recent[recent.length >> 1]!.toFixed(0)} ms, level ${level}`;
      }
      if (!always && times.length === 5 && level === (asked ?? (narrow ? 1 : 0)) && tooSlow(times)) return stop();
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
  const sized = new ResizeObserver(() => stage.resize());

  try {
    const model = await loadModel('headset');
    headset.add(model);
  } catch (error) {
    stop();
    throw error;
  }
  headset.position.y = 1.36;
  headset.scale.setScalar(0.72);
  headset.rotation.y = 0.56;
  const plinth = new Mesh(new CylinderGeometry(0.92, 0.92, 0.5, 96), material('dark'));
  plinth.position.y = 0.25;
  plinth.receiveShadow = plinth.castShadow = true;
  stage.scene.add(headset, plinth);
  stage.setView({ eye: new Vector3(0, 2, 12), look: new Vector3(0, 1.2, 0), shift: [0, -0.1], reach: 5 });
  started = true;
  seen.observe(root);
  sized.observe(root);
  root.dataset.state = 'live';
}
