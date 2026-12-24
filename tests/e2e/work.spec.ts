import { expect, test, type Page } from '@playwright/test';

const cards = (page: Page) => page.locator('[data-project]').filter({ visible: true });

test('a filter narrows the list, says how many are left and goes into the address', async ({ page }) => {
  await page.goto('/work/');
  await expect(cards(page)).toHaveCount(18);
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(cards(page)).toHaveCount(7);
  await expect(page).toHaveURL('/work/?category=training');
  await expect(page.getByRole('status')).toHaveText('7 projects');
  await page.getByRole('button', { name: 'Heritage' }).click();
  await expect(page.getByRole('status')).toHaveText('1 project');
  await page.getByRole('button', { name: 'All' }).click();
  await expect(cards(page)).toHaveCount(18);
  await expect(page).toHaveURL('/work/');
});

test('Back from a project returns to the same filter', async ({ page }) => {
  await page.goto('/work/');
  await page.getByRole('button', { name: 'Training' }).click();
  await page.getByRole('link', { name: /VR Excavator/ }).click();
  await expect(page).toHaveURL('/work/vr-excavator/');
  await page.goBack();
  await expect(cards(page)).toHaveCount(7);
  await expect(page.getByRole('button', { name: 'Training' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
});

test('an unknown filter in the address shows everything', async ({ page }) => {
  await page.goto('/work/?category=nonsense');
  await expect(page.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  await expect(cards(page)).toHaveCount(18);
});

test('switching language keeps the filter', async ({ page }) => {
  await page.goto('/work/');
  await page.getByRole('button', { name: 'Training' }).click();
  await page.getByRole('link', { name: 'ID', exact: true }).click();
  await expect(page).toHaveURL('/id/work/?category=training');
  await expect(cards(page)).toHaveCount(7);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every project is listed and the filter is not shown', async ({ page }) => {
    await page.goto('/work/');
    await expect(cards(page)).toHaveCount(18);
    await expect(page.locator('[data-filter]').first()).toBeHidden();
  });
});

test.describe('clips on cards', () => {
  /** The real page, with a clip added to its first card. No project has a clip yet. */
  async function openWithClip(page: Page) {
    const requests: string[] = [];
    page.on('request', (request) => {
      if (request.url().endsWith('.mp4')) requests.push(request.url());
    });
    await page.route('**/work/', async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace('data-project="ar-brain"', '$& data-clip="/test-clip.mp4"');
      expect(body).toContain('data-clip="/test-clip.mp4"');
      await route.fulfill({ response, body });
    });
    await page.route('**/test-clip.mp4', (route) => route.fulfill({ contentType: 'video/webm', path: 'tests/e2e/fixtures/clip.webm' }));
    await page.goto('/work/');
    await page.waitForLoadState('networkidle');
    return { requests, card: page.locator('[data-project="ar-brain"]') };
  }

  test('a clip loads only on hover, plays without sound, and goes away again', async ({ page }) => {
    const { requests, card } = await openWithClip(page);
    expect(requests).toEqual([]);
    await card.hover();
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    expect(await card.locator('video').evaluate((v: HTMLVideoElement) => v.muted && !v.paused)).toBe(true);
    await page.mouse.move(0, 0);
    await expect(card.locator('video')).toHaveCount(0);
  });

  test('keyboard focus plays the clip too', async ({ page }) => {
    const { requests, card } = await openWithClip(page);
    await page.keyboard.press('Shift');
    await card.getByRole('link').focus();
    await expect.poll(() => requests.length).toBeGreaterThan(0);
  });

  test.describe('with less motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });
    test('clips stay off', async ({ page }) => {
      const { requests, card } = await openWithClip(page);
      await card.hover();
      await page.waitForTimeout(300);
      expect(requests).toEqual([]);
      await expect(card.locator('video')).toHaveCount(0);
    });
  });
});

test('a clip that cannot play leaves the picture in place', async ({ page }) => {
  await page.route('**/work/', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('data-project="ar-brain"', '$& data-clip="/missing.mp4"');
    await route.fulfill({ response, body });
  });
  await page.goto('/work/');
  const card = page.locator('[data-project="ar-brain"]');
  const failed = page.waitForResponse('**/missing.mp4');
  await card.hover();
  await failed;
  await expect(card.locator('video')).toHaveCount(0);
  await expect(card.getByRole('img')).toBeVisible();
});
