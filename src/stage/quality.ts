/** How sharp and rich the 3D is drawn. Lower levels are for slower devices. */
export interface Quality {
  /** Highest number of drawn pixels per screen pixel. */
  dpr: number;
  shadows: 4 | 2 | 1;
  /** Whether the floor reflects the objects. */
  mirror: boolean;
}

export const LEVELS: readonly Quality[] = [
  { dpr: 2, shadows: 4, mirror: true },
  { dpr: 1.5, shadows: 4, mirror: true },
  { dpr: 1, shadows: 4, mirror: true },
  { dpr: 1, shadows: 2, mirror: true },
  { dpr: 1, shadows: 1, mirror: false },
];

const middle = (values: readonly number[]) => [...values].sort((a, b) => a - b)[values.length >> 1]!;

/** Milliseconds. Above 33, because phones that save power draw exactly 30 pictures a second. */
const SLOW = 40;

/** One level lower when the latest 20 frames were mostly slow. */
export function nextLevel(level: number, frameMs: readonly number[]): number {
  const slow = frameMs.length >= 20 && middle(frameMs.slice(-20)) > SLOW;
  return slow ? Math.min(level + 1, LEVELS.length - 1) : level;
}

/** Whether even the first five frames show that this device should keep the still picture. */
export function tooSlow(frameMs: readonly number[]): boolean {
  return frameMs.length >= 5 && middle(frameMs.slice(0, 5)) > 150;
}
