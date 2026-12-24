// An industrial pump with a separate electrical panel, for the lockout task. Units are roughly 40 cm.
import * as THREE from 'three';
import { attach, box, cylinder, cylinderX, cylinderZ, group, mesh, part, pipe } from './kit.mjs';

const AXIS = 1.02;
/** Centre of the panel's front, and how far it stands in front of the pump. */
const PANEL = { x: 2.85, y: 1.85, z: 0.72 };

function flange(r, bolts, t = 0.1) {
  const g = group(cylinder(r, r, t, 'steel', 0, 0, 0), cylinder(r, r, t, 'steel', 0, t + 0.012, 0));
  for (let i = 0; i < bolts; i++) {
    const a = (i / bolts) * Math.PI * 2;
    const x = Math.cos(a) * r * 0.8;
    const z = Math.sin(a) * r * 0.8;
    g.add(cylinder(0.045, 0.045, 0.07, 'dark', x, t * 1.5 + 0.04, z, 6), cylinder(0.045, 0.045, 0.07, 'dark', x, -t * 0.5 - 0.035, z, 6));
  }
  return g;
}

/** Bolt heads in a circle around the shaft. */
const boltsX = (count, x, r, size, length) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return cylinderX(size, length, 'steel', x, AXIS + Math.sin(a) * r, Math.cos(a) * r, 6);
  });

function pump() {
  const y = AXIS;
  const g = [cylinderX(0.58, 1.5, 'grey', -1.1, y, 0)];
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    if (Math.abs(Math.sin(a) - 1) < 0.06) continue;
    const fin = box(1.42, 0.1, 0.018, 'grey', -1.1, y + Math.sin(a) * 0.61, Math.cos(a) * 0.61, 0.004);
    fin.rotation.x = Math.PI / 2 - a;
    g.push(fin);
  }
  // The fan cover is a ring with a grille, so that the turning fan shows behind it.
  const cover = mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.4, 64, 1, true), 'dark', -2.02, y, 0);
  cover.rotation.z = Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(0.635, 0.04, 12, 64), 'dark', -2.22, y, 0);
  rim.rotation.y = Math.PI / 2;
  g.push(cylinderX(0.68, 0.1, 'grey', -0.32, y, 0), cover, rim, cylinderX(0.13, 0.03, 'dark', -2.24, y, 0));
  for (let r = 0.19; r < 0.6; r += 0.075) {
    const wire = mesh(new THREE.TorusGeometry(r, 0.011, 6, 48), 'steel', -2.24, y, 0);
    wire.rotation.y = Math.PI / 2;
    g.push(wire);
  }
  for (let i = 0; i < 6; i++) {
    const spoke = box(0.016, 1.24, 0.016, 'steel', -2.235, y, 0, 0.004);
    spoke.rotation.x = (i / 6) * Math.PI;
    g.push(spoke);
  }
  g.push(...boltsX(8, -0.25, 0.6, 0.036, 0.08));
  g.push(box(0.52, 0.3, 0.42, 'grey', -1.05, y + 0.76, 0, 0.03), box(0.55, 0.04, 0.45, 'dark', -1.05, y + 0.93, 0), cylinderX(0.05, 0.16, 'steel', -0.74, y + 0.74, 0.08));
  g.push(cylinderX(0.34, 0.3, 'blue', 0.42, y, 0), cylinderX(0.8, 0.34, 'blue', 0.82, y, 0), cylinderX(0.72, 0.06, 'blue', 1.03, y, 0));
  const volute = [];
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 1.86 + Math.PI * 0.52;
    volute.push([0.82, y + Math.sin(a) * 0.7, Math.cos(a) * 0.7]);
  }
  g.push(pipe(volute, 0.235, 'blue', 140, 28), ...boltsX(12, 1.09, 0.61, 0.036, 0.07));
  const inlet = flange(0.5, 8);
  inlet.rotation.z = -Math.PI / 2;
  inlet.position.set(1.46, y, 0);
  g.push(cylinderX(0.31, 0.42, 'blue', 1.24, y, 0), inlet, cylinderX(0.3, 0.3, 'steel', 1.72, y, 0));
  const outlet = flange(0.42, 8);
  outlet.position.set(0.82, y + 1.5, 0.44);
  g.push(cylinder(0.225, 0.25, 0.95, 'blue', 0.82, y + 1, 0.44), outlet, cylinder(0.225, 0.225, 0.5, 'steel', 0.82, y + 1.95, 0.44));
  const needle = box(0.014, 0.13, 0.01, 'red', 0.85, y + 1.2, 0.918);
  needle.rotation.z = -0.7;
  g.push(cylinderZ(0.19, 0.09, 'steel', 0.82, y + 1.18, 0.86), cylinderZ(0.165, 0.095, 'cream', 0.82, y + 1.18, 0.865), needle, cylinderZ(0.03, 0.24, 'steel', 0.82, y + 1.18, 0.7));
  for (const x of [-1.6, -0.6]) {
    for (const z of [-0.42, 0.42]) g.push(box(0.3, 0.36, 0.12, 'grey', x, 0.36, z, 0.02), box(0.34, 0.05, 0.28, 'grey', x, 0.24, z + Math.sign(z) * 0.06));
  }
  g.push(box(0.5, 0.32, 0.16, 'blue', 0.8, 0.32, 0.2), box(0.5, 0.32, 0.16, 'blue', 0.8, 0.32, -0.2));
  g.push(box(3.7, 0.05, 1.5, 'dark', -0.35, 0.2, 0), box(3.7, 0.17, 0.1, 'dark', -0.35, 0.1, 0.7), box(3.7, 0.17, 0.1, 'dark', -0.35, 0.1, -0.7));
  for (const x of [-2, -0.4, 1.3]) g.push(cylinder(0.045, 0.045, 0.06, 'steel', x, 0.25, 0.64, 6));
  // Cable from the panel to the motor.
  g.push(pipe([[-0.7, y + 0.74, 0.08], [-0.45, y + 0.78, 0.3], [-0.3, y + 0.2, 0.86], [0.2, 0.32, 1], [1.4, 0.06, 1], [2.3, 0.06, 0.8], [2.72, 0.3, 0.55], [2.75, 1.1, 0.5]], 0.045, 'rubber', 120, 10));
  return g;
}

