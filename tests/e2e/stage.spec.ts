import { expect, test, type Page } from '@playwright/test';
import { openLive } from './live';

const stage = (page: Page) => page.locator('[data-stage]');

test('without WebGL the still picture stays', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/?3d=always');
  await page.waitForLoadState('networkidle');
  await expect(stage(page)).toHaveAttribute('data-state', 'still');
  await expect(stage(page).locator('img')).toBeVisible();
});

test('no 3D is downloaded in data-saving mode', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/');
  await page.mouse.move(100, 100);
  await page.mouse.wheel(0, 50);
  await page.waitForTimeout(1000);
  expect(requests.filter((url) => url.includes('/models/'))).toEqual([]);
  await expect(stage(page)).toHaveAttribute('data-state', 'still');
});

test('a failed model download leaves the still picture', async ({ page }) => {
  await page.route('**/models/**', (route) => route.abort());
  const failed = page.waitForEvent('requestfailed', { timeout: 5000 }).catch(() => null);
  await page.goto('/?3d=always');
  await failed;
  await expect(stage(page)).toHaveAttribute('data-state', 'still');
  await expect(stage(page).locator('img')).toBeVisible();
});

test('the 3D waits for the visitor or for three seconds', async ({ page }) => {
  const models: string[] = [];
  page.on('request', (request) => request.url().includes('/models/') && models.push(request.url()));
  await page.goto('/');
  await page.waitForTimeout(1200);
  expect(models).toEqual([]);
});

test('the 3D stage replaces the picture without moving the page', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const before = await page.getByRole('heading', { level: 1 }).boundingBox();
  await openLive(page);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.getByRole('heading', { level: 1 }).boundingBox()).toEqual(before);
  await expect(stage(page).locator('canvas')).toBeVisible();
});

test('drawing stops once the picture has settled', async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.requestAnimationFrame.bind(window);
    Object.assign(window, { frames: 0 });
    window.requestAnimationFrame = (callback) => {
      (window as unknown as { frames: number }).frames++;
      return original(callback);
    };
  });
  await openLive(page);
  await expect(stage(page)).toHaveAttribute('data-settled', 'true', { timeout: 25_000 });
  const count = () => page.evaluate(() => (window as unknown as { frames: number }).frames);
  const settled = await count();
  await page.waitForTimeout(500);
  expect(await count()).toBe(settled);
});

test('losing the graphics context brings the picture back', async ({ page }) => {
  await openLive(page);
  await stage(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(stage(page)).toHaveAttribute('data-state', 'still');
  await expect(stage(page).locator('img')).toBeVisible();
});

test('the headline is one line on desktops and two at most on tablets', async ({ page, viewport }) => {
  test.skip(viewport!.width < 768, 'phones are narrower');
  for (const path of ['/', '/id/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const lines = await page.getByRole('heading', { level: 1 }).evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
    });
    expect(lines, path).toBeLessThanOrEqual(viewport!.width >= 1440 ? 1 : 2);
  }
});

const pick = (page: Page, id: string) => page.locator(`[data-pick="${id}"]`);
const panel = (page: Page, id: string) => page.locator(`[data-panel="${id}"]`);
/** Where the objects are on screen. Only written with ?3d=always. */
async function targets(page: Page): Promise<Record<string, [number, number]>> {
  await expect(stage(page)).toHaveAttribute('data-moving', 'false');
  return JSON.parse((await stage(page).getAttribute('data-targets'))!);
}

