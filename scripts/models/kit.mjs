// Basic shapes for the 3D models. Every model file builds its object from these.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Colour, roughness and metalness for other viewers. The website looks up its own richer materials by name. */
const MATERIALS = {
  white: [0xeceded, 0.42, 0], glass: [0x07090b, 0.08, 0], lens: [0x2c4a63, 0.05, 0.3], lens2: [0x5a2740, 0.06, 0.3],
  ring: [0x6d747a, 0.3, 0.7], bezel: [0xc9cbcc, 0.3, 0], seam: [0x3b3f42, 0.7, 0], shell: [0x77777d, 0.4, 0],
  foam: [0x55565c, 0.95, 0], cloth: [0xe9eaeb, 0.92, 0], blue: [0x2a6f90, 0.42, 0], grey: [0x7d8a90, 0.5, 0.1],
  steel: [0xaeb5b8, 0.3, 1], dark: [0x24282c, 0.5, 0.2], yellow: [0xd99a1c, 0.45, 0], red: [0xc4281e, 0.4, 0],
  green: [0x2f9e5b, 0.4, 0], stone: [0x77736c, 0.95, 0], cream: [0xf1f1ec, 0.5, 0], gold: [0xd9a441, 0.32, 0.9],
  tissue: [0xc79a90, 0.55, 0], tissue2: [0xb48a86, 0.6, 0], rubber: [0x17191b, 0.85, 0], screen: [0xffffff, 0.6, 0],
};
export const MATERIAL_NAMES = Object.keys(MATERIALS);

const cache = {};
function material(name) {
  if (!MATERIALS[name]) throw new Error(`Unknown material: ${name}`);
  const [color, roughness, metalness] = MATERIALS[name];
  return (cache[name] ??= Object.assign(new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide }), { name }));
}

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const group = (...children) => new THREE.Group().add(...children);

/** A named part that can move by itself. Its children use model coordinates; it turns around `pivot`. */
export function part(name, pivot, ...children) {
  const inner = group(...children);
  inner.position.set(...pivot).negate();
  const outer = group(inner);
  outer.name = name;
  outer.userData.part = true;
  outer.position.set(...pivot);
  return outer;
}

/** Puts a part inside another one, so that it moves along. */
export function attach(parent, child) {
  parent.children[0].add(child);
  return parent;
}

export function mesh(geometry, mat, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, material(mat));
  object.position.set(x, y, z);
  return object;
}

export const box = (w, h, d, mat, x, y, z, r = 0.012) =>
  mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z);

export const cylinder = (top, bottom, height, mat, x, y, z, segments = 64) =>
  mesh(new THREE.CylinderGeometry(top, bottom, height, segments), mat, x, y, z);

/** A cylinder lying along the x axis. */
export function cylinderX(r, length, mat, x, y, z, segments) {
  const object = cylinder(r, r, length, mat, x, y, z, segments);
  object.rotation.z = Math.PI / 2;
  return object;
}

/** A cylinder pointing at the viewer. */
export function cylinderZ(r, length, mat, x, y, z, segments) {
  const object = cylinder(r, r, length, mat, x, y, z, segments);
  object.rotation.x = Math.PI / 2;
  return object;
}

export const lathe = (points, mat, x = 0, y = 0, z = 0, segments = 28) =>
  mesh(new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(...p)), segments), mat, x, y, z);

export const pipe = (points, r, mat, segments = 80, sides = 12) =>
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p))), segments, r, sides), mat);

const LOFT_SEGMENTS = 216;
function outline(a, b, n, notch, notchWidth, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const r = (Math.abs(c / a) ** n + Math.abs(s / b) ** n) ** (-1 / n);
  const x = r * c;
  let y = r * s;
  if (y < 0) y += notch * Math.exp(-((x / notchWidth) ** 2)) * Math.min(1, -y / (b * 0.8));
  return [x, y];
}

