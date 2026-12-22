import { describe, expect, it } from 'vitest';
import { budgetSummary, configSummary, orderedRange } from './search-options';

describe('search bar summaries', () => {
  it('names the budget in Lac / Cr', () => {
    expect(budgetSummary()).toBe('Budget');
    expect(budgetSummary(undefined, 10_000_000)).toBe('Under ₹1 Cr');
    expect(budgetSummary(20_000_000)).toBe('Above ₹2 Cr');
    expect(budgetSummary(5_000_000, 20_000_000)).toBe('₹50 Lac – ₹2 Cr');
  });
  it('shows the first configuration and how many more', () => {
    expect(configSummary('residential', [], [])).toBe('BHK & home type');
    expect(configSummary('commercial', [], [])).toBe('Space type');
    expect(configSummary('residential', ['apartment'], [3, 2])).toBe('2 BHK +2');
  });
  it('swaps a reversed range', () => {
    expect(orderedRange(5, 2)).toEqual([2, 5]);
    expect(orderedRange(undefined, 2)).toEqual([undefined, 2]);
  });
});
