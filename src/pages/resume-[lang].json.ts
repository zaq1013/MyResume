import type { APIRoute } from 'astro';
import { LOCALES, type Locale } from '~/lib/i18n';
import { getResume } from '~/lib/resume';

export const getStaticPaths = () => LOCALES.map((lang) => ({ params: { lang } }));

/** Public résumé data (what `cat resume.json` prints). Internal `meta` notes are left out. */
export const GET: APIRoute = ({ params }) => {
  const { meta: _meta, ...rest } = getResume(params.lang as Locale);
  return new Response(JSON.stringify(rest, null, 2), { headers: { 'content-type': 'application/json' } });
};
