import type { GlossaryEntry } from './schema';

export type GlossSegment = string | { text: string; entry: GlossaryEntry };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Latin terms match whole words (a plural "s" is allowed); CJK terms match anywhere. */
function pattern(term: string): RegExp {
  if (!/^[\x20-\x7e]+$/.test(term)) return new RegExp(escape(term));
  const flags = /[a-z]/.test(term) ? 'i' : '';
  return new RegExp(`(?<![A-Za-z0-9])${escape(term)}(?=s?(?![A-Za-z0-9]))`, flags);
}

/**
 * Splits `text` so that the first occurrence on the page of each glossary term
 * becomes its own segment. `seen` carries the terms already explained on this page.
 */
export function glossSegments(text: string, entries: GlossaryEntry[], seen: Set<string>): GlossSegment[] {
  let best: { index: number; length: number; entry: GlossaryEntry } | undefined;
  for (const entry of entries) {
    if (seen.has(entry.term)) continue;
    const m = pattern(entry.term).exec(text);
    if (m && (!best || m.index < best.index)) best = { index: m.index, length: m[0].length, entry };
  }
  if (!best) return text ? [text] : [];
  seen.add(best.entry.term);
  const head = text.slice(0, best.index);
  const word = text.slice(best.index, best.index + best.length);
  const tail = glossSegments(text.slice(best.index + best.length), entries, seen);
  return [...(head ? [head] : []), { text: word, entry: best.entry }, ...tail];
}
