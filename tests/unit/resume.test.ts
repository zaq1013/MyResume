import { describe, expect, it } from 'vitest';
import { Resume } from '~/lib/schema';
import { LOCALES } from '~/lib/i18n';
import en from '~/data/resume.en.json';
import zh from '~/data/resume.zh.json';
import ja from '~/data/resume.ja.json';

const raw = { en, zh, ja } as const;
const parsed = Object.fromEntries(LOCALES.map((l) => [l, Resume.parse(raw[l])])) as Record<
  (typeof LOCALES)[number],
  Resume
>;

describe('resume JSON', () => {
  it.each(LOCALES)('%s validates against the schema', (l) => {
    const r = Resume.safeParse(raw[l]);
    expect(r.success, r.success ? '' : r.error.message).toBe(true);
  });

  it('meta.lang matches the file', () => {
    expect(parsed.en.meta.lang).toBe('en');
    expect(parsed.zh.meta.lang).toBe('zh-TW');
    expect(parsed.ja.meta.lang).toBe('ja');
    expect(parsed.ja.meta.needsReview).toBe(true);
  });

  describe.each(['zh', 'ja'] as const)('%s is structurally in sync with en', (l) => {
    const a = parsed.en;
    const b = parsed[l];
    it('same counts', () => {
      expect(b.pillars.map((p) => p.id)).toEqual(a.pillars.map((p) => p.id));
      const nums = (r: Resume) => r.stats.map((s) => /^\d/.test(s.value) && s.value);
      expect(nums(b)).toEqual(nums(a));
      expect(b.work.length).toBe(a.work.length);
      expect(b.work.map((w) => [w.start, w.end, !!w.hideOnSite, w.groups.length])).toEqual(
        a.work.map((w) => [w.start, w.end, !!w.hideOnSite, w.groups.length]),
      );
      expect(b.projects.map((p) => [p.featured, !!p.early, p.url ?? null])).toEqual(
        a.projects.map((p) => [p.featured, !!p.early, p.url ?? null]),
      );
      expect(b.skills.map((s) => s.items.length)).toEqual(a.skills.map((s) => s.items.length));
    });
    it('same diagrams', () => {
      const shape = (f: Pick<Resume['workflow'], 'nodes' | 'edges' | 'feedback'>) => [
        f.nodes.map((n) => n.id),
        f.edges,
        f.feedback,
      ];
      expect(shape(b.workflow)).toEqual(shape(a.workflow));
      expect(b.cases.map((x) => [x.id, ...shape(x)])).toEqual(a.cases.map((x) => [x.id, ...shape(x)]));
    });
    it('identical traffic numbers and links', () => {
      const ta = a.projects[0]?.traffic;
      const tb = b.projects[0]?.traffic;
      expect(tb?.totalVisits).toBe(ta?.totalVisits);
      expect(tb?.countries).toBe(ta?.countries);
      expect(tb?.byCountry).toEqual(ta?.byCountry);
      expect(tb?.bySource.map((x) => x[1])).toEqual(ta?.bySource.map((x) => x[1]));
      expect(tb?.byDevice.map((x) => x[1])).toEqual(ta?.byDevice.map((x) => x[1]));
      expect(tb?.hashtagUrl).toBe(ta?.hashtagUrl);
      expect(b.projects[0]?.items).toEqual(a.projects[0]?.items);
    });
    it('same contact details', () => {
      expect(b.basics.email).toBe(a.basics.email);
      expect(b.basics.profiles).toEqual(a.basics.profiles);
      expect(b.basics.photo).toBe(a.basics.photo);
    });
  });

  it('hourly series adds up to the total (partial first and last hours excluded)', () => {
    const t = parsed.en.projects[0]!.traffic!;
    const sum = t.hourly.visits.reduce((x, y) => x + y, 0);
    expect(sum).toBeLessThanOrEqual(t.totalVisits);
    expect(sum).toBeGreaterThan(t.totalVisits * 0.99);
  });

  it('published data names no process node or foundry', () => {
    for (const l of LOCALES)
      expect(JSON.stringify(raw[l])).not.toMatch(/\d\s?nm\b|FinFET|BCD|CyberArk|Root-of-Trust/i);
  });

  it('traffic totals are internally consistent', () => {
    const t = parsed.en.projects[0]!.traffic!;
    const sum = (xs: [string, number][]) => xs.reduce((s, [, n]) => s + n, 0);
    // device + source breakdowns are complete partitions of total visits (within rounding)
    expect(Math.abs(sum(t.byDevice) - t.totalVisits)).toBeLessThanOrEqual(t.totalVisits * 0.01);
    expect(sum(t.bySource)).toBeLessThanOrEqual(t.totalVisits);
    expect(sum(t.byCountry)).toBeLessThanOrEqual(t.totalVisits);
    expect(t.byCountry.length).toBeLessThanOrEqual(t.countries);
  });
});
