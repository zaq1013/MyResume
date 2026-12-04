import { z } from 'zod';

/** "YYYY-MM" */
const YearMonth = z.string().regex(/^\d{4}-\d{2}$/, 'expected YYYY-MM');
const Url = z.url();
/** [label, count] */
const Pair = z.tuple([z.string().min(1), z.number().int().nonnegative()]);

export const Lang = z.enum(['en', 'zh-TW', 'ja']);

export const Basics = z.strictObject({
  name: z.string(),
  title: z.string(),
  headline: z.string(),
  shortHeadline: z.string(),
  location: z.string(),
  email: z.email(),
  profiles: z.array(z.strictObject({ network: z.string(), url: Url })),
  /** Root-relative in JSON; always resolved through withBase() on output. */
  photo: z.string().startsWith('/'),
  /** One line on job-seeking status and the kind of role he is open to. */
  openTo: z.string().optional(),
});

export const Pillar = z.strictObject({
  id: z.enum(['build', 'automate', 'ship']),
  title: z.string(),
  body: z.string(),
});

export const Stat = z.strictObject({ value: z.string(), label: z.string() });

export const WorkGroup = z.strictObject({
  title: z.string().nullable(),
  highlights: z.array(z.string()).min(1),
});

export const Work = z.strictObject({
  company: z.string(),
  position: z.string(),
  /** Department or team, shown under the position. */
  team: z.string().optional(),
  /** Plain-language industry of the company, e.g. "IC design". */
  industry: z.string().optional(),
  location: z.string(),
  start: YearMonth,
  end: YearMonth.nullable(),
  hideOnSite: z.boolean().optional(),
  groups: z.array(WorkGroup).min(1),
  tags: z.array(z.string()),
  /** `anchor`: text inside a highlight that becomes the link; without it the link sits by the company name. */
  links: z.array(z.strictObject({ name: z.string(), url: Url, anchor: z.string().optional() })).optional(),
});

export const FlowNode = z.strictObject({ id: z.string(), label: z.string(), desc: z.string() });
const EdgeList = z.array(z.tuple([z.string(), z.string()]));
const flowShape = { nodes: z.array(FlowNode).min(2), edges: EdgeList, feedback: EdgeList };
type FlowShape = { nodes: { id: string }[]; edges: [string, string][]; feedback: [string, string][] };
const edgesResolve = (f: FlowShape) =>
  [...f.edges, ...f.feedback].flat().every((id) => f.nodes.some((n) => n.id === id));
const edgeError = { message: 'edge references an unknown node id' };

export const Flow = z.strictObject(flowShape).refine(edgesResolve, edgeError);

/** A system Jimmy built, shown as a before/after flow. */
export const Case = z
  .strictObject({
    id: z.string(),
    title: z.string(),
    summary: z.string(),
    points: z.array(z.string()).min(1),
    before: z.string(),
    after: z.string(),
    /** Sanitized screenshots in src/assets/images. */
    figures: z.array(z.strictObject({ image: z.string(), caption: z.string() })).optional(),
    /** A plain-text directory sketch, shown in monospace. */
    tree: z.array(z.string()).optional(),
    /** One headline number for the case. */
    metric: Stat.optional(),
    ...flowShape,
  })
  .refine(edgesResolve, edgeError);

export const Traffic = z.strictObject({
  source: z.string(),
  period: z.strictObject({
    start: z.iso.date(),
    end: z.iso.date(),
    label_en: z.string(),
    label_zh: z.string(),
    label_ja: z.string().optional(),
  }),
  totalVisits: z.number().int().positive(),
  countries: z.number().int().positive(),
  /** [ISO 3166-1 alpha-2, visits] */
  byCountry: z.array(z.tuple([z.string().regex(/^[A-Z]{2}$/), z.number().int().nonnegative()])),
  bySource: z.array(Pair),
  byDevice: z.array(Pair),
  hashtag: z.string(),
  hashtagUrl: Url,
  searchNote: z.string(),
  /** Visits per full hour, read from the analytics export. */
  hourly: z.strictObject({
    start: z.iso.datetime({ offset: true }),
    visits: z.array(z.number().int().nonnegative()).min(2),
  }),
  /** Publicly checkable: the site's own stats page. */
  publicStats: z.strictObject({ url: Url, submissions: z.number().int(), asOf: z.iso.date() }),
});

export const ProjectLink = z.strictObject({ name: z.string(), url: Url });

export const Project = z.strictObject({
  name: z.string(),
  featured: z.boolean(),
  early: z.boolean().optional(),
  url: Url.optional(),
  items: z.array(ProjectLink).optional(),
  description: z.string(),
  tags: z.array(z.string()),
  traffic: Traffic.optional(),
});

export const SkillGroup = z.strictObject({
  category: z.string(),
  items: z.array(z.string()).min(1),
});

export const Education = z.strictObject({
  institution: z.string(),
  area: z.string(),
  start: YearMonth,
  end: YearMonth,
  highlights: z.array(z.string()),
});

export const Language = z.strictObject({
  language: z.string(),
  fluency: z.string(),
  /** 1–5: basic … native. Drawn as a meter. */
  level: z.number().int().min(1).max(5),
  /** Supporting certificate, shown under the level. */
  note: z.string().optional(),
});

/** A term that gets a small "?" with a plain-language note on the report page. */
export const GlossaryEntry = z.strictObject({
  term: z.string().min(2),
  full: z.string().optional(),
  note: z.string(),
});
export const Certificate = z.strictObject({ name: z.string(), date: YearMonth });

export const Resume = z.strictObject({
  meta: z.strictObject({
    lang: Lang,
    updated: z.iso.date(),
    note: z.string().optional(),
    needsReview: z.boolean().optional(),
  }),
  basics: Basics,
  summary: z.string(),
  pillars: z.array(Pillar).length(3),
  stats: z.array(Stat).min(1),
  work: z.array(Work).min(1),
  workflow: Flow,
  cases: z.array(Case),
  projects: z.array(Project).refine((p) => p[0]?.traffic !== undefined, {
    message: 'projects[0] must carry traffic data (traffic spotlight)',
  }),
  skills: z.array(SkillGroup).min(1),
  education: z.array(Education),
  languages: z.array(Language),
  certificates: z.array(Certificate),
  glossary: z.array(GlossaryEntry).default([]),
});

export type Resume = z.infer<typeof Resume>;
export type Basics = z.infer<typeof Basics>;
export type Pillar = z.infer<typeof Pillar>;
export type Stat = z.infer<typeof Stat>;
export type GlossaryEntry = z.infer<typeof GlossaryEntry>;
export type Work = z.infer<typeof Work>;
export type WorkGroup = z.infer<typeof WorkGroup>;
export type Flow = z.infer<typeof Flow>;
export type Traffic = z.infer<typeof Traffic>;
export type Project = z.infer<typeof Project>;
export type SkillGroup = z.infer<typeof SkillGroup>;
export type Education = z.infer<typeof Education>;
