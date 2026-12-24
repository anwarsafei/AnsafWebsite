import { existsSync, readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { EXHIBITS } from '../../src/stage/exhibits';

const slugs = readdirSync('src/content/projects').map((file) => file.replace('.yaml', ''));
const englishPages = ['/', '/work/', '/services/', '/about/', ...slugs.map((slug) => `/work/${slug}/`)];
const pages = [...englishPages, ...englishPages.map((path) => `/id${path}`)];

async function expectToFit(page: Page) {
  const [content, screen] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(content, 'no sideways scrolling').toBeLessThanOrEqual(screen!);
  const cutOff = await page.evaluate(() =>
    [...document.querySelectorAll('h1, h2, h3, p, a, button, dt, dd')]
      .filter((el) => el.checkVisibility() && !el.classList.contains('skip'))
      .filter((el) => getComputedStyle(el).display !== 'inline')
      .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1 || el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.textContent!.trim()),
  );
  expect(cutOff, 'no text is cut off').toEqual([]);
}

for (const path of [...pages, '/404.html']) {
  test(`${path} fits the screen and is accessible`, async ({ page, viewport }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    await expectToFit(page);
    if (viewport!.width === 360) {
      // Small phones, and phones set to larger text.
      await page.setViewportSize({ width: 320, height: 640 });
      await expectToFit(page);
      await page.setViewportSize(viewport!);
      const larger = await page.addStyleTag({ content: 'html { font-size: 130% }' });
      await expectToFit(page);
      await larger.evaluate((el) => el.parentNode!.removeChild(el));
    }

    const nameless = await page.evaluate(() =>
      [...document.querySelectorAll('img, svg')]
        .filter((el) => !el.closest('[aria-hidden="true"]'))
        .filter((el) => !(el.getAttribute('alt') || el.getAttribute('aria-label') || el.querySelector('title')))
        .map((el) => el.outerHTML.slice(0, 120)),
    );
    expect(nameless, 'every picture has a description').toEqual([]);

    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
}

test.describe('the built files', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium-1440', 'the same in every browser');
  });

  const read = (path: string) => readFileSync(`dist${path}index.html`, 'utf8');
  const links = (html: string) => [...html.matchAll(/\shref="([^"]+)"/g)].map((m) => m[1]!.replaceAll('&#38;', '&').replaceAll('&amp;', '&'));

  test('every page exists in both languages, and there are no others', () => {
    const built = readdirSync('dist', { recursive: true, encoding: 'utf8' })
      .map((file) => `/${file.replaceAll('\\', '/')}`)
      .filter((file) => file.endsWith('.html') && file !== '/404.html')
      .map((file) => file.replace(/index\.html$/, ''));
    expect(built.sort()).toEqual([...pages].sort());
  });

  test('every internal link leads somewhere', () => {
    const objects = EXHIBITS.map(({ id }) => id as string);
    const leads = (href: string) => {
      const [path, hash] = href.split('#') as [string, string?];
      return existsSync(`dist${path.endsWith('/') ? `${path}index.html` : path}`) && (hash === undefined || objects.includes(hash));
    };
    const broken = pages.flatMap((page) =>
      links(read(page))
        .filter((href) => href.startsWith('/'))
        .filter((href) => !leads(href))
        .map((href) => `${page} -> ${href}`),
    );
    expect(broken).toEqual([]);
  });

  test('every page links to WhatsApp with the right number and language', () => {
    for (const page of pages) {
      const chats = links(read(page)).filter((href) => href.includes('wa.me'));
      expect(chats.length, page).toBeGreaterThanOrEqual(3);
      for (const chat of chats) {
        const url = new URL(chat);
        expect(url.pathname, page).toBe('/6285728657822');
        expect(url.searchParams.get('text'), page).toMatch(page.startsWith('/id/') ? /^Halo Ansaf Studio, saya / : /^Hello Ansaf Studio, I/);
      }
    }
  });

  test('titles and descriptions are filled in and different on every page', () => {
    const heads = pages.map((page) => {
      const html = read(page);
      return [html.match(/<title>([^<]+)<\/title>/)?.[1], html.match(/name="description" content="([^"]+)"/)?.[1]].join(' / ');
    });
    expect(heads.filter((head) => head.includes('undefined') || head.startsWith(' /'))).toEqual([]);
    const repeated = heads.filter((head, i) => heads.indexOf(head) !== i);
    expect(repeated).toEqual([]);
  });
});
