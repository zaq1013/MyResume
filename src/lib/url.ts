/**
 * Every internal URL goes through here so the site works under any base path
 * (`/MyResume/` on GitHub Pages today, `/` on a custom domain later).
 * Never hard-code a leading "/" in components.
 */
export function joinBase(base: string, path = ''): string {
  const b = base.endsWith('/') ? base : `${base}/`;
  const p = path.replace(/^\/+/, '');
  return `${b}${p}`;
}

export function withBase(path = ''): string {
  return joinBase(import.meta.env.BASE_URL, path);
}

/** Absolute URL (for OG tags, canonical, JSON-LD, hreflang). */
export function absoluteUrl(path: string, site: URL | string | undefined): string {
  if (!site) throw new Error('`site` must be configured');
  return new URL(withBase(path), site).href;
}
