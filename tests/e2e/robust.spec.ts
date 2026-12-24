import { expect, test, type Browser, type Page } from '@playwright/test';
import sharp from 'sharp';
import { openLive } from './live';
import { inOtherUnits } from './studio-model';

const stage = (page: Page) => page.locator('[data-stage]');
const panel = (page: Page, id: string) => page.locator(`[data-panel="${id}"]`);
const pick = (page: Page, id: string) => page.locator(`[data-pick="${id}"]`);
const slider = (page: Page, id: string) => panel(page, id).getByRole('slider');
const labels = (page: Page) => page.locator('[data-label]:visible');
const still = (page: Page) => expect(stage(page)).toHaveAttribute('data-moving', 'false', { timeout: 20_000 });
const targets = async (page: Page) => JSON.parse((await stage(page).getAttribute('data-targets'))!) as Record<string, [number, number]>;

/** Both ends of a slider's track, a little inside. */
async function track(page: Page, id: string) {
  await slider(page, id).scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await slider(page, id).boundingBox())!;
  return { from: [x + 12, y + height / 2], to: [x + width - 12, y + height / 2] } as { from: [number, number]; to: [number, number] };
}

/** A phone with a touch screen. Only Chromium can send real touches. */
async function phone(browser: Browser, viewport = { width: 360, height: 740 }) {
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, baseURL: 'http://localhost:4331' });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  return { page, touch, close: () => context.close() };
}

/** Holds back a model until it is let go. */
async function hold(page: Page, id: string) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(`**/models/${id}.glb`, async (route) => {
    await held;
    await route.continue();
  });
  return () => release();
}

test('the slider can be dragged with a mouse', async ({ page }) => {
  await openLive(page, '/#brain');
  await still(page);
  const { from, to } = await track(page, 'brain');
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 8 });
  await page.mouse.up();
  expect(Number(await slider(page, 'brain').inputValue())).toBeGreaterThan(90);
  await expect(labels(page)).toHaveCount(6);
});

test('the slider can be dragged with a finger', async ({ browser, browserName, viewport }) => {
  test.skip(browserName !== 'chromium' || viewport!.width !== 360, 'real touch needs Chromium');
  const { page, touch, close } = await phone(browser);
  await openLive(page, '/#brain');
  await still(page);
  const { from, to } = await track(page, 'brain');
  await touch('touchStart', from);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [from[0] + ((to[0] - from[0]) * i) / 10, from[1]]);
  await touch('touchEnd');
  expect(Number(await slider(page, 'brain').inputValue())).toBeGreaterThan(90);
  await expect(labels(page)).toHaveCount(6);
  await close();
});

test('an object that is still loading says so and cannot be used yet', async ({ page }) => {
  const release = await hold(page, 'brain');
  await openLive(page);
  await pick(page, 'brain').click();
  await expect(panel(page, 'brain')).toContainText('Loading the 3D model');
  await expect(slider(page, 'brain')).toBeDisabled();
  release();
  await expect(slider(page, 'brain')).toBeEnabled();
  await expect(panel(page, 'brain')).not.toContainText('Loading the 3D model');
  await slider(page, 'brain').fill('100');
  await expect(labels(page)).toHaveCount(6);
});

test('the lockout cannot be started before its machine is there', async ({ page, viewport }) => {
  test.skip(viewport!.width >= 1440, 'desktops load the machine before the stage starts');
  const release = await hold(page, 'loto');
  await openLive(page, '/id/');
  await pick(page, 'loto').click();
  const start = panel(page, 'loto').getByRole('button', { name: 'Coba latihannya' });
  await expect(start).toBeDisabled();
  await expect(panel(page, 'loto')).toContainText('Memuat model 3D');
  release();
  await start.click();
  await expect(panel(page, 'loto')).toHaveAttribute('data-loto-step', 'power');
});

