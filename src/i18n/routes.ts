import { withBase, withoutBase } from '../lib/base';

export const LOCALES = ['en', 'id'] as const;
export type Locale = (typeof LOCALES)[number];

/** Address of a page in a language: English has no prefix, Indonesian starts with /id. */
export function localePath(locale: Locale, path: string): string {
  return withBase(locale === 'en' ? path : `/id${path}`);
}

/** The same page in another language. */
export function switchLocalePath(pathname: string, to: Locale): string {
  const inside = withoutBase(pathname);
  const path = inside.startsWith('/id/') ? inside.slice('/id'.length) : inside;
  return localePath(to, path);
}

/** Builds a page under `[...locale]` once per language. */
export function localeStaticPaths(): { params: { locale: string | undefined }; props: { locale: Locale } }[] {
  return LOCALES.map((locale) => ({
    params: { locale: locale === 'en' ? undefined : locale },
    props: { locale },
  }));
}
