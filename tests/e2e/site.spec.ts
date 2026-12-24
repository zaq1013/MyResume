import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The report layout is the default; the original layout lives under classic/.
const LANGS = [
  { prefix: '', lang: 'en' },
  { prefix: 'zh/', lang: 'zh-TW' },
  { prefix: 'ja/', lang: 'ja' },
];
const C = 'classic/';
const EDITIONS = [
  { name: 'report', sub: '', sections: 7, themeKey: 'theme-r' },
  { name: 'classic', sub: C, sections: 7, themeKey: 'theme' },
];
const PAGES = EDITIONS.flatMap((e) => LANGS.map((l) => ({ ...e, ...l, path: `${l.prefix}${e.sub}` })));

for (const { path, lang, name, sections, themeKey } of PAGES) {
  test.describe(`${name} ${lang}`, () => {
    test('loads cleanly without horizontal overflow', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
      });
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jimmy Hsieh');
      await expect(page.locator('main > section')).toHaveCount(sections);
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll('main *')]
          .filter((e) => !e.closest('svg,.sr-only') && e.getBoundingClientRect().right > innerWidth + 1)
          .map((e) => e.outerHTML.slice(0, 80)),
      );
      expect(overflow).toEqual([]);
      expect(errors).toEqual([]);
    });

    for (const theme of ['dark', 'light']) {
      test(`has no axe violations (${theme})`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript(([k, t]) => localStorage.setItem(k!, t!), [themeKey, theme]);
        await page.goto(path);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
      });
    }

    test('every internal link and asset resolves under the base path', async ({ page, request, baseURL }) => {
      await page.goto(path);
      const urls = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('a[href],link[href],img[src],source[srcset],script[src]')]
          .flatMap((e) => {
            const raw =
              e.getAttribute('href') ??
              e.getAttribute('src') ??
              e.getAttribute('srcset')?.split(',')[0]?.trim().split(' ')[0] ??
              '';
            return new URL(raw, location.href).href.split('#')[0]!;
          })
          .filter((u) => u.startsWith(location.origin)),
      );
      for (const url of new Set(urls)) {
        expect(url, 'outside base').toContain(baseURL!);
        // PDFs only exist after build:prod (CI); skip them in plain preview builds.
        if (url.endsWith('.pdf') && !process.env.EXPECT_PDF) continue;
        expect((await request.get(url)).status(), url).toBe(200);
      }
    });
  });
}

