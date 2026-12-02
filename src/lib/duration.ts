/** Length of employment, counting both the first and the last month. Shared by build and browser. */
export function duration(start: string, end: string | null, lang: string, now = new Date()): string {
  const [sy, sm] = start.split('-').map(Number) as [number, number];
  const [ey, em] = end
    ? (end.split('-').map(Number) as [number, number])
    : [now.getFullYear(), now.getMonth() + 1];
  const total = Math.max(1, (ey - sy) * 12 + (em - sm) + 1);
  const y = Math.floor(total / 12);
  const m = total % 12;
  const part = (n: number, one: string, many: string) => (n ? `${n}${n === 1 ? one : many}` : '');
  const parts = lang.startsWith('zh')
    ? [part(y, ' 年', ' 年'), part(m, ' 個月', ' 個月')]
    : lang.startsWith('ja')
      ? [part(y, '年', '年'), part(m, 'か月', 'か月')]
      : [part(y, ' yr', ' yrs'), part(m, ' mo', ' mos')];
  return parts.filter(Boolean).join(' ');
}
