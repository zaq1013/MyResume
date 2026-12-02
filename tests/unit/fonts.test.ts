import { expect, it } from 'vitest';
import { collectCjk } from '../../scripts/lib/cjk-chars';
import subset from '~/assets/fonts/subset.generated.json';

it.each(['en', 'zh', 'ja'] as const)('%s font subset covers all content (else: npm run fonts)', async (l) => {
  const need = (await collectCjk())[l];
  expect([...need].filter((c) => !subset[l].includes(c))).toEqual([]);
});
