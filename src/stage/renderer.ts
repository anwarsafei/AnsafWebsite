import {
  Color, CustomBlending, DirectionalLight, DoubleSide, FloatType, HalfFloatType, Mesh, MeshBasicMaterial, NeutralToneMapping, NoToneMapping,
  OneFactor, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
  WebGLRenderTarget, type HalfFloatType as Half, type FloatType as Full, type Ray,
} from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { LEVELS } from './quality';

export interface CameraView {
  eye: Vector3;
  look: Vector3;
  /** Moves the picture, as a part of its width and height. Positive values move it left and up. */
  shift: [number, number];
  /** How far around `look` objects cast shadows. */
  reach: number;
}

export interface StageRenderer {
  scene: Scene;
  camera: PerspectiveCamera;
  setView(view: CameraView): void;
  /** Where a point in the scene is on the canvas, in CSS pixels. */
  toScreen(point: Vector3): [number, number];
  /** The line of sight through a point on the canvas. */
  rayAt(x: number, y: number): Ray;
  /** Something changed: draw again and let the picture settle. */
  invalidate(): void;
  /** Keeps drawing while something moves. */
  setBusy(busy: boolean): void;
  setLevel(level: number): void;
  resize(): void;
  /** Pauses while the stage is out of sight. */
  setVisible(visible: boolean): void;
  dispose(): void;
}

interface Options {
  level: number;
  /** Phones use smaller shadows and fewer settling frames. */
  small: boolean;
  /** Refuse browsers that would draw without a graphics card. */
  hardwareOnly: boolean;
  /** Moves objects before a frame is drawn. Returns whether anything is still moving. */
  tick(now: number): boolean;
  onFrame(ms: number): void;
  onSettled(settled: boolean): void;
  onLost(): void;
}

const SCREEN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** An evenly spread sequence between 0 and 1. */
function halton(index: number, base: number): number {
  let result = 0;
  let f = 1;
  for (let i = index; i > 0; i = Math.floor(i / base)) {
    f /= base;
    result += f * (i % base);
  }
  return result;
}

/** Soft boxes around the stage, seen only as reflections. */
function studioLight(renderer: WebGLRenderer) {
  const scene = new Scene();
  scene.background = new Color(0x05070a);
  const panel = (w: number, h: number, x: number, y: number, z: number, color: number, strength: number) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  panel(9, 3, 0, 8, 3, 0xfffaf4, 8);
  panel(2, 9, -9, 2, 3, 0xfff0e0, 7);
  panel(1.4, 9, 9, 2, -2, 0xaedcf0, 9);
  panel(8, 1.2, 0, 3, 11, 0xffffff, 1.6);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(scene, 0.012);
  generator.dispose();
  return texture;
}

/** The dark wall with a faint glow behind the objects. */
function wall() {
  const mesh = new Mesh(
    new PlaneGeometry(90, 40),
    new ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; void main() {
        vec2 p = (vUv * vec2(90., 40.) - vec2(0., 3.5)) * vec2(.11, .17);
        gl_FragColor = vec4(mix(vec3(.0016, .0025, .0032), vec3(.0062, .0165, .0215), exp(-dot(p, p))), 1.);
      }`,
    }),
  );
  mesh.position.set(0, 0, -15);
  return mesh;
}

/** The floor: dark and, where the device can manage it, slightly blurred as a mirror. */
function floor(width: number, height: number) {
  const mirror = new Reflector(new PlaneGeometry(60, 60), {
    textureWidth: width,
    textureHeight: height,
    multisample: 0,
    shader: {
      name: 'StageFloor',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, jitter: { value: new Vector2() } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld; void main() {
        vUv = textureMatrix * vec4(position, 1.);
        vWorld = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 jitter; varying vec4 vUv; varying vec3 vWorld; void main() {
        vec4 at = vUv;
        at.xy += jitter * at.w;
        float glow = exp(-dot(vWorld.xz, vWorld.xz) * .03);
        gl_FragColor = vec4(texture2DProj(tDiffuse, at).rgb * .34 + vec3(.012, .015, .018) * glow, 1.);
      }`,
    },
  });
  const plain = new Mesh(
    new PlaneGeometry(60, 60),
    new ShaderMaterial({
      vertexShader: 'varying vec3 vWorld; void main() { vWorld = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 vWorld; void main() { gl_FragColor = vec4(vec3(.0025, .005, .0065) + vec3(.012, .015, .018) * exp(-dot(vWorld.xz, vWorld.xz) * .03), 1.); }',
    }),
  );
  mirror.rotation.x = plain.rotation.x = -Math.PI / 2;
  return { mirror, plain };
}