test('an object that cannot be loaded says so, and can be tried again', async ({ page }) => {
  await page.route('**/models/brain.glb', (route) => route.abort());
  await openLive(page);
  await pick(page, 'brain').click();
  await expect(panel(page, 'brain')).toContainText('The 3D model could not be loaded');
  await expect(slider(page, 'brain')).toBeDisabled();
  await expect(panel(page, 'brain').getByRole('link', { name: 'View project' })).toBeVisible();
  await page.unroute('**/models/brain.glb');
  await page.keyboard.press('Escape');
  await pick(page, 'brain').click();
  await expect(slider(page, 'brain')).toBeEnabled();
  await expect(panel(page, 'brain')).not.toContainText('could not be loaded');
});

test('an address with an object starts the 3D at once', async ({ page }) => {
  await page.goto('/');
  test.skip(!(await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))), 'this browser build has no WebGL2');
  await page.goto('about:blank');
  // The first state after "still", and when it came.
  await page.addInitScript(() => {
    const seen = window as unknown as { began?: number };
    new MutationObserver(() => {
      if (document.querySelector('[data-stage]:not([data-state="still"])')) seen.began ??= performance.now();
    }).observe(document, { subtree: true, childList: true, attributeFilter: ['data-state'] });
  });
  await page.goto('/#brain');
  await page.waitForFunction(() => (window as unknown as { began?: number }).began);
  const { began, loaded } = await page.evaluate(() => ({
    began: (window as unknown as { began: number }).began,
    loaded: performance.getEntriesByType('navigation').map((entry) => (entry as PerformanceNavigationTiming).loadEventEnd)[0]!,
  }));
  expect(began - loaded).toBeLessThan(1000);
});

test('the stage says that it is loading the object from the address', async ({ page }) => {
  const release = await hold(page, 'brain');
  await page.goto('/?3d=always#brain');
  test.skip(!(await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))), 'this browser build has no WebGL2');
  const waiting = page.locator('[data-actions]').getByText('Loading the 3D model');
  await expect(waiting).toBeVisible();
  release();
  await expect(panel(page, 'brain')).toBeVisible({ timeout: 20_000 });
  await expect(waiting).toBeHidden();
});

test('"Open in 3D" is only offered where 3D works', async ({ page }) => {
  await page.goto('/work/ar-brain/');
  test.skip(!(await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))), 'this browser build has no WebGL2');
  await expect(page.getByRole('link', { name: 'Open in 3D' })).toBeVisible();
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.reload();
  await expect(page.getByRole('link', { name: 'Open in 3D' })).toBeHidden();
});

test('a phone on its side shows one object and keeps the choices in sight', async ({ browser, browserName, viewport }) => {
  test.skip(browserName !== 'chromium' || viewport!.width !== 360, 'one phone is enough');
  const { page, close } = await phone(browser, { width: 844, height: 390 });
  const models: string[] = [];
  page.on('request', (request) => request.url().endsWith('.glb') && models.push(request.url().split('/').at(-1)!));
  await openLive(page);
  await still(page);
  expect(models.filter((name) => name !== 'controller.glb')).toEqual(['headset.glb']);
  await expect(pick(page, 'excavator')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
  await pick(page, 'brain').click();
  await expect(slider(page, 'brain')).toBeInViewport({ ratio: 1 });
  await close();
});

test('a studio model in other units opens in the same way', async ({ page }) => {
  await openLive(page, '/#headset');
  await still(page);
  const open = async () => {
    await slider(page, 'headset').fill('100');
    await still(page);
    return targets(page);
  };
  const usual = await open();
  const body = await inOtherUnits('headset', 0.1);
  await page.route('**/models/headset.glb', (route) => route.fulfill({ body, contentType: 'model/gltf-binary' }));
  await page.goto('about:blank');
  await openLive(page, '/#headset');
  await still(page);
  const other = await open();
  for (const part of ['plate', 'cameras', 'lenses', 'pad'].map((name) => `part ${name}`)) {
    const [[x, y], [a, b]] = [usual[part]!, other[part]!];
    expect(Math.hypot(x - a, y - b), part).toBeLessThan(6);
  }
});

test('the lockout works with a studio model in other units', async ({ page }) => {
  const begin = async () => {
    await openLive(page, '/#loto');
    await panel(page, 'loto').getByRole('button', { name: 'Try the lockout' }).click();
    await still(page);
    return targets(page);
  };
  const usual = await begin();
  const body = await inOtherUnits('loto', 0.1);
  await page.route('**/models/loto.glb', (route) => route.fulfill({ body, contentType: 'model/gltf-binary' }));
  await page.goto('about:blank');
  let at = await begin();
  for (const part of ['lever', 'leverEnd', 'padlock', 'hasp', 'start']) {
    const [[x, y], [a, b]] = [usual[part]!, at[part]!];
    expect(Math.hypot(x - a, y - b), part).toBeLessThan(6);
  }
  const step = (name: string) => expect(panel(page, 'loto')).toHaveAttribute('data-loto-step', name);
  const drag = async (from: [number, number], to: [number, number]) => {
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 8 });
    await page.mouse.up();
  };
  await drag(at.lever!, at.leverEnd!);
  await step('lock');
  await still(page);
  at = await targets(page);
  await drag(at.padlock!, at.hasp!);
  await step('test');
});

