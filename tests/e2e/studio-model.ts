import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

/** The same model drawn in other units, as another modelling program would save it. */
export async function inOtherUnits(id: string, factor: number): Promise<Buffer> {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.read(`public/models/${id}.glb`);
  const times = ([x, y, z]: [number, number, number]): [number, number, number] => [x * factor, y * factor, z * factor];
  for (const node of doc.getRoot().listNodes()) {
    node.setTranslation(times(node.getTranslation()));
    if (node.getMesh()) node.setScale(times(node.getScale()));
  }
  return Buffer.from(await io.writeBinary(doc));
}
