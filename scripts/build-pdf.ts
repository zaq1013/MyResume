/**
 * After `astro build`: renders /print/{lang} to resume-{lang}.pdf and
 * /print/og/{lang} to og-{lang}.png with Chromium. Files go to dist/ (deployed)
 * and public/ (so dev and preview links work; git-ignored).
 */
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { chromium } from '@playwright/test';

const BASE = (process.env.BASE_PATH ?? '/MyResume').replace(/\/?$/, '/');
const DIST = path.resolve('dist');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
};

// Minimal static server for dist/ under the real base path.
const server = http.createServer((req, res) => {
  void (async () => {
    const url = new URL(req.url ?? '/', 'http://localhost').pathname;
    let file = path.join(DIST, decodeURIComponent(url.startsWith(BASE) ? url.slice(BASE.length) : url));
    if (url.endsWith('/')) file = path.join(file, 'index.html');
    try {
      const body = await fs.readFile(file);
      res
        .writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
        .end(body);
    } catch {
      res.writeHead(404).end();
    }
  })();
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}${BASE}`;

const save = async (name: string, data: Buffer) => {
  await fs.writeFile(path.join(DIST, name), data);
  await fs.writeFile(path.join('public', name), data);
};

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const lang of ['en', 'zh', 'ja']) {
    const res = await page.goto(`${origin}print/${lang}/`, { waitUntil: 'networkidle' });
    if (!res?.ok()) throw new Error(`print/${lang}: HTTP ${res?.status()}`);
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) ?? []).length;
    if (pages > 2) throw new Error(`resume-${lang}.pdf has ${pages} pages (max 2)`);
    await save(`resume-${lang}.pdf`, pdf);
    console.log(`resume-${lang}.pdf  ${pages} page(s)  ${(pdf.length / 1024).toFixed(0)} KB`);
  }
  await page.setViewportSize({ width: 1200, height: 630 });
  for (const lang of ['en', 'zh', 'ja']) {
    const res = await page.goto(`${origin}print/og/${lang}/`, { waitUntil: 'networkidle' });
    if (!res?.ok()) throw new Error(`print/og/${lang}: HTTP ${res?.status()}`);
    await page.evaluate(() => document.fonts.ready);
    await save(`og-${lang}.png`, await page.screenshot());
    console.log(`og-${lang}.png`);
  }
} finally {
  await browser.close();
  server.close();
}
