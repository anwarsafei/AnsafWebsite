// Cuts a short, silent clip and a matching still from an original video.
// node scripts/make-clip.mjs --in media-source/diving.mp4 --slug vr-diving --start 12 --duration 8
import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';

const MAX_BYTES = 2_000_000;
const MAX_WIDTH = 1280;
/** Quality steps to try in turn. Higher numbers make smaller files. */
const QUALITIES = [26, 30, 34, 38];

const run = (args) =>
  new Promise((resolve) => {
    execFile(ffmpeg, ['-hide_banner', '-y', ...args], { maxBuffer: 50_000_000 }, (error, _out, log) => {
      resolve({ failed: Boolean(error), log });
    });
  });

async function lengthOf(input) {
  const { log } = await run(['-i', input]);
  const match = log.match(/Duration: (\d+):(\d+):([\d.]+)/);
  if (!match) throw new Error(`This file is not a video that can be read: ${input}`);
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

export async function makeClip({ input, slug, start, duration, outDir = 'public/media', maxBytes = MAX_BYTES }) {
  if (!(duration >= 6 && duration <= 10)) throw new Error('A clip must be 6 to 10 seconds long.');
  if (!(start >= 0)) throw new Error('The start must be a number of seconds, 0 or later.');
  if (!existsSync(`src/content/projects/${slug}.yaml`)) throw new Error(`There is no project called "${slug}".`);
  if (!existsSync(input)) throw new Error(`This video does not exist: ${input}`);
  const length = await lengthOf(input);
  if (start + duration > length) {
    throw new Error(`The video is ${length.toFixed(1)} seconds long, so this clip would run past its end.`);
  }

  // Work in a temporary folder, so a failed run never replaces a good clip.
  const work = mkdtempSync(join(tmpdir(), 'make-clip-'));
  const clip = join(work, 'clip.mp4');
  const frame = join(work, 'frame.png');
  const still = join(work, 'still.webp');
  try {
    let bytes = Infinity;
    for (const quality of QUALITIES) {
      const { failed, log } = await run([
        ...['-ss', String(start), '-i', input, '-t', String(duration)],
        ...['-an', '-vf', `scale='min(${MAX_WIDTH},iw)':-2,fps=30`],
        ...['-c:v', 'libx264', '-crf', String(quality), '-preset', 'slow', '-pix_fmt', 'yuv420p'],
        ...['-map_metadata', '-1', '-movflags', '+faststart', clip],
      ]);
      if (failed) throw new Error(`The video could not be converted:\n${log.slice(-600)}`);
      bytes = statSync(clip).size;
      if (bytes < maxBytes) break;
    }
    if (bytes >= maxBytes) {
      throw new Error('This clip is still too heavy at the lowest quality. Choose a shorter or calmer part of the video.');
    }

    const { failed, log } = await run(['-i', clip, '-frames:v', '1', frame]);
    if (failed) throw new Error(`The still could not be made:\n${log.slice(-600)}`);
    await sharp(readFileSync(frame)).webp({ quality: 80 }).toFile(still);

    mkdirSync(outDir, { recursive: true });
    copyFileSync(clip, join(outDir, `${slug}.mp4`));
    copyFileSync(still, join(outDir, `${slug}.webp`));
    return { bytes };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  try {
    const { values } = parseArgs({
      options: {
        in: { type: 'string' },
        slug: { type: 'string' },
        start: { type: 'string', default: '0' },
        duration: { type: 'string', default: '8' },
      },
    });
    if (!values.in || !values.slug) {
      throw new Error('Usage: node scripts/make-clip.mjs --in <video> --slug <project> --start <seconds> --duration <6-10>');
    }
    const { bytes } = await makeClip({
      input: values.in,
      slug: values.slug,
      start: Number(values.start),
      duration: Number(values.duration),
    });
    console.log(`Made public/media/${values.slug}.mp4 (${(bytes / 1_000_000).toFixed(1)} MB) and its still.
Add this to src/content/projects/${values.slug}.yaml, and update posterAlt to describe the still:

media:
  poster: /media/${values.slug}.webp
  clip: /media/${values.slug}.mp4`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
