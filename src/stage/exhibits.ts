import type { UiKey } from '../i18n/ui';

export type ExhibitId = 'headset' | 'loto' | 'brain' | 'tugu' | 'excavator' | 'diving';

/** A part that the slider moves. */
export interface Part {
  node: string;
  /** Its name beside the opened object. */
  label?: UiKey;
  /** How far it moves when fully open, in units of the stage, so the units of the model do not matter. */
  move?: [number, number, number];
  /** How far it turns around its joint when fully open, in radians. */
  bend?: number;
}

export interface Exhibit {
  id: ExhibitId;
  /** The project it leads to. The headset stands for VR work in general. */
  slug?: string;
  name: UiKey;
  /** Place on the ring behind the headset, in degrees. 0 is closest to the visitor. */
  angle: number;
  /** How far it is turned towards the visitor, in radians. */
  yaw: number;
  /** The model is scaled to fit this width and height, so another model can take its place. */
  fit: [number, number];
  /** Height above the floor. Anything above the floor stands on a plinth. */
  lift: number;
  /** The words beside the slider. Nothing when the object does something else, like the lockout task. */
  slider?: UiKey;
  parts: readonly Part[];
  /** Extra turn while it opens, so that no part hides behind another. */
  openYaw?: number;
  /** Hydraulic cylinders: each pair always points at each other. */
  links?: readonly (readonly [string, string])[];
}

export const EXHIBITS: readonly Exhibit[] = [
  {
    id: 'headset', name: 'exhibit.headset', angle: 0, yaw: 0.56, fit: [2.35, 1.6], lift: 0.74, slider: 'stage.apart', openYaw: 0.5,
    parts: [
      { node: 'plate', label: 'part.plate', move: [0, 0, 0.985] },
      { node: 'cameras', label: 'part.cameras', move: [0, 0, 0.49] },
      { node: 'body' },
      { node: 'lenses', label: 'part.lenses', move: [0, 0, -0.755] },
      { node: 'pad', label: 'part.pad', move: [0, 0, -1.13] },
      { node: 'strap', move: [0, 0, -1.45] },
    ],
  },
  { id: 'loto', slug: 'vr-loto-training', name: 'exhibit.loto', angle: -50, yaw: 0.42, fit: [3.1, 2.2], lift: 0, parts: [] },
  {
    id: 'tugu', slug: 'jogja-world-heritage', name: 'exhibit.tugu', angle: 50, yaw: -0.5, fit: [1.7, 2.9], lift: 0, slider: 'stage.apart',
    parts: [
      { node: 'base', label: 'part.base' },
      { node: 'body', label: 'part.body', move: [0, 0.34, 0] },
      { node: 'spire', label: 'part.spire', move: [0, 0.65, 0] },
    ],
  },
  {
    id: 'brain', slug: 'ar-brain', name: 'exhibit.brain', angle: 122, yaw: -0.95, fit: [1.9, 1.6], lift: 0.8, slider: 'stage.apart',
    parts: [
      { node: 'frontal', label: 'part.frontal', move: [0, 0.44, 0.53] },
      { node: 'parietal', label: 'part.parietal', move: [0, 0.835, -0.09] },
      { node: 'temporal', label: 'part.temporal', move: [0, 0.105, 0.175] },
      { node: 'occipital', label: 'part.occipital', move: [0, 0.395, -0.57] },
      { node: 'cerebellum', label: 'part.cerebellum', move: [0, -0.045, -0.44] },
      { node: 'stem', label: 'part.stem', move: [0, -0.105, 0] },
    ],
  },
  {
    id: 'diving', slug: 'vr-diving', name: 'exhibit.diving', angle: 180, yaw: 0.4, fit: [2, 2.1], lift: 0.4, slider: 'stage.apart',
    parts: [
      { node: 'tank', label: 'part.tank' },
      { node: 'regulator', label: 'part.regulator', move: [0.095, 0.53, 0.24] },
      { node: 'mask', label: 'part.mask', move: [0.625, 0.095, 0.19] },
    ],
  },
  {
    id: 'excavator', slug: 'vr-excavator', name: 'exhibit.excavator', angle: 238, yaw: -0.45, fit: [3.6, 2.4], lift: 0, slider: 'stage.arm',
    parts: [{ node: 'boom', bend: 0.3 }, { node: 'stick', bend: 0.75 }, { node: 'bucket', bend: 0.7 }],
    links: [['boom1ram', 'boom1rod'], ['boom2ram', 'boom2rod'], ['stickram', 'stickrod'], ['bucketram', 'bucketrod']],
  },
];
