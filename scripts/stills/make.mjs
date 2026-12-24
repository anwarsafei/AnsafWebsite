// Makes every still picture on the site from the 3D models. Run with `npm run stills`, after `npm run models`.
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { build, preview } from 'astro';
import sharp from 'sharp';
import { createServer } from 'vite';

const KINDS = ['headset-1', 'headset-2', 'loto', 'brain', 'tugu', 'excavator', 'diving', 'phone-1', 'phone-2'];
const OUT = 'public/stills';
const asked = process.argv.slice(2);
const unknown = asked.filter((kind) => ![...KINDS, 'stage'].includes(kind));
if (unknown.length) throw new Error(`Unknown still: ${unknown.join(', ')}. Choose from ${[...KINDS, 'stage'].join(', ')}`);
const wanted = (kind) => !asked.length || asked.includes(kind);

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });

/** The objects on their own, for the project pages. */
async function objects(kinds) {
  if (!kinds.length) return;
  const server = await createServer({ configFile: false, logLevel: 'error', server: { port: 4391, strictPort: true, watch: null }, optimizeDeps: { entries: ['scripts/stills/scene.ts'] }, appType: 'custom' });
  await server.listen();
  server.middlewares.use('/still', (_, response) => response.setHeader('content-type', 'text/html').end('<!doctype html><title>Still</title>'));
  await server.warmupRequest('/scripts/stills/scene.ts');
  await Promise.all(kinds.map(async (kind) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1.5 });
    page.on('pageerror', (error) => console.error(kind, error.message));
    await page.goto('http://localhost:4391/still');
    await page.evaluate(async (name) => (await import('/scripts/stills/scene.ts')).draw(name), kind);
    await sharp(await page.screenshot()).resize(1280, 960).jpeg({ quality: 82, mozjpeg: true }).toFile(`${OUT}/${kind}.jpg`);
    await page.close();
  }));
  await server.close();
}

/** The whole stage as the homepage shows it, without its words, and the picture for shared links. */
async function stage() {
  await build({ logLevel: 'error' });
  const server = await preview({ logLevel: 'error', server: { port: 4392 } });
  const shoot = async (width, height, { words = false, dpr = 1, header = 76, touch = false } = {}) => {
    const page = await browser.newPage({ viewport: { width, height: height + header }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch });
    await page.goto(`http://localhost:${server.port}/?3d=always&level=0`);
    await page.addStyleTag({ content: `[data-stage]{min-height:${height}px!important;height:${height}px}[data-actions],[data-actions] *,[data-labels]{visibility:hidden!important}.whatsapp-bar{display:none!important}${words ? '' : '[data-hero]{visibility:hidden}'}` });
    await page.waitForSelector('[data-stage][data-state="live"]', { timeout: 30_000 });
    await page.waitForTimeout(500);
    await page.waitForSelector('[data-stage][data-moving="false"][data-settled="true"]', { timeout: 30_000 });
    const picture = await page.locator('[data-stage]').screenshot();
    await page.close();
    return picture;
  };
  // The headset fills the room between the words and the buttons, so phones of different heights need their own picture.
  const phone = { dpr: 2, touch: true };
  const sizes = [['wide', 1920, 1080], ['tall', 400, 650, { ...phone, header: 200 }], ['mid', 400, 585, { ...phone, header: 200 }], ['short', 400, 544, { ...phone, header: 200 }], ['side', 844, 314, phone]];
  const [shared, ...pictures] = await Promise.all([shoot(1200, 630, { words: true }), ...sizes.map(([, ...size]) => shoot(...size))]);
  for (const [i, [size, width, height, { dpr = 1 } = {}]] of sizes.entries()) {
    const name = `stage-${size}`;
    const image = sharp(pictures[i]).resize(width * dpr, height * dpr);
    await image.clone().jpeg({ quality: 80, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`);
    await image.clone().avif({ quality: 55 }).toFile(`${OUT}/${name}.avif`);
  }
  await sharp(shared).resize(1200, 630).png({ palette: true, colours: 256, dither: 1 }).toFile('public/og.png');
  await server.stop();
}

try {
  await objects(KINDS.filter(wanted));
  if (wanted('stage')) await stage();
} finally {
  await browser.close();
}
process.exit(0);
