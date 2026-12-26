import { describe, expect, it } from 'vitest';
import {
  countryForTimeZone,
  currencyForCountry,
  formatMoney,
  formatMoneyRange,
  formatMoneyRate,
  usable,
} from './money';

const rates = { USD: 0.0107, AED: 0.0393, asOf: '2026-12-25' };

describe('currency by country', () => {
  it('gives rupees to India, dirhams to the UAE and dollars to the rest', () => {
    expect(['IN', 'AE', 'US', 'GB', 'SA'].map(currencyForCountry)).toEqual([
      'INR',
      'AED',
      'USD',
      'USD',
      'USD',
    ]);
  });

  it('reads the device time zone', () => {
    expect(countryForTimeZone('Asia/Kolkata')).toBe('IN');
    expect(countryForTimeZone('Asia/Dubai')).toBe('AE');
    expect(countryForTimeZone('Europe/London')).toBe('US');
    expect(countryForTimeZone(undefined)).toBe('IN');
  });
});

describe('converted amounts', () => {
  it('keeps rupees as set', () => {
    expect(formatMoney(11_200_000, 'INR', rates)).toBe('₹1.12 Cr');
  });

  it('writes large sums short and small ones whole', () => {
    expect(formatMoney(11_200_000, 'USD', rates)).toBe('$120K');
    expect(formatMoney(150_000_000, 'USD', rates)).toBe('$1.61M');
    expect(formatMoney(28_000, 'AED', rates)).toBe('AED 1,100');
    expect(formatMoneyRange(11_200_000, 16_800_000, 'AED', rates)).toBe('AED 440K – AED 660K');
    expect(formatMoneyRange(null, null, 'USD', rates)).toBe('Price on request');
    expect(formatMoneyRate(8850, 'sqft', 'USD', rates)).toBe('$95 / sq ft');
  });

  it('falls back to rupees without a rate', () => {
    expect(formatMoney(11_200_000, 'USD', null)).toBe('₹1.12 Cr');
    expect(usable('AED', null)).toBe('INR');
  });
});
