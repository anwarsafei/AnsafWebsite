// Lists what is still missing before the site can go public. Run with `npm run launch-check`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

/** @param {{ projects: any[], clients: any[], siteUrl?: string | undefined, fileExists: (path: string) => boolean }} input */
export function launchIssues({ projects, clients, siteUrl, fileExists }) {
  const issues = [];
  const checkFiles = (owner, paths) => {
    for (const path of paths) {
      if (path && !fileExists(path)) issues.push(`${owner}: the file public${path} does not exist`);
    }
  };
  for (const { slug, media, needsReview } of projects) {
    if (!media?.poster) issues.push(`${slug}: still shows a stand-in picture, add a clip or picture of its own`);
    if (needsReview !== false) issues.push(`${slug}: text has not been checked by Ansaf Studio`);
    checkFiles(slug, [media?.poster, media?.clip, ...(media?.stills ?? []).map(({ src }) => src)]);
  }
  for (const { name, show, confirmed, logo } of clients) {
    if (!show) continue;
    checkFiles(name, [logo]);
    if (confirmed !== true) issues.push(`${name}: shown as a client without confirmed permission`);
  }
  if (!siteUrl || /\/\/(localhost|127\.)/.test(siteUrl)) {
    issues.push('SITE_URL: set it to the public web address before building');
  }
  return issues;
}

if (import.meta.main) {
  const dir = 'src/content/projects';
  const projects = readdirSync(dir).map((file) => ({
    slug: file.replace('.yaml', ''),
    ...parse(readFileSync(`${dir}/${file}`, 'utf8')),
  }));
  const clients = JSON.parse(readFileSync('src/content/clients.json', 'utf8'));
  const issues = launchIssues({
    projects,
    clients,
    siteUrl: process.env.SITE_URL,
    fileExists: (path) => existsSync(`public${path}`),
  });
  console.log(issues.length ? `Not ready to launch, ${issues.length} things left:\n- ${issues.join('\n- ')}` : 'Ready to launch.');
  process.exit(issues.length ? 1 : 0);
}
