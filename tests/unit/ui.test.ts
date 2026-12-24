import { expect, test } from 'vitest';
import { LOCALES } from '../../src/i18n/routes';
import { ui } from '../../src/i18n/ui';

test('both languages have the same interface text keys', () => {
  expect(Object.keys(ui.id).sort()).toEqual(Object.keys(ui.en).sort());
});

test('no interface text is empty', () => {
  for (const locale of LOCALES) for (const value of Object.values(ui[locale])) expect(value.trim()).not.toBe('');
});
