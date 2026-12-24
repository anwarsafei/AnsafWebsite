import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('the language switch keeps you on the page and changes its language', async ({ page }) => {
  await page.goto('/id/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await page.getByRole('link', { name: 'EN', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('link', { name: 'EN', exact: true })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('link', { name: 'ID', exact: true })).not.toHaveAttribute('aria-current');
});

test('search engines are told about both languages', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel=alternate][hreflang=id]')).toHaveAttribute('href', /\/id\/$/);
  await expect(page.locator('link[rel=alternate][hreflang=en]')).toHaveAttribute('href', /:4321\/$/);
  await expect(page.locator('link[rel=alternate][hreflang=x-default]')).toHaveAttribute('href', /:4321\/$/);
});

test('the footer links to Instagram', async ({ page }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: /Instagram/ })).toHaveAttribute(
    'href',
    'https://www.instagram.com/ansaf.studio/',
  );
});

test('WhatsApp stays on screen while scrolling', async ({ page, viewport }) => {
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  const link =
    viewport!.width < 768
      ? page.getByTestId('whatsapp-bar').getByRole('link')
      : page.getByRole('banner').getByRole('link', { name: 'WhatsApp us' });
  await expect(link).toBeInViewport({ ratio: 1 });
});

test('the phone WhatsApp bar never covers the end of the footer', async ({ page, viewport }) => {
  test.skip(viewport!.width >= 768, 'the bar is for phones');
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const bar = (await page.getByTestId('whatsapp-bar').boundingBox())!;
  const lastLine = (await page.getByRole('contentinfo').locator('p').last().boundingBox())!;
  expect(lastLine.y + lastLine.height).toBeLessThanOrEqual(bar.y);
});

test('keyboard users can skip straight to the content', async ({ page }) => {
  await page.goto('/');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await skip.focus();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('the skip link is the first stop for the Tab key', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari leaves links out of Tab order by default');
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});

test('the footer lists every client that may be shown, in the chosen order', async ({ page }) => {
  const clients: { name: string; order: number; show: boolean }[] = JSON.parse(readFileSync('src/content/clients.json', 'utf8'));
  const shown = clients.filter((client) => client.show).sort((a, b) => a.order - b.order);
  expect(shown.length).toBeGreaterThan(0);
  await page.goto('/');
  const list = page.getByRole('contentinfo').getByRole('list').first();
  const names = await list.getByRole('listitem').evaluateAll((items) => items.map((li) => li.querySelector('img')?.alt ?? li.textContent!.trim()));
  expect(names).toEqual(shown.map((client) => client.name));
});

test('the header stays on one row on tablets and desktops, in both languages', async ({ page, viewport }) => {
  test.skip(viewport!.width < 768, 'phones use two rows on purpose');
  for (const path of ['/', '/id/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    expect((await page.getByRole('banner').boundingBox())!.height, path).toBeLessThan(80);
  }
});

test('shared links show a preview picture that exists', async ({ page, request }) => {
  await page.goto('/id/');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toMatch(/^https?:\/\//);
  const response = await request.get(new URL(image!).pathname);
  expect(response.status()).toBe(200);
  expect((await response.body()).length).toBeLessThan(300_000);
});
