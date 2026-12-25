import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const { readRates } = await import('./rates');

const answer = {
  result: 'success',
  time_last_update_unix: 1798156951,
  rates: { INR: 1, USD: 0.0107, AED: 0.0393 },
};

describe('rates answer', () => {
  it('takes the two rates and their day', () => {
    expect(readRates(answer)).toEqual({ USD: 0.0107, AED: 0.0393, asOf: '2026-12-25' });
  });

  it.each([
    null,
    { result: 'error' },
    { ...answer, rates: { USD: 0.0107 } },
    { ...answer, rates: { USD: -1, AED: 0.04 } },
    { ...answer, time_last_update_unix: undefined },
  ])('refuses %j', (body) => {
    expect(readRates(body)).toBeNull();
  });
});
