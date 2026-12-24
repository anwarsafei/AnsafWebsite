import type { UiKey } from '../i18n/ui';

export type ExhibitId = 'headset' | 'loto' | 'brain' | 'tugu' | 'excavator' | 'diving';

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
}

export const EXHIBITS: readonly Exhibit[] = [
  { id: 'headset', name: 'exhibit.headset', angle: 0, yaw: 0.56, fit: [2.35, 1.6], lift: 0.74 },
  { id: 'loto', slug: 'vr-loto-training', name: 'exhibit.loto', angle: -50, yaw: 0.42, fit: [3.1, 2.2], lift: 0 },
  { id: 'tugu', slug: 'jogja-world-heritage', name: 'exhibit.tugu', angle: 50, yaw: -0.5, fit: [1.7, 2.9], lift: 0 },
  { id: 'brain', slug: 'ar-brain', name: 'exhibit.brain', angle: 122, yaw: -0.7, fit: [1.9, 1.6], lift: 0.8 },
  { id: 'diving', slug: 'vr-diving', name: 'exhibit.diving', angle: 180, yaw: 0.4, fit: [2, 2.1], lift: 0.4 },
  { id: 'excavator', slug: 'vr-excavator', name: 'exhibit.excavator', angle: 238, yaw: 0.6, fit: [3.6, 2.4], lift: 0 },
];
