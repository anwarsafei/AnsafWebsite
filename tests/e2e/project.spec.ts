import { expect, test } from '@playwright/test';

test('a project page is written in the language of its address', async ({ page }) => {
  await page.goto('/work/ar-brain/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('AR Brain');
  await expect(page.getByText('Point a phone or tablet and a brain appears')).toBeVisible();
  await page.getByRole('link', { name: 'ID', exact: true }).click();
  await expect(page).toHaveURL('/id/work/ar-brain/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('AR Otak');
  await expect(page.getByText('Arahkan ponsel atau tablet, lalu sebuah otak')).toBeVisible();
});

test('every WhatsApp link on a project page mentions that project', async ({ page }) => {
  await page.goto('/id/work/ar-brain/');
  const links = await page.locator('a[href*="wa.me"]').all();
  expect(links.length).toBeGreaterThanOrEqual(3);
  for (const link of links) {
    const message = new URL((await link.getAttribute('href'))!).searchParams.get('text');
    expect(message).toContain('saya melihat AR Otak di website Anda');
  }
  await expect(page.getByRole('main').locator('a[href*="wa.me"]')).toBeVisible();
});

test('unconfirmed clients and years are not shown', async ({ page }) => {
  await page.goto('/work/vr-loto-training/');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('VR LOTO Training');
  await expect(main).not.toContainText('PT SGM');
  await expect(main.getByText(/^(Client|Year)$/)).toHaveCount(0);
});

test('each project leads to the next one, and the last leads back to the first', async ({ page }) => {
  await page.goto('/work/ar-brain/');
  await expect(page.getByRole('link', { name: /Next project/ })).toHaveAttribute('href', '/work/ar-molecule-geometry/');
  await page.goto('/work/mall-instagram-filter/');
  await expect(page.getByRole('link', { name: /Next project/ })).toHaveAttribute('href', '/work/ar-brain/');
});