test('an object opens by its button and closes with Escape', async ({ page }) => {
  await openLive(page);
  await pick(page, 'loto').click();
  await expect(panel(page, 'loto')).toBeVisible();
  await expect(page).toHaveURL(/#loto$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(panel(page, 'loto')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('an object opens by a click on the object itself', async ({ page, viewport }) => {
  await openLive(page);
  const id = viewport!.width < 1440 ? 'headset' : 'loto';
  const [x, y] = (await targets(page))[id]!;
  await page.mouse.click(x, y);
  await expect(panel(page, id)).toBeVisible();
});

test('the Back button returns to the whole stage', async ({ page }) => {
  await openLive(page);
  await pick(page, 'tugu').click();
  await expect(panel(page, 'tugu')).toBeVisible();
  await page.goBack();
  await expect(panel(page, 'tugu')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('quick choices end on the last one', async ({ page }) => {
  await openLive(page);
  for (const id of ['loto', 'brain', 'tugu']) await pick(page, id).click();
  await expect(panel(page, 'tugu')).toBeVisible();
  await expect(page).toHaveURL(/#tugu$/);
  await expect(page.locator('[data-panel]:visible')).toHaveCount(1);
  await targets(page);
  await expect(page.locator('[data-panel]:visible')).toHaveCount(1);
  await expect(pick(page, 'tugu')).toHaveAttribute('aria-current', 'true');
});

test('/id/#loto opens the exhibit straight away', async ({ page }) => {
  await openLive(page, '/id/#loto');
  await expect(panel(page, 'loto')).toBeVisible();
  await expect(panel(page, 'loto').getByRole('link', { name: 'Lihat proyek' })).toHaveAttribute('href', '/id/work/vr-loto-training/');
});

test('every object can be opened with the keyboard and focus moves to its title', async ({ page }) => {
  await openLive(page);
  for (const id of ['headset', 'loto', 'tugu', 'brain', 'diving', 'excavator']) {
    await pick(page, id).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page, id).getByRole('heading')).toBeFocused();
  }
});

test('dragging sideways turns the stage and does not open anything', async ({ page, viewport }) => {
  await openLive(page);
  const before = await targets(page);
  const y = viewport!.height * 0.55;
  await page.mouse.move(viewport!.width * 0.4, y);
  await page.mouse.down();
  await page.mouse.move(viewport!.width * 0.4 + 140, y, { steps: 6 });
  await page.mouse.up();
  const after = await targets(page);
  expect(new URL(page.url()).hash).toBe('');
  if (viewport!.width >= 1440) expect(Math.abs(after.loto![0] - before.loto![0])).toBeGreaterThan(40);
  await expect(page.locator('[data-panel]:visible')).toHaveCount(0);
});

test('swiping up over the stage scrolls the page', async ({ browser, browserName, viewport }) => {
  test.skip(browserName !== 'chromium' || viewport!.width !== 360, 'real touch gestures need Chromium');
  const context = await browser.newContext({ viewport: viewport!, hasTouch: true, isMobile: true, baseURL: 'http://localhost:4331' });
  const page = await context.newPage();
  await openLive(page);
  const session = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = 0) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 180, y }] });
  await touch('touchStart', 430);
  for (let y = 420; y >= 230; y -= 10) await touch('touchMove', y);
  await touch('touchEnd');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  expect(new URL(page.url()).hash).toBe('');
  await context.close();
});

test('with reduced motion the camera jumps', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLive(page);
  await targets(page);
  await pick(page, 'headset').click();
  await expect(panel(page, 'headset')).toBeVisible();
  const camera = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(document.querySelector<HTMLElement>('[data-stage]')!.dataset.camera)))));
  const first = await camera();
  await page.waitForTimeout(1300);
  expect(await camera()).toBe(first);
});

test('without 3D each button is a link to its project', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/id/');
  await expect(pick(page, 'loto')).toHaveAttribute('href', '/id/work/vr-loto-training/');
  await expect(pick(page, 'headset')).toHaveAttribute('href', '/id/services/');
  await pick(page, 'brain').click();
  await expect(page).toHaveURL(/\/id\/work\/ar-brain\/$/);
});

