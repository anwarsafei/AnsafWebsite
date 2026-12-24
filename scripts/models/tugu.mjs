// Tugu Jogja (Tugu Pal Putih), after photographs of the monument as it stands today. One unit is about 1.7 m.
import * as THREE from 'three';
import { box, cylinder, cylinderZ, group, mesh, part } from './kit.mjs';

/** A square column with cut corners, through rings of [height, half width, corner cut]. */
function column(rings, mat) {
  const outline = ([y, w, c]) => [[w - c, w], [w, w - c], [w, c - w], [w - c, -w], [c - w, -w], [-w, c - w], [-w, w - c], [c - w, w]].map(([x, z]) => [x, y, z]);
  const positions = [];
  const triangle = (...points) => points.forEach((p) => positions.push(...p));
  const loops = rings.map(outline);
  for (let r = 0; r < loops.length - 1; r++) {
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const [a, b, c, d] = [loops[r][i], loops[r][j], loops[r + 1][j], loops[r + 1][i]];
      triangle(a, b, c);
      triangle(a, c, d);
    }
  }
  for (const [loop, up] of [[loops[0], false], [loops.at(-1), true]]) {
    for (let i = 1; i < 7; i++) triangle(loop[0], ...(up ? [loop[i], loop[i + 1]] : [loop[i + 1], loop[i]]));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return mesh(geometry, mat);
}

function extrude(points, depth, mat, bevel = 0.012) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 20 });
}

const plain = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);

/** The same ornament on all four sides. `make` builds it on the front, facing +z. */
const sides = (make) => Array.from({ length: 4 }, (_, i) => {
  const side = group(...make());
  side.rotation.y = (i * Math.PI) / 2;
  return side;
});

/** The gilded frame with its little roof, around the marble plaque. */
function plaque() {
  const outer = new THREE.Shape([[-0.42, 0], [-0.42, 0.13], [-0.37, 0.17], [-0.37, 0.86], [-0.43, 0.9], [-0.43, 1.03], [-0.2, 1.05], [-0.13, 1.14], [0.13, 1.14], [0.2, 1.05], [0.43, 1.03], [0.43, 0.9], [0.37, 0.86], [0.37, 0.17], [0.42, 0.13], [0.42, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  outer.holes.push(new THREE.Path([[-0.24, 0.16], [0.24, 0.16], [0.24, 0.78], [0.12, 0.91], [-0.12, 0.91], [-0.24, 0.78]].map(([x, y]) => new THREE.Vector2(x, y))));
  const frame = mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.05, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.018, bevelSegments: 2 }), 'gold', 0, 0.25, 0.93);
  const lines = Array.from({ length: 6 }, (_, i) => plain(0.34, 0.014, 0.006, 'ring', 0, 0.53 + i * 0.075, 0.957));
  return [frame, box(0.52, 0.8, 0.03, 'bezel', 0, 0.78, 0.935, 0.004), box(0.92, 0.035, 0.05, 'gold', 0, 0.24, 0.94, 0.01), ...lines];
}

/** A fan with a gilded star, above the cornice. */
function lunette() {
  const half = Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * Math.PI) * 0.27, Math.sin((i / 20) * Math.PI) * 0.27]);
  const star = Array.from({ length: 12 }, (_, i) => {
    const r = i % 2 ? 0.055 : 0.125;
    return [Math.sin((i / 12) * Math.PI * 2) * r, Math.cos((i / 12) * Math.PI * 2) * r + 0.1];
  });
  return [mesh(extrude(half, 0.12, 'cream', 0.02), 'cream', 0, 2.42, 0.93), mesh(extrude(star, 0.02, 'gold', 0.008), 'gold', 0, 2.42, 1.07)];
}

/** Quarter fans on the corners of the cornice. */
const corners = () => [-1, 1].map((s) => {
  const quarter = [[0, 0], ...Array.from({ length: 11 }, (_, i) => [Math.cos((i / 20) * Math.PI) * 0.25 * -s, Math.sin((i / 20) * Math.PI) * 0.25])];
  return mesh(extrude(s > 0 ? quarter : quarter.toReversed(), 0.07, 'cream', 0.015), 'cream', 1.1 * s, 2.42, 1.0);
});

const FRONT = (y) => 0.8 - ((y - 2.42) / 3.2) * 0.33;
/** The slender gilded line up the shaft, with its flower halfway. */
function vine() {
  const lean = Math.atan(0.33 / 3.2);
  const at = (object, y, out = 0.012) => {
    object.position.set(object.position.x, y, FRONT(y) + out);
    object.rotation.x = -lean;
    return object;
  };
  const flower = (y, size) => {
    const petals = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      const r = size * (0.55 + 0.45 * Math.abs(Math.cos(a * 2)));
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    return at(mesh(extrude(petals, 0.02, 'gold', 0.008), 'gold'), y, 0);
  };
  const drop = (y, w, h) => at(mesh(extrude([[0, -h], [w, 0], [0, h * 0.6], [-w, 0]], 0.018, 'gold', 0.007), 'gold'), y, 0);
  return [at(box(0.022, 2.25, 0.02, 'gold', 0, 0, 0, 0.006), 4.02), flower(4.0, 0.16), drop(3.5, 0.045, 0.09), drop(2.93, 0.075, 0.13), drop(4.5, 0.045, 0.09), drop(5.08, 0.06, 0.1)];
}

