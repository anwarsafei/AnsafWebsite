import { expect, test, type Page } from '@playwright/test';

const stage = (page: Page) => page.locator('[data-stage]');

/** Firefox and WebKit builds for tests may come without 3D. The still picture is tested everywhere. */
export async function openLive(page: Page, path = '/') {
  const [address, hash = ''] = path.split('#');
  await page.goto(`${address}?3d=always&level=4${hash && `#${hash}`}`);
  const has3D = await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')));
  test.skip(!has3D, 'this browser build has no WebGL2');
  await expect(stage(page)).toHaveAttribute('data-state', 'live', { timeout: 20_000 });
}

test('without WebGL the still picture stays', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/?3d=always');
  await page.waitForLoadState('networkidle');
  await expect(stage(page)).toHaveAttribute('data-state', 'still');
  await expect(stage(page).locator('img')).toBeVisible();
});

test('no 3D is downloaded in data-saving mode', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/');
  await page.mouse.move(100, 100);
  await page.mouse.wheel(0, 50);
  await page.waitForTimeout(1000);
  expect(requests.filter((url) => url.includes('/models/'))).toEqual([]);
  await expect(stage(page)).toHaveAttribute('data-state', 'still');
});

test('a failed model download leaves the still picture', async ({ page }) => {
  await page.route('**/models/**', (route) => route.abort());
  const failed = page.waitForEvent('requestfailed', { timeout: 5000 }).catch(() => null);
  await page.goto('/?3d=always');
  await failed;
  await expect(stage(page)).toHaveAttribute('data-state', 'still');
  await expect(stage(page).locator('img')).toBeVisible();
});

test('the 3D waits for the visitor or for three seconds', async ({ page }) => {
  const models: string[] = [];
  page.on('request', (request) => request.url().includes('/models/') && models.push(request.url()));
  await page.goto('/');
  await page.waitForTimeout(1200);
  expect(models).toEqual([]);
});

test('the 3D stage replaces the picture without moving the page', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const before = await page.getByRole('heading', { level: 1 }).boundingBox();
  await openLive(page);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.getByRole('heading', { level: 1 }).boundingBox()).toEqual(before);
  await expect(stage(page).locator('canvas')).toBeVisible();
});

test('drawing stops once the picture has settled', async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.requestAnimationFrame.bind(window);
    Object.assign(window, { frames: 0 });
    window.requestAnimationFrame = (callback) => {
      (window as unknown as { frames: number }).frames++;
      return original(callback);
    };
  });
  await openLive(page);
  await expect(stage(page)).toHaveAttribute('data-settled', 'true', { timeout: 25_000 });
  const count = () => page.evaluate(() => (window as unknown as { frames: number }).frames);
  const settled = await count();
  await page.waitForTimeout(500);
  expect(await count()).toBe(settled);
});

test('losing the graphics context brings the picture back', async ({ page }) => {
  await openLive(page);
  await stage(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(stage(page)).toHaveAttribute('data-state', 'still');
  await expect(stage(page).locator('img')).toBeVisible();
});

test('the headline is one line on desktops and two at most on tablets', async ({ page, viewport }) => {
  test.skip(viewport!.width < 768, 'phones are narrower');
  for (const path of ['/', '/id/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const lines = await page.getByRole('heading', { level: 1 }).evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
    });
    expect(lines, path).toBeLessThanOrEqual(viewport!.width >= 1440 ? 1 : 2);
  }
});