/** Everything that turns while the power is on: the cooling fan, the shaft and the yellow coupling. */
function fan() {
  const y = AXIS;
  const g = [cylinderX(0.12, 0.2, 'grey', -2.05, y, 0), cylinderX(0.07, 0.7, 'steel', 0.02, y, 0), cylinderX(0.27, 0.42, 'yellow', 0, y, 0), cylinderX(0.3, 0.05, 'yellow', -0.2, y, 0), cylinderX(0.3, 0.05, 'yellow', 0.2, y, 0)];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const blade = box(0.14, 0.46, 0.02, 'cream', 0, 0.33, 0, 0.006);
    blade.rotation.y = 0.5;
    const arm = group(blade);
    arm.position.set(-2.05, y, 0);
    arm.rotation.x = a;
    g.push(arm);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.push(cylinderX(0.034, 0.5, 'dark', 0, y + Math.sin(a) * 0.262, Math.cos(a) * 0.262, 8));
  }
  return g;
}

function panel() {
  const { x, y, z } = PANEL;
  return [
    box(1.5, 1.9, 0.44, 'grey', x, y, z - 0.22, 0.04), box(1.38, 1.78, 0.04, 'cream', x, y, z, 0.02),
    box(0.16, 0.95, 0.16, 'dark', x, 0.45, z - 0.24), box(0.9, 0.06, 0.7, 'dark', x, 0.03, z - 0.2),
    box(0.07, 0.24, 0.05, 'steel', x - 0.72, y + 0.55, z + 0.01), box(0.07, 0.24, 0.05, 'steel', x - 0.72, y - 0.55, z + 0.01),
    // Lever plate with its slot, and the ring the padlock goes through.
    box(0.56, 1.5, 0.05, 'dark', x + 0.33, y, z + 0.03, 0.03), box(0.12, 1.1, 0.02, 'rubber', x + 0.33, y + 0.02, z + 0.06),
    cylinderX(0.1, 0.3, 'steel', x + 0.33, y + 0.05, z + 0.08, 32),
    // Hook where the padlock waits.
    cylinderZ(0.028, 0.2, 'steel', x - 0.34, y - 0.22, z + 0.1, 16), cylinderZ(0.055, 0.025, 'steel', x - 0.34, y - 0.22, z + 0.2, 20),
    cylinderZ(0.16, 0.04, 'steel', x - 0.34, y + 0.22, z + 0.035, 40), cylinderZ(0.12, 0.04, 'steel', x - 0.34, y + 0.64, z + 0.035, 40),
  ];
}

