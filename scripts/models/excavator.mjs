// A crawler excavator without a brand. The arm points to +x; every joint is a part of its own.
import * as THREE from 'three';
import { V, attach, box, cylinder, cylinderZ, group, mesh, part, pipe } from './kit.mjs';

const plain = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);

/** A flat shape in the side view, with some thickness. */
function plate(points, depth, mat, z = 0, bevel = 0.018) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return mesh(new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }), mat, 0, 0, z - depth / 2 + bevel);
}

/** A beam along a curve; its width changes on the way. */
function beam(points, widths, depth, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => V(x, y, 0)), false, 'centripetal');
  const steps = 26;
  const [upper, lower] = [[], []];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const f = Math.min(t * (widths.length - 1), widths.length - 1.0001);
    const w = THREE.MathUtils.lerp(widths[Math.floor(f)], widths[Math.floor(f) + 1], f % 1) / 2;
    const p = curve.getPoint(t);
    const { x, y } = curve.getTangent(t);
    upper.push([p.x - y * w, p.y + x * w]);
    lower.push([p.x + y * w, p.y - x * w]);
  }
  return plate([...lower, ...upper.reverse()], depth, mat);
}

const pin = (x, y, length, r = 0.07) => [cylinderZ(r, length, 'steel', x, y, 0, 24), cylinderZ(r * 1.5, length * 0.93, 'dark', x, y, 0, 24)];

/** A hydraulic cylinder: the barrel turns around `a`, the rod around `b`, and they always point at each other. */
function ram(name, a, b, r) {
  const length = V(...a).distanceTo(V(...b));
  const along = (radius, from, to, mat) => cylinderZ(radius, to - from, mat, 0, 0, (from + to) / 2, 24);
  const aimed = (id, from, to, ...children) => {
    const result = part(id, [0, 0, 0], ...children);
    result.position.set(...from);
    result.lookAt(...to);
    return result;
  };
  const barrel = length * 0.62;
  return [
    aimed(`${name}ram`, a, b, along(r, 0.05, barrel, 'yellow'), along(r * 1.16, barrel - 0.09, barrel, 'dark'), along(r * 1.1, 0.03, 0.12, 'dark'), cylinder(r * 1.05, r * 1.05, r * 1.8, 'dark', 0, 0, 0, 20)),
    aimed(`${name}rod`, b, a, along(r * 0.55, 0, length * 0.78, 'steel'), cylinder(r * 0.95, r * 0.95, r * 1.7, 'dark', 0, 0, 0, 20)),
  ];
}

function track(z) {
  const [half, r, y] = [1.38, 0.36, 0.42];
  const around = 4 * half + 2 * Math.PI * r;
  const at = (s) => {
    const d = ((s % around) + around) % around;
    if (d < 2 * half) return [-half + d, y + r, 0];
    if (d < 2 * half + Math.PI * r) {
      const a = Math.PI / 2 - (d - 2 * half) / r;
      return [half + Math.cos(a) * r, y + Math.sin(a) * r, a - Math.PI / 2];
    }
    if (d < 4 * half + Math.PI * r) return [half - (d - 2 * half - Math.PI * r), y - r, Math.PI];
    const a = -Math.PI / 2 - (d - 4 * half - Math.PI * r) / r;
    return [-half + Math.cos(a) * r, y + Math.sin(a) * r, a - Math.PI / 2];
  };
  const count = 46;
  const shoes = Array.from({ length: count }, (_, i) => {
    const [x, up, angle] = at((i / count) * around);
    const shoe = group(plain(around / count - 0.022, 0.045, 0.56, 'dark', 0, 0, 0), plain(0.03, 0.05, 0.54, 'dark', -0.03, 0.04, 0), plain(0.1, 0.07, 0.2, 'rubber', 0, -0.05, 0));
    shoe.position.set(x, up, z);
    shoe.rotation.z = angle;
    return shoe;
  });
  const wheel = (x, up, radius, wide) => [cylinderZ(radius, wide, 'dark', x, up, z, 36), cylinderZ(radius * 0.55, wide + 0.05, 'yellow', x, up, z, 28), cylinderZ(radius * 0.2, wide + 0.09, 'steel', x, up, z, 20)];
  const teeth = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const tooth = plain(0.06, 0.07, 0.12, 'dark', -half + Math.cos(a) * 0.29, y + Math.sin(a) * 0.29, z);
    tooth.rotation.z = a;
    return tooth;
  });
  return [
    ...shoes, ...wheel(-half, y, 0.28, 0.3), ...teeth, ...wheel(half, y, 0.28, 0.3),
    ...Array.from({ length: 7 }, (_, i) => wheel(-0.96 + i * 0.32, 0.2, 0.115, 0.34)).flat(), ...[-0.5, 0.45].flatMap((x) => wheel(x, 0.67, 0.07, 0.24)),
    box(2.35, 0.26, 0.3, 'yellow', 0, 0.44, z, 0.05), box(1.7, 0.1, 0.36, 'dark', 0, 0.44, z, 0.02),
  ];
}

