import { expect, test } from 'vitest';
import { launchIssues } from '../../scripts/launch-check.mjs';

const project = { slug: 'vr-diving', needsReview: false, media: { poster: '/media/vr-diving.webp' } };
const client = { name: 'UST Jogja', show: true, confirmed: true };
const siteUrl = 'https://example.com';
const fileExists = () => true;

test('reports nothing when everything is ready', () => {
  expect(launchIssues({ projects: [project], clients: [client], siteUrl, fileExists })).toEqual([]);
});

test('reports a project that still shows a stand-in picture', () => {
  const { media: _, ...drawn } = project;
  expect(launchIssues({ projects: [drawn], clients: [client], siteUrl, fileExists })).toEqual([
    'vr-diving: still shows a stand-in picture, add a clip or picture of its own',
  ]);
});

test('treats a project with no review mark as not reviewed', () => {
  const { needsReview: _, ...unmarked } = project;
  for (const unreviewed of [unmarked, { ...project, needsReview: true }]) {
    expect(launchIssues({ projects: [unreviewed], clients: [client], siteUrl, fileExists })).toEqual([
      'vr-diving: text has not been checked by Ansaf Studio',
    ]);
  }
});

test('reports a client shown without permission, but not a hidden one', () => {
  const { confirmed: _, ...unconfirmed } = client;
  const hidden = { name: 'Nasmoco', show: false };
  expect(launchIssues({ projects: [project], clients: [unconfirmed, hidden], siteUrl, fileExists })).toEqual([
    'UST Jogja: shown as a client without confirmed permission',
  ]);
});

test('reports a missing or local web address', () => {
  for (const address of [undefined, '', 'http://localhost:4321']) {
    expect(launchIssues({ projects: [project], clients: [client], siteUrl: address, fileExists })).toEqual([
      'SITE_URL: set it to the public web address before building',
    ]);
  }
});

test('reports files that are named but not there', () => {
  const media = { poster: '/media/a.webp', clip: '/media/a.mp4', stills: [{ src: '/media/b.webp' }] };
  const input = {
    projects: [{ ...project, media }],
    clients: [
      { ...client, logo: '/clients/ust.svg' },
      { name: 'Nasmoco', show: false, logo: '/clients/hidden.svg' },
    ],
    siteUrl,
  };
  expect(launchIssues({ ...input, fileExists: () => true })).toEqual([]);
  expect(launchIssues({ ...input, fileExists: (path: string) => path === '/media/a.webp' })).toEqual([
    'vr-diving: the file public/media/a.mp4 does not exist',
    'vr-diving: the file public/media/b.webp does not exist',
    'UST Jogja: the file public/clients/ust.svg does not exist',
  ]);
});
