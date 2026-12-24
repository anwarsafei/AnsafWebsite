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

/** One level lower when the latest 20 moving frames were mostly slower than 30 per second. */
export function nextLevel(level: number, frameMs: readonly number[]): number {
  const slow = frameMs.length >= 20 && middle(frameMs.slice(-20)) > 33;
  return slow ? Math.min(level + 1, LEVELS.length - 1) : level;
}

/** Whether even the first five frames show that this device should keep the still picture. */
export function tooSlow(frameMs: readonly number[]): boolean {
  return frameMs.length >= 5 && middle(frameMs.slice(0, 5)) > 150;
}
