/**
 * Build-time CJK subsetting: each page downloads exactly one small font file
 * containing only the CJK characters that page can show.
 *
 *   zh page → Noto Sans TC subset   (src/assets/fonts/noto-tc.woff2)
 *   ja page → Noto Sans JP subset   (src/assets/fonts/noto-jp.woff2)
 *   en page → tiny common subset    (src/assets/fonts/noto-common.woff2, JP source)
 *
 * Run `npm run fonts` after changing content. tests/unit/fonts.test.ts fails
 * when content uses a character a subset is missing.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import subsetFont from 'subset-font';
import { collectCjk } from './lib/cjk-chars';

const SOURCES = {
  tc: 'https://github.com/google/fonts/raw/main/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf',
  jp: 'https://github.com/google/fonts/raw/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf',
} as const;

const CACHE = path.resolve('node_modules/.cache/fonts');
const OUT = path.resolve('src/assets/fonts');

async function source(key: keyof typeof SOURCES): Promise<Buffer> {
  const file = path.join(CACHE, `${key}.ttf`);
  try {
    return await fs.readFile(file);
  } catch {
    console.log(`downloading Noto Sans ${key.toUpperCase()} …`);
    const res = await fetch(SOURCES[key]);
    if (!res.ok) throw new Error(`download failed: ${res.status} ${SOURCES[key]}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await fs.mkdir(CACHE, { recursive: true });
    await fs.writeFile(file, buf);
    return buf;
  }
}

async function build(name: string, src: keyof typeof SOURCES, chars: string) {
  const out = await subsetFont(await source(src), chars, {
    targetFormat: 'woff2',
    variationAxes: { wght: { min: 400, max: 600 } },
  });
  await fs.writeFile(path.join(OUT, `${name}.woff2`), out);
  console.log(`${name}.woff2  ${[...chars].length} chars  ${(out.length / 1024).toFixed(1)} KB`);
}

const sets = await collectCjk();
await fs.mkdir(OUT, { recursive: true });
await build('noto-tc', 'tc', sets.zh);
await build('noto-jp', 'jp', sets.ja);
await build('noto-common', 'jp', sets.en);
await fs.writeFile(path.join(OUT, 'subset.generated.json'), JSON.stringify(sets, null, 2) + '\n');
