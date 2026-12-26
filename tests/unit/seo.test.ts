import { expect, test } from 'vitest';
import { baseSchemaGraph, projectSchemaGraph, serializeJsonLd, servicesSchemaGraph } from '../../src/lib/seo';

const site = new URL('https://ansaf.example');

test('baseSchemaGraph includes Organization/LocalBusiness with Augmented Reality Jogja alternateName', () => {
  const graph = baseSchemaGraph(site, 'id');
  const org = graph.find((node) => Array.isArray(node['@type']) && node['@type'].includes('LocalBusiness'));
  expect(org).toBeDefined();
  expect(org!.name).toBe('Ansaf Studio');
  expect(org!.alternateName).toContain('Augmented Reality Jogja');
  expect(org!.telephone).toBe('+6285728657822');
  expect((org!.address as Record<string, unknown>).addressLocality).toBe('Yogyakarta');
});

test('servicesSchemaGraph outputs VR, AR, apps, web and AI services', () => {
  const graph = servicesSchemaGraph(site, 'en', 'https://ansaf.example/services/');
  expect(graph).toHaveLength(1);
  const items = graph[0]!.itemListElement as { item: { '@type': string; name: string } }[];
  expect(items.map((entry) => entry.item.name)).toEqual([
    'Virtual reality',
    'Augmented reality',
    'Mobile apps',
    'Websites',
    'AI integration',
  ]);
});

test('projectSchemaGraph outputs CreativeWork linked to the organization', () => {
  const [node] = projectSchemaGraph({
    site,
    locale: 'id',
    pageUrl: 'https://ansaf.example/id/work/ar-brain/',
    title: 'AR Otak',
    description: 'Otak 3D untuk meja.',
    imageUrl: 'https://ansaf.example/stills/brain.jpg',
    category: 'Edukasi',
    tech: ['AR'],
    year: 2026,
  });
  expect(node!['@type']).toBe('CreativeWork');
  expect(node!.dateCreated).toBe('2026');
  expect(node!.keywords).toContain('Augmented Reality Jogja');
  expect(node!.creator).toEqual({ '@id': 'https://ansaf.example/#organization' });
});

test('serializeJsonLd escapes closing script tag sequences', () => {
  const json = serializeJsonLd([{ '@type': 'Thing', name: '</script><script>alert(1)</script>' }]);
  expect(json).not.toContain('</script>');
  expect(json).toContain('\\u003c/script>');
  expect(() => JSON.parse(json)).not.toThrow();
});
