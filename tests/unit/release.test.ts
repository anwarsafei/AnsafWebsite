import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { pagesAddress, release } from '../../scripts/release.mjs';

test('only a repository that is served from the root of its address is accepted', () => {
  expect(pagesAddress('https://github.com/Ansaf-Studio/ansaf-studio.github.io.git')).toBe('https://ansaf-studio.github.io');
  expect(pagesAddress('https://github.com/ansaf/ansaf.github.io')).toBe('https://ansaf.github.io');
  for (const wrong of ['https://github.com/ansaf/website.git', 'https://github.com/ansaf/other.github.io.git', '', undefined]) expect(() => pagesAddress(wrong)).toThrow('github.io');
});

let dir: string;
let remote: string;
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const files = () => git('-C', remote, 'ls-tree', '-r', '--name-only', 'main').split('\n').sort();
/** Stands in for the Astro build. */
const build = (names: string[]) => (site: string) => {
  const out = join(dir, 'dist');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out);
  for (const name of names) writeFileSync(join(out, name), site);
  return out;
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'release-'));
  remote = join(dir, 'remote.git');
  git('init', '-q', '--bare', '-b', 'main', remote);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

test('the first release holds the built site and nothing else', () => {
  release({ remote, address: 'https://ansaf.github.io', build: build(['index.html', 'old.html']) });
  expect(files()).toEqual(['.nojekyll', 'index.html', 'old.html']);
});

test('the next release replaces the files and keeps the custom domain', () => {
  release({ remote, address: 'https://ansaf.github.io', build: build(['index.html', 'old.html']) });
  const work = join(dir, 'work');
  git('clone', '-q', remote, work);
  writeFileSync(join(work, 'CNAME'), 'ansaf.example\n');
  git('-C', work, 'add', '-A');
  git('-C', work, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', 'domain');
  git('-C', work, 'push', '-q', 'origin', 'HEAD:main');
  expect(release({ remote, address: 'https://ansaf.github.io', build: build(['index.html', 'new.html']) })).toBe('https://ansaf.example');
  expect(files()).toEqual(['.nojekyll', 'CNAME', 'index.html', 'new.html']);
  expect(git('-C', remote, 'show', 'main:index.html')).toBe('https://ansaf.example');
});

test('a repository with other files is left alone', () => {
  const work = join(dir, 'work');
  git('clone', '-q', remote, work);
  writeFileSync(join(work, 'thesis.txt'), 'mine');
  git('-C', work, 'add', '-A');
  git('-C', work, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', 'x');
  git('-C', work, 'push', '-q', 'origin', 'HEAD:main');
  expect(() => release({ remote, address: 'https://ansaf.github.io', build: build(['index.html']) })).toThrow('other files');
  expect(files()).toEqual(['thesis.txt']);
  expect(existsSync(join(dir, 'dist'))).toBe(false);
});
