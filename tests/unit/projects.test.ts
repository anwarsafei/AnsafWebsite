import { expect, test } from 'vitest';
import { featured, sortForWork, visibleClient } from '../../src/lib/projects';

const project = (id: string, order: number, featuredOrder?: number) => ({ id, data: { order, featuredOrder } });

const second = project('second', 9, 2);
const plain = project('plain', 1);
const first = project('first', 5, 1);
const later = project('later', 3);

test('the homepage shows only featured projects, in their featured order', () => {
  expect(featured([second, plain, first]).map((p) => p.id)).toEqual(['first', 'second']);
});

test('the Work page shows featured projects first, then the rest in order', () => {
  expect(sortForWork([later, second, plain, first]).map((p) => p.id)).toEqual(['first', 'second', 'plain', 'later']);
});

test('a client is named only after they have approved it', () => {
  expect(visibleClient({ data: { client: 'PT SGM', clientApproved: false } })).toBeUndefined();
  expect(visibleClient({ data: { client: 'PT SGM', clientApproved: true } })).toBe('PT SGM');
});
