import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';

// GitHub Pages serves a repository from a folder: https://NAME.github.io/REPOSITORY/
const BASE = '/some-folder';
let out: string;
let pages: string[];

beforeAll(() => {
  // Vitest sets its own BASE_URL, which the build would take over.
  const { BASE_URL: _, ...env } = process.env;
  // On the same drive as the project, because Astro moves files there.
  mkdirSync('node_modules/.cache', { recursive: true });
  out = resolve(mkdtempSync('node_modules/.cache/subfolder-'));
  execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', out], {
    env: { ...env, SITE_URL: 'https://name.github.io', BASE_PATH: BASE }, stdio: 'ignore',
  });
  pages = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
}, 90_000);
afterAll(() => rmSync(out, { recursive: true, force: true }));

test('every address inside the site leads to a file when the site is in a folder', () => {
  expect(pages.length).toBeGreaterThan(40);
  const wrong = new Set<string>();
  for (const page of pages) {
    const html = readFileSync(join(out, page), 'utf8');
    for (const [, address] of html.matchAll(/\s(?:href|src|srcset|poster|data-clip)="(\/[^"]*)"/g)) {
      const path = address!.split(/[?#]/)[0]!;
      const file = join(out, path.slice(BASE.length), path.endsWith('/') ? 'index.html' : '');
      if (!path.startsWith(`${BASE}/`) || !existsSync(file)) wrong.add(address!);
    }
  }
  expect([...wrong]).toEqual([]);
});

test('the addresses for search engines and shared links include the folder', () => {
  const html = readFileSync(join(out, 'id/work/index.html'), 'utf8');
  expect(html).toContain('rel="canonical" href="https://name.github.io/some-folder/id/work/"');
  expect(html).toContain('hreflang="en" href="https://name.github.io/some-folder/work/"');
  expect(html).toContain('content="https://name.github.io/some-folder/og.png"');
});

test('the 3D models are loaded from the folder', () => {
  const scripts = readdirSync(join(out, '_astro')).filter((file) => file.endsWith('.js')).map((file) => readFileSync(join(out, '_astro', file), 'utf8'));
  expect(scripts.some((script) => script.includes(`${BASE}/models/`) || (script.includes(`${BASE}`) && script.includes('/models/')))).toBe(true);
});
