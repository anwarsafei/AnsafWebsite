// Draws one object in the dark studio, for scripts/stills/make.mjs. It uses the same light and materials as the stage.
import { Box3, CanvasTexture, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, SRGBColorSpace, Vector3 } from 'three';
import { material } from '../../src/stage/materials';
import { loadModel } from '../../src/stage/models';
import { createRenderer } from '../../src/stage/renderer';

/** Scales a model to a size, stands it at a place and turns it. */
async function placed(id: string, size: number, at: [number, number, number], turn: [number, number, number] = [0, 0, 0]) {
  // A copy, because one picture may show the same object twice.
  const model = (await loadModel(id)).clone();
  const box = new Box3().setFromObject(model, true);
  const middle = box.getCenter(new Vector3());
  const scale = size / Math.max(...box.getSize(new Vector3()).toArray());
  model.scale.setScalar(scale);
  model.position.set(-middle.x, -middle.y, -middle.z).multiplyScalar(scale);
  const holder = new Group().add(model);
  holder.rotation.set(...turn, 'YXZ');
  const outer = new Group().add(holder);
  const low = new Box3().setFromObject(outer, true).min.y;
  outer.position.set(at[0], at[1] - low, at[2]);
  return outer;
}

function plinth(height: number, radius = 1.15) {
  const mesh = new Mesh(new CylinderGeometry(radius, radius, height, 128), material('dark'));
  mesh.position.y = height / 2;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** The phone's screen: a calm glow, as if it shows the room. */
function lit(phone: Group) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const context = canvas.getContext('2d')!;
  const fill = context.createLinearGradient(0, 0, 0, 128);
  fill.addColorStop(0, '#0d3a46');
  fill.addColorStop(1, '#3f8e98');
  context.fillStyle = fill;
  context.fillRect(0, 0, 64, 128);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const screen = new MeshPhysicalMaterial({ color: 0x0a1c22, roughness: 0.12, emissive: 0x2f7f8c, emissiveIntensity: 0.55, clearcoat: 1 });
  phone.traverse((object) => {
    if (object instanceof Mesh && object.material === material('screen')) object.material = screen;
  });
  return phone;
}

interface Picture {
  things: Group[];
  /** Direction, distance and height of the camera, and the height it looks at. */
  from: [number, number, number];
  look: [number, number, number];
}

const PICTURES: Record<string, () => Promise<Picture>> = {
  'headset-1': async () => ({ things: [new Group().add(plinth(0.5)), await placed('headset', 2.7, [0, 0.56, 0], [0, 0.6, 0])], from: [0, 1.95, 7.3], look: [0, 0.98, 0] }),
  'headset-2': async () => ({
    things: [await placed('headset', 2.35, [0.1, 0.02, -0.45], [0, -0.6, 0]), await placed('controller', 0.95, [-1.5, 0.02, 0.7], [0.12, 0.65, 0]), await placed('controller', 0.95, [1.45, 0.02, 0.85], [0.12, -0.6, 0])],
    from: [0, 2.4, 7.6], look: [0, 0.5, 0.2],
  }),
  loto: async () => ({ things: [await placed('loto', 3.6, [0, 0, 0], [0, 0.42, 0])], from: [0, 1.9, 7.7], look: [0, 0.95, 0] }),
  brain: async () => ({ things: [new Group().add(plinth(0.45, 1)), await placed('brain', 2.15, [0, 0.62, 0], [0, -0.95, 0])], from: [0, 2.1, 7], look: [0, 1.2, 0] }),
  tugu: async () => ({ things: [await placed('tugu', 3.1, [0, 0, 0], [0, -0.5, 0])], from: [0, 1.4, 8], look: [0, 1.42, 0] }),
  excavator: async () => ({ things: [await placed('excavator', 4, [0, 0, 0], [0, -0.45, 0])], from: [0, 1.7, 8.7], look: [0, 1.12, 0] }),
  diving: async () => ({ things: [await placed('diving', 2.7, [0, 0, 0], [0, 0.4, 0])], from: [0, 1.9, 7.4], look: [0, 1.18, 0] }),
  'phone-1': async () => ({ things: [lit(await placed('phone', 2.9, [0, 0.02, 0.1], [0, 0.95, 0])), await placed('tugu', 2.1, [0, 0.2, 0.1], [0, 0.35, 0])], from: [0, 2.9, 7], look: [0, 0.98, 0] }),
  'phone-2': async () => ({ things: [lit(await placed('phone', 3.1, [0, 0.02, 0], [0, -0.5, 0])), await placed('tugu', 2.2, [0, 0.2, -0.1], [0, -0.75, 0])], from: [0, 1.75, 7], look: [0, 1.05, 0] }),
};
export const KINDS = Object.keys(PICTURES);

/** Fills the page with one picture and waits until it has settled. */
export async function draw(kind: string) {
  document.body.innerHTML = '<div style="position:fixed;inset:0"><canvas style="width:100%;height:100%;display:block"></canvas></div>';
  const { things, from, look } = await PICTURES[kind]!();
  let ready = () => {};
  const settled = new Promise<void>((resolve) => (ready = resolve));
  const stage = createRenderer(document.querySelector('canvas')!, {
    level: 0, small: false, hardwareOnly: false, tick: () => false, onFrame() {}, onSettled: (done) => done && ready(), onLost() {},
  });
  stage.scene.add(...things);
  stage.setView({ eye: new Vector3(...from), look: new Vector3(...look), shift: [0, 0], reach: 3.6 });
  await settled;
}
