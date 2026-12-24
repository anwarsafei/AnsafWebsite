import { expect, test, type Page } from '@playwright/test';

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the first world and its project link are there, and dead controls are not', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-scene="learning"]')).toBeVisible();
    for (const id of ['heritage', 'training', 'underwater']) {
      await expect(page.locator(`[data-scene="${id}"]`)).toBeHidden();
    }
    await expect(page.locator('[data-scene-caption]')).toHaveAttribute('href', '/work/ar-brain/');
    await expect(page.locator('[data-doorway-toggle]')).toBeHidden();
    for (const button of await page.locator('[data-scene-button]').all()) await expect(button).toBeHidden();
  });
});

test('the headline comes first on phones and sits beside the doorway on desktops', async ({ page, viewport }) => {
  await page.goto('/');
  const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
  const doorway = (await page.locator('[data-doorway] svg').boundingBox())!;
  if (viewport!.width < 768) expect(title.y + title.height).toBeLessThanOrEqual(doorway.y);
  if (viewport!.width >= 1440) expect(doorway.x).toBeGreaterThanOrEqual(title.x + title.width);
});

const world = (page: Page, id: string) => page.locator(`[data-scene="${id}"]`);
const settled = async (page: Page) => {
  // The change itself runs on real time (0.7 s), not on the test clock.
  await page.waitForTimeout(900);
};

test.describe('automatic change', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await expect(page.locator('[data-doorway-toggle]')).toBeVisible();
  });

  test('the next world opens after six seconds, with its own project link', async ({ page }) => {
    await page.clock.runFor(5900);
    await expect(world(page, 'learning')).toBeVisible();
    await page.clock.runFor(200);
    await expect(world(page, 'heritage')).toBeVisible();
    await expect(world(page, 'learning')).toBeHidden();
    const caption = page.locator('[data-scene-caption]');
    await expect(caption).toHaveAttribute('href', '/work/jogja-world-heritage/');
    await expect(caption).toHaveText('See Jogja World Heritage');
    await expect(page.getByRole('button', { name: 'Heritage' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Learning' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('Pause stops it, and Play starts it again', async ({ page }) => {
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.clock.runFor(20_000);
    await settled(page);
    await expect(world(page, 'learning')).toBeVisible();
    await page.getByRole('button', { name: 'Play' }).click();
    await page.clock.runFor(6100);
    await expect(world(page, 'heritage')).toBeVisible();
  });

  test('clicking several worlds quickly ends on the last one and stays there', async ({ page }) => {
    await page.evaluate(() => {
      for (const id of ['heritage', 'training', 'underwater']) {
        document.querySelector<HTMLButtonElement>(`[data-scene-button="${id}"]`)!.click();
      }
    });
    await expect(world(page, 'underwater')).toBeVisible();
    await page.clock.runFor(20_000);
    await settled(page);
    await expect(world(page, 'underwater')).toBeVisible();
    await expect(page.locator('[data-scene-caption]')).toHaveAttribute('href', '/work/vr-diving/');
  });

  test('a click while the last world is still opening is not lost', async ({ page }) => {
    await page.getByRole('button', { name: 'Training' }).click();
    await expect(world(page, 'training')).toBeVisible();
    await page.getByRole('button', { name: 'Learning' }).click();
    await expect(world(page, 'learning')).toBeVisible();
  });

  test('nothing changes in a background tab, and coming back does not cause a rush', async ({ page }) => {
    const setHidden = (hidden: boolean) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await setHidden(true);
    await page.clock.runFor(30_000);
    await settled(page);
    await expect(world(page, 'learning')).toBeVisible();
    await setHidden(false);
    await page.clock.runFor(5000);
    await settled(page);
    await expect(world(page, 'learning')).toBeVisible();
    await page.clock.runFor(1100);
    await expect(world(page, 'heritage')).toBeVisible();
  });

  test('the project link does not change under a visitor who is about to use it', async ({ page }) => {
    await page.locator('[data-scene-caption]').focus();
    await page.clock.runFor(20_000);
    await settled(page);
    await expect(page.locator('[data-scene-caption]')).toHaveAttribute('href', '/work/ar-brain/');
  });

  test('moving the mouse away does not free the link while the keyboard is still on it', async ({ page }) => {
    const caption = page.locator('[data-scene-caption]');
    await caption.focus();
    await caption.hover();
    await page.mouse.move(0, 0);
    await page.clock.runFor(20_000);
    await settled(page);
    await expect(caption).toHaveAttribute('href', '/work/ar-brain/');
  });
});

/** Scrolls until half of the doorway has left the screen, and says how much larger it is drawn. */
async function scaleWhenHalfPast(page: Page) {
  const svg = page.locator('[data-doorway] svg');
  await svg.evaluate((el) => {
    const box = el.getBoundingClientRect();
    window.scrollTo({ top: box.top + window.scrollY + box.height / 2, behavior: 'instant' });
  });
  await page.waitForTimeout(200);
  return svg.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
}

test('the doorway grows as the visitor scrolls past it', async ({ page }) => {
  await page.goto('/');
  test.skip(!(await page.evaluate(() => CSS.supports('animation-timeline: view()'))), 'this browser cannot tie motion to scrolling');
  expect(await scaleWhenHalfPast(page)).toBeGreaterThan(1.02);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test.describe('for visitors who prefer less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the doorway keeps its size while scrolling', async ({ page }) => {
    await page.goto('/');
    expect(await scaleWhenHalfPast(page)).toBe(1);
  });

  test('worlds stay still until picked, then swap at once', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await page.clock.runFor(20_000);
    await expect(world(page, 'learning')).toBeVisible();
    const swapped = await page.evaluate(() => {
      document.querySelector<HTMLButtonElement>('[data-scene-button="training"]')!.click();
      return document.querySelector('[data-scene="training"]')!.hasAttribute('data-active');
    });
    expect(swapped).toBe(true);
  });
});
