import { CanvasTexture, Color, DoubleSide, MeshPhysicalMaterial, RepeatWrapping, type Material, type MeshPhysicalMaterialParameters } from 'three';

type Look = [color: number, roughness: number, metalness?: number, extra?: MeshPhysicalMaterialParameters];

const LOOKS: Record<string, Look> = {
  white: [0xeceded, 0.42, 0, { clearcoat: 0.25, clearcoatRoughness: 0.4 }],
  glass: [0x07090b, 0.08, 0, { clearcoat: 0.25, envMapIntensity: 0.15 }],
  lens: [0x2c4a63, 0.04, 0.3, { clearcoat: 1 }],
  lens2: [0x5a2740, 0.06, 0.3, { clearcoat: 1 }],
  ring: [0x6d747a, 0.3, 0.7],
  bezel: [0xc9cbcc, 0.3],
  seam: [0x3b3f42, 0.7],
  shell: [0x77777d, 0.4],
  foam: [0x55565c, 0.95],
  cloth: [0xe9eaeb, 0.92, 0, { bumpScale: 5, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new Color(0xffffff), emissive: new Color(0x2b2b2b) }],
  blue: [0x2a6f90, 0.42, 0, { clearcoat: 0.35, clearcoatRoughness: 0.35 }],
  grey: [0x7d8a90, 0.5, 0.1],
  steel: [0xaeb5b8, 0.3, 1],
  dark: [0x24282c, 0.5, 0.2],
  yellow: [0xd99a1c, 0.45],
  red: [0xc4281e, 0.38, 0, { clearcoat: 0.4, clearcoatRoughness: 0.3 }],
  green: [0x2f9e5b, 0.4],
  stone: [0x77736c, 0.95],
  cream: [0xf1f1ec, 0.5],
  gold: [0xd9a441, 0.32, 0.9],
  tissue: [0xc79a90, 0.5, 0, { clearcoat: 0.35, clearcoatRoughness: 0.45 }],
  tissue2: [0xb48a86, 0.55, 0, { clearcoat: 0.35, clearcoatRoughness: 0.45 }],
  rubber: [0x17191b, 0.85],
  screen: [0xffffff, 0.6],
};
export const MATERIAL_NAMES: readonly string[] = Object.keys(LOOKS);

/** The knitted pattern of the headset's straps. */
function ribs(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(size, size);
  for (let v = 0; v < size; v++) {
    for (let u = 0; u < size; u++) {
      const a = Math.sin((u / size) * Math.PI * 8);
      const b = 0.5 + 0.5 * Math.sin((v / size) * Math.PI * 16 + (a > 0 ? Math.PI : 0));
      const shade = 188 + 45 * Math.abs(a) * b + 22 * Math.abs(a);
      image.data.set([shade, shade, shade, 255], (v * size + u) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.anisotropy = 8;
  return texture;
}

const made = new Map<string, MeshPhysicalMaterial>();

/** The website's own look for a material name, or nothing when the name is unknown. */
export function material(name: string): Material | undefined {
  if (!Object.hasOwn(LOOKS, name)) return undefined;
  if (!made.has(name)) {
    const [color, roughness, metalness = 0, extra] = LOOKS[name]!;
    const result = new MeshPhysicalMaterial({ color, roughness, metalness, side: DoubleSide, name, ...extra });
    if (name === 'cloth') result.map = result.bumpMap = result.emissiveMap = ribs();
    made.set(name, result);
  }
  return made.get(name);
}
