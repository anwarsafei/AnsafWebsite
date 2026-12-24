// Diving gear: a tank with its regulator and a mask, arranged as in a showroom.
import * as THREE from 'three';
import { box, cylinder, cylinderX, cylinderZ, group, lathe, mesh, part, pipe } from './kit.mjs';

const TANK = [-0.28, 0, -0.16];
const TOP = 2.02;

function tank() {
  const [x, , z] = TANK;
  const shell = lathe([[0.001, 0.02], [0.3, 0.02], [0.335, 0.06], [0.34, 0.12], [0.34, 1.52], [0.334, 1.6], [0.31, 1.69], [0.255, 1.78], [0.17, 1.845], [0.1, 1.875], [0.085, 1.9], [0.085, 1.95], [0.001, 1.95]], 'steel', x, 0, z, 72);
  const boot = lathe([[0.001, 0], [0.34, 0], [0.365, 0.02], [0.368, 0.24], [0.36, 0.26], [0.343, 0.262]], 'rubber', x, 0, z, 72);
  const ribs = Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    return cylinder(0.014, 0.014, 0.2, 'rubber', x + Math.cos(a) * 0.368, 0.13, z + Math.sin(a) * 0.368, 8);
  });
  // The strap that holds the tank to the jacket, with its buckle.
  const strap = lathe([[0.343, 1.1], [0.354, 1.105], [0.354, 1.215], [0.343, 1.22]], 'dark', x, 0, z, 72);
  const turned = group(box(0.15, 0.13, 0.04, 'steel', 0, 1.16, 0.365, 0.02), box(0.1, 0.1, 0.03, 'dark', 0.005, 1.16, 0.385, 0.012), box(0.22, 0.085, 0.02, 'dark', 0.13, 1.16, 0.352, 0.01));
  turned.position.set(x, 0, z);
  turned.rotation.y = 0.55;
  const band = lathe([[0.3405, 1.36], [0.3425, 1.362], [0.3425, 1.46], [0.3405, 1.462]], 'yellow', x, 0, z, 72);
  const valve = [
    cylinder(0.07, 0.08, 0.08, 'steel', x, 1.96, z, 32), box(0.13, 0.17, 0.13, 'steel', x, TOP + 0.04, z, 0.03), cylinder(0.05, 0.062, 0.05, 'steel', x, TOP + 0.14, z, 32),
    cylinderX(0.03, 0.2, 'steel', x + 0.14, TOP + 0.03, z, 24), cylinderX(0.072, 0.1, 'rubber', x + 0.26, TOP + 0.03, z, 28),
    ...Array.from({ length: 10 }, (_, i) => cylinderX(0.014, 0.098, 'rubber', x + 0.26, TOP + 0.03 + Math.sin((i / 10) * Math.PI * 2) * 0.07, z + Math.cos((i / 10) * Math.PI * 2) * 0.07, 8)),
  ];
  return [shell, boot, ...ribs, strap, turned, band, ...valve];
}

function regulator() {
  const [x, , z] = TANK;
  const y = TOP + 0.06;
  const front = z + 0.17;
  const first = [
    cylinderZ(0.05, 0.1, 'steel', x, y, front - 0.06, 28), cylinderX(0.078, 0.26, 'steel', x - 0.02, y, front + 0.03, 36), cylinderX(0.086, 0.035, 'dark', x - 0.13, y, front + 0.03, 36),
    cylinderX(0.086, 0.03, 'dark', x + 0.1, y, front + 0.03, 36), cylinderX(0.06, 0.05, 'steel', x - 0.17, y, front + 0.03, 28),
    // The yoke with its screw behind the valve.
    box(0.05, 0.11, 0.36, 'steel', x - 0.095, y, z + 0.0, 0.02), box(0.05, 0.11, 0.36, 'steel', x + 0.095, y, z + 0.0, 0.02), box(0.24, 0.11, 0.05, 'steel', x, y, z - 0.17, 0.02),
    cylinderZ(0.026, 0.12, 'steel', x, y, z - 0.23, 20), cylinderZ(0.062, 0.06, 'rubber', x, y, z - 0.3, 24),
  ];
  // One hose to the mouthpiece, one to the gauge.
  const hose = pipe([[x - 0.1, y - 0.06, front + 0.05], [x - 0.13, y - 0.22, front + 0.13], [x - 0.08, y - 0.5, front + 0.25], [x + 0.12, y - 0.75, front + 0.32], [x + 0.36, y - 0.82, front + 0.3], [x + 0.56, y - 0.72, front + 0.26]], 0.026, 'rubber', 90, 14);
  const gaugeHose = pipe([[x + 0.05, y - 0.06, front + 0.05], [x + 0.08, y - 0.2, front + 0.1], [x + 0.02, y - 0.55, front + 0.19], [x - 0.1, y - 0.95, front + 0.22], [x - 0.14, y - 1.16, front + 0.24]], 0.019, 'rubber', 80, 12);
  const at = new THREE.Group();
  at.position.set(x + 0.7, y - 0.68, front + 0.27);
  at.rotation.set(0.1, 0.25, 0.12);
  at.add(
    cylinderZ(0.185, 0.09, 'dark', 0, 0, 0, 56), cylinderZ(0.198, 0.045, 'rubber', 0, 0, 0.03, 56), cylinderZ(0.15, 0.03, 'dark', 0, 0, 0.06, 56), cylinderZ(0.075, 0.03, 'yellow', 0, 0, 0.074, 40),
    ...Array.from({ length: 5 }, (_, i) => box(0.2 - Math.abs(i - 2) * 0.03, 0.012, 0.012, 'rubber', 0, (i - 2) * 0.05, 0.08, 0.004)),
    cylinderX(0.05, 0.12, 'steel', -0.2, 0, -0.005, 24), cylinderX(0.045, 0.1, 'steel', 0.2, 0, -0.005, 24), cylinderX(0.055, 0.03, 'rubber', 0.25, 0, -0.005, 24),
    box(0.34, 0.075, 0.12, 'rubber', 0, -0.17, -0.03, 0.03), box(0.16, 0.085, 0.13, 'rubber', 0, -0.01, -0.1, 0.035), box(0.2, 0.1, 0.03, 'rubber', 0, -0.01, -0.17, 0.014),
  );
  const gauge = new THREE.Group();
  gauge.position.set(x - 0.15, y - 1.3, front + 0.26);
  gauge.rotation.set(-0.1, -0.1, 0.05);
  const needle = box(0.008, 0.085, 0.006, 'red', 0.024, 0.024, 0.047, 0.002);
  needle.rotation.z = -0.8;
  gauge.add(cylinderZ(0.128, 0.07, 'rubber', 0, 0, 0, 48), cylinderZ(0.103, 0.012, 'cream', 0, 0, 0.036, 48), needle, cylinderZ(0.014, 0.02, 'dark', 0, 0, 0.045, 16),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = ((i / 8) * 1.5 - 0.25) * Math.PI;
      const tick = box(0.007, 0.022, 0.004, i > 6 ? 'red' : 'dark', Math.cos(a) * 0.083, Math.sin(a) * 0.083, 0.043, 0.001);
      tick.rotation.z = a - Math.PI / 2;
      return tick;
    }), box(0.07, 0.1, 0.055, 'rubber', 0, 0.14, 0, 0.022));
  return [...first, hose, gaugeHose, at, gauge];
}