test('language switch keeps the current section', async ({ page }) => {
  await page.goto(`${C}#skills`);
  await page.locator('#skills').scrollIntoViewIfNeeded();
  const zh = page.locator('[data-lang-link][hreflang="zh-TW"]');
  await expect(zh).toHaveAttribute('href', /zh\/classic\/#skills$/);
  await zh.click();
  await expect(page).toHaveURL(/zh\/classic\/#skills$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
});

test('theme switch persists across reloads', async ({ page }) => {
  await page.goto(C);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('[data-theme-toggle]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test.describe('with a light system setting', () => {
  test.use({ colorScheme: 'light' });
  test('starts light, then keeps the manual choice', async ({ page }) => {
    await page.goto('');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.locator('[data-theme-toggle]').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

test('phone folds: brief first, full text on tap; wide screens show everything', async ({ page }) => {
  await page.goto('');
  const fold = page.locator('#experience details[data-fold]').first();
  const summary = fold.locator('> summary');
  const list = fold.locator('ul');
  if ((page.viewportSize()?.width ?? 0) < 768) {
    await expect(list).toBeHidden();
    await summary.click();
    await expect(list).toBeVisible();
  } else {
    await expect(summary).toBeHidden();
    await expect(list).toBeVisible();
  }
});

test('glossary terms copy without extra marks', async ({ page }) => {
  await page.goto('');
  const fold = page.locator('#experience details[data-fold] > summary').first();
  if (await fold.isVisible()) await fold.click();
  const term = page.locator('.gl').first();
  await expect(term.locator('.gl-term')).toBeVisible();
  expect(await term.evaluate((el) => (el as HTMLElement).innerText)).toBe(
    await term.locator('.gl-term').innerText(),
  );
});

test('workflow diagram and case tabs', async ({ page }) => {
  await page.goto(`${C}#work`);
  const cad = page.locator('#panel-cadweb');
  await cad.locator('[data-node="assign"]:visible').click();
  await expect(cad.locator('[data-flow-title]')).toHaveText('Auto-assign');
  await page.getByRole('tab').first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(cad).toBeHidden();
  const dash = page.locator('#panel-dashboard');
  await dash.locator('[data-node="trend"]:visible').click();
  await expect(dash.locator('[data-flow-title]')).toHaveText('Trend charts');
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`anchors land on the section heading (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    for (const id of ['about', 'experience', 'skills', 'work', 'projects']) {
      await page.goto(C);
      await page.locator(`[data-rail="${id}"]`).evaluate((a: HTMLElement) => a.click());
      await expect(async () => {
        const top = await page.locator(`#${id}-title`).evaluate((h) => h.getBoundingClientRect().top);
        expect(top).toBeGreaterThan(64);
        expect(top).toBeLessThan(120);
      }).toPass({ timeout: 6000 });
      // It must stay there once everything has loaded.
      await page.waitForTimeout(700);
      const top = await page.locator(`#${id}-title`).evaluate((h) => h.getBoundingClientRect().top);
      expect(top, id).toBeGreaterThan(64);
      expect(top, id).toBeLessThan(120);
    }
  });
}

test('PDF menu offers every language in a new tab', async ({ page }) => {
  await page.goto(`zh/${C}`);
  const menu = page.locator('#hero [data-pdf-menu]');
  await menu.locator('summary').click();
  const links = menu.locator('a');
  await expect(links).toHaveCount(3);
  await expect(links.first()).toHaveAttribute('href', /resume-zh\.pdf$/);
  for (const a of await links.all()) {
    await expect(a).toBeVisible();
    await expect(a).toHaveAttribute('target', '_blank');
    expect(await a.getAttribute('download')).toBeNull();
  }
  await page.keyboard.press('Escape');
  await expect(links.first()).toBeHidden();
});

test.describe('command palette', () => {
  test('opens, filters, jumps to a section and closes', async ({ page }) => {
    await page.goto(C);
    await page.keyboard.press('Control+k');
    const input = page.getByRole('combobox');
    await expect(input).toBeFocused();
    await input.fill('skills');
    await expect(page.locator('#palette [role=option]:visible')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(page.locator('#palette')).toBeHidden();
    await expect(page.locator('#skills-title')).toBeInViewport();
  });
  test('switches language and theme', async ({ page }) => {
    await page.goto(C);
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('theme');
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('日本');
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  });
  test('Escape closes and empty state shows', async ({ page }) => {
    await page.goto(C);
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').fill('zzzz');
    await expect(page.locator('#palette [data-empty]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#palette')).toBeHidden();
  });
});

test.describe('terminal', () => {
  test('help, whoami, ls, cat, unknown, exit', async ({ page }) => {
    await page.goto(C);
    await page.keyboard.press('Backquote');
    const out = page.locator('#terminal [data-out]');
    const run = async (cmd: string) => {
      await page.locator('#terminal input').fill(cmd);
      await page.keyboard.press('Enter');
    };
    await run('help');
    await expect(out).toContainText('open <project>');
    await run('whoami');
    await expect(out).toContainText('Jimmy Hsieh');
    await run('ls projects');
    await expect(out).toContainText('学マス曲16選');
    await run('cat resume.json');
    await expect(out).toContainText('"totalVisits": 25070');
    await run('sudo');
    await expect(out).toContainText('command not found');
    await run('exit');
    await expect(page.locator('#terminal')).toBeHidden();
  });
  test('open launches a project', async ({ page, context }) => {
    await context.route(/pages\.dev/, (r) => r.fulfill({ body: 'ok' }));
    await page.goto(C);
    await page.keyboard.press('Backquote');
    await page.locator('#terminal input').fill('open 学マス');
    const popup = context.waitForEvent('page');
    await page.keyboard.press('Enter');
    expect((await popup).url()).toContain('gakumas-songrank');
  });
});

test('reduced motion loads no motion code', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const js: string[] = [];
  page.on('request', (r) => js.push(r.url()));
  await page.goto(C, { waitUntil: 'networkidle' });
  expect(js.filter((u) => /motion|hero-canvas/.test(u))).toEqual([]);
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('pages never expose internal meta or unfilled placeholders', async ({ page }) => {
  for (const { path } of PAGES) {
    await page.goto(path);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/\[ \]|TODO_/);
  }
});

test('layout links switch editions and keep the language', async ({ page }) => {
  await page.goto('zh/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('footer a[href$="zh/classic/"]').click();
  await expect(page).toHaveURL(/zh\/classic\/$/);
  await page.locator('footer a[href$="/zh/"]').click();
  await expect(page).toHaveURL(/zh\/$/);
});

test('zh client entrance is case sharing, not solicitation', async ({ page, request, baseURL }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  await page.goto('zh/for-business/', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
  await expect(page).toHaveTitle(/BOM／RFQ 前處理案例分享/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    /\/MyResume\/zh\/for-business\/$/,
  );
  await expect(page.locator('link[hreflang="zh-TW"]')).toHaveCount(1);
  await expect(page.locator('link[hreflang="en"], link[hreflang="ja"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('流程案例分享');
  await expect(page.locator('main')).toContainText('把混亂的 BOM／RFQ');
  await expect(page.locator('main')).toContainText('合成範例');
  await expect(page.locator('main')).toContainText('不代表任何雇主');
  await expect(page.locator('main')).not.toContainText(/NT\$|立即下單|付費診斷|保證提升|限額優惠|優惠價/);
  const overflow = await page.evaluate(() =>
    [...document.querySelectorAll('main *')]
      .filter(
        (e) => !e.closest('svg,.sr-only,[role="region"]') && e.getBoundingClientRect().right > innerWidth + 1,
      )
      .map((e) => e.outerHTML.slice(0, 80)),
  );
  expect(overflow).toEqual([]);
  expect(errors).toEqual([]);

  const sitemap = await (await request.get(`${baseURL}sitemap-0.xml`)).text();
  expect(sitemap).toContain('/MyResume/zh/for-business/');
});

test('zh client entrance has no axe violations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('zh/for-business/');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
});

test('public resume JSON excludes hidden work entries', async ({ request, baseURL }) => {
  for (const lang of ['en', 'zh', 'ja']) {
    const res = await request.get(`${baseURL}resume-${lang}.json`);
    expect(res.status()).toBe(200);
    const text = await res.text();
    expect(text).not.toContain('hideOnSite');
    expect(text).not.toContain('EBSCO');
    expect(text).toContain('"combinedBallots": 35117');
  }
});

test('hero text keeps the spaces between clauses', async ({ page }) => {
  await page.goto('');
  const hero = page.locator('#top');
  await expect(hero).toContainText('into systems. Hand repetitive');
  await expect(hero).toContainText('actually use, and give');
});
