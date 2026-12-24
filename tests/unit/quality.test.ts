import { expect, test } from 'vitest';
import { LEVELS, nextLevel, tooSlow } from '../../src/stage/quality';

test('levels lower sharpness first, then shadow lights, then the reflection', () => {
  expect(LEVELS).toEqual([
    { dpr: 2, shadows: 4, mirror: true },
    { dpr: 1.5, shadows: 4, mirror: true },
    { dpr: 1, shadows: 4, mirror: true },
    { dpr: 1, shadows: 2, mirror: true },
    { dpr: 1, shadows: 1, mirror: false },
  ]);
});

test('a level drops only when the middle of 20 frames is clearly slower than 30 per second', () => {
  expect(nextLevel(1, Array(20).fill(50))).toBe(2);
  expect(nextLevel(1, [...Array(18).fill(16), 200, 200])).toBe(1);
  expect(nextLevel(1, Array(19).fill(50))).toBe(1);
  expect(nextLevel(4, Array(20).fill(50))).toBe(4);
});

test('a phone that saves power at 30 frames per second keeps its quality', () => {
  expect(nextLevel(1, Array(20).fill(33.4))).toBe(1);
  expect(nextLevel(1, Array(20).fill(36))).toBe(1);
});

test('a device is too slow when its first five frames mostly take over 150 ms', () => {
  expect(tooSlow([400, 160, 170, 180, 160])).toBe(true);
  expect(tooSlow([400, 30, 30, 30, 30])).toBe(false);
  expect(tooSlow([400, 400])).toBe(false);
});