/** Half of the mask's outline, from the nose up and around to the forehead. */
function outline(scale = 1) {
  const shape = new THREE.Shape();
  const s = (n) => n * scale;
  shape.moveTo(0, s(0.215));
  shape.bezierCurveTo(s(0.2), s(0.235), s(0.42), s(0.215), s(0.455), s(0.1));
  shape.bezierCurveTo(s(0.49), s(-0.04), s(0.42), s(-0.2), s(0.28), s(-0.215));
  shape.bezierCurveTo(s(0.17), s(-0.225), s(0.12), s(-0.13), s(0.09), s(-0.045));
  shape.bezierCurveTo(s(0.06), s(0.01), s(-0.06), s(0.01), s(-0.09), s(-0.045));
  shape.bezierCurveTo(s(-0.12), s(-0.13), s(-0.17), s(-0.225), s(-0.28), s(-0.215));
  shape.bezierCurveTo(s(-0.42), s(-0.2), s(-0.49), s(-0.04), s(-0.455), s(0.1));
  shape.bezierCurveTo(s(-0.42), s(0.215), s(-0.2), s(0.235), 0, s(0.215));
  return shape;
}

function mask() {
  const g = new THREE.Group();
  g.position.set(0.42, 0.3, 0.5);
  g.rotation.set(-0.28, 0.12, 0);
  const extrude = (shape, depth, bevel = 0.012) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 22 });
  const frame = outline();
  frame.holes.push(new THREE.Path(outline(0.86).getPoints(20)));
  const rim = outline(0.9);
  rim.holes.push(new THREE.Path(outline(0.855).getPoints(20)));
  // The soft skirt widens towards the face.
  const points = outline(0.93).getSpacedPoints(120);
  points.pop();
  const positions = [];
  const index = [];
  const rings = [[0, 0.95], [-0.06, 0.97], [-0.13, 1.0], [-0.2, 1.06], [-0.235, 1.12], [-0.225, 1.02], [-0.19, 0.97]];
  for (const [z, f] of rings) for (const p of points) positions.push(p.x * f, p.y * f, z - 0.55 * p.x * p.x * (z < -0.1 ? 1 : 0.2));
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < points.length; i++) {
      const [a, b] = [r * points.length + i, r * points.length + ((i + 1) % points.length)];
      index.push(a, b, a + points.length, b, b + points.length, a + points.length);
    }
  }
  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  skirt.setIndex(index);
  skirt.computeVertexNormals();
  const nose = mesh(new THREE.SphereGeometry(0.115, 32, 24), 'rubber', 0, -0.135, -0.03);
  nose.scale.set(0.95, 1.15, 1.05);
  const strap = pipe([[0.46, 0.03, -0.04], [0.56, 0.04, -0.15], [0.5, 0.06, -0.42], [0.2, 0.09, -0.56], [-0.2, 0.09, -0.56], [-0.5, 0.06, -0.42], [-0.56, 0.04, -0.15], [-0.46, 0.03, -0.04]], 0.024, 'rubber', 110, 12);
  strap.scale.y = 1.9;
  strap.position.y = -0.04;
  g.add(
    mesh(extrude(frame, 0.05), 'dark', 0, 0, 0), mesh(extrude(rim, 0.012, 0.004), 'yellow', 0, 0, 0.055),
    mesh(new THREE.ShapeGeometry(outline(0.87), 22), 'glass', 0, 0, 0.035), mesh(skirt, 'rubber'), nose, strap,
    ...[-1, 1].map((s) => box(0.06, 0.12, 0.09, 'dark', 0.485 * s, 0.03, -0.03, 0.02)), box(0.03, 0.2, 0.04, 'dark', 0, 0.1, 0.03, 0.012),
  );
  return [g];
}

export default function build() {
  return group(part('tank', TANK, ...tank()), part('regulator', [TANK[0], TOP, TANK[2]], ...regulator()), part('mask', [0.42, 0.3, 0.5], ...mask()));
}
