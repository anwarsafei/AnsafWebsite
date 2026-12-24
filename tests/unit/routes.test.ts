import { expect, test } from 'vitest';
import { localePath, localeStaticPaths, switchLocalePath } from '../../src/i18n/routes';

test('English paths have no prefix and Indonesian paths start with /id', () => {
  expect(localePath('en', '/work/')).toBe('/work/');
  expect(localePath('id', '/work/')).toBe('/id/work/');
  expect(localePath('id', '/')).toBe('/id/');
});

test('switching language keeps the visitor on the same page', () => {
  expect(switchLocalePath('/work/ar-brain/', 'id')).toBe('/id/work/ar-brain/');
  expect(switchLocalePath('/id/work/ar-brain/', 'en')).toBe('/work/ar-brain/');
  expect(switchLocalePath('/id/', 'en')).toBe('/');
  expect(switchLocalePath('/id/work/', 'id')).toBe('/id/work/');
});

test('a path that only begins with the letters "id" is not treated as Indonesian', () => {
  expect(switchLocalePath('/ideas/', 'id')).toBe('/id/ideas/');
});

test('each page template is built once per language', () => {
  expect(localeStaticPaths()).toEqual([
    { params: { locale: undefined }, props: { locale: 'en' } },
    { params: { locale: 'id' }, props: { locale: 'id' } },
  ]);
});
