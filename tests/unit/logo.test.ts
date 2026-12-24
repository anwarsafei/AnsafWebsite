import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { expect, test } from 'vitest';

const ORIGINAL = 'docs/superpowers/specs/assets/ansaf-logo-original.png';

/** One value per pixel: true where the picture is darker than 50% grey. */
async function inkMap(source: string, width: number, height: number) {
  const { data } = await sharp(source)
    .resize(width, height, { fit: 'fill' })
    .flatten({ background: '#ffffff' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return Array.from(data, (value) => value < 128);
}

async function difference(area: { x0: number; y0: number; x1: number; y1: number }) {
  const { width = 0, height = 0 } = await sharp(ORIGINAL).metadata();
  const [before, after] = await Promise.all([
    inkMap(ORIGINAL, width, height),
    inkMap('src/assets/logo/logo-full.svg', width, height),
  ]);
  let compared = 0;
  let different = 0;
  before.forEach((ink, i) => {
    const x = i % width;
    const y = Math.floor(i / width);
    const outside = x < area.x0 || x > area.x1 || y < area.y0 || y > area.y1;
    const inTipSlip = x >= 455 && x <= 475 && y >= 35 && y <= 75;
    if (outside || inTipSlip) return;
    compared++;
    if (ink !== after[i]) different++;
  });
  return different / compared;
}

test('the vector logo matches the original picture', async () => {
  expect(await difference({ x0: 0, y0: 0, x1: 929, y1: 929 })).toBeLessThan(0.015);
});

test('the ANSAF letters match closely, not only the large A', async () => {
  expect(await difference({ x0: 200, y0: 788, x1: 776, y1: 894 })).toBeLessThan(0.03);
});

test('the symbol keeps the exact corners measured from the original', () => {
  const mark = readFileSync('src/assets/logo/mark.svg', 'utf8');
  expect(mark).toContain('464,42 751,532 742,747 467,300 162,888 148,652');
  expect(mark).toContain('463,415 556,614 371,614');
});
