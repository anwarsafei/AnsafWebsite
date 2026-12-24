import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { LOCALES } from '../../src/i18n/routes';
import { t } from '../../src/i18n/ui';
import { PLACEHOLDERS, stillFor, type PlaceholderKind } from '../../src/lib/projects';

const dir = 'src/content/projects';
const projects = readdirSync(dir).map((file) => ({ slug: file.replace('.yaml', ''), ...parse(readFileSync(`${dir}/${file}`, 'utf8')) })) as { slug: string; order: number; placeholder: PlaceholderKind }[];

test('each project uses the agreed still', () => {
  const agreed: Record<PlaceholderKind, string[]> = {
    headset: ['virtual-engineering-lab', 'vr-architecture', 'vr-cashier', 'vr-fueling', 'vr-office-walkthrough', 'vr-workshop'],
    loto: ['vr-loto-training'],
    brain: ['ar-brain'],
    tugu: ['jogja-world-heritage'],
    excavator: ['vr-excavator'],
    diving: ['vr-diving'],
    phone: ['ar-generator-guide', 'ar-molecule-geometry', 'ar-musrenbang', 'ar-property', 'mall-instagram-filter', 'svarga-edugame', 'tandola'],
  };
  for (const kind of PLACEHOLDERS) expect(projects.filter((p) => p.placeholder === kind).map((p) => p.slug).sort(), kind).toEqual(agreed[kind]);
});

test('every still exists and is under 120 KB', () => {
  const files = new Set(projects.map(({ placeholder, order }) => stillFor(placeholder, order)));
  expect([...files].sort()).toEqual(['brain', 'diving', 'excavator', 'headset-1', 'headset-2', 'loto', 'phone-1', 'phone-2', 'tugu'].map((name) => `/stills/${name}.jpg`));
  for (const file of files) {
    expect(existsSync(`public${file}`), file).toBe(true);
    expect(statSync(`public${file}`).size, file).toBeLessThan(120_000);
  }
});

test('the stage has a still for wide and tall screens, small enough to load first', () => {
  for (const name of ['stage-wide', 'stage-tall', 'stage-mid', 'stage-short', 'stage-side']) {
    expect(statSync(`public/stills/${name}.avif`).size, name).toBeLessThan(120_000);
    expect(statSync(`public/stills/${name}.jpg`).size, name).toBeLessThan(260_000);
  }
});

test('no still is described as a picture of the project', () => {
  for (const locale of LOCALES) {
    const descriptions = PLACEHOLDERS.map((kind) => t(locale, `still.${kind}`));
    expect(new Set(descriptions).size).toBe(PLACEHOLDERS.length);
  }
  const component = readFileSync('src/components/ProjectStill.astro', 'utf8');
  expect(component).toContain('`still.${kind}`');
  expect(component).not.toContain('posterAlt');
});
