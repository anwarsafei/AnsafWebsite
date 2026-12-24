// Measures the built site as a mid-range phone on mobile data. Run `npm run build` first.
import { chromium } from '@playwright/test';
import { preview } from 'astro';
import lighthouse from 'lighthouse';

const PAGES = ['/', '/work/', '/work/ar-brain/', '/services/'];
const MINIMUM = 90;
const CHROME_PORT = 9223;

const server = await preview({ server: { port: 4330 }, logLevel: 'error' });
const browser = await chromium.launch({ args: [`--remote-debugging-port=${CHROME_PORT}`] });
let failed = false;

// One page at a time: measuring in parallel would make every page look slower.
for (const path of PAGES) {
  const result = await lighthouse(`http://localhost:${server.port}${path}`, {
    port: CHROME_PORT,
    logLevel: 'error',
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
  });
  const { categories, audits } = result.lhr;
  const scores = Object.values(categories).map(({ title, score }) => `${title} ${Math.round(score * 100)}`);
  const timings = ['largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time'].map(
    (id) => `${audits[id].title} ${audits[id].displayValue}`,
  );
  console.log(`${path}\n  ${scores.join(', ')}\n  ${timings.join(', ')}`);
  for (const id of ['performance', 'accessibility']) {
    if (categories[id].score * 100 < MINIMUM) {
      failed = true;
      console.log(`  ${categories[id].title} is under ${MINIMUM}`);
    }
  }
}

await browser.close();
await server.stop();
process.exit(failed ? 1 : 0);
