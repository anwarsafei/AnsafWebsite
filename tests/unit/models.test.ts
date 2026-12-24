import { existsSync, statSync } from 'node:fs';
import { NodeIO, type Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { expect, test } from 'vitest';
import { MATERIAL_NAMES } from '../../scripts/models/kit.mjs';

const LIMITS: Record<string, number> = { headset: 60_000, loto: 35_000, controller: 12_000, brain: 45_000, tugu: 30_000, excavator: 45_000, diving: 35_000, phone: 12_000 };
const PARTS: Record<string, string[]> = {
  headset: ['plate', 'cameras', 'body', 'lenses', 'pad', 'strap'],
  loto: ['machine', 'fan', 'panel', 'lever', 'padlock', 'tag', 'start', 'lamp'],
  controller: ['controller'],
  brain: ['frontal', 'parietal', 'temporal', 'occipital', 'cerebellum', 'stem'],
  tugu: ['base', 'body', 'spire'],
  excavator: ['body', 'boom', 'stick', 'bucket'],
  diving: ['tank', 'regulator', 'mask'],
  phone: ['phone'],
};

/** A studio model may bring its own materials and proportions. */
const studio = (id: string) => existsSync(`media-source/models/${id}.glb`);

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
  if (!studio(id)) for (const name of materials) expect(MATERIAL_NAMES).toContain(name);
});

test.skipIf(studio('loto'))('the lever, padlock, button and fan turn around their own hinge', async () => {
  const { origin } = await read('loto');
  const hinge = (name: string) => origin(name).map((n) => Number(n.toFixed(2)));
  expect(hinge('lever')).toEqual([3.18, 1.9, 0.8]);
  expect(hinge('padlock')).toEqual([2.51, 1.63, 0.84]);
  expect(hinge('start')).toEqual([2.51, 2.07, 0.79]);
  expect(hinge('fan')).toEqual([-1, 1.02, 0]);
});

test('all models together stay within the agreed limits', async () => {
  const onStage = await Promise.all(Object.keys(LIMITS).filter((id) => !['controller', 'phone'].includes(id)).map(read));
  expect(onStage.reduce((sum, { triangles }) => sum + triangles, 0)).toBeLessThanOrEqual(250_000);
  expect(onStage.reduce((sum, { bytes }) => sum + bytes, 0)).toBeLessThan(5_000_000);
});

test('the website has a material for every name the models use', async () => {
  const { MATERIAL_NAMES: known, material } = await import('../../src/stage/materials');
  expect([...known].sort()).toEqual([...MATERIAL_NAMES].sort());
  expect(material('not-a-material')).toBeUndefined();
});
