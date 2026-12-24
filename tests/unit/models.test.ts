import { statSync } from 'node:fs';
import { NodeIO, type Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { expect, test } from 'vitest';
import { MATERIAL_NAMES } from '../../scripts/models/kit.mjs';

const LIMITS: Record<string, number> = { headset: 60_000, loto: 35_000 };
const PARTS: Record<string, string[]> = {
  headset: ['plate', 'cameras', 'body', 'lenses', 'pad', 'strap'],
  loto: ['machine', 'fan', 'panel', 'lever', 'padlock', 'tag', 'start', 'lamp'],
};

async function read(id: string) {
  await MeshoptDecoder.ready;
  const file = `public/models/${id}.glb`;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const root = (await io.read(file)).getRoot();
  const nodes = new Map<string, Node>(root.listNodes().map((node) => [node.getName(), node]));
  const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
  return {
    parts: [...nodes.keys()],
    origin: (name: string) => nodes.get(name)!.getWorldTranslation(),
    triangles: primitives.reduce((sum, p) => sum + p.getIndices()!.getCount() / 3, 0),
    materials: root.listMaterials().map((material) => material.getName()),
    bytes: statSync(file).size,
  };
}

test.each(Object.keys(LIMITS))('%s has its named parts and stays light', async (id) => {
  const { parts, triangles, materials, bytes } = await read(id);
  expect(parts).toEqual(expect.arrayContaining(PARTS[id]!));
  expect(triangles).toBeLessThanOrEqual(LIMITS[id]!);
  expect(bytes).toBeLessThan(600_000);
  for (const name of materials) expect(MATERIAL_NAMES).toContain(name);
});

test('the lever, padlock, button and fan turn around their own hinge', async () => {
  const { origin } = await read('loto');
  const hinges = ['lever', 'padlock', 'start', 'fan'].map((name) => origin(name).map((n) => n.toFixed(2)).join());
  expect(new Set(hinges).size).toBe(4);
  expect(hinges).not.toContain('0.00,0.00,0.00');
});

test('the website has a material for every name the models use', async () => {
  const { MATERIAL_NAMES: known, material } = await import('../../src/stage/materials');
  expect([...known].sort()).toEqual([...MATERIAL_NAMES].sort());
  expect(material('not-a-material')).toBeUndefined();
});
