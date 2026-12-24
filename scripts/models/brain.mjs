// A human brain: two folded halves, cut into lobes, with the cerebellum and the brainstem. The front faces +z.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, group, mesh, part } from './kit.mjs';

const { smoothstep } = THREE.MathUtils;

/** The same "random" numbers every time, so the file does not change when it is built again. */
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sphere(detail) {
  const source = new THREE.IcosahedronGeometry(1, detail);
  source.deleteAttribute('normal');
  source.deleteAttribute('uv');
  const geometry = mergeVertices(source, 1e-5);
  const points = Array.from({ length: geometry.attributes.position.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, i).normalize());
  return { points, index: [...geometry.index.array] };
}

/** Winding bands of even width all over a sphere, like the folds of the brain. Values swing around 0. */
function folds({ points, index }, seed) {
  const near = points.map(() => new Set());
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.slice(i, i + 3);
    near[a].add(b).add(c);
    near[b].add(a).add(c);
    near[c].add(a).add(b);
  }
  const start = [0];
  for (const set of near) start.push(start.at(-1) + set.size);
  const list = Int32Array.from(near.flatMap((set) => [...set]));
  const blur = (values, times) => {
    let from = values;
    for (let n = 0; n < times; n++) {
      const to = new Float32Array(from.length);
      for (let i = 0; i < from.length; i++) {
        let sum = from[i];
        for (let k = start[i]; k < start[i + 1]; k++) sum += from[list[k]];
        to[i] = sum / (start[i + 1] - start[i] + 1);
      }
      from = to;
    }
    return from;
  };
  const next = random(seed);
  let values = Float32Array.from(points, () => next() * 2 - 1);
  let bands = values;
  for (let round = 0; round < 36; round++) {
    const fine = blur(values, 9);
    const coarse = blur(fine, 24);
    bands = fine.map((v, i) => v - coarse[i]);
    const size = Math.sqrt(bands.reduce((sum, v) => sum + v * v, 0) / bands.length);
    bands = bands.map((v) => v / size);
    values = bands.map((v) => Math.tanh(v * 2.2));
  }
  return bands;
}

/** The smooth outline of the right half. x points outwards, y up, z to the forehead. */
function outline(d) {
  const z = d.z * 1.06;
  let x = d.x > 0 ? d.x ** 0.92 * 0.72 : d.x * 0.05;
  let y = d.y > 0 ? d.y * 0.76 : d.y * 0.5;
  x *= 1 - 0.2 * smoothstep(z, 0.15, 1.1) - 0.14 * smoothstep(-z, 0.35, 1.1);
  y *= 1 - 0.16 * smoothstep(z, 0.2, 1.1) - 0.1 * smoothstep(-z, 0.4, 1.1);
  if (y < 0) y *= 1 - 0.35 * smoothstep(z, 0.35, 0.75) - 0.3 * smoothstep(-z, 0.35, 0.8);
  // The temporal lobe bulges out at the side.
  const bulge = Math.exp(-(((y + 0.26) / 0.2) ** 2) - ((z - 0.05) / 0.45) ** 2) * smoothstep(d.x, 0, 0.5);
  return V(x + 0.07 * bulge + 0.016, y - 0.07 * bulge, z);
}

const wave = (p, a, b) => 0.03 * Math.sin(p.y * 13 + a) + 0.022 * Math.sin(p.x * 17 + p.z * 9 + b);
/** Each is above 0 on one side of a border between lobes. */
const BORDERS = {
  temporal: (p) => Math.min(-0.14 + (0.5 - p.z) * 0.25 - p.y, 0.52 - p.z, p.z + 0.52 - p.y * 0.5) + wave(p, 0, 1) * 0.6,
  occipital: (p) => -0.6 + 0.22 * p.y - p.z + wave(p, 2, 3),
  frontal: (p) => p.z - (0.2 - 0.42 * (p.y + 0.05)) + wave(p, 4, 5),
};
const lobeOf = (p) => (BORDERS.temporal(p) > 0 ? 'temporal' : BORDERS.occipital(p) > 0 ? 'occipital' : BORDERS.frontal(p) > 0 ? 'frontal' : 'parietal');

/** Cuts every triangle that crosses a border, so the borders are smooth lines. */
function cut(vertices, index, border) {
  const values = vertices.map(({ base }) => border(base) || 1e-9);
  const between = new Map();
  const crossing = (a, b) => {
    const key = a < b ? `${a} ${b}` : `${b} ${a}`;
    if (!between.has(key)) {
      const t = values[a] / (values[a] - values[b]);
      const blend = (name) => vertices[a][name].clone().lerp(vertices[b][name], t);
      between.set(key, vertices.push({ base: blend('base'), at: blend('at'), normal: blend('normal').normalize() }) - 1);
    }
    return between.get(key);
  };
  const result = [];
  for (let i = 0; i < index.length; i += 3) {
    let [a, b, c] = index.slice(i, i + 3);
    const signs = [a, b, c].map((v) => values[v] > 0);
    if (signs[0] === signs[1] && signs[1] === signs[2]) {
      result.push(a, b, c);
      continue;
    }
    // Turn the triangle so that `a` is alone on its side.
    if (signs[0] === signs[2]) [a, b, c] = [b, c, a];
    else if (signs[0] === signs[1]) [a, b, c] = [c, a, b];
    const [ab, ac] = [crossing(a, b), crossing(a, c)];
    result.push(a, ab, ac, ab, b, c, ab, c, ac);
  }
  return result;
}

function surface(vertices, index, side) {
  const geometry = new THREE.BufferGeometry();
  const flip = (list) => list.flatMap((v) => [v.x * side, v.y, v.z]);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(flip(vertices.map((v) => v.at)), 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(flip(vertices.map((v) => v.normal)), 3));
  geometry.setIndex(side > 0 ? index : index.map((_, i) => index[i - (i % 3) + (2 - (i % 3))]));
  return geometry;
}

