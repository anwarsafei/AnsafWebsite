export const SCENES = [
  { id: 'learning', projectSlug: 'ar-brain' },
  { id: 'heritage', projectSlug: 'jogja-world-heritage' },
  { id: 'training', projectSlug: 'vr-loto-training' },
  { id: 'underwater', projectSlug: 'vr-diving' },
] as const;

export type SceneId = (typeof SCENES)[number]['id'];
