// A phone without a brand, for the pictures of AR projects. It lies on its back; the screen faces up.
import * as THREE from 'three';
import { cylinder, group, mesh, part } from './kit.mjs';

function slab(w, d, r, height, mat, y, bevel = 0.02) {
  const [x, z] = [w / 2 - bevel, d / 2 - bevel];
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -z).lineTo(x - r, -z).absarc(x - r, -z + r, r, -Math.PI / 2, 0);
  shape.lineTo(x, z - r).absarc(x - r, z - r, r, 0, Math.PI / 2);
  shape.lineTo(-x + r, z).absarc(-x + r, z - r, r, Math.PI / 2, Math.PI);
  shape.lineTo(-x, -z + r).absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 14 });
  const object = mesh(geometry, mat, 0, y + bevel, 0);
  object.rotation.x = -Math.PI / 2;
  return object;
}

export default function build() {
  return group(part('phone', [0, 0, 0],
    slab(1.5, 3.1, 0.2, 0.15, 'ring', 0.03, 0.035), slab(1.44, 3.04, 0.18, 0.02, 'glass', 0.172, 0.006), slab(1.36, 2.96, 0.15, 0.006, 'screen', 0.188, 0.002),
    cylinder(0.035, 0.035, 0.004, 'dark', 0, 0.196, -1.36, 28),
    slab(0.62, 0.62, 0.14, 0.05, 'dark', 0, 0.015).translateX(-0.36).translateY(1.12),
  ));
}