function normals(points, index) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return points.map((_, i) => new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal, i));
}

/** One half of the brain. Returns the pieces of each lobe. */
function half(ball, side, seed) {
  const bands = folds(ball, seed);
  const base = ball.points.map(outline);
  const out = normals(base, ball.index);
  const at = base.map((p, i) => {
    const fold = 1 - Math.exp(-((bands[i] / 0.5) ** 2));
    const inner = smoothstep(p.x, 0.02, 0.12);
    let depth = (1 - fold) * mix(0.03, 0.085, inner);
    // The borders between the lobes run along deeper grooves.
    const [t, o, f] = [BORDERS.temporal(p), BORDERS.occipital(p), BORDERS.frontal(p)];
    depth += 0.075 * Math.exp(-((t / 0.028) ** 2)) * inner;
    if (t < 0) depth += 0.03 * Math.exp(-((o / 0.025) ** 2));
    if (t < 0 && o < 0) depth += 0.04 * Math.exp(-((f / 0.025) ** 2));
    return p.clone().addScaledVector(out[i], -depth);
  });
  const facing = normals(at, ball.index);
  const vertices = base.map((p, i) => ({ base: p, at: at[i], normal: facing[i] }));
  let index = ball.index;
  for (const border of Object.values(BORDERS)) index = cut(vertices, index, border);

  const lobes = { frontal: [], parietal: [], temporal: [], occipital: [] };
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.slice(i, i + 3);
    lobes[lobeOf(vertices[a].base.clone().add(vertices[b].base).add(vertices[c].base).divideScalar(3))].push(a, b, c);
  }
  const heart = V(0.13, 0.0, -0.05);
  return Object.fromEntries(Object.entries(lobes).map(([name, list]) => {
    // Edges used once lie on the border. From there the cut goes straight to the middle, like a slice of an orange.
    const edges = new Map();
    for (let i = 0; i < list.length; i += 3) {
      for (const [a, b] of [[list[i], list[i + 1]], [list[i + 1], list[i + 2]], [list[i + 2], list[i]]]) {
        if (!edges.delete(`${b} ${a}`)) edges.set(`${a} ${b}`, [a, b]);
      }
    }
    // The folded rim first, then a smooth face below it.
    const below = (v) => vertices[v].base.clone().lerp(heart, 0.2);
    const [rim, face] = [[], []];
    for (const [a, b] of edges.values()) {
      rim.push(vertices[b].at, vertices[a].at, below(a), vertices[b].at, below(a), below(b));
      for (const [from, to] of [[0, 0.5], [0.5, 1]]) {
        const [a1, b1, a2, b2] = [[a, from], [b, from], [a, to], [b, to]].map(([v, t]) => below(v).lerp(heart, t));
        face.push(b1, a1, a2);
        if (to < 1) face.push(b1, a2, b2);
      }
    }
    const solid = (points, mat) => {
      const geometry = mergeVertices(new THREE.BufferGeometry().setFromPoints(points.map((p) => V(p.x * side, p.y, p.z))), 1e-5);
      geometry.computeVertexNormals();
      return mesh(geometry, mat);
    };
    return [name, [mesh(surface(vertices, list, side), 'tissue'), solid(rim, 'tissue'), solid(face, 'tissue2')]];
  }));
}

const mix = (a, b, t) => a + (b - a) * t;

/** Two rounded halves covered in fine, almost level folds. */
function cerebellum() {
  const { points, index } = sphere(46);
  const at = points.map((d) => {
    const waist = 1 - 0.2 * Math.exp(-((d.x / 0.16) ** 2));
    const p = V(d.x * 0.53, d.y * 0.27 * waist, d.z * 0.34 * waist);
    const level = Math.atan2(p.y + 0.12 * Math.abs(p.x) ** 1.5, -p.z + 0.12);
    const ridge = Math.abs(Math.sin(level * 17 + 0.25 * Math.sin(p.x * 11)));
    return p.addScaledVector(d, -0.017 * (1 - ridge) ** 1.4);
  });
  const facing = normals(at, index);
  const object = mesh(surface(at.map((p, i) => ({ at: p, normal: facing[i] })), index, 1), 'tissue2', 0, -0.47, -0.56);
  object.rotation.x = 0.18;
  return object;
}

function stem() {
  const rings = [[0.02, 0.1], [0.15, 0.09], [0.17, 0.0], [0.2, -0.08], [0.215, -0.16], [0.2, -0.24], [0.155, -0.3], [0.135, -0.38], [0.13, -0.48], [0.105, -0.6], [0.09, -0.74], [0.085, -0.8], [0.01, -0.81]];
  const curve = new THREE.CatmullRomCurve3(rings.map(([r, y]) => V(r, y, 0)));
  const object = mesh(new THREE.LatheGeometry(curve.getPoints(48).map((p) => new THREE.Vector2(Math.max(p.x, 0.001), p.y)), 48), 'tissue2', 0, -0.26, -0.2);
  object.scale.set(1, 1, 0.92);
  object.rotation.x = 0.2;
  return object;
}

export default function build() {
  const ball = sphere(62);
  const right = half(ball, 1, 7);
  const left = half(ball, -1, 23);
  const model = group(
    ...['frontal', 'parietal', 'temporal', 'occipital'].map((name) => part(name, [0, 0, 0], ...right[name], ...left[name])),
    part('cerebellum', [0, 0, 0], cerebellum()), part('stem', [0, 0, 0], stem()),
  );
  // So many small folds need a stronger reduction than smooth shapes.
  model.userData.reduce = { ratio: 0.12, error: 0.006 };
  return model;
}