/** The headset's rounded outline, repeated along z. Rings: d inset, z depth, k bend, dy shift, no nose notch, w notch width, f scale. */
export function loft(rings, mat) {
  const positions = [];
  const index = [];
  for (const { d = 0, z, k = 0.085, dy = 0, no = 0.05, w = 0.6, f = 1 } of rings) {
    for (let i = 0; i < LOFT_SEGMENTS; i++) {
      const [x, y] = outline(1.84 - d, 0.97 - d, 2.75, no, w, (i / LOFT_SEGMENTS) * Math.PI * 2);
      positions.push(x * f, y * f + dy, z - k * x * x * f * f);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < LOFT_SEGMENTS; i++) {
      const a = r * LOFT_SEGMENTS + i;
      const b = r * LOFT_SEGMENTS + ((i + 1) % LOFT_SEGMENTS);
      index.push(a, a + LOFT_SEGMENTS, b, b, a + LOFT_SEGMENTS, b + LOFT_SEGMENTS);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return mesh(geometry, mat);
}

/** An upright pill shape. */
export function pillShape(w, h) {
  const shape = new THREE.Shape();
  const r = w / 2;
  const l = h / 2 - r;
  shape.absarc(0, l, r, 0, Math.PI);
  shape.absarc(0, -l, r, Math.PI, Math.PI * 2);
  shape.closePath();
  return shape;
}

export const pill = (w, h, depth, mat, bevel = 0.006) =>
  mesh(new THREE.ExtrudeGeometry(pillShape(w - bevel * 2, h - bevel * 2), {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14,
  }), mat);

/** A thin ring in the shape of a pill. */
export function pillRing(w, h, r, mat) {
  const points = pillShape(w, h).getPoints(48).map((p) => V(p.x, p.y, 0));
  points.pop();
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 96, r, 8, true), mat);
}

/** A soft strap along points [x, y, z, width, ux, uy, uz], where u is the direction of its width. */
export function ribbon(points, mat, thickness = 0.05, segments = 140) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(p[0], p[1], p[2])), false, 'centripetal');
  const sides = 28;
  const last = points.length - 1;
  const length = curve.getLength();
  const strap = thickness === 0.05;
  const value = (t, j) => {
    const f = Math.min(last - 1e-6, t * last);
    const i = Math.floor(f);
    const s = (f - i) ** 2 * (3 - 2 * (f - i));
    return points[i][j] * (1 - s) + points[i + 1][j] * s;
  };
  const positions = [];
  const uv = [];
  const index = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const u = V(value(t, 4), value(t, 5), value(t, 6));
    u.addScaledVector(tangent, -u.dot(tangent)).normalize();
    const o = V().crossVectors(tangent, u);
    const end = Math.min(1, (Math.min(t, 1 - t) * length) / (strap ? 0.3 : 0.12));
    const w = (value(t, 3) / 2) * Math.sqrt(1 - (1 - end) ** 2 * (strap ? 0.9 : 0.6));
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const across = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.22 * w;
      const out = (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * thickness) / 2;
      positions.push(p.x + u.x * across + o.x * out, p.y + u.y * across + o.y * out, p.z + u.z * across + o.z * out);
      uv.push(t * length, across);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j;
      const b = a + sides + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return mesh(geometry, mat);
}

/** Where a ray meets a surface, and which way that surface faces. */
export function surfaceAt(target, from, direction) {
  target.updateMatrixWorld(true);
  const hit = new THREE.Raycaster(V(...from), V(...direction).normalize()).intersectObject(target)[0];
  if (!hit) throw new Error('The ray misses the surface');
  const normal = hit.face.normal.clone();
  if (normal.dot(V(...direction)) > 0) normal.negate();
  return { point: hit.point, normal };
}

/** Places an object that faces +z flat on a surface. */
export function seat(object, { point, normal }, up = 0) {
  const holder = group(object);
  holder.position.copy(point).addScaledVector(normal, up);
  holder.quaternion.setFromUnitVectors(V(0, 0, 1), normal);
  return holder;
}