function cab() {
  const [z, depth] = [0.62, 0.78];
  const side = [[0.18, 1.12], [1.12, 1.12], [1.2, 1.5], [1.0, 2.42], [0.3, 2.46], [0.18, 2.3]];
  const pane = (points, at) => plate(points, 0.02, 'glass', at, 0.004);
  const front = box(0.02, 0.86, depth - 0.14, 'glass', 1.115, 2.0, z, 0.008);
  front.rotation.z = Math.atan(0.2 / 0.92);
  const lower = box(0.02, 0.28, depth - 0.14, 'glass', 1.178, 1.33, z, 0.006);
  lower.rotation.z = -Math.atan(0.08 / 0.38);
  const outside = z + depth / 2;
  return [
    plate(side, depth, 'yellow', z, 0.03), front, lower,
    ...[outside + 0.004, z - depth / 2 - 0.004].flatMap((at) => [
      pane([[0.68, 1.62], [1.13, 1.62], [0.965, 2.32], [0.68, 2.34]], at), pane([[0.26, 1.62], [0.61, 1.62], [0.61, 2.345], [0.34, 2.35], [0.26, 2.24]], at),
    ]),
    pane([[0.68, 1.2], [1.08, 1.2], [1.14, 1.5], [1.13, 1.55], [0.68, 1.55]], outside + 0.004),
    box(0.03, 1.2, 0.02, 'dark', 0.645, 1.76, outside + 0.012, 0.006), box(0.14, 0.03, 0.04, 'dark', 0.56, 1.52, outside + 0.025, 0.012),
    box(0.92, 0.06, depth + 0.08, 'dark', 0.64, 2.49, z, 0.028), box(0.16, 0.62, 0.02, 'glass', 0.24, 2.0, z, 0.008),
    // Handrail, mirror, wiper and work lights.
    pipe([[1.2, 1.3, outside + 0.02], [1.27, 1.36, outside + 0.05], [1.17, 1.95, outside + 0.06], [1.05, 2.3, outside + 0.02]], 0.014, 'dark', 30, 8),
    pipe([[1.02, 2.36, outside], [1.18, 2.4, outside + 0.12], [1.22, 2.3, outside + 0.16]], 0.012, 'dark', 20, 8), box(0.03, 0.26, 0.14, 'dark', 1.22, 2.16, outside + 0.17, 0.014),
    ...[-0.24, 0.24].map((s) => box(0.1, 0.09, 0.14, 'dark', 1.04, 2.56, z + s, 0.02)), ...[-0.24, 0.24].map((s) => box(0.02, 0.065, 0.11, 'screen', 1.095, 2.56, z + s, 0.006)),
  ];
}

