export interface Placed {
  /** The point the label belongs to. */
  at: [number, number];
  width: number;
  height: number;
}

export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The usual distance between a point and its label, in pixels. */
const OUT = 62;
const GAP = 6;

/**
 * Finds a place for every label: near its point, away from the middle of the object,
 * inside the area and clear of the others. Returns the top left corners.
 */
export function placeLabels(labels: readonly Placed[], area: Area): [number, number][] {
  if (!labels.length) return [];
  const middle = labels.reduce(([x, y], { at }) => [x + at[0] / labels.length, y + at[1] / labels.length] as [number, number], [0, 0] as [number, number]);
  const clampTo = ([x, y]: [number, number], { width, height }: Placed): [number, number] => [
    Math.max(area.left, Math.min(area.right - width, x)),
    Math.max(area.top, Math.min(area.bottom - height, y)),
  ];
  const taken: { x: number; y: number; width: number; height: number }[] = [];
  const result: [number, number][] = [];
  const free = (x: number, y: number, { width, height }: Placed) =>
    taken.every((other) => x + width + GAP <= other.x || other.x + other.width + GAP <= x || y + height + GAP <= other.y || other.y + other.height + GAP <= y);
  const distance = (x: number, y: number, { at, width, height }: Placed) =>
    Math.hypot(Math.max(x - at[0], 0, at[0] - x - width), Math.max(y - at[1], 0, at[1] - y - height));

  // The outermost points choose first; they have the most room.
  const order = labels.map((_, i) => i).sort((a, b) => Math.hypot(labels[b]!.at[0] - middle[0], labels[b]!.at[1] - middle[1]) - Math.hypot(labels[a]!.at[0] - middle[0], labels[a]!.at[1] - middle[1]));
  for (const i of order) {
    const label = labels[i]!;
    const { at, width, height } = label;
    // Rather beside the object than above or below it.
    const beside = at[0] - middle[0];
    const outward = Math.atan2((at[1] - middle[1]) * 0.3, beside + (beside < 0 ? -40 : 40));
    let best: { x: number; y: number; cost: number } | null = null;
    for (const out of [OUT, 74, 48, 30, 14]) {
      for (let step = 0; step < 24; step++) {
        const angle = outward + ((step % 2 ? 1 : -1) * Math.ceil(step / 2) * Math.PI) / 12;
        // The nearest edge of the label lies on a circle around the point.
        const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
        const [x, y] = clampTo([at[0] + cx * out - (width * (1 - cx)) / 2, at[1] + cy * out - (height * (1 - cy)) / 2], label);
        const away = distance(x, y, label);
        const hides = labels.some((other, j) => j !== i && other.at[0] > x - 4 && other.at[0] < x + width + 4 && other.at[1] > y - 4 && other.at[1] < y + height + 4);
        const cost = (free(x, y, label) ? 0 : 1000) + (hides ? 90 : 0) + Math.abs(away - OUT) + step * 2 + (away < 8 ? 60 : 0);
        if (!best || cost < best.cost) best = { x, y, cost };
      }
    }
    taken.push({ x: best!.x, y: best!.y, width, height });
    result[i] = [best!.x, best!.y];
  }
  return result;
}