function body() {
  const parts = [
    column([[0, 0.93, 0.07], [0.02, 0.95, 0.08], [1.62, 0.92, 0.08], [1.66, 0.97, 0.06], [1.74, 0.97, 0.06], [1.76, 0.93, 0.06], [2.0, 0.94, 0.06], [2.2, 1.06, 0.06], [2.22, 1.14, 0.05], [2.27, 1.18, 0.05], [2.36, 1.18, 0.05], [2.38, 1.15, 0.05], [2.42, 1.15, 0.05]], 'cream'),
    column([[2.4, 0.86, 0.18], [2.5, 0.84, 0.18], [2.52, 0.79, 0.17], [5.62, 0.47, 0.12]], 'cream'),
    ...sides(plaque), ...sides(lunette), ...sides(corners), ...sides(vine),
    // Teeth under the frieze, gilded leaves on it, beads along the cornice.
    ...sides(() => Array.from({ length: 8 }, (_, i) => box(0.11, 0.13, 0.05, 'cream', (i - 3.5) * 0.235, 1.63, 0.965, 0.015))),
    ...sides(() => Array.from({ length: 6 }, (_, i) => {
      const leaf = mesh(new THREE.SphereGeometry(0.125, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'gold', (i - 2.5) * 0.305, 1.98, 0.965);
      leaf.scale.set(1, 1.25, 0.55);
      leaf.rotation.x = 0.4;
      return leaf;
    })),
    ...sides(() => Array.from({ length: 19 }, (_, i) => plain(0.05, 0.05, 0.03, 'cream', (i - 9) * 0.115, 2.315, 1.19))),
  ];
  return parts;
}

/** The gilded spiral at the very top. */
function spiral() {
  const [turns, steps, around] = [13, 208, 16];
  const positions = [];
  const index = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = 0.155 * (1 - t) ** 0.92 + 0.008;
    for (let j = 0; j < around; j++) {
      const a = (j / around) * Math.PI * 2;
      const wave = (t * turns + j / around) % 1;
      const ridge = r * (0.76 + 0.34 * Math.sin(wave * Math.PI) ** 0.8);
      positions.push(Math.cos(a) * ridge, 6.72 + t * 1.42, Math.sin(a) * ridge);
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * around + j;
      const b = i * around + ((j + 1) % around);
      index.push(a, a + around, b, b, a + around, b + around);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return mesh(geometry, 'gold');
}

function spire() {
  const eight = (top, bottom, h, mat, y) => {
    const object = cylinder(top, bottom, h, mat, 0, y, 0, 8);
    object.geometry = object.geometry.toNonIndexed();
    object.geometry.computeVertexNormals();
    object.rotation.y = Math.PI / 8;
    return object;
  };
  const crest = Array.from({ length: 8 }, (_, i) => {
    const leaf = mesh(extrude([[-0.23, 0], [0.23, 0], [0.17, 0.07], [0.08, 0.075], [0, 0.17], [-0.08, 0.075], [-0.17, 0.07]], 0.02, 'gold', 0.008), 'gold', 0, 0, 0);
    const holder = group(leaf);
    leaf.position.set(0, 6.44, 0.565);
    leaf.rotation.x = -0.12;
    holder.rotation.y = (i / 8) * Math.PI * 2;
    return holder;
  });
  // Eight gilded brackets carry the crown.
  const curve = [[0, 0], [0.1, 0.02], [0.13, 0.1], [0.09, 0.2], [0.11, 0.3], [0.2, 0.4], [0.23, 0.5], [0.2, 0.56], [0, 0.56]];
  const brackets = Array.from({ length: 8 }, (_, i) => {
    const bracket = mesh(extrude(curve, 0.1, 'gold', 0.018), 'gold', 0.4, 5.68, -0.05);
    const holder = group(bracket);
    holder.rotation.y = (i / 8) * Math.PI * 2;
    return holder;
  });
  return [
    eight(0.46, 0.5, 0.66, 'cream', 5.93), ...brackets,
    eight(0.74, 0.66, 0.07, 'cream', 6.27), eight(0.76, 0.76, 0.1, 'cream', 6.35), eight(0.68, 0.74, 0.05, 'cream', 6.425),
    ...crest, cylinder(0.2, 0.52, 0.2, 'cream', 0, 6.54, 0, 48), cylinder(0.17, 0.2, 0.08, 'cream', 0, 6.68, 0, 48), spiral(), cylinder(0.006, 0.012, 0.16, 'gold', 0, 8.2, 0, 10),
  ];
}

export default function build() {
  const tier = (y, h, w) => column([[y, w, 0.05], [y + h - 0.05, w, 0.05], [y + h, w - 0.04, 0.05]], 'cream');
  const foot = [
    column([[-1.1, 1.75, 0.02], [-1.04, 1.75, 0.02], [-1, 1.72, 0.02]], 'grey'), tier(-1.0, 0.24, 1.55), tier(-0.76, 0.24, 1.38), tier(-0.52, 0.24, 1.22),
    column([[-0.28, 1.14, 0.06], [-0.2, 1.14, 0.06], [-0.1, 1.04, 0.07], [0, 0.99, 0.07]], 'cream'),
  ];
  return group(part('base', [0, 0, 0], ...foot), part('body', [0, 0, 0], ...body()), part('spire', [0, 5.6, 0], ...spire()));
}