function body() {
  const slats = (x, y, z, count, wide) => Array.from({ length: count }, (_, i) => box(wide, 0.022, 0.03, 'dark', x, y + i * 0.05, z, 0.006));
  const rail = [[-1.0, 1.98, 0.93], [-1.0, 2.2, 0.93], [-0.94, 2.26, 0.93], [-0.1, 2.26, 0.93], [-0.04, 2.2, 0.93], [-0.04, 1.98, 0.93]];
  // The counterweight is round, so the machine can turn on the spot.
  const back = Array.from({ length: 19 }, (_, i) => {
    const a = Math.PI / 2 + (i / 18) * Math.PI;
    return new THREE.Vector2(-1.12 + Math.cos(a) * 0.62, Math.sin(a) * 1.0);
  });
  const weight = mesh(new THREE.ExtrudeGeometry(new THREE.Shape(back), { depth: 0.74, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4 }), 'dark', 0, 1.07, 0);
  weight.rotation.x = -Math.PI / 2;
  return [
    ...track(0.92), ...track(-0.92),
    box(1.5, 0.24, 1.5, 'dark', 0, 0.58, 0, 0.05), cylinder(0.56, 0.6, 0.16, 'dark', 0, 0.78, 0, 48), cylinder(0.62, 0.62, 0.06, 'steel', 0, 0.86, 0, 56),
    box(2.55, 0.16, 1.98, 'dark', -0.1, 0.98, 0, 0.04), weight,
    // Engine cover with its grilles, tank and toolbox beside the arm.
    box(1.24, 0.86, 1.94, 'yellow', -0.52, 1.48, 0, 0.08), box(1.0, 0.1, 1.2, 'yellow', -0.6, 1.95, -0.2, 0.045), box(0.66, 0.56, 0.02, 'dark', -0.62, 1.5, 0.972, 0.01), ...slats(-0.62, 1.28, 0.984, 10, 0.6),
    box(0.66, 0.56, 0.02, 'dark', -0.62, 1.5, -0.972, 0.01), ...slats(-0.62, 1.28, -0.984, 10, 0.6),
    box(0.98, 0.62, 0.62, 'yellow', 0.62, 1.37, -0.68, 0.06), box(0.3, 0.035, 0.4, 'dark', 0.62, 1.69, -0.68, 0.01), box(0.05, 0.5, 0.012, 'dark', -0.15, 1.45, 0.972, 0.004),
    cylinder(0.055, 0.055, 0.34, 'dark', -0.85, 2.12, -0.5, 24), cylinder(0.045, 0.045, 0.06, 'steel', -0.85, 2.31, -0.5, 24), cylinder(0.12, 0.12, 0.14, 'dark', -0.35, 2.06, -0.5, 28),
    pipe(rail, 0.018, 'dark', 60, 8), pipe(rail.map(([x, y]) => [x, y, -0.93]), 0.018, 'dark', 60, 8),
    ...[1.05, 1.22].map((y) => box(0.32, 0.03, 0.12, 'dark', 0.3, y - 0.17, 1.04, 0.01)),
    // The foot of the arm.
    ...[-0.24, 0.16].map((z) => plate([[0.5, 1.02], [1.2, 1.02], [1.22, 1.2], [1.0, 1.5], [0.8, 1.5], [0.5, 1.25]], 0.07, 'yellow', z)),
    ...cab(),
  ];
}

const FOOT = [0.92, 1.36, -0.04];
const ELBOW = [3.95, 2.72, -0.04];
const WRIST = [3.78, 0.98, -0.04];

/** Moves things built around z = 0 to the middle line of the arm. */
const onArm = (...children) => {
  const g = group(...children);
  g.position.z = -0.04;
  return g;
};

