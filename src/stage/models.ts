import { Mesh, type Group, type Material } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { withBase } from '../lib/base';
import { material } from './materials';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const loaded = new Map<string, Promise<Group>>();

/** Loads public/models/<id>.glb once. Its named parts can be found with getObjectByName. */
export function loadModel(id: string): Promise<Group> {
  if (!loaded.has(id)) {
    const model = loader.loadAsync(withBase(`/models/${id}.glb`)).then(({ scene }) => {
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.castShadow = object.receiveShadow = true;
        // Studio models may bring their own materials; those stay as they are.
        object.material = material((object.material as Material).name) ?? object.material;
      });
      return scene;
    });
    model.catch(() => loaded.delete(id));
    loaded.set(id, model);
  }
  return loaded.get(id)!;
}
