// Puts the built site on GitHub Pages: npm run release -- https://github.com/NAME/NAME.github.io.git
// Only the finished pages go there. The source, the documents and their history stay on this computer.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** The web address that belongs to a repository. The site needs the root of an address, so only NAME.github.io will do. */
export function pagesAddress(remote) {
  const [, owner, name] = /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(remote ?? '') ?? [];
  if (!owner || name.toLowerCase() !== `${owner.toLowerCase()}.github.io`) {
    throw new Error('Give the address of a repository called NAME.github.io, for example: npm run release -- https://github.com/NAME/NAME.github.io.git');
  }
  return `https://${name.toLowerCase()}`;
}

/** Builds the site for its address and replaces what is online. Returns the address. */
export function release({ remote, address, build }) {
  const work = mkdtempSync(join(tmpdir(), 'ansaf-release-'));
  const git = (...args) => execFileSync('git', ['-C', work, ...args], { stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8' });
  try {
    git('clone', '-q', '-c', 'core.autocrlf=false', '--depth', '1', remote, '.');
    const old = readdirSync(work).filter((name) => name !== '.git');
    // .nojekyll marks an earlier release. CNAME is the custom domain that GitHub writes there.
    if (old.some((name) => name !== 'CNAME') && !old.includes('.nojekyll')) throw new Error('This repository holds other files. Use an empty one for the website.');
    const domain = old.includes('CNAME') ? readFileSync(join(work, 'CNAME'), 'utf8').trim() : '';
    const site = domain ? `https://${domain}` : address;
    const out = build(site);
    for (const name of old) if (name !== 'CNAME') rmSync(join(work, name), { recursive: true });
    cpSync(out, work, { recursive: true });
    writeFileSync(join(work, '.nojekyll'), '');
    git('add', '-A');
    if (git('status', '--porcelain')) {
      git('commit', '-qm', 'Update the website');
      git('push', '-q', 'origin', 'HEAD:main');
    }
    return site;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  try {
    const remote = process.argv[2];
    const address = pagesAddress(remote);
    const site = release({
      remote,
      address,
      build(url) {
        console.log(`Building the site for ${url} ...`);
        execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { env: { ...process.env, SITE_URL: url }, stdio: ['ignore', 'ignore', 'inherit'] });
        if (!existsSync('dist/index.html')) throw new Error('The build made no homepage.');
        return 'dist';
      },
    });
    console.log(`Sent. The site appears at ${site} within a few minutes.`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