/** The lever stands up when the power is on and turns towards the viewer and down when it is off. */
function lever() {
  const x = PANEL.x + 0.33;
  const y = PANEL.y + 0.05;
  const z = PANEL.z + 0.08;
  const eye = mesh(new THREE.TorusGeometry(0.055, 0.02, 10, 28), 'steel', x, y + 0.62, z + 0.05);
  return [box(0.09, 0.42, 0.07, 'steel', x, y + 0.2, z + 0.05, 0.02), box(0.2, 0.3, 0.14, 'red', x, y + 0.42, z + 0.06, 0.05), eye, cylinderX(0.075, 0.2, 'red', x, y, z + 0.02, 32)];
}

/** The top of the shackle is the turning point, where it hangs on the hook or on the lever. */
function padlock() {
  const x = PANEL.x - 0.34;
  const y = PANEL.y - 0.22;
  const z = PANEL.z + 0.12;
  const shackle = pipe([[-0.11, -0.3, 0], [-0.11, -0.12, 0], [-0.095, -0.045, 0], [-0.05, -0.005, 0], [0, 0.008, 0], [0.05, -0.005, 0], [0.095, -0.045, 0], [0.11, -0.12, 0], [0.11, -0.3, 0]].map(([a, b, c]) => [x + a, y + b, z + c]), 0.026, 'steel', 48, 12);
  return [shackle, box(0.36, 0.3, 0.14, 'red', x, y - 0.4, z, 0.04), cylinderZ(0.035, 0.02, 'steel', x, y - 0.4, z + 0.07, 24), box(0.012, 0.04, 0.012, 'dark', x, y - 0.41, z + 0.078, 0.002)];
}

export default function build() {
  const { x, y, z } = PANEL;
  const lock = part('padlock', [x - 0.34, y - 0.22, z + 0.12], ...padlock());
  attach(lock, part('tag', [x - 0.24, y - 0.3, z + 0.13],
    pipe([[x - 0.24, y - 0.24, z + 0.13], [x - 0.2, y - 0.3, z + 0.19], [x - 0.2, y - 0.42, z + 0.215]], 0.008, 'steel', 16, 6),
    box(0.25, 0.36, 0.012, 'screen', x - 0.17, y - 0.62, z + 0.21, 0.01)));
  return group(
    part('machine', [0, 0, 0], ...pump()),
    part('fan', [-1, AXIS, 0], ...fan()),
    part('panel', [x, y, z], ...panel()),
    part('lever', [x + 0.33, y + 0.05, z + 0.08], ...lever()),
    lock,
    part('start', [x - 0.34, y + 0.22, z + 0.07], cylinderZ(0.115, 0.09, 'green', x - 0.34, y + 0.22, z + 0.07, 40)),
    part('lamp', [x - 0.34, y + 0.64, z + 0.05], mesh(new THREE.SphereGeometry(0.095, 32, 20), 'screen', x - 0.34, y + 0.64, z + 0.05)),
  );
}
