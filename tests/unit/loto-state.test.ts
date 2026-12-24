import { expect, test } from 'vitest';
import { LOTO_START, lotoNext, type LotoAction } from '../../src/stage/loto-state';

const run = (...actions: LotoAction[]) => actions.reduce(lotoNext, LOTO_START);

test('the right order keeps the machine off', () => {
  expect(LOTO_START).toEqual({ step: 'power', powered: true, locked: false });
  expect(run('pull-lever')).toEqual({ step: 'lock', powered: false, locked: false });
  expect(run('pull-lever', 'place-lock')).toEqual({ step: 'test', powered: false, locked: true });
  expect(run('pull-lever', 'place-lock', 'press-start')).toEqual({ step: 'done', powered: false, locked: true });
});

test('pressing start before the lock turns the machine back on', () => {
  const mistake = run('pull-lever', 'press-start');
  expect(mistake).toEqual({ step: 'mistake', powered: true, locked: false });
  expect(lotoNext(mistake, 'pull-lever').step).toBe('lock');
});

test('actions that make no sense change nothing', () => {
  expect(run('place-lock')).toEqual(LOTO_START);
  expect(run('press-start')).toEqual(LOTO_START);
  expect(run('pull-lever', 'place-lock', 'pull-lever').step).toBe('test');
  expect(run('pull-lever', 'place-lock', 'press-start', 'press-start').step).toBe('done');
});

test('starting over resets everything', () => {
  expect(run('pull-lever', 'place-lock', 'press-start', 'restart')).toEqual(LOTO_START);
});
