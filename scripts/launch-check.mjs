// Lists what is still missing before the site can go public. Run with `npm run launch-check`.
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

/** @param {{ projects: any[], clients: any[], siteUrl?: string | undefined }} input */
export function launchIssues({ projects, clients, siteUrl }) {
  const issues = [];
  for (const { slug, media, needsReview } of projects) {
    if (!media?.poster) issues.push(`${slug}: still shows a drawing, add a clip or picture`);
    if (needsReview !== false) issues.push(`${slug}: text has not been checked by Ansaf Studio`);
  }
  for (const { name, show, confirmed } of clients) {
    if (show && confirmed !== true) issues.push(`${name}: shown as a client without confirmed permission`);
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
  const issues = launchIssues({ projects, clients, siteUrl: process.env.SITE_URL });
  console.log(issues.length ? `Not ready to launch, ${issues.length} things left:\n- ${issues.join('\n- ')}` : 'Ready to launch.');
  process.exit(issues.length ? 1 : 0);
}
