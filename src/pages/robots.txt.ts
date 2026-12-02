import type { APIRoute } from 'astro';
import { absoluteUrl, withBase } from '~/lib/url';

export const GET: APIRoute = ({ site }) =>
  new Response(
    `User-agent: *\nAllow: /\nDisallow: ${withBase('print/')}\n\nSitemap: ${absoluteUrl('sitemap-index.xml', site)}\n`,
  );
