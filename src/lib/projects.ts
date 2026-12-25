import { withBase } from './base';

export const CATEGORIES = ['education', 'training', 'heritage', 'property-retail', 'campaigns'] as const;
export type Category = (typeof CATEGORIES)[number];

/** The 3D objects that stand in for a project until it has a picture from its own recording. */
export const PLACEHOLDERS = ['headset', 'loto', 'brain', 'tugu', 'excavator', 'diving', 'phone'] as const;
export type PlaceholderKind = (typeof PLACEHOLDERS)[number];

/** The picture for an object. The headset and the phone have two, so that neighbours look different. */
export function stillFor(kind: PlaceholderKind, order: number): string {
  const several = kind === 'headset' || kind === 'phone';
  return withBase(`/stills/${several ? `${kind}-${order % 2 ? 1 : 2}` : kind}.jpg`);
}

type Ordered = { data: { order: number; featuredOrder?: number | undefined } };

/** Homepage projects, in the order set by `featuredOrder`. */
export function featured<P extends Ordered>(projects: P[]): P[] {
  return projects
    .filter((project) => project.data.featuredOrder !== undefined)
    .sort((a, b) => a.data.featuredOrder! - b.data.featuredOrder!);
}

/** Every project: the homepage ones first, then the rest by `order`. */
export function sortForWork<P extends Ordered>(projects: P[]): P[] {
  const rest = projects.filter((project) => project.data.featuredOrder === undefined);
  return [...featured(projects), ...rest.sort((a, b) => a.data.order - b.data.order)];
}

/** The client's name, but only once they have agreed to be named. */
export function visibleClient(project: {
  data: { client?: string | undefined; clientApproved: boolean };
}): string | undefined {
  return project.data.clientApproved ? project.data.client : undefined;
}
