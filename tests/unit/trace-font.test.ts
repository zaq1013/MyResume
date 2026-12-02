import { describe, expect, it } from 'vitest';
import { traceText, routeField } from '~/lib/trace-font';

describe('trace font', () => {
  it('traces the published name', () => {
    const t = traceText('Jimmy Hsieh');
    expect(t.paths.length).toBeGreaterThan(10);
    expect(t.height).toBe(6);
    expect(t.width).toBeGreaterThan(40);
  });
  it('only uses Manhattan or 45° segments', () => {
    const { paths } = traceText('JIMMY HSIEH');
    for (const p of paths) {
      const pts = [...p.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
      for (let i = 1; i < pts.length; i++) {
        const dx = Math.abs(pts[i]![0]! - pts[i - 1]![0]!);
        const dy = Math.abs(pts[i]![1]! - pts[i - 1]![1]!);
        expect(dx === 0 || dy === 0 || Math.abs(dx - dy) < 1e-9).toBe(true);
      }
    }
  });
  it('throws on unknown glyphs instead of rendering garbage', () => {
    expect(() => traceText('Q')).toThrow();
  });
  it('routing field is deterministic', () => {
    expect(routeField(40, 10, 3)).toBe(routeField(40, 10, 3));
  });
});
