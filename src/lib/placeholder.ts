/** "[ ]" marks a metric Jimmy has not filled in yet; TODO_ marks unfilled config. */
export const PLACEHOLDER = '[ ]';
export const PLACEHOLDER_RE = /\[ \]|TODO_[A-Z_]+/;

export function hasPlaceholder(s: string): boolean {
  return PLACEHOLDER_RE.test(s);
}

export type Segment = { text: string; placeholder: boolean };

/** Split a string into plain text and placeholder tokens for highlighted rendering. */
export function splitPlaceholders(s: string): Segment[] {
  const out: Segment[] = [];
  const re = new RegExp(PLACEHOLDER_RE.source, 'g');
  let last = 0;
  for (const m of s.matchAll(re)) {
    const i = m.index;
    if (i > last) out.push({ text: s.slice(last, i), placeholder: false });
    out.push({ text: m[0], placeholder: true });
    last = i + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last), placeholder: false });
  return out;
}

/**
 * Walk any JSON value and report every placeholder with its JSON path.
 * `meta` is documentation and is skipped.
 */
export function findPlaceholders(value: unknown, path = '$'): { path: string; value: string }[] {
  if (typeof value === 'string') return hasPlaceholder(value) ? [{ path, value }] : [];
  if (Array.isArray(value)) return value.flatMap((v, i) => findPlaceholders(v, `${path}[${i}]`));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) =>
      path === '$' && k === 'meta' ? [] : findPlaceholders(v, `${path}.${k}`),
    );
  }
  return [];
}
