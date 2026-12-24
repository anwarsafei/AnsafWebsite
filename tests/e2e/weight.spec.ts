import { gzipSync } from 'node:zlib';
import { expect, test, type Page, type Response } from '@playwright/test';
import { openLive } from './live';

/**
 * Waits until nothing has been downloading for half a second. Call it before opening the page.
 * Playwright's own 'networkidle' sometimes never comes in Firefox and WebKit, even with nothing left to load.
 */
function watchNetwork(page: Page) {
  let open = 0;
  let last = Date.now();
  const count = (change: number) => () => {
    open += change;
    last = Date.now();
  };
  page.on('request', count(1));
  page.on('requestfinished', count(-1));
  page.on('requestfailed', count(-1));
  return () => expect.poll(() => open === 0 && Date.now() - last > 500, { timeout: 15_000 }).toBe(true);
}

/** Collects what the page downloads. The preview server does not compress, a real host does. */
function downloads(page: Page) {
  const sizes = new Map<string, number>();
  const reading: Promise<void>[] = [];
  const read = async (response: Response) => {
    const body = await response.body().catch(() => Buffer.alloc(0));
    const { pathname } = new URL(response.url());
    sizes.set(pathname, /\.(js|css|svg)$|\/$/.test(pathname) ? gzipSync(body).length : body.length);
  };
  page.on('response', (response) => reading.push(read(response)));
  const total = async () => {
    await Promise.all(reading);
    return [...sizes.values()].reduce((sum, size) => sum + size, 0);
  };
  return { sizes, total };
}

test('the page stays under 1 MB before the 3D starts, and loads no clips by itself', async ({ page }) => {
  const quiet = watchNetwork(page);
  const { sizes, total } = downloads(page);
  let asked = false;
  await page.route('**/_astro/stage.*.js', (route) => {
    asked = true;
    return route.abort();
  });
  await page.goto('/');
  await quiet();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await quiet();
  await expect.poll(() => asked, 'the 3D code is a file of its own').toBe(true);
  const size = await total();
  expect(size).toBeGreaterThan(50_000);
  expect(size).toBeLessThan(1_000_000);
  expect([...sizes.keys()].filter((path) => /\.(mp4|webm)$/.test(path))).toEqual([]);
});

test('the whole 3D stage adds less than 2.5 MB', async ({ page }) => {
  const quiet = watchNetwork(page);
  const { sizes, total } = downloads(page);
  await openLive(page);
  await quiet();
  const size = await total();
  expect([...sizes.keys()].filter((path) => path.endsWith('.glb')).length).toBeGreaterThan(0);
  expect(size).toBeLessThan(2_500_000);
});

test('leaving the stage and returning does not download models again', async ({ page }) => {
  const quiet = watchNetwork(page);
  const models: string[] = [];
  page.on('request', (request) => request.url().endsWith('.glb') && models.push(request.url()));
  await openLive(page);
  await quiet();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('[data-pick="headset"]').click();
  await expect(page.locator('[data-panel="headset"]')).toBeVisible();
  await quiet();
  expect(models.length).toBeGreaterThan(0);
  expect(new Set(models).size).toBe(models.length);
});