export function createRenderer(canvas: HTMLCanvasElement, options: Options): StageRenderer {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: options.hardwareOnly });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  scene.background = new Color(0x05080a);
  scene.environment = studioLight(renderer);
  scene.environmentIntensity = 0.55;
  scene.add(wall());
  const camera = new PerspectiveCamera(27, 1, 0.1, 80);

  const light = (color: number, strength: number, size: number) => {
    const result = new DirectionalLight(color, strength);
    result.shadow.mapSize.setScalar(size);
    result.shadow.normalBias = 0.012;
    result.shadow.bias = -0.0004;
    result.shadow.camera.near = 0.1;
    result.shadow.camera.far = 40;
    scene.add(result, result.target);
    return result;
  };
  const shadowSize = options.small ? 1024 : 2048;
  const key = light(0xfff2e4, 2.7, shadowSize);
  const sky = light(0xc4d8e6, 0.7, shadowSize);
  const rim = light(0xbfe4f2, 4.2, shadowSize);
  const warm = light(0xffa55c, 1.1, shadowSize);
  const lights = [key, sky, rim, warm];

  const { mirror, plain } = floor(2, 2);
  scene.add(mirror, plain);

  // A picture that stands still is drawn many times with tiny shifts, and the average becomes soft and sharp at once.
  const canAddFloats = renderer.extensions.has('EXT_float_blend') && renderer.extensions.has('EXT_color_buffer_float');
  const settleFrames = canAddFloats ? (options.small ? 48 : 96) : 24;
  const target = (type: typeof Half | typeof Full, samples: number) => new WebGLRenderTarget(2, 2, { type, samples });
  const drawn = target(HalfFloatType, 4);
  const sum = target(canAddFloats ? FloatType : HalfFloatType, 0);
  const add = new ShaderMaterial({
    uniforms: { picture: { value: drawn.texture } },
    vertexShader: SCREEN,
    fragmentShader: 'uniform sampler2D picture; varying vec2 vUv; void main() { gl_FragColor = vec4(min(texture2D(picture, vUv).rgb, vec3(12.)), 1.); }',
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    depthTest: false,
    depthWrite: false,
  });
  const show = new ShaderMaterial({
    uniforms: { picture: { value: sum.texture } },
    vertexShader: SCREEN,
    fragmentShader: `uniform sampler2D picture; varying vec2 vUv; void main() {
      vec4 total = texture2D(picture, vUv);
      gl_FragColor = vec4(total.rgb / total.a, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      // A little noise keeps the dark gradients free of visible steps.
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;
    }`,
    depthTest: false,
  });
  const screen = new Mesh(new PlaneGeometry(2, 2));
  screen.frustumCulled = false;
  const screenScene = new Scene().add(screen);
  const screenCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = (material: ShaderMaterial, to: WebGLRenderTarget | null) => {
    screen.material = material;
    renderer.setRenderTarget(to);
    renderer.render(screenScene, screenCamera);
  };

  let view: CameraView = { eye: new Vector3(0, 2, 12), look: new Vector3(0, 1.4, 0), shift: [0, 0], reach: 5.5 };
  let level = options.level;
  let width = 1;
  let height = 1;
  let settled = 0;
  let changed = true;
  let busy = false;
  let visible = true;
  let gone = false;
  let request = 0;
  let previous = 0;
  const right = new Vector3();
  const up = new Vector3();
  const seen = new Vector3();
  const caster = new Raycaster();

  /** Points the camera. The settling frames move it a tiny bit each time. */
  function aim(a = 0.5, b = 0.5, c = 0.5, d = 0.5, index = 0) {
    camera.position.copy(view.eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(view.look);
    if (index) {
      const lens = Math.sqrt(a) * 0.045;
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      camera.position.addScaledVector(right, lens * Math.cos(b * Math.PI * 2)).addScaledVector(up, lens * Math.sin(b * Math.PI * 2));
      camera.lookAt(view.look);
    }
    camera.setViewOffset(width, height, view.shift[0] * width + c - 0.5, view.shift[1] * height + d - 0.5, width, height);
    camera.updateMatrixWorld();
  }

  function draw(index: number) {
    const [a, b, c, d] = [2, 3, 5, 7].map((base) => (index ? halton(index, base) : 0.5)) as [number, number, number, number];
    aim(a, b, c, d, index);

    const angle = a * Math.PI * 2;
    const lean = index ? Math.sqrt(b) * 0.97 : 0;
    key.position.set(-5 + (a - 0.5) * 2.9, 4.5 + (c - 0.5) * 1.8, 6 + (b - 0.5) * 2.9);
    sky.position.set(Math.cos(angle) * lean, Math.sqrt(1 - lean * lean), Math.sin(angle) * lean).multiplyScalar(10);
    rim.position.set(6, 3.5, -6);
    warm.position.set(-6, 2, -6);
    for (const each of lights) {
      each.position.setLength(18).add(view.look);
      each.target.position.copy(view.look);
      if (each.shadow.camera.right !== view.reach) {
        Object.assign(each.shadow.camera, { left: -view.reach, right: view.reach, top: view.reach, bottom: -view.reach });
        each.shadow.camera.updateProjectionMatrix();
      }
    }
    (mirror.material as ShaderMaterial).uniforms.jitter!.value.set((c - 0.5) * 0.008, (b - 0.5) * 0.03);

    renderer.toneMapping = NoToneMapping;
    renderer.setRenderTarget(drawn);
    renderer.render(scene, camera);
    if (index === 0) {
      renderer.setRenderTarget(sum);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
    }
    renderer.autoClear = false;
    pass(add, sum);
    renderer.autoClear = true;
    renderer.toneMapping = NeutralToneMapping;
    pass(show, null);
  }

  function loop(now: number) {
    request = 0;
    if (gone || !visible) return;
    const moving = options.tick(now) || busy;
    if (moving || changed) {
      if (settled >= settleFrames) options.onSettled(false);
      settled = 0;
      changed = false;
    }
    if (settled < settleFrames) draw(settled++);
    if (previous) options.onFrame(now - previous);
    previous = now;
    if (moving || settled < settleFrames) schedule();
    else {
      previous = 0;
      options.onSettled(true);
    }
  }

  function schedule() {
    if (!request && !gone && visible) request = requestAnimationFrame(loop);
  }

  function invalidate() {
    changed = true;
    schedule();
  }

  function resize() {
    const box = canvas.parentElement!.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = Math.round(box.width);
    height = Math.round(box.height);
    const { dpr, shadows, mirror: reflects } = LEVELS[level]!;
    const ratio = Math.min(window.devicePixelRatio || 1, dpr);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    drawn.setSize(w, h);
    sum.setSize(w, h);
    const share = options.small ? 0.75 : 1;
    mirror.getRenderTarget().setSize(Math.round(width * share), Math.round(height * share));
    mirror.visible = reflects;
    plain.visible = !reflects;
    lights.forEach((each, i) => (each.castShadow = i < shadows));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    invalidate();
  }

  function lost(event: Event) {
    event.preventDefault();
    if (!gone) options.onLost();
  }
  canvas.addEventListener('webglcontextlost', lost);
  resize();

  return {
    scene,
    camera,
    setView(next) {
      view = next;
      invalidate();
    },
    toScreen(point) {
      aim();
      const { x, y } = seen.copy(point).project(camera);
      return [((x + 1) / 2) * width, ((1 - y) / 2) * height];
    },
    rayAt(x, y) {
      aim();
      caster.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
      return caster.ray;
    },
    invalidate,
    setBusy(next) {
      busy = next;
      schedule();
    },
    setLevel(next) {
      level = next;
      resize();
    },
    resize,
    setVisible(next) {
      visible = next;
      previous = 0;
      schedule();
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(request);
      canvas.removeEventListener('webglcontextlost', lost);
      drawn.dispose();
      sum.dispose();
      mirror.dispose();
      renderer.dispose();
    },
  };
}
