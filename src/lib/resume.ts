import { Resume, type Project, type Traffic } from './schema';
import type { Locale } from './i18n';
import en from '~/data/resume.en.json';
import zh from '~/data/resume.zh.json';
import ja from '~/data/resume.ja.json';

const RAW: Record<Locale, unknown> = { en, zh, ja };
const cache = new Map<Locale, Resume>();

/** Load and validate a locale's résumé. Throws (failing the build) on schema errors. */
export function getResume(locale: Locale): Resume {
  const hit = cache.get(locale);
  if (hit) return hit;
  const parsed = Resume.safeParse(RAW[locale]);
  if (!parsed.success) {
    throw new Error(`resume.${locale}.json is invalid:\n${parsed.error.message}`);
  }
  cache.set(locale, parsed.data);
  return parsed.data;
}

/** The traffic spotlight's project (schema guarantees projects[0].traffic). */
export function getTraffic(r: Resume): { project: Project; traffic: Traffic } {
  const project = r.projects[0];
  if (!project?.traffic) throw new Error('projects[0].traffic missing');
  return { project, traffic: project.traffic };
}

export function trafficLabel(period: Traffic['period'], locale: Locale): string {
  if (locale === 'zh') return period.label_zh;
  if (locale === 'ja') return period.label_ja ?? period.label_en;
  return period.label_en;
}
