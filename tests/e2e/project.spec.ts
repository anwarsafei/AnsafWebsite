import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { parse } from 'yaml';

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

test('a client or year is shown only when it is confirmed', async ({ request }) => {
  const dir = 'src/content/projects';
  for (const file of readdirSync(dir)) {
    const { client, clientApproved, year } = parse(readFileSync(`${dir}/${file}`, 'utf8'));
    const html = await (await request.get(`/work/${file.replace('.yaml', '')}/`)).text();
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    expect(main).toContain('</h1>');
    if (client) expect(main.includes(client), `${file} names its client`).toBe(clientApproved === true);
    expect(/<dt[^>]*>Year</.test(main), `${file} shows a year`).toBe(Boolean(year));
  }
});

test('an upright phone recording fits on the screen', async ({ page }) => {
  await page.goto('/work/ar-brain/');
  const height = await page.locator('.media').evaluate(async (media) => {
    const img = document.createElement('img');
    for (const { name } of media.attributes) if (name.startsWith('data-astro-cid')) img.setAttribute(name, '');
    img.width = 1280;
    img.height = 720;
    img.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"/>')}`;
    media.replaceChildren(img);
    await img.decode();
    return img.getBoundingClientRect().height / window.innerHeight;
  });
  expect(height).toBeGreaterThan(0.3);
  expect(height).toBeLessThanOrEqual(0.81);
});

test('each project leads to the next one, and the last leads back to the first', async ({ page }) => {
  await page.goto('/work/ar-brain/');
  await expect(page.getByRole('link', { name: /Next project/ })).toHaveAttribute('href', '/work/vr-loto-training/');
  await page.goto('/work/mall-instagram-filter/');
  await expect(page.getByRole('link', { name: /Next project/ })).toHaveAttribute('href', '/work/ar-brain/');
});

test('projects with an object link to it in 3D, in the same language', async ({ page }) => {
  await page.goto('/id/work/vr-diving/');
  await expect(page.getByRole('link', { name: 'Buka dalam 3D' })).toHaveAttribute('href', '/id/#diving');
  await page.goto('/work/vr-cashier/');
  await expect(page.getByRole('link', { name: 'Open in 3D' })).toHaveCount(0);
});

test('a project without its own picture shows a still, described as what it is', async ({ page }) => {
  await page.goto('/work/vr-cashier/');
  await expect(page.locator('.media').getByRole('img')).toHaveAttribute('alt', 'A white VR headset');
  await page.goto('/id/work/ar-property/');
  await expect(page.locator('.media').getByRole('img')).toHaveAttribute('alt', 'Ponsel yang menampilkan model 3D');
});
