import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('breakpoints', () => {
  it('uses rem, or Tailwind sorts them wrongly and smaller screens override desktop', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    const values = [...css.matchAll(/--breakpoint-[a-z0-9]+:\s*([^;]+);/g)].map((m) => m[1].trim());
    expect(values.filter((v) => !v.endsWith('rem'))).toEqual([]);
  });
});
