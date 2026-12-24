import { expect, test } from 'vitest';
import { clampTurn, hashFor, viewFromHash, visibleExhibits } from '../../src/stage/stage-state';

test('an unknown or empty address shows the whole stage', () => {
  for (const hash of ['', '#', '#all', '#main', '#LOTO?', '#constructor']) expect(viewFromHash(hash)).toBe('all');
  expect(viewFromHash('#loto')).toBe('loto');
});

test('every view has an address that leads back to it', () => {
  for (const view of ['all', 'headset', 'loto', 'brain', 'tugu', 'excavator', 'diving'] as const) expect(viewFromHash(hashFor(view))).toBe(view);
});

test('phones show one object, desktops the whole ring', () => {
  expect(visibleExhibits('all', true)).toEqual(['headset']);
  expect(visibleExhibits('all', false)).toHaveLength(6);
  expect(visibleExhibits('brain', false)).toEqual(['brain']);
});

test('the ring turns all the way round, an opened object only a part', () => {
  expect(clampTurn('all', 9)).toBe(9);
  expect(clampTurn('loto', 9)).toBe(0.9);
  expect(clampTurn('loto', -9)).toBe(-0.9);
  expect(clampTurn('loto', 0.3)).toBe(0.3);
});
