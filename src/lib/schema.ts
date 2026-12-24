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
  /** Quieter second line under the headline in the report hero. */
  subhead: z.string().optional(),
  /** Areas of expertise shown in the hero (not a job-seeking line). */
  interests: z.array(z.string()).optional(),
  shortHeadline: z.string(),
  location: z.string(),
  email: z.email(),
  profiles: z.array(z.strictObject({ network: z.string(), url: Url })),
  /** Root-relative in JSON; always resolved through withBase() on output. */
  photo: z.string().startsWith('/'),
});

export const Pillar = z.strictObject({
  id: z.enum(['build', 'automate', 'ship']),
  title: z.string(),
  body: z.string(),
});

export const Stat = z.strictObject({ value: z.string(), label: z.string() });

/** "How I work": a fact line, a two-box contrast and four principles, each pointing at proof on the page. */
export const Principles = z.strictObject({
  /** One factual line under the heading. */
  lead: z.string(),
  contrast: z.strictObject({
    from: z.string(),
    fromPoints: z.array(z.string()).min(1),
    /** What turns the one into the other, written on the arrow. */
    via: z.string(),
    to: z.string(),
    toPoints: z.array(z.string()).min(1),
  }),
  /** A short line under the diagram. */
  note: z.string(),
  items: z
    .array(
      z.strictObject({
        title: z.string(),
        body: z.string(),
        example: z.string(),
        /** Id of the element on the page that shows the example. */
        href: z.string(),
      }),
    )
    .min(2),
});

export const WorkGroup = z.strictObject({
  title: z.string().nullable(),
  /** One line shown on phones in place of the full list, which opens on tap. */
  brief: z.string().optional(),
  highlights: z.array(z.string()).min(1),
});

export const Work = z.strictObject({
  company: z.string(),
  position: z.string(),
  /** Department or team, shown under the position. */
  team: z.string().optional(),
  /** Plain-language industry of the company, e.g. "IC design". */
  industry: z.string().optional(),
  /** Stock listing, e.g. "NASDAQ: SIMO", shown as a small badge. */
  ticker: z.string().optional(),
  /** Public quote page for the listing. */
  tickerUrl: Url.optional(),
  location: z.string(),
  start: YearMonth,
  end: YearMonth.nullable(),
  hideOnSite: z.boolean().optional(),
  /** File name in src/assets/logos. */
  logo: z.string().optional(),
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
    /** One line shown on phones; the summary and details open on tap. */
    brief: z.string().optional(),
    summary: z.string(),
    points: z.array(z.string()).min(1),
    before: z.string(),
    after: z.string(),
    /** Sanitized screenshots in src/assets/images. */
    figures: z
      .array(
        z.strictObject({
          image: z.string(),
          caption: z.string(),
          /** False for public pages that needed no masking. */
          masked: z.boolean().optional(),
        }),
      )
      .optional(),
    /** Employer and years, when the case is not from the current job. */
    context: z.string().optional(),
    /** Public page of the result, if any. */
    url: Url.optional(),
    /** A plain-text directory sketch, shown in monospace. */
    tree: z.array(z.string()).optional(),
    /** One headline number for the case. */
    metric: Stat.optional(),
    /** A small before/after sketch drawn next to the summary. */
    diagram: z.enum(['routing']).optional(),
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
  /** Posts with the hashtag on X, read from a public search tool. */
  xPosts: z
    .strictObject({
      total: z.number().int().positive(),
      peak: z.number().int().positive(),
      peakDate: z.iso.date(),
      days: z.number().int().positive(),
      asOf: z.iso.date(),
      source: z.string(),
      url: Url,
    })
    .optional(),
  /** Publicly checkable: the site's own stats page. */
  publicStats: z.strictObject({ url: Url, submissions: z.number().int(), asOf: z.iso.date() }),
  /**
   * Later, separately windowed evidence. Kept apart from the first-72-hours
   * traffic above so different analytics windows are never mixed.
   */
  evidence: z
    .strictObject({
      asOf: z.iso.date(),
      combinedBallots: z.number().int().positive(),
      ballots: z
        .array(z.strictObject({ name: z.string(), count: z.number().int().positive(), url: Url }))
        .min(2),
      windows: z
        .array(
          z.strictObject({
            id: z.string(),
            label: z.string(),
            visits: z.number().int().positive(),
            pageViews: z.number().int().positive(),
            detail: z.string(),
          }),
        )
        .min(2),
      sourceNote: z.string(),
      rightsNote: z.string(),
    })
    .optional(),
});

export const ProjectLink = z.strictObject({ name: z.string(), url: Url });

export const Project = z.strictObject({
  name: z.string(),
  featured: z.boolean(),
  early: z.boolean().optional(),
  url: Url.optional(),
  items: z.array(ProjectLink).optional(),
  /** Extra links shown after the description, e.g. the source repo. */
  links: z.array(ProjectLink).optional(),
  description: z.string(),
  tags: z.array(z.string()),
  traffic: Traffic.optional(),
});

/** A small school-era project, listed collapsed as a learning record. */
export const SchoolProject = z.strictObject({
  name: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
  /** File names in src/assets/school. */
  images: z.array(z.string()).max(2),
  links: z.array(ProjectLink),
});

export const SkillGroup = z.strictObject({
  category: z.string(),
  items: z.array(z.string()).min(1),
});

export const Education = z.strictObject({
  institution: z.string(),
  /** File name in src/assets/logos. */
  logo: z.string().optional(),
  area: z.string(),
  start: YearMonth,
  end: YearMonth,
  highlights: z.array(z.string()),
});

export const Language = z.strictObject({
  language: z.string(),
  fluency: z.string(),
  /** 1–5 in half steps: basic … native. Drawn as a meter. */
  level: z.number().multipleOf(0.5).min(1).max(5),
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
  principles: Principles.optional(),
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
  school: z.array(SchoolProject).default([]),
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
