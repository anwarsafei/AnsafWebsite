import { expect, test } from '@playwright/test';

test('the homepage tells its story in the agreed order', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText([
    'Clients',
    'VR development',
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

for (const { path, vr } of [
  { path: '/', vr: 'VR development' },
  { path: '/id/', vr: 'Pengembangan VR' },
]) {
  test(`${path} says and shows VR at once`, async ({ page, viewport }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('VR');
    // The headset is on the very first screen, before any scrolling.
    const headset = page.getByRole('main').locator('[data-quest]').filter({ visible: true }).first();
    const box = (await headset.boundingBox())!;
    const bar = await page.getByTestId('whatsapp-bar').boundingBox();
    expect(box.width).toBeGreaterThan(100);
    expect(box.y).toBeGreaterThan(0);
    expect(box.y + box.height).toBeLessThan(bar?.y ?? viewport!.height);

    const section = page.getByRole('region', { name: vr });
    await expect(section.getByRole('img', { name: /Meta Quest 3/ })).toBeVisible();
    await expect(section.locator('a[href*="wa.me"]')).toBeVisible();
    const projects = await section.locator('a[href*="/work/"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(projects.length).toBeGreaterThanOrEqual(4);
    for (const href of projects) {
      const html = await (await page.request.get(href!)).text();
      expect(html, `${href} is a VR project`).toMatch(/class="tech"[^>]*>VR/);
    }
  });
}
