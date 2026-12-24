// A VR controller for the right hand, seen during the lockout task. The tip points away from the viewer, along -z.
import * as THREE from 'three';
import { box, cylinder, group, mesh, part } from './kit.mjs';

/** A soft rounded body through rings of [z, y, half width, half height]. */
function body(rings, mat, sides = 40) {
  const curve = new THREE.CatmullRomCurve3(rings.map(([z, y, w]) => new THREE.Vector3(w, y, z)));
  const heights = new THREE.CatmullRomCurve3(rings.map(([z, y, , h]) => new THREE.Vector3(h, y, z)));
  const steps = 40;
  const positions = [];
  const index = [];
  for (let i = 0; i <= steps; i++) {
    const p = curve.getPoint(i / steps);
    const h = Math.max(heights.getPoint(i / steps).x, 0.001);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      positions.push(Math.max(p.x, 0.001) * Math.cos(a), p.y + h * Math.sin(a), p.z);
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      index.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return mesh(geometry, mat);
}

export default function build() {
  // The handle slopes down towards the viewer; the head on top holds the stick and two buttons.
  const handle = body([[0.02, 0.02, 0.05, 0.05], [0.05, 0.02, 0.15, 0.15], [0.22, -0.04, 0.165, 0.17], [0.5, -0.19, 0.15, 0.155], [0.8, -0.36, 0.14, 0.145], [0.98, -0.46, 0.115, 0.12], [1.05, -0.5, 0.02, 0.02]], 'white');
  const head = body([[-0.36, 0.05, 0.02, 0.01], [-0.33, 0.055, 0.12, 0.075], [-0.2, 0.07, 0.225, 0.12], [0, 0.07, 0.265, 0.13], [0.18, 0.045, 0.22, 0.125], [0.32, 0, 0.13, 0.1], [0.38, -0.02, 0.02, 0.02]], 'white');
  const face = cylinder(0.215, 0.225, 0.03, 'dark', 0, 0.193, -0.03, 56);
  face.scale.z = 1.12;
  const top = group(
    face,
    cylinder(0.075, 0.085, 0.02, 'rubber', -0.075, 0.212, -0.09, 40),
    cylinder(0.035, 0.045, 0.06, 'rubber', -0.075, 0.24, -0.09, 24),
    cylinder(0.068, 0.06, 0.028, 'rubber', -0.075, 0.278, -0.09, 40),
    cylinder(0.036, 0.036, 0.025, 'shell', 0.085, 0.215, -0.045, 32),
    cylinder(0.036, 0.036, 0.025, 'shell', 0.06, 0.215, 0.06, 32),
    cylinder(0.02, 0.02, 0.02, 'shell', -0.07, 0.213, 0.09, 24),
  );
  top.rotation.x = 0.1;
  const trigger = box(0.17, 0.22, 0.13, 'dark', 0, -0.06, -0.24, 0.055);
  trigger.rotation.x = -0.45;
  const grip = box(0.05, 0.13, 0.3, 'dark', -0.145, -0.12, 0.36, 0.024);
  grip.rotation.x = 0.5;
  return group(part('controller', [0, 0, 0], handle, head, top, trigger, grip));
}
