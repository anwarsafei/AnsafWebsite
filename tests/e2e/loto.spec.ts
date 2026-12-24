import { expect, test, type Page } from '@playwright/test';
import { openLive } from './live';

const panel = (page: Page) => page.locator('[data-panel=loto]');
const step = (page: Page, name: string) => expect(panel(page)).toHaveAttribute('data-loto-step', name);
const button = (page: Page, name: string) => panel(page).getByRole('button', { name });

type Target = 'lever' | 'leverEnd' | 'padlock' | 'hook' | 'hasp' | 'start';
/** Where the parts of the machine are on the page, once nothing moves. */
async function targets(page: Page): Promise<Record<Target, [number, number]>> {
  const stage = page.locator('[data-stage]');
  await expect(stage).toHaveAttribute('data-moving', 'false');
  return JSON.parse((await stage.getAttribute('data-targets'))!);
}
async function begin(page: Page, path = '/#loto') {
  await openLive(page, path);
  await button(page, path.startsWith('/id/') ? 'Coba latihannya' : 'Try the lockout').click();
  await step(page, 'power');
}
async function drag(page: Page, from: [number, number], to: [number, number], release = true) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 });
  await page.mouse.move(...to, { steps: 4 });
  if (release) await page.mouse.up();
}
async function pullLever(page: Page) {
  const { lever, leverEnd } = await targets(page);
  await drag(page, lever, leverEnd);
  await step(page, 'lock');
}

test('the task can be finished with the keyboard only', async ({ page }) => {
  await openLive(page, '/#loto');
  await button(page, 'Try the lockout').focus();
  await page.keyboard.press('Enter');
  for (const [name, next] of [['Turn off the power', 'lock'], ['Attach the padlock', 'test'], ['Press start', 'done']] as const) {
    await expect(button(page, name)).toBeFocused();
    await page.keyboard.press('Enter');
    await step(page, next);
  }
  await expect(panel(page).getByRole('link', { name: 'Talk about a VR project' })).toBeFocused();
  await expect(panel(page).getByRole('link', { name: 'View project' })).toBeVisible();
  await expect(button(page, 'Try again')).toBeVisible();
});

test('the task can be finished by dragging in 3D', async ({ page }) => {
  await begin(page);
  await pullLever(page);
  const { padlock, hasp } = await targets(page);
  await drag(page, padlock, hasp);
  await step(page, 'test');
  await page.mouse.click(...(await targets(page)).start);
  await step(page, 'done');
});

test('the task can be finished with a finger and the page stays still', async ({ browser, browserName, viewport }) => {
  test.skip(browserName !== 'chromium' || viewport!.width !== 360, 'real touch needs Chromium');
  const context = await browser.newContext({ viewport: viewport!, hasTouch: true, isMobile: true, baseURL: 'http://localhost:4331' });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  const swipe = async (from: [number, number], to: [number, number]) => {
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: [number, number]) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] });
    await send('touchStart', from);
    for (let i = 1; i <= 10; i++) await send('touchMove', [from[0] + ((to[0] - from[0]) * i) / 10, from[1] + ((to[1] - from[1]) * i) / 10]);
    await send('touchEnd');
  };
  await begin(page, '/id/#loto');
  const scrolled = await page.evaluate(() => scrollY);
  let at = await targets(page);
  await swipe(at.lever, at.leverEnd);
  await step(page, 'lock');
  at = await targets(page);
  await swipe(at.padlock, at.hasp);
  await step(page, 'test');
  expect(await page.evaluate(() => scrollY)).toBe(scrolled);
  await context.close();
});

test('a lever pulled only a little goes back up', async ({ page }) => {
  await begin(page);
  const { lever, leverEnd } = await targets(page);
  await drag(page, lever, [lever[0], lever[1] + (leverEnd[1] - lever[1]) * 0.3]);
  await step(page, 'power');
  expect((await targets(page)).lever).toEqual(lever);
});

test('a padlock dropped elsewhere goes back to its hook', async ({ page }) => {
  await begin(page);
  await pullLever(page);
  const before = await targets(page);
  const box = (await page.locator('[data-stage] canvas').boundingBox())!;
  await drag(page, before.padlock, [box.x + box.width - 12, box.y + 12]);
  await step(page, 'lock');
  const after = await targets(page);
  expect(after.padlock).toEqual(before.padlock);
  await drag(page, after.padlock, after.hasp);
  await step(page, 'test');
});

test('a cancelled drag also returns the padlock', async ({ page }) => {
  await begin(page);
  await pullLever(page);
  const before = await targets(page);
  await drag(page, before.padlock, [before.padlock[0] - 90, before.padlock[1] - 60], false);
  await page.locator('[data-stage] canvas').dispatchEvent('pointercancel', { pointerId: 1 });
  await page.mouse.up();
  await step(page, 'lock');
  expect((await targets(page)).padlock).toEqual(before.padlock);
});

test('starting too early explains the mistake', async ({ page }) => {
  await begin(page);
  await button(page, 'Turn off the power').click();
  await button(page, 'Press start').click();
  await step(page, 'mistake');
  await expect(panel(page).getByRole('status')).toContainText('The machine started again.');
  await button(page, 'Turn off the power').click();
  await step(page, 'lock');
});

test('leaving and returning starts the task afresh', async ({ page }) => {
  await begin(page);
  await button(page, 'Turn off the power').click();
  await step(page, 'lock');
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await page.locator('[data-pick=loto]').click();
  await expect(panel(page)).not.toHaveAttribute('data-loto-step', /./);
  await button(page, 'Try the lockout').click();
  await step(page, 'power');
});

test('each step is announced, in the language of the page', async ({ page }) => {
  await openLive(page, '/id/#loto');
  const status = panel(page).getByRole('status');
  await expect(status).toBeEmpty();
  await button(page, 'Coba latihannya').click();
  await expect(status).toHaveText('Matikan daya. Tarik tuas ke bawah.');
  await button(page, 'Matikan daya').click();
  await expect(status).toHaveText('Kunci. Geser gembok merah ke tuas.');
});
