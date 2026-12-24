import { expect, test } from '@playwright/test';

test('the homepage stays under 1 MB and loads no clips by itself', async ({ page }) => {
  const sizes = new Map<string, number>();
  page.on('response', async (response) => {
    sizes.set(response.url(), (await response.body().catch(() => Buffer.alloc(0))).length);
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState('networkidle');
  const total = [...sizes.values()].reduce((sum, size) => sum + size, 0);
  expect(total).toBeGreaterThan(50_000);
  expect(total).toBeLessThan(1_000_000);
  expect([...sizes.keys()].filter((url) => /\.(mp4|webm)$/.test(url))).toEqual([]);
});