/** Where the bright headset is in a picture of the stage. */
async function headsetIn(picture: Buffer) {
  const { data, info } = await sharp(picture).greyscale().raw().toBuffer({ resolveWithObject: true });
  const columns: number[] = [];
  for (let x = 0; x < info.width; x++) {
    let bright = 0;
    for (let y = 0; y < info.height; y++) if (data[(y * info.width + x) * info.channels]! > 120) bright++;
    if (bright > info.height * 0.02) columns.push(x);
  }
  return { left: columns[0]!, right: columns.at(-1)!, width: columns.at(-1)! - columns[0]! };
}

for (const [width, height] of [[360, 640], [360, 740], [390, 664], [412, 780], [390, 844], [412, 915], [844, 390]] as const) {
  test(`the headset keeps its size when the 3D replaces the picture at ${width}x${height}`, async ({ browser, browserName, viewport }) => {
    test.skip(browserName !== 'chromium' || viewport!.width !== 360, 'one browser is enough');
    const { page, close } = await phone(browser, { width, height });
    const shot = async () => {
      await page.addStyleTag({ content: '[data-hero],[data-actions],.whatsapp-bar,header{visibility:hidden!important}' });
      return headsetIn(await stage(page).screenshot());
    };
    await page.goto('/');
    await page.evaluate(() => document.querySelector<HTMLImageElement>('[data-picture] img')!.decode());
    const before = await shot();
    await openLive(page);
    await expect(stage(page)).toHaveAttribute('data-settled', 'true', { timeout: 25_000 });
    await page.waitForTimeout(700);
    const after = await shot();
    expect(Math.abs(after.width / before.width - 1), `${before.width} px, then ${after.width} px`).toBeLessThan(0.1);
    expect(Math.abs(after.left - before.left)).toBeLessThan(width * 0.05);
    await close();
  });
}

test('two fingers can zoom the page over the stage', async ({ browser, browserName, viewport }) => {
  test.skip(browserName !== 'chromium' || viewport!.width !== 360, 'real touch needs Chromium');
  const { page, touch, close } = await phone(browser);
  await openLive(page);
  await still(page);
  await touch('touchStart', [170, 330], [190, 330]);
  for (let i = 1; i <= 10; i++) await touch('touchMove', [170 - i * 10, 330], [190 + i * 10, 330]);
  await touch('touchEnd');
  await expect.poll(() => page.evaluate(() => visualViewport!.scale)).toBeGreaterThan(1.5);
  await close();
});

test('skipping to the content leaves an open object open', async ({ page }) => {
  await openLive(page, '/#brain');
  await expect(panel(page, 'brain')).toBeVisible();
  await page.getByRole('link', { name: 'Skip to content' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  await page.waitForTimeout(300);
  await expect(panel(page, 'brain')).toBeVisible();
  await expect(pick(page, 'brain')).not.toBeFocused();
});

test('?level= keeps its quality level on a slow device', async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => window.setTimeout(() => original(callback), 60);
  });
  await page.goto('/?3d=always&fps&level=1');
  test.skip(!(await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))), 'this browser build has no WebGL2');
  await expect(stage(page)).toHaveAttribute('data-state', 'live', { timeout: 20_000 });
  await page.waitForTimeout(3500);
  await expect(page.locator('.meter')).toContainText(/ms, level 1$/);
});
