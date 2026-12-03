// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

/**
 * Deployment target. Defaults match the GitHub Pages project site.
 * Custom domain later: SITE_URL=https://example.dev BASE_PATH=/  (+ public/CNAME)
 */
const SITE_URL = process.env.SITE_URL ?? 'https://zaq1013.github.io';
const BASE_PATH = process.env.BASE_PATH ?? '/MyResume';

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/print/') && !page.includes('/classic/'),
      i18n: {
        defaultLocale: 'en',
        locales: { en: 'en', zh: 'zh-TW', ja: 'ja' },
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
