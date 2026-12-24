import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parse } from 'yaml';

const dir = 'src/content/projects';
const files = readdirSync(dir);
const raw = files.map((file) => readFileSync(`${dir}/${file}`, 'utf8'));
const projects = files.map((file, i) => ({ slug: file.replace('.yaml', ''), ...parse(raw[i]!) }));
const clients = JSON.parse(readFileSync('src/content/clients.json', 'utf8')) as { name: string }[];

test('all 18 projects are there', () => {
  expect(files).toHaveLength(18);
});

test('the homepage shows learning, industry and tourism, in the agreed order', () => {
  const slugs = projects
    .filter((p) => p.featuredOrder)
    .sort((a, b) => a.featuredOrder - b.featuredOrder)
    .map((p) => p.slug);
  expect(slugs).toEqual([
    'ar-brain',
    'vr-loto-training',
    'jogja-world-heritage',
    'vr-diving',
    'vr-excavator',
    'virtual-engineering-lab',
  ]);
});

test('every project has its own place in the list', () => {
  expect(new Set(projects.map((p) => p.order)).size).toBe(18);
});

test('a client is only marked as approved when there is one to name', () => {
  expect(projects.filter((p) => p.clientApproved && !p.client)).toEqual([]);
});

test('the therapy project that is on hold is never mentioned', () => {
  expect(raw.join('\n')).not.toMatch(/autis/i);
});

test('clients are listed with the university first', () => {
  expect(clients.map((c) => c.name)).toEqual([
    'UST Jogja',
    'PT SGM',
    'POLRI',
    'Polda Metro Jaya',
    'KOMINFO',
    'Grand Indonesia',
    'Nasmoco',
  ]);
});
