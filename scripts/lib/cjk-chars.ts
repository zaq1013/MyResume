import fs from 'node:fs/promises';
import path from 'node:path';

/** Characters the Latin fonts (IBM Plex) cannot render: CJK, kana, fullwidth forms, CJK punctuation. */
export const isCjk = (ch: string): boolean => {
  const c = ch.codePointAt(0) ?? 0;
  return (
    (c >= 0x2e80 && c <= 0x9fff) || // radicals, CJK symbols & punctuation, kana, CJK unified
    (c >= 0xf900 && c <= 0xfaff) || // compatibility ideographs
    (c >= 0xfe30 && c <= 0xfe4f) || // CJK compatibility forms
    (c >= 0xff00 && c <= 0xffef) // halfwidth / fullwidth forms
  );
};

const uniq = (s: string) => [...new Set([...s].filter(isCjk))].sort().join('');

/** Text that Intl generates at build time: dates and the plotted countries' names. */
function intlText(l: 'en' | 'zh' | 'ja', json: string): string {
  const tag = { en: 'en', zh: 'zh-TW', ja: 'ja' }[l];
  const data = JSON.parse(json) as { projects: { traffic?: { byCountry: [string, number][] } }[] };
  const region = new Intl.DisplayNames([tag], { type: 'region' });
  const names = data.projects.flatMap((p) => p.traffic?.byCountry.map(([c]) => region.of(c) ?? '') ?? []);
  const date = new Intl.DateTimeFormat(tag, { year: 'numeric', month: 'short' }).format(new Date());
  return names.join('') + date;
}

/** Per-page CJK character sets: everything a locale's page (and its PDF) can render. */
export async function collectCjk(root = process.cwd()): Promise<Record<'en' | 'zh' | 'ja', string>> {
  const read = (p: string) => fs.readFile(path.join(root, p), 'utf8');
  // Strings rendered on every page (language switcher, palette language commands).
  const shared = await read('src/lib/i18n.ts');
  const page = async (l: 'en' | 'zh' | 'ja') => {
    const json = await read(`src/data/resume.${l}.json`);
    return uniq(json + (await read(`src/i18n/ui.${l}.ts`)) + shared + intlText(l, json));
  };
  return { en: await page('en'), zh: await page('zh'), ja: await page('ja') };
}