test('the buttons are links again after the graphics are lost', async ({ page }) => {
  await openLive(page, '/#loto');
  await stage(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(pick(page, 'loto')).toHaveAttribute('href', '/work/vr-loto-training/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('[data-panel]:visible')).toHaveCount(0);
});

/** The visible labels, the points they belong to, and the stage they must stay in. */
const labels = (page: Page) =>
  page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>('[data-stage]')!;
    const targets = JSON.parse(stage.dataset.targets!) as Record<string, [number, number]>;
    const { left, right, top, bottom } = stage.getBoundingClientRect();
    return {
      stage: { left, right, top, bottom },
      labels: [...document.querySelectorAll<HTMLElement>('[data-label]')]
        .filter((label) => !label.hidden)
        .map((label) => {
          const box = label.getBoundingClientRect();
          const [x, y] = targets[`part ${label.dataset.label!.split(' ')[1]}`]!;
          const [dx, dy] = [Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom)];
          return { text: label.textContent!.trim(), left: box.left, right: box.right, top: box.top, bottom: box.bottom, away: Math.hypot(dx, dy) };
        }),
    };
  });
type Labels = Awaited<ReturnType<typeof labels>>;

function expectTidy({ stage, labels: all }: Labels) {
  for (const label of all) {
    expect(label.left, `${label.text} is inside the stage`).toBeGreaterThanOrEqual(stage.left);
    expect(label.right, `${label.text} is inside the stage`).toBeLessThanOrEqual(stage.right);
    expect(label.top, `${label.text} is inside the stage`).toBeGreaterThanOrEqual(stage.top);
    expect(label.away, `${label.text} is close to its part`).toBeLessThan(80);
    for (const other of all) {
      if (other === label) continue;
      const apart = label.right <= other.left || other.right <= label.left || label.bottom <= other.top || other.bottom <= label.top;
      expect(apart, `${label.text} does not cover ${other.text}`).toBe(true);
    }
  }
}

const slide = async (page: Page, id: string, value: string) => {
  await page.locator(`[data-panel="${id}"] [data-open]`).fill(value);
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-moving', 'false');
};

for (const [id, texts] of [
  ['headset', ['Front cover', 'Cameras', 'Lenses', 'Face pad']],
  ['tugu', ['Base', 'Body', 'Spire']],
  ['brain', ['Frontal lobe', 'Parietal lobe', 'Temporal lobe', 'Occipital lobe', 'Cerebellum', 'Brainstem']],
  ['diving', ['Tank', 'Regulator', 'Mask']],
] as const) {
  test(`sliding takes the ${id} apart and shows its labels`, async ({ page }) => {
    await openLive(page, `/#${id}`);
    await expect(page.locator('[data-stage]')).toHaveAttribute('data-moving', 'false', { timeout: 20_000 });
    expect((await labels(page)).labels).toEqual([]);
    await slide(page, id, '100');
    const open = await labels(page);
    expect(open.labels.map(({ text }) => text).sort()).toEqual([...texts].sort());
    expectTidy(open);
    // Closing the object, or leaving it, puts everything back.
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-label]:visible')).toHaveCount(0);
    await expect(page.locator(`[data-panel="${id}"] [data-open]`)).toHaveValue('0');
  });
}

test('labels follow when the window changes size', async ({ page, viewport }) => {
  test.skip(viewport!.width !== 1440, 'one size change is enough');
  await openLive(page, '/#brain');
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-moving', 'false', { timeout: 20_000 });
  await slide(page, 'brain', '100');
  const before = await page.locator('[data-stage]').getAttribute('data-targets');
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.locator('[data-stage]')).not.toHaveAttribute('data-targets', before!);
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-moving', 'false');
  const after = await labels(page);
  expect(after.labels).toHaveLength(6);
  expectTidy(after);
});

test('the excavator arm moves with its slider', async ({ page }) => {
  await openLive(page, '/#excavator');
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-moving', 'false', { timeout: 20_000 });
  const bucket = async () => (JSON.parse((await page.locator('[data-stage]').getAttribute('data-targets'))!) as Record<string, [number, number]>)['part bucket']!;
  const before = await bucket();
  const slider = page.getByRole('slider', { name: 'Move the arm' });
  await slider.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('PageUp');
  await expect.poll(bucket).not.toEqual(before);
  await expect(page.locator('[data-label]:visible')).toHaveCount(0);
});
