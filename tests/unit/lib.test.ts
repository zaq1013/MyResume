import { describe, expect, it } from 'vitest';
import { joinBase } from '~/lib/url';
import { findPlaceholders, hasPlaceholder, splitPlaceholders } from '~/lib/placeholder';
import { formatPercent, parseStat, formatRange } from '~/lib/format';
import { duration } from '~/lib/duration';
import { localePath } from '~/lib/i18n';

describe('joinBase', () => {
  it.each([
    ['/MyResume', 'images/a.jpg', '/MyResume/images/a.jpg'],
    ['/MyResume/', '/images/a.jpg', '/MyResume/images/a.jpg'],
    ['/', '/images/a.jpg', '/images/a.jpg'],
    ['/', '', '/'],
    ['/MyResume/', 'zh/', '/MyResume/zh/'],
  ])('joinBase(%s, %s)', (base, path, out) => expect(joinBase(base, path)).toBe(out));
});

describe('placeholders', () => {
  it('detects [ ] and TODO_', () => {
    expect(hasPlaceholder('across [ ] teams')).toBe(true);
    expect(hasPlaceholder('TODO_SITE_URL')).toBe(true);
    expect(hasPlaceholder('[x] done')).toBe(false);
  });
  it('splits segments', () => {
    expect(splitPlaceholders('a [ ]% b')).toEqual([
      { text: 'a ', placeholder: false },
      { text: '[ ]', placeholder: true },
      { text: '% b', placeholder: false },
    ]);
  });
  it('reports JSON paths and skips meta', () => {
    const r = findPlaceholders({ meta: { note: '[ ]' }, stats: [{ value: '[ ]+' }], url: 'TODO_SITE_URL' });
    expect(r).toEqual([
      { path: '$.stats[0].value', value: '[ ]+' },
      { path: '$.url', value: 'TODO_SITE_URL' },
    ]);
  });
});

describe('format', () => {
  it('parses stats', () => {
    expect(parseStat('25k+')).toEqual({ prefix: '', number: 25, suffix: 'k+' });
    expect(parseStat('50+')).toEqual({ prefix: '', number: 50, suffix: '+' });
    expect(parseStat('[ ]')).toBeNull();
  });
  it('rounds percentages sensibly', () => {
    expect(formatPercent(23130, 25070, 'en')).toBe('92%');
    expect(formatPercent(630, 25070, 'en')).toBe('2.5%');
    expect(formatPercent(70, 25070, 'en')).toBe('<1%');
  });
  it('formats ranges', () => {
    expect(formatRange('2024-10', null, 'en', 'Present')).toBe('Oct 2024 – Present');
  });
  it('durations count both end months', () => {
    expect(duration('2023-06', '2024-09', 'en')).toBe('1 yr 4 mos');
    expect(duration('2024-10', null, 'zh-TW', new Date(2026, 10, 25))).toBe('2 年 2 個月');
    expect(duration('2022-07', '2022-08', 'ja')).toBe('2か月');
  });
  it('locale paths', () => {
    expect(localePath('en')).toBe('');
    expect(localePath('zh')).toBe('zh/');
  });
});
