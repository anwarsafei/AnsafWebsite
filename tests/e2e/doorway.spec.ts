import { expect, test } from '@playwright/test';

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the first world and its project link are there, and dead controls are not', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-scene="learning"]')).toBeVisible();
    for (const id of ['heritage', 'training', 'underwater']) {
      await expect(page.locator(`[data-scene="${id}"]`)).toBeHidden();
    }
    await expect(page.locator('[data-scene-caption]')).toHaveAttribute('href', '/work/ar-brain/');
    await expect(page.locator('[data-doorway-toggle]')).toBeHidden();
    for (const button of await page.locator('[data-scene-button]').all()) await expect(button).toBeHidden();
  });
});

test('the headline comes first on phones and sits beside the doorway on desktops', async ({ page, viewport }) => {
  await page.goto('/');
  const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
  const doorway = (await page.locator('[data-doorway] svg').boundingBox())!;
  if (viewport!.width < 768) expect(title.y + title.height).toBeLessThanOrEqual(doorway.y);
  if (viewport!.width >= 1440) expect(doorway.x).toBeGreaterThanOrEqual(title.x + title.width);
});
