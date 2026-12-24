import { expect, type Page } from '@playwright/test';
import { test } from './clip-server';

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
  async function openWork(page: Page, clipSite: { url: string }) {
    await page.goto(`${clipSite.url}/work/`, { waitUntil: 'networkidle' });
    const card = page.locator('[data-project="ar-brain"]');
    await expect(card).toHaveAttribute('data-clip');
    return card;
  }

  test('a clip loads only on hover, plays without sound, and goes away again', async ({ page, clipSite }) => {
    const card = await openWork(page, clipSite);
    expect(clipSite.requests).toEqual([]);
    await card.hover();
    const video = card.locator('video');
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
    expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
    await page.mouse.move(0, 0);
    await expect(video).toHaveCount(0);
  });

  test('keyboard focus plays the clip too', async ({ page, clipSite }) => {
    const card = await openWork(page, clipSite);
    await page.keyboard.press('Shift');
    await card.getByRole('link').focus();
    await expect
      .poll(() => card.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(0);
  });

  test('a clip that cannot play leaves the picture in place', async ({ page, clipSite }) => {
    clipSite.onCard = '/missing.mp4';
    const card = await openWork(page, clipSite);
    await card.hover();
    await expect.poll(() => clipSite.requests).toContain('/missing.mp4');
    await expect(card.locator('video')).toHaveCount(0);
    await expect(card.getByRole('img')).toBeVisible();
  });

  test.describe('with less motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });
    test('clips stay off', async ({ page, clipSite }) => {
      const card = await openWork(page, clipSite);
      await card.hover();
      await page.waitForTimeout(300);
      expect(clipSite.requests).toEqual([]);
      await expect(card.locator('video')).toHaveCount(0);
    });
  });
});
