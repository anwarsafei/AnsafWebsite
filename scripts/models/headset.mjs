// A VR headset close to a real Meta Quest 3, without any logo. x: width, y: up, z: towards the viewer.
import * as THREE from 'three';
import { cylinder, group, loft, mesh, part, pill, pillRing, ribbon, seat, surfaceAt } from './kit.mjs';

const half = Math.PI / 2;

export default function build() {
  // Front cover: a gently domed face with a tight edge.
  const face = [{ f: 0.0005, d: 0.15, z: 0.135 }];
  for (let i = 1; i <= 22; i++) {
    const f = i / 22;
    face.push({ f: f * 0.985, d: 0.15, z: 0.135 - 0.075 * f ** 3.2, dy: 0.06 * f });
  }
  face.push({ d: 0.143, z: 0.045, dy: 0.06 }, { d: 0.136, z: 0.022, dy: 0.06 }, { d: 0.135, z: -0.02, dy: 0.06 });
  const cover = loft(face, 'white');

  // Camera pills.
  const cameras = [];
  for (const x of [-0.74, 0, 0.74]) {
    const at = surfaceAt(cover, [x, -0.2, 3], [0, 0, -1]);
    cameras.push(seat(pillRing(0.335, 0.71, 0.013, 'bezel'), at, 0.003), seat(pill(0.318, 0.692, 0.006, 'glass'), at, -0.004));
    const camera = (y, r, lens) => {
      const dome = mesh(new THREE.SphereGeometry(r * 0.52, 32, 16, 0, 6.3, 0, 1.2), lens, 0, y, 0.004);
      dome.rotation.x = half;
      dome.scale.y = 0.35;
      cameras.push(seat(group(
        mesh(new THREE.RingGeometry(r * 0.98, r * 1.16, 48), 'ring', 0, y, 0.015),
        mesh(new THREE.CircleGeometry(r, 48), 'dark', 0, y, 0.0115),
        mesh(new THREE.RingGeometry(r * 0.5, r * 0.62, 48), 'ring', 0, y, 0.0185),
        dome,
      ), at, 0.003));
    };
    if (x) {
      camera(0.15, 0.115, 'lens');
      camera(-0.16, 0.1, 'lens2');
    } else {
      camera(0.17, 0.06, 'lens2');
      cameras.push(seat(mesh(new THREE.CircleGeometry(0.1, 40), 'dark', 0, -0.12, 0.0115), at, 0.003));
    }
  }

  // Body: the white band, the dark facial interface and what shows when the cover is off.
  const groove = loft([{ d: 0.136, z: 0, dy: 0.06 }, { d: 0.136, z: -0.045, dy: 0.06 }, { d: 0.116, z: -0.045, dy: 0.06 }, { d: 0.116, z: 0, dy: 0.06 }], 'seam');
  const band = loft([
    { d: 0.121, z: -0.05, dy: 0.06 }, { d: 0.119, z: 0.006, dy: 0.058 }, { d: 0.11, z: 0.014, dy: 0.055 }, { d: 0.085, z: 0, dy: 0.043 },
    { d: 0.052, z: -0.045, dy: 0.024 }, { d: 0.02, z: -0.125, dy: 0.008, no: 0.09 }, { z: -0.25, no: 0.17, w: 0.5 }, { z: -0.38, no: 0.24, w: 0.46 },
    { d: 0.012, z: -0.52, no: 0.29, w: 0.44 }, { d: 0.035, z: -0.6, no: 0.31, w: 0.44 }, { d: 0.07, z: -0.625, no: 0.31, w: 0.44 }, { d: 0.13, z: -0.6, no: 0.31, w: 0.44 },
  ], 'white');
  const inside = loft([{ f: 0.0005, d: 0.13, z: -0.07 }, { f: 0.5, d: 0.13, z: -0.07, dy: 0.03 }, { d: 0.13, z: -0.07, dy: 0.06 }], 'seam');
  const shell = loft([
    { d: 0.07, z: -0.54, no: 0.33, dy: -0.01, w: 0.44 }, { d: 0.08, z: -0.7, no: 0.4, dy: -0.08, w: 0.43 },
    { d: 0.12, z: -1, no: 0.52, dy: -0.18, k: 0.1, w: 0.42 }, { d: 0.18, z: -1.34, no: 0.62, dy: -0.25, k: 0.13, w: 0.42 },
  ], 'shell');
  const back = mesh(new THREE.CircleGeometry(1, 64), 'shell', 0, -0.05, -0.86);
  back.scale.set(1.5, 0.68, 1);
  back.rotation.y = Math.PI;
  const body = [groove, band, inside, shell, back];
  for (const [x, y, w, h] of [[-0.85, 0.3, 0.7, 0.3], [0.15, 0.42, 0.9, 0.22], [0.95, 0.15, 0.4, 0.62], [-0.2, -0.45, 1.3, 0.16], [-1.15, -0.2, 0.3, 0.4]]) {
    const chip = pill(h > w ? w : h, h > w ? h : w, 0.02, 'dark');
    if (w >= h) chip.rotation.z = half;
    body.push(seat(chip, surfaceAt(inside, [x, y, 3], [0, 0, -1])));
  }
  for (const s of [-1, 1]) {
    const sideCamera = group(cylinder(0.088, 0.088, 0.03, 'bezel', 0, 0, 0, 48), cylinder(0.074, 0.074, 0.034, 'glass', 0, 0, 0, 48), mesh(new THREE.SphereGeometry(0.036, 24, 16), 'lens', 0, 0.008, 0));
    sideCamera.rotation.x = half;
    body.push(seat(sideCamera, surfaceAt(band, [s * 4, -0.3, -0.62], [-s, 0, 0.02])));
    body.push(ribbon([[s * 1.74, 0.1, -0.6, 0.9, 0, 1, 0], [s * 1.81, 0.11, -0.95, 0.8, 0, 1, 0], [s * 1.88, 0.09, -1.32, 0.6, 0, 1, 0]], 'white', 0.13, 60));
    const pin = cylinder(0.04, 0.04, 0.02, 'seam', s * 1.985, 0.22, -1);
    pin.rotation.z = half;
    body.push(pin);
  }
  // Volume and power buttons lie flush with the underside, outlined by a thin gap.
  const low = (x) => surfaceAt(band, [x, -0.862, 3], [0, 0, -1]);
  const flat = (object) => {
    object.rotation.z = half;
    return group(object);
  };
  body.push(seat(flat(pill(0.088, 0.5, 0.012, 'white', 0.01)), low(-0.98), -0.018), seat(flat(pillRing(0.1, 0.515, 0.005, 'seam')), low(-0.98), 0.002));
  body.push(seat(flat(pill(0.085, 0.24, 0.012, 'bezel', 0.01)), low(0.62), -0.018), seat(flat(pillRing(0.1, 0.26, 0.005, 'seam')), low(0.62), 0.002));
  for (let i = 0; i < 3; i++) body.push(seat(mesh(new THREE.CircleGeometry(0.02, 20), 'seam'), low(-0.5 + i * 0.09), 0.004));

  const lenses = [-1, 1].flatMap((s) => {
    const barrel = cylinder(0.42, 0.46, 0.24, 'dark', s * 0.6, 0, -0.98);
    barrel.rotation.x = half;
    const glass = mesh(new THREE.SphereGeometry(0.41, 48, 24, 0, 6.3, 0, 0.7), 'lens', s * 0.6, 0, -0.8);
    glass.rotation.x = -half;
    return [barrel, glass];
  });

  const pad = loft([
    { d: 0.17, z: -1.32, no: 0.62, dy: -0.25, k: 0.13, w: 0.42 }, { d: 0.135, z: -1.37, no: 0.64, dy: -0.26, k: 0.135, w: 0.45 },
    { d: 0.12, z: -1.48, no: 0.66, dy: -0.27, k: 0.15, w: 0.44 }, { d: 0.15, z: -1.6, no: 0.68, dy: -0.27, k: 0.165, w: 0.43 },
    { d: 0.25, z: -1.64, no: 0.68, dy: -0.25, k: 0.17, w: 0.42 }, { d: 0.37, z: -1.54, no: 0.68, dy: -0.22, k: 0.17, w: 0.42 },
    { d: 0.42, z: -0.9, no: 0.6, dy: -0.1, k: 0.12, w: 0.42 },
  ], 'foam');

  // Side straps, back pad and the split top strap.
  const strap = [ribbon([[0, 0.84, -0.44, 0.6, 1, 0, 0], [0, 1.13, -0.72, 0.6, 1, 0, 0], [0, 1.36, -1.2, 0.58, 1, 0, 0], [0, 1.45, -1.75, 0.56, 1, 0, 0], [0, 1.43, -2, 0.5, 1, 0, 0]], 'cloth', 0.05, 120)];
  for (const s of [-1, 1]) {
    strap.push(
      ribbon([[s * 1.885, 0.2, -0.66, 0.84, 0, 1, -0.12], [s * 1.965, 0.13, -1.12, 0.86, 0, 1, -0.12], [s * 1.985, -0.02, -1.85, 0.7, 0, 1, -0.14], [s * 1.66, -0.25, -2.72, 0.54, 0, 1, 0], [s * 1.1, -0.45, -3.3, 0.52, 0, 1, 0.08], [s * 0.42, -0.48, -3.56, 0.56, 0, 1, 0.1], [0, -0.49, -3.6, 0.58, 0, 1, 0.1]], 'cloth', 0.05, 220),
      ribbon([[s * 0.05, 1.44, -1.72, 0.4, 1, 0, 0], [s * 0.24, 1.42, -2.15, 0.36, 1, 0, 0], [s * 0.62, 1.1, -2.75, 0.33, 1, 0.2 * s, 0], [s * 0.92, 0.5, -3.15, 0.33, 1, 0.35 * s, 0], [s * 1.02, -0.18, -3.34, 0.36, 1, 0.3 * s, 0]], 'cloth', 0.045, 130),
    );
  }

  return group(
    part('plate', [0, 0, 0], cover),
    part('cameras', [0, -0.2, 0.1], ...cameras),
    part('body', [0, 0, -0.5], ...body),
    part('lenses', [0, 0, -0.98], ...lenses),
    part('pad', [0, -0.2, -1.5], pad),
    part('strap', [0, 0.4, -2], ...strap),
  );
}
