import type { APIRoute } from 'astro';
import { withBase } from '../lib/base';

/** Generates robots.txt with a sitemap URL that works at the root or in a subfolder. */
export const GET: APIRoute = ({ site }) => {
  const sitemapUrl = new URL(withBase('/sitemap-index.xml'), site).href;
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
