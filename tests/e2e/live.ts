import { expect, test, type Page } from '@playwright/test';

/** Firefox and WebKit builds for tests may come without 3D. The still picture is tested everywhere. */
export async function openLive(page: Page, path = '/') {
  const [address, hash = ''] = path.split('#');
  await page.goto(`${address}?3d=always&level=4${hash && `#${hash}`}`);
  const has3D = await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')));
  test.skip(!has3D, 'this browser build has no WebGL2');
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-state', 'live', { timeout: 20_000 });
}
