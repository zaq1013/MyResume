import en from '~/i18n/ui.en';
import zh from '~/i18n/ui.zh';
import ja from '~/i18n/ui.ja';

export const LOCALES = ['en', 'zh', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

/** BCP-47 tag for <html lang>, hreflang, Intl. */
export const HTML_LANG: Record<Locale, string> = { en: 'en', zh: 'zh-TW', ja: 'ja' };
export const LOCALE_LABEL: Record<Locale, string> = { en: 'English', zh: '中文', ja: '日本語' };
export const LOCALE_SHORT: Record<Locale, string> = { en: 'EN', zh: '中', ja: '日' };

export type UI = typeof en;
const UI_BY_LOCALE: Record<Locale, UI> = { en, zh, ja };

export function t(locale: Locale): UI {
  return UI_BY_LOCALE[locale];
}

/** Path of a locale's home page, relative to the base (no leading slash). */
/** The classic (original) layout lives under this sub-path; the report layout is the default. */
export const CLASSIC_PATH = 'classic/';

export function localePath(locale: Locale, sub = ''): string {
  const prefix = locale === DEFAULT_LOCALE ? '' : `${locale}/`;
  return `${prefix}${sub}`;
}

export function isLocale(x: string): x is Locale {
  return (LOCALES as readonly string[]).includes(x);
}
