import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { makeClip } from '../../scripts/make-clip.mjs';

let work: string;
let input: string;
let outDir: string;

beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), 'ansaf-clip-'));
  input = join(work, 'original.mp4');
  execFileSync(ffmpeg!, [
    ...['-f', 'lavfi', '-i', 'testsrc2=size=1920x1080:rate=30:duration=12'],
    ...['-f', 'lavfi', '-i', 'sine=duration=12'],
    ...['-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', input],
  ], { stdio: 'ignore' });
}, 60_000);

beforeEach(() => {
  outDir = mkdtempSync(join(work, 'out-'));
});

afterAll(() => rmSync(work, { recursive: true, force: true }));

/** What ffmpeg says about a file. */
const describeVideo = (file: string) => spawnSync(ffmpeg!, ['-hide_banner', '-i', file], { encoding: 'utf8' }).stderr;

test('makes a short, silent, light clip and a matching still', async () => {
  await makeClip({ input, slug: 'vr-diving', start: 2, duration: 6, outDir });

  const clip = join(outDir, 'vr-diving.mp4');
  const info = describeVideo(clip);
  expect(info).toMatch(/Video: h264/);
  expect(info).toMatch(/1280x720/);
  expect(info).toMatch(/Duration: 00:00:06\.0/);
  expect(info).not.toMatch(/Audio:/);
  expect(statSync(clip).size).toBeLessThan(2_000_000);

  const poster = await sharp(readFileSync(join(outDir, 'vr-diving.webp'))).metadata();
  expect([poster.format, poster.width, poster.height]).toEqual(['webp', 1280, 720]);
}, 60_000);

test('lowers the quality when a clip is too heavy', async () => {
  const first = await makeClip({ input, slug: 'vr-diving', start: 0, duration: 6, outDir });
  const second = await makeClip({ input, slug: 'vr-diving', start: 0, duration: 6, outDir, maxBytes: first.bytes });
  expect(second.bytes).toBeLessThan(first.bytes);
}, 60_000);

test('stops, and leaves nothing behind, when a clip cannot be made light enough', async () => {
  await expect(makeClip({ input, slug: 'vr-diving', start: 0, duration: 6, outDir, maxBytes: 1000 })).rejects.toThrow(
    /too heavy/,
  );
  expect(readdirSync(outDir)).toEqual([]);
}, 60_000);

test.each([5, 11, Number.NaN])('refuses a length of %s seconds', async (duration) => {
  await expect(makeClip({ input, slug: 'vr-diving', start: 0, duration, outDir })).rejects.toThrow(/6 to 10 seconds/);
});

test('refuses to run past the end of the video', async () => {
  await expect(makeClip({ input, slug: 'vr-diving', start: 8, duration: 6, outDir })).rejects.toThrow(/12\.0 seconds long/);
});

test('says which file is missing', async () => {
  const missing = join(work, 'nothing.mp4');
  await expect(makeClip({ input: missing, slug: 'vr-diving', start: 0, duration: 6, outDir })).rejects.toThrow(missing);
});

test('refuses a project that does not exist', async () => {
  await expect(makeClip({ input, slug: 'vr-divng', start: 0, duration: 6, outDir })).rejects.toThrow(/no project/i);
  expect(existsSync(join(outDir, 'vr-divng.mp4'))).toBe(false);
});
