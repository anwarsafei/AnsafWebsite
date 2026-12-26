import type { Locale } from '../i18n/routes';
import { t } from '../i18n/ui';
import { withBase } from './base';

const BRAND_NAME = 'Ansaf Studio';
const ALTERNATE_NAMES = ['Augmented Reality Jogja', 'AR Jogja'];
const PHONE = '+6285728657822';
const INSTAGRAM_URL = 'https://www.instagram.com/ansaf.studio/';

type JsonLdNode = Record<string, unknown>;

export function organizationId(site: URL): string {
  return new URL(withBase('/#organization'), site).href;
}

export function websiteId(site: URL): string {
  return new URL(withBase('/#website'), site).href;
}

/** Shared Organization + LocalBusiness + WebSite schema included on every indexable page. */
export function baseSchemaGraph(site: URL, locale: Locale): JsonLdNode[] {
  const abs = (path: string) => new URL(withBase(path), site).href;
  const orgId = organizationId(site);
  const siteId = websiteId(site);

  return [
    {
      '@type': ['Organization', 'LocalBusiness'],
      '@id': orgId,
      name: BRAND_NAME,
      alternateName: ALTERNATE_NAMES,
      url: abs('/'),
      logo: abs('/favicon.svg'),
      image: abs('/og.png'),
      description: t(locale, 'home.description'),
      telephone: PHONE,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Yogyakarta',
        addressRegion: 'DI Yogyakarta',
        addressCountry: 'ID',
      },
      areaServed: {
        '@type': 'Country',
        name: 'Indonesia',
      },
      sameAs: [INSTAGRAM_URL],
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'sales',
        telephone: PHONE,
        availableLanguage: ['Indonesian', 'English'],
      },
      knowsAbout: [
        'Virtual Reality',
        'Augmented Reality',
        'Interactive 3D',
        'VR Training',
        'Educational Technology',
        'Mobile Apps',
        'Websites',
        'AI Integration',
        '3D Modelling',
        '3D Animation',
        'Instagram Filters',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': siteId,
      url: abs('/'),
      name: BRAND_NAME,
      alternateName: ALTERNATE_NAMES,
      inLanguage: ['en', 'id'],
      publisher: { '@id': orgId },
    },
  ];
}

/** Service catalog schema for the Services page. */
export function servicesSchemaGraph(site: URL, locale: Locale, pageUrl: string): JsonLdNode[] {
  const orgId = organizationId(site);
  const keys = ['vr', 'ar', 'apps', 'web', 'ai'] as const;

  return [
    {
      '@type': 'ItemList',
      '@id': `${pageUrl}#services`,
      name: t(locale, 'services.title'),
      itemListElement: keys.map((key, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Service',
          name: t(locale, `services.${key}`),
          description: t(locale, `services.${key}.text`),
          serviceType: t(locale, `services.${key}`),
          provider: { '@id': orgId },
          areaServed: {
            '@type': 'Country',
            name: 'Indonesia',
          },
        },
      })),
    },
  ];
}

/** CreativeWork schema for an individual project case study page. */
export function projectSchemaGraph(input: {
  site: URL;
  locale: Locale;
  pageUrl: string;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  tech: readonly string[];
  year?: number | undefined;
}): JsonLdNode[] {
  const { site, locale, pageUrl, title, description, imageUrl, category, tech, year } = input;
  const node: JsonLdNode = {
    '@type': 'CreativeWork',
    '@id': `${pageUrl}#project`,
    url: pageUrl,
    name: title,
    description,
    image: imageUrl,
    inLanguage: locale,
    genre: category,
    keywords: [...tech, ...ALTERNATE_NAMES, BRAND_NAME].join(', '),
    creator: { '@id': organizationId(site) },
  };
  if (year) node.dateCreated = String(year);
  return [node];
}

/** Safe JSON-LD serialization that escapes `<` so script tags cannot break out. */
export function serializeJsonLd(graph: JsonLdNode[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
