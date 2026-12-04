import { describe, expect, it } from 'vitest';
import { glossSegments } from '~/lib/glossary';
import { getResume } from '~/lib/resume';

const entries = [
  { term: 'IP', note: 'n' },
  { term: 'design closure', note: 'n' },
  { term: '元件庫', note: 'n' },
];

describe('glossSegments', () => {
  it('marks only the first use on a page, as a whole word', () => {
    const seen = new Set<string>();
    const a = glossSegments('Managed 20+ IPs and ZIP files; IP again', entries, seen);
    expect(a.filter((s) => typeof s !== 'string').map((s) => (s as { text: string }).text)).toEqual(['IP']);
    expect(glossSegments('more IP', entries, seen)).toEqual(['more IP']);
  });
  it('matches CJK anywhere and Latin phrases case-insensitively', () => {
    const segs = glossSegments('Design closure of the 元件庫目錄', entries, new Set());
    expect(segs.filter((s) => typeof s !== 'string')).toHaveLength(2);
    expect(segs.map((s) => (typeof s === 'string' ? s : s.text)).join('')).toBe(
      'Design closure of the 元件庫目錄',
    );
  });
  it('every glossary term appears somewhere in its résumé', () => {
    for (const lang of ['en', 'zh', 'ja'] as const) {
      const r = getResume(lang);
      const text = JSON.stringify([r.work, r.cases]);
      for (const g of r.glossary)
        expect(text.toLowerCase(), `${lang}: ${g.term}`).toContain(g.term.toLowerCase());
    }
  });
});
