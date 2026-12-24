import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { PARTS } from '../../scripts/models/build.mjs';
import { EXHIBITS } from '../../src/stage/exhibits';

test('every exhibit except the headset leads to a real project', () => {
  expect(EXHIBITS.map(({ id, slug }) => [id, slug])).toEqual([
    ['headset', undefined],
    ['loto', 'vr-loto-training'],
    ['tugu', 'jogja-world-heritage'],
    ['brain', 'ar-brain'],
    ['diving', 'vr-diving'],
    ['excavator', 'vr-excavator'],
  ]);
  for (const { slug } of EXHIBITS) if (slug) expect(existsSync(`src/content/projects/${slug}.yaml`)).toBe(true);
});

test('every part in exhibits.ts exists in its model', () => {
  for (const { id, parts, links = [] } of EXHIBITS) {
    const known = [...PARTS[id]!, ...links.flat()];
    for (const { node } of parts) expect(known, `${id} has a part "${node}"`).toContain(node);
  }
  expect(EXHIBITS.filter(({ parts }) => !parts.length).map(({ id }) => id)).toEqual(['loto']);
});
