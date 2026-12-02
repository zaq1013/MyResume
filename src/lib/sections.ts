/** Page order. See docs/DESIGN.md "Layer identities". */
export const SECTIONS = [
  { id: 'hero', pattern: 'solid', tone: 'gold' },
  { id: 'about', pattern: 'hatch45', tone: 'copper' },
  { id: 'experience', pattern: 'cross', tone: 'copper' },
  { id: 'skills', pattern: 'horizontal', tone: 'muted' },
  { id: 'work', pattern: 'dots', tone: 'signal' },
  { id: 'projects', pattern: 'hatch135', tone: 'signal' },
  { id: 'contact', pattern: 'densedots', tone: 'muted' },
] as const;

export type Section = (typeof SECTIONS)[number];
export type SectionId = Section['id'];
export type Pattern = Section['pattern'];
export type Tone = Section['tone'];

export function section(id: SectionId): Section {
  const s = SECTIONS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown section ${id}`);
  return s;
}
