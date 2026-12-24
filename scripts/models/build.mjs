// Writes the 3D models to public/models. Run with `npm run models`, or `npm run models -- headset` for one.
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, joinPrimitives, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

/** The parts the website moves. A model without one of them is refused. */
export const PARTS = {
  headset: ['plate', 'cameras', 'body', 'lenses', 'pad', 'strap'],
  loto: ['machine', 'fan', 'panel', 'lever', 'padlock', 'tag', 'start', 'lamp'],
  controller: ['controller'],
  brain: ['frontal', 'parietal', 'temporal', 'occipital', 'cerebellum', 'stem'],
  tugu: ['base', 'body', 'spire'],
  excavator: ['body', 'boom', 'stick', 'bucket', 'boom1ram', 'boom1rod', 'boom2ram', 'boom2rod', 'stickram', 'stickrod', 'bucketram', 'bucketrod'],
  diving: ['tank', 'regulator', 'mask'],
  // Only for still pictures; the website never loads it.
  phone: ['phone'],
};

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

function toDocument(id, model) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const materials = new Map();
  const material = (source) => {
    if (!materials.has(source.name)) {
      const { color, roughness, metalness } = source;
      materials.set(source.name, doc.createMaterial(source.name).setBaseColorFactor([color.r, color.g, color.b, 1]).setRoughnessFactor(roughness).setMetallicFactor(metalness).setDoubleSided(true));
    }
    return materials.get(source.name);
  };
  model.updateMatrixWorld(true);

  /** One node per named part; everything in it with the same material becomes one piece. */
  const convert = (part, parent) => {
    const node = doc.createNode(part.name || id);
    const inverse = part.matrixWorld.clone().invert();
    if (parent) {
      const place = parent.matrixWorld.clone().invert().multiply(part.matrixWorld);
      const [position, turn, size] = [part.position.clone(), part.quaternion.clone(), part.scale.clone()];
      place.decompose(position, turn, size);
      node.setTranslation(position.toArray()).setRotation(turn.toArray());
    }
    const pieces = new Map();
    const walk = (object) => {
      if (object !== part && object.userData.part) return void node.addChild(convert(object, part));
      if (object.isMesh) {
        const geometry = object.geometry.clone().applyMatrix4(inverse.clone().multiply(object.matrixWorld));
        const attribute = (name, type) => doc.createAccessor().setType(type).setArray(new Float32Array(geometry.attributes[name].array)).setBuffer(buffer);
        const count = geometry.attributes.position.count;
        const index = geometry.index ? new Uint32Array(geometry.index.array) : Uint32Array.from({ length: count }, (_, i) => i);
        const primitive = doc.createPrimitive().setMaterial(material(object.material)).setIndices(doc.createAccessor().setType('SCALAR').setArray(index).setBuffer(buffer))
          .setAttribute('POSITION', attribute('position', 'VEC3')).setAttribute('NORMAL', attribute('normal', 'VEC3'));
        if (object.material.name === 'cloth') primitive.setAttribute('TEXCOORD_0', attribute('uv', 'VEC2'));
        pieces.set(object.material.name, [...(pieces.get(object.material.name) ?? []), primitive]);
      }
      object.children.forEach(walk);
    };
    walk(part);
    if (pieces.size) {
      const mesh = doc.createMesh(part.name || id);
      for (const list of pieces.values()) mesh.addPrimitive(list.length > 1 ? joinPrimitives(list) : list[0]);
      // Compression moves and scales the node that holds the mesh, so the part itself keeps its turning point.
      node.addChild(doc.createNode().setMesh(mesh));
    }
    return node;
  };
  doc.createScene(id).addChild(convert(model, null));
  return doc;
}

async function finish(id, doc, out, { reduce }) {
  const names = doc.getRoot().listNodes().map((node) => node.getName());
  const missing = PARTS[id].filter((name) => !names.includes(name));
  if (missing.length) throw new Error(`${id}: these parts are missing: ${missing.join(', ')}`);
  await doc.transform(
    weld(),
    ...(reduce ? [simplify({ simplifier: MeshoptSimplifier, ...reduce })] : []),
    prune({ keepLeaves: true }), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );
  await io.write(out, doc);
  const triangles = doc.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives()).reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0);
  return { triangles, bytes: statSync(out).size };
}

/** Compresses a model built with kit.mjs and saves it. */
export const writeModel = (id, model, out = `public/models/${id}.glb`) =>
  finish(id, toDocument(id, model), out, { reduce: { ratio: 0.4, error: 0.0004, ...model.userData.reduce } });

if (import.meta.main) {
  mkdirSync('public/models', { recursive: true });
  const asked = process.argv.slice(2);
  const unknown = asked.filter((id) => !PARTS[id]);
  if (unknown.length) throw new Error(`Unknown model: ${unknown.join(', ')}. Choose from ${Object.keys(PARTS).join(', ')}`);
  for (const id of asked.length ? asked : Object.keys(PARTS)) {
    // The studio's own model wins over the one made with code.
    const own = `media-source/models/${id}.glb`;
    const { triangles, bytes } = existsSync(own)
      ? await finish(id, await io.read(own), `public/models/${id}.glb`, { reduce: null })
      : await writeModel(id, (await import(`./${id}.mjs`)).default());
    console.log(`${id}${existsSync(own) ? ' (studio model)' : ''}: ${triangles} triangles, ${Math.round(bytes / 1024)} KB`);
  }
}
