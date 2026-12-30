import { describe, expect, it } from 'vitest';
import { recheckDue } from './dates';

describe('a typed rate', () => {
  it('is due a check after six months', () => {
    expect(recheckDue('2026-07-01', '2026-12-29')).toBe(false);
    expect(recheckDue('2026-06-28', '2026-12-29')).toBe(true);
  });
});
