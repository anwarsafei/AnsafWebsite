import { expect, test } from 'vitest';
import { launchIssues } from '../../scripts/launch-check.mjs';

const project = { slug: 'vr-diving', needsReview: false, media: { poster: '/media/vr-diving.webp' } };
const client = { name: 'UST Jogja', show: true, confirmed: true };
const siteUrl = 'https://example.com';

test('reports nothing when everything is ready', () => {
  expect(launchIssues({ projects: [project], clients: [client], siteUrl })).toEqual([]);
});

test('reports a project that still shows a drawing', () => {
  const { media: _, ...drawn } = project;
  expect(launchIssues({ projects: [drawn], clients: [client], siteUrl })).toEqual([
    'vr-diving: still shows a drawing, add a clip or picture',
  ]);
});

test('treats a project with no review mark as not reviewed', () => {
  const { needsReview: _, ...unmarked } = project;
  for (const unreviewed of [unmarked, { ...project, needsReview: true }]) {
    expect(launchIssues({ projects: [unreviewed], clients: [client], siteUrl })).toEqual([
      'vr-diving: text has not been checked by Ansaf Studio',
    ]);
  }
});

test('reports a client shown without permission, but not a hidden one', () => {
  const { confirmed: _, ...unconfirmed } = client;
  const hidden = { name: 'Nasmoco', show: false };
  expect(launchIssues({ projects: [project], clients: [unconfirmed, hidden], siteUrl })).toEqual([
    'UST Jogja: shown as a client without confirmed permission',
  ]);
});

test('reports a missing or local web address', () => {
  for (const address of [undefined, '', 'http://localhost:4321']) {
    expect(launchIssues({ projects: [project], clients: [client], siteUrl: address })).toEqual([
      'SITE_URL: set it to the public web address before building',
    ]);
  }
});
