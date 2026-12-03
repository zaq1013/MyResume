import { HTML_LANG, type Locale } from './i18n';

export function formatNumber(n: number, locale: Locale): string {
  return new Intl.NumberFormat(HTML_LANG[locale]).format(n);
}

/** Percentage with sensible precision: ≥10% → integer, ≥1% → 1 decimal, else "<1%". */
export function formatPercent(part: number, total: number, locale: Locale): string {
  if (total <= 0) return '0%';
  const p = (part / total) * 100;
  if (p > 0 && p < 1) return '<1%';
  const digits = p >= 10 ? 0 : 1;
  return new Intl.NumberFormat(HTML_LANG[locale], {
    style: 'percent',
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(p / 100);
}

// Intl gives long official names for some regions; use the everyday ones.
const SHORT_REGION: Partial<Record<Locale, Record<string, string>>> = {
  zh: { HK: '香港', MO: '澳門' },
  ja: { HK: '香港', MO: 'マカオ' },
};

export function countryName(code: string, locale: Locale): string {
  const short = SHORT_REGION[locale]?.[code];
  if (short) return short;
  try {
    return new Intl.DisplayNames([HTML_LANG[locale]], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** "2024-10" → "Oct 2024" / "2024年10月" */
export function formatYearMonth(ym: string, locale: Locale): string {
  const [y, m] = ym.split('-').map(Number) as [number, number];
  return new Intl.DateTimeFormat(HTML_LANG[locale], { year: 'numeric', month: 'short' }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

export function formatRange(start: string, end: string | null, locale: Locale, present: string): string {
  return `${formatYearMonth(start, locale)} – ${end ? formatYearMonth(end, locale) : present}`;
}

/** Parse a stat like "25k+" → { prefix:"", number:25, suffix:"k+" }; null if not countable. */
export function parseStat(value: string): { prefix: string; number: number; suffix: string } | null {
  const m = /^(\D*?)(\d+(?:\.\d+)?)(.*)$/.exec(value);
  if (!m) return null;
  return { prefix: m[1] ?? '', number: Number(m[2]), suffix: m[3] ?? '' };
}
