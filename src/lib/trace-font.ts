/**
 * A routed-trace alphabet: every stroke is Manhattan or 45°, like metal routing.
 * Glyphs sit on a 4×6 grid (y down). Stroke ends become vias.
 * Only letters needed for the name are defined; unknown letters throw at build.
 */
type Pt = readonly [number, number];
type Glyph = { w: number; strokes: readonly (readonly Pt[])[] };

const GLYPHS: Record<string, Glyph> = {
  J: {
    w: 4,
    strokes: [
      [
        [1, 0],
        [4, 0],
      ],
      [
        [3, 0],
        [3, 5],
        [2, 6],
        [1, 6],
        [0, 5],
      ],
    ],
  },
  I: {
    w: 0,
    strokes: [
      [
        [0, 0],
        [0, 6],
      ],
    ],
  },
  M: {
    w: 4,
    strokes: [
      [
        [0, 6],
        [0, 0],
        [2, 2],
        [4, 0],
        [4, 6],
      ],
    ],
  },
  Y: {
    w: 4,
    strokes: [
      [
        [0, 0],
        [0, 1],
        [2, 3],
        [2, 6],
      ],
      [
        [4, 0],
        [4, 1],
        [2, 3],
      ],
    ],
  },
  H: {
    w: 4,
    strokes: [
      [
        [0, 0],
        [0, 6],
      ],
      [
        [4, 0],
        [4, 6],
      ],
      [
        [0, 3],
        [4, 3],
      ],
    ],
  },
  S: {
    w: 4,
    strokes: [
      [
        [4, 0],
        [1, 0],
        [0, 1],
        [0, 2],
        [1, 3],
        [3, 3],
        [4, 4],
        [4, 5],
        [3, 6],
        [0, 6],
      ],
    ],
  },
  E: {
    w: 4,
    strokes: [
      [
        [4, 0],
        [0, 0],
        [0, 6],
        [4, 6],
      ],
      [
        [0, 3],
        [3, 3],
      ],
    ],
  },
};

const TRACK = 1.6; // gap between letters
const SPACE = 3.2; // word gap

export type TracedText = {
  /** Stroke paths in grid units, one per stroke (for draw-on animation). */
  paths: string[];
  /** Via positions (stroke ends), de-duplicated. */
  vias: Pt[];
  width: number;
  height: number;
};

export function traceText(text: string): TracedText {
  const paths: string[] = [];
  const vias = new Map<string, Pt>();
  let x = 0;
  for (const ch of text.toUpperCase()) {
    if (ch === ' ') {
      x += SPACE - TRACK;
      continue;
    }
    const g = GLYPHS[ch];
    if (!g) throw new Error(`trace-font: no glyph for "${ch}"`);
    for (const s of g.strokes) {
      const pts = s.map(([px, py]) => [px + x, py] as const);
      paths.push(pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px} ${py}`).join(''));
      for (const p of [pts[0]!, pts[pts.length - 1]!]) vias.set(p.join(','), p);
    }
    x += g.w + TRACK;
  }
  return { paths, vias: [...vias.values()], width: x - TRACK, height: 6 };
}

/** Deterministic PRNG so the static routing is identical on every build. */
export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Background routing for the static hero: horizontal tracks on a grid with
 * occasional 45° jogs to a neighbouring track — the texture of a routed block.
 */
export function routeField(cols: number, rows: number, seed = 7, density = 0.55): string {
  const rnd = mulberry32(seed);
  let d = '';
  for (let r = 1; r < rows; r++) {
    let c = Math.floor(rnd() * 6);
    while (c < cols) {
      const len = 3 + Math.floor(rnd() * 14);
      if (rnd() > density) {
        c += len;
        continue;
      }
      let y = r;
      d += `M${c} ${y}`;
      let cx = c;
      const end = Math.min(cols, c + len);
      while (cx < end) {
        const step = Math.min(end - cx, 2 + Math.floor(rnd() * 6));
        cx += step;
        d += `H${cx}`;
        if (rnd() < 0.18 && cx + 1 < end) {
          const dy = rnd() < 0.5 ? -1 : 1;
          if (y + dy > 0 && y + dy < rows) {
            y += dy;
            cx += 1;
            d += `L${cx} ${y}`;
          }
        }
      }
      c = end + 2 + Math.floor(rnd() * 4);
    }
  }
  return d;
}
