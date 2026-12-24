import { expect, test } from 'vitest';
import { placeLabels, type Placed } from '../../src/stage/labels';

const area = { left: 0, top: 0, right: 360, bottom: 400 };
const label = (x: number, y: number, width = 100): Placed => ({ at: [x, y], width, height: 24 });
const cover = (labels: Placed[], places: [number, number][]) =>
  labels.some((a, i) => labels.some((b, j) => i < j && places[i]![0] < places[j]![0] + b.width && places[j]![0] < places[i]![0] + a.width && places[i]![1] < places[j]![1] + b.height && places[j]![1] < places[i]![1] + a.height));

test('labels for crowded points do not cover each other', () => {
  const crowd = [label(180, 200), label(190, 205), label(170, 210), label(185, 190), label(200, 215), label(175, 195)];
  const places = placeLabels(crowd, area);
  expect(places).toHaveLength(6);
  expect(cover(crowd, places)).toBe(false);
});

test('labels stay inside the area', () => {
  const edges = [label(2, 2), label(358, 3), label(1, 399), label(359, 398)];
  for (const [i, [x, y]] of placeLabels(edges, area).entries()) {
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + edges[i]!.width).toBeLessThanOrEqual(360);
    expect(y + edges[i]!.height).toBeLessThanOrEqual(400);
  }
});

test('nothing to label is fine', () => expect(placeLabels([], area)).toEqual([]));
