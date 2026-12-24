import { expect, test } from '@playwright/test';

test('the homepage tells its story in the agreed order', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText([
    'Clients',
    'Selected work',
    'Why choose us',
    'What we make',
    'How a project runs',
    'Have a project in mind?',
  ]);
});

test('selected work shows the six chosen projects, learning first', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main [data-project]').getByRole('heading', { level: 3 })).toHaveText([
    'AR Brain',
    'AR Molecule Geometry',
    'Virtual Engineering Lab',
    'Jogja World Heritage',
    'VR Diving',
    'VR LOTO Training',
  ]);
});

test('VR and AR come before the other services', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-services]').getByRole('heading', { level: 3 })).toHaveText([
    'Virtual reality',
    'Augmented reality',
    'Mobile apps',
    'Websites',
    'AI integration',
  ]);
});

test('the page ends with a way to start a chat', async ({ page }) => {
  await page.goto('/id/');
  const contact = page.getByRole('region', { name: 'Punya ide proyek?' });
  await expect(contact.getByRole('link')).toHaveAttribute('href', /wa\.me\/6285728657822\?text=Halo/);
});

test('the headline takes two lines on tablets and desktops', async ({ page, viewport }) => {
  test.skip(viewport!.width < 768, 'phones are narrower');
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const lines = await page.getByRole('heading', { level: 1 }).evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
  });
  expect(lines).toBe(2);
});
