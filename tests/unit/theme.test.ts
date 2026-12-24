import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('the dark palette is the agreed one', () => {
  const css = readFileSync('src/styles/global.css', 'utf8').toLowerCase();
  for (const line of ['--bg: #05080a', '--surface: #0b1215', '--line: #5e747c', '--text: #eef3f3', '--muted: #b7c6c9', '--accent: #ff7a4d', '--accent-ink: #140702']) {
    expect(css).toContain(line);
  }
});

test('no colour from the light version is left', () => {
  const offenders = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => /\.(astro|css)$/.test(file) && !/components\/(art|doorway)\/|ProjectPlaceholder/.test(file))
    .flatMap((file) => [...readFileSync(`src/${file}`, 'utf8').matchAll(/var\(--(ink|mist|white|slate|sky|teal|deep|coral|amber)\)/g)].map((m) => `${file} ${m[0]}`));
  expect(offenders).toEqual([]);
});
