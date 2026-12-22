import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Everything that must be swapped for real data or real services carries `MOCK-DATA:` and is
 * listed in docs/ui-data-needs.md, so nothing is missed when the real data arrives.
 */
const MARK = 'MOCK-DATA';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name).replaceAll('\\', '/');
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx|ts|json)$/.test(name) && !name.includes('.test.') ? [path] : [];
  });
}

const read = (path: string) => readFileSync(path, 'utf8');
const all = ['app', 'components', 'lib', 'hooks', 'data'].flatMap(files);

describe('mock data is marked', () => {
  it('marks every mock implementation, seed file and swap point', () => {
    const needed = all.filter(
      (f) => /^data\/(mock|seed)\//.test(f) || f === 'data/index.ts' || f === 'data/client.ts',
    );
    expect(needed.filter((f) => !read(f).includes(MARK))).toEqual([]);
  });

  it('marks every file that points at placeholder artwork', () => {
    const using = all.filter((f) => read(f).includes('/placeholders/') && !f.startsWith('data/'));
    expect(using.filter((f) => !read(f).includes(MARK))).toEqual([]);
  });

  it('lists every marked file in docs/ui-data-needs.md', () => {
    const list = read('docs/ui-data-needs.md');
    const unlisted = all.filter((f) => {
      if (!read(f).includes(MARK)) return false;
      const folder = /^data\/(mock|seed)\//.exec(f)?.[0];
      return !list.includes(folder ?? f);
    });
    expect(unlisted).toEqual([]);
  });
});
