import type { APIRoute } from 'astro';
import { LOCALES, type Locale } from '~/lib/i18n';
import { getResume } from '~/lib/resume';

export const getStaticPaths = () => LOCALES.map((lang) => ({ params: { lang } }));

/**
 * Public résumé data (what `cat resume.json` prints). Internal `meta` notes
 * and work entries marked `hideOnSite` are left out entirely; hiding in the
 * UI is not a confidentiality boundary.
 */
export const GET: APIRoute = ({ params }) => {
  const { meta: _meta, work, ...rest } = getResume(params.lang as Locale);
  const publicWork = work
    .filter((entry) => !entry.hideOnSite)
    .map(({ hideOnSite: _hideOnSite, ...entry }) => entry);
  return new Response(JSON.stringify({ ...rest, work: publicWork }, null, 2), {
    headers: { 'content-type': 'application/json' },
  });
};
