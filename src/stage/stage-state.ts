import { EXHIBITS, type ExhibitId } from './exhibits';

/** What the stage shows: everything, or one opened object. */
export type View = 'all' | ExhibitId;

const MOST_TURN = 0.9;

export function viewFromHash(hash: string): View {
  return EXHIBITS.find(({ id }) => `#${id}` === hash)?.id ?? 'all';
}

/** Whether an address is meant for the stage. Others, like #main, leave it as it is. */
export function isForStage(hash: string): boolean {
  return ['', '#', '#all'].includes(hash) || viewFromHash(hash) !== 'all';
}

export function hashFor(view: View): string {
  return `#${view}`;
}

export function visibleExhibits(view: View, phone: boolean): ExhibitId[] {
  if (view !== 'all') return [view];
  return phone ? ['headset'] : EXHIBITS.map(({ id }) => id);
}

/** The whole stage turns all the way round. An opened object keeps its front in sight. */
export function clampTurn(view: View, turn: number): number {
  return view === 'all' ? turn : Math.max(-MOST_TURN, Math.min(MOST_TURN, turn));
}