export default function build() {
  const main = part('body', [0, 0, 0], ...body());

  const boom = part('boom', FOOT, onArm(
    beam([[0.92, 1.36], [1.5, 2.3], [2.25, 3.0], [3.1, 3.06], [3.95, 2.72]], [0.26, 0.46, 0.58, 0.44, 0.24], 0.3, 'yellow'),
    ...pin(0.92, 1.36, 0.44), ...pin(3.95, 2.72, 0.44), ...pin(2.08, 2.52, 0.46, 0.055),
    plate([[2.05, 3.1], [2.5, 3.2], [2.42, 3.42], [2.3, 3.42]], 0.12, 'yellow'),
    ...[-0.05, 0.05].map((z) => pipe([[1.12, 1.95, z], [1.55, 2.72, z], [2.15, 3.32, z], [2.9, 3.36, z], [3.5, 3.2, z], [3.95, 3.04, z]], 0.021, 'rubber', 60, 8)),
    box(0.12, 0.1, 0.16, 'dark', 1.72, 2.86, 0.0, 0.02), box(0.1, 0.12, 0.13, 'dark', 2.62, 2.8, 0.19, 0.02), box(0.014, 0.09, 0.1, 'screen', 2.675, 2.8, 0.19, 0.004),
  ));

  const stick = part('stick', ELBOW, onArm(
    beam([[4.1, 3.3], [4.03, 2.72], [3.9, 1.8], [3.78, 0.98]], [0.18, 0.42, 0.32, 0.2], 0.24, 'yellow'),
    ...pin(4.1, 3.24, 0.36, 0.05), ...pin(3.78, 0.98, 0.42, 0.055), plate([[4.18, 2.9], [4.42, 2.72], [4.42, 2.6], [4.16, 2.45]], 0.1, 'yellow'),
    // The link that turns the bucket.
    ...[-0.16, 0.16].map((z) => plate([[3.8, 1.35], [3.86, 1.28], [4.2, 1.36], [4.22, 1.44], [4.14, 1.46]], 0.035, 'dark', z, 0.008)),
  ));

  const back = [[3.98, 1.1], [4.28, 1.04], [4.42, 0.78], [4.36, 0.42], [4.1, 0.17], [3.72, 0.09], [3.36, 0.1]];
  const curve = new THREE.CatmullRomCurve3(back.map(([x, y]) => V(x, y, 0)));
  const outer = curve.getPoints(22).map((p) => [p.x, p.y]);
  const inner = curve.getPoints(22).map((p, i) => {
    const { x, y } = curve.getTangent(i / 22);
    return [p.x + y * 0.045, p.y - x * 0.045];
  });
  const bucket = part('bucket', WRIST, onArm(
    plate([...outer, ...inner.reverse()], 0.92, 'dark', 0, 0.006),
    ...[-0.45, 0.45].map((z) => plate([...outer, [3.44, 0.3], [3.62, 0.72], [3.84, 1.0]], 0.045, 'dark', z, 0.008)),
    ...[-0.15, 0.15].map((z) => plate([[3.68, 0.92], [3.72, 1.08], [3.86, 1.1], [4.1, 1.32], [4.24, 1.28], [4.3, 1.0], [4.0, 0.98]], 0.05, 'dark', z, 0.01)),
    ...[-0.38, -0.19, 0, 0.19, 0.38].map((z) => plate([[3.44, 0.06], [3.44, 0.15], [3.2, 0.125], [3.14, 0.105]], 0.09, 'steel', z, 0.01)),
    ...pin(4.17, 1.24, 0.4, 0.045),
  ));

  const at = (x, y, z = -0.04) => [x, y, z];
  const [boomLeft, boomRight] = [0.2, -0.28].map((z, i) => ram(`boom${i + 1}`, at(1.2, 1.16, z), at(2.08, 2.52, z), 0.075));
  const stickRam = ram('stick', at(2.36, 3.36), at(4.1, 3.24), 0.08);
  const bucketRam = ram('bucket', at(4.36, 2.66), at(4.17, 1.24), 0.062);
  attach(main, boomLeft[0]);
  attach(main, boomRight[0]);
  attach(boom, boomLeft[1]);
  attach(boom, boomRight[1]);
  attach(boom, stickRam[0]);
  attach(stick, stickRam[1]);
  attach(stick, bucketRam[0]);
  attach(bucket, bucketRam[1]);
  attach(stick, bucket);
  attach(boom, stick);
  attach(main, boom);
  return group(main);
}
