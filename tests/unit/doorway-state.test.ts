import { expect, test } from 'vitest';
import { reduce } from '../../src/scripts/doorway-state';

test('after the last world comes the first', () => {
  expect(reduce({ index: 3, playing: true }, { type: 'tick' }, 4)).toEqual({ index: 0, playing: true });
});

test('a paused doorway ignores the timer', () => {
  expect(reduce({ index: 1, playing: false }, { type: 'tick' }, 4)).toEqual({ index: 1, playing: false });
});

test('picking a world shows it and stops the automatic change', () => {
  expect(reduce({ index: 0, playing: true }, { type: 'pick', index: 2 }, 4)).toEqual({ index: 2, playing: false });
});

test('the pause button switches between pause and play', () => {
  expect(reduce({ index: 2, playing: false }, { type: 'toggle' }, 4)).toEqual({ index: 2, playing: true });
  expect(reduce({ index: 2, playing: true }, { type: 'toggle' }, 4)).toEqual({ index: 2, playing: false });
});
