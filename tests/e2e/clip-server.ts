import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test as base } from '@playwright/test';

const clip = readFileSync('tests/e2e/fixtures/clip.mp4');

interface ClipSite {
  /** Address of the site as served here. */
  url: string;
  /** Clip to put on the AR Brain card. No project has a real one yet. */
  onCard: '/clip.mp4' | '/missing.mp4';
  /** Every clip the browser asked for. */
  requests: string[];
}

/**
 * Serves the real site with a clip on one card. A real server is needed because
 * WebKit loads video where Playwright can neither see nor replace the request.
 */
export const test = base.extend<{ clipSite: ClipSite }>({
  clipSite: async ({ baseURL }, use) => {
    const site: ClipSite = { url: '', onCard: '/clip.mp4', requests: [] };
    const server = createServer(async (request, response) => {
      const path = request.url!;
      if (!path.endsWith('.mp4')) {
        const page = await fetch(new URL(path, baseURL));
        const type = page.headers.get('content-type') ?? '';
        let body = Buffer.from(await page.arrayBuffer());
        if (type.includes('html')) {
          body = Buffer.from(body.toString().replace('data-project="ar-brain"', `$& data-clip="${site.onCard}"`));
        }
        return void response.writeHead(page.status, { 'content-type': type }).end(body);
      }
      site.requests.push(path);
      if (path !== '/clip.mp4') return void response.writeHead(404).end();
      const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? '');
      const start = Number(range?.[1] ?? 0);
      const end = Math.min(Number(range?.[2] || Infinity), clip.length - 1);
      response.writeHead(range ? 206 : 200, {
        'content-type': 'video/mp4',
        'accept-ranges': 'bytes',
        'content-length': end - start + 1,
        ...(range && { 'content-range': `bytes ${start}-${end}/${clip.length}` }),
      });
      response.end(clip.subarray(start, end + 1));
    });
    await new Promise<void>((ready) => server.listen(0, 'localhost', ready));
    site.url = `http://localhost:${(server.address() as AddressInfo).port}`;
    await use(site);
    server.closeAllConnections();
    server.close();
  },
});
