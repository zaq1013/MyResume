/** Lists every unfilled "[ ]" metric and TODO_ value in the résumé data; exits 1 if any remain. */
import fs from 'node:fs/promises';
import { findPlaceholders } from '../src/lib/placeholder';

let total = 0;
for (const l of ['en', 'zh', 'ja']) {
  const file = `src/data/resume.${l}.json`;
  const found = findPlaceholders(JSON.parse(await fs.readFile(file, 'utf8')));
  for (const f of found) console.error(`${file}  ${f.path}\n    ${f.value}`);
  total += found.length;
}
if (total) {
  console.error(`\n${total} placeholder(s) left. Fill them in before a production build.`);
  process.exit(1);
}
console.log('check-todo: no placeholders left');
