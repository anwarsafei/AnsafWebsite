import { expect, test } from '@playwright/test';

test('Services proves VR and AR with projects, and claims none for the rest', async ({ page }) => {
  await page.goto('/services/');
  const main = page.getByRole('main');
  for (const name of ['VR projects', 'AR projects']) {
    const links = main.getByRole('list', { name }).getByRole('link');
    expect(await links.count()).toBeGreaterThanOrEqual(3);
    for (const link of await links.all()) await expect(link).toHaveAttribute('href', /^\/work\/[a-z-]+\/$/);
  }
  for (const name of ['Mobile apps', 'Websites', 'AI integration']) {
    const block = main.locator('div').filter({ has: page.getByRole('heading', { name }) }).last();
    await expect(block.getByRole('link')).toHaveCount(0);
  }
  await expect(main.getByText('3D modelling, 3D animation and Instagram filters')).toBeVisible();
});

test('services lists the six VR projects', async ({ page }) => {
  await page.goto('/services/');
  const links = page.getByRole('main').getByRole('list', { name: 'VR projects' }).getByRole('link');
  const slugs = await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')!.split('/')[2]));
  expect(slugs).toEqual(['vr-loto-training', 'vr-excavator', 'virtual-engineering-lab', 'vr-workshop', 'vr-diving', 'vr-architecture']);
});

test('About says where the studio is and claims nothing unconfirmed', async ({ page }) => {
  for (const path of ['/about/', '/id/about/']) {
    await page.goto(path);
    const text = await page.getByRole('main').innerText();
    expect(text).toContain('Yogyakarta');
    expect(text).not.toMatch(/\b(19|20)\d\d\b/);
    expect(await page.content()).not.toMatch(/@gmail|mailto:/i);
  }
});

test('a wrong address shows help in both languages', async ({ page }) => {
  const response = await page.goto('/no-such-page/');
  expect(response!.status()).toBe(404);
  const main = page.getByRole('main');
  await expect(main.getByText('This page does not exist')).toBeVisible();
  await expect(main.getByText('Halaman ini tidak ada')).toBeVisible();
  await expect(main.locator('a[href="/"]')).toBeVisible();
  await expect(main.locator('a[href="/id/"]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'ID', exact: true })).toHaveAttribute('href', '/id/');
});
