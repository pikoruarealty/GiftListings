import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Our named spacing tokens (--spacing-sm: 8px ...) take over Tailwind's named sizes, so
 * `max-w-sm` becomes 8px wide instead of 24rem. Padding/margin/gap with these names are fine.
 */
const BAD = /\b(?:max-w|min-w|w|h|min-h|max-h|size)-(?:xs|sm|md|lg|xl|2xl|3xl)\b/g;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (name === 'node_modules' || name === '.next' || name === 'design') return [];
    return statSync(p).isDirectory() ? files(p) : /\.(tsx|ts|css)$/.test(name) ? [p] : [];
  });
}

describe('Tailwind named-size collision', () => {
  it('no source file uses max-w-sm, w-lg, size-md and friends', () => {
    const hits: string[] = [];
    for (const dir of ['app', 'components']) {
      for (const f of files(dir)) {
        const text = readFileSync(f, 'utf8');
        for (const m of text.matchAll(BAD)) hits.push(`${f}: ${m[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
