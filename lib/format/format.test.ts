import { describe, expect, it } from 'vitest';
import {
  formatIndiaDateTime,
  formatArea,
  formatAreaRange,
  formatDate,
  formatDistanceKm,
  formatInr,
  formatInrRange,
  formatMonthYear,
  formatPhoneDisplay,
  formatRate,
  formatUpdatedAgo,
  isValidIndianMobile,
} from './index';

describe('formatInr (Indian Lac / Cr)', () => {
  it('uses Cr from one crore', () => {
    expect(formatInr(11_200_000)).toBe('₹1.12 Cr');
    expect(formatInr(10_000_000)).toBe('₹1 Cr');
    expect(formatInr(15_000_000)).toBe('₹1.5 Cr');
  });
  it('uses Lac between one lakh and one crore', () => {
    expect(formatInr(7_176_000)).toBe('₹71.76 Lac');
    expect(formatInr(100_000)).toBe('₹1 Lac');
    expect(formatInr(9_880_000)).toBe('₹98.8 Lac');
  });
  it('rolls 99.996 Lac up to 1 Cr', () => {
    expect(formatInr(9_999_600)).toBe('₹1 Cr');
  });
  it('groups small amounts the Indian way', () => {
    expect(formatInr(85_000)).toBe('₹85,000');
    expect(formatInr(0)).toBe('₹0');
  });
  it('groups very large crore values with lakh-style commas', () => {
    expect(formatInr(12_500_000_000)).toBe('₹1,250 Cr');
  });
});

describe('formatInrRange', () => {
  it('formats a range and collapses equal ends', () => {
    expect(formatInrRange(11_200_000, 16_800_000)).toBe('₹1.12 Cr – ₹1.68 Cr');
    expect(formatInrRange(7_176_000, 7_176_000)).toBe('₹71.76 Lac');
  });
  it('says On request when both ends are unknown', () => {
    expect(formatInrRange(null, null)).toBe('On request');
  });
});

describe('area toggle', () => {
  it('shows sq ft with Indian grouping', () => {
    expect(formatArea(1265, 'sqft')).toBe('1,265 sq ft');
  });
  it('converts for sq m', () => {
    expect(formatArea(1000, 'sqm')).toBe('92.9 sq m');
  });
  it('formats ranges in either unit', () => {
    expect(formatAreaRange(1265, 1890, 'sqft')).toBe('1,265 – 1,890 sq ft');
    expect(formatAreaRange(1000, 1000, 'sqft')).toBe('1,000 sq ft');
    expect(formatAreaRange(null, null, 'sqft')).toBeNull();
  });
  it('converts rate per area', () => {
    expect(formatRate(8850, 'sqft')).toBe('₹8,850 / sq ft');
    expect(formatRate(1000, 'sqm')).toBe('₹10,764 / sq m');
  });
});

describe('dates and misc', () => {
  it('writes a moment in India time, over midnight too', () => {
    expect(formatIndiaDateTime('2026-12-24T11:00:00.000Z')).toBe('24 Dec 2026, 4:30 pm');
    expect(formatIndiaDateTime('2026-12-24T20:00:00.000Z')).toBe('25 Dec 2026, 1:30 am');
  });

  it('formats month-year and full dates', () => {
    expect(formatMonthYear('2027-12-31')).toBe('Dec 2027');
    expect(formatDate('2026-12-18')).toBe('18 Dec 2026');
    expect(formatMonthYear('nope')).toBeNull();
    expect(formatMonthYear(null)).toBeNull();
  });
  it('derives "updated ago"', () => {
    const now = new Date('2026-12-21T00:00:00Z');
    expect(formatUpdatedAgo('2026-12-19T00:00:00Z', now)).toBe('Updated 2d ago');
    expect(formatUpdatedAgo('2026-12-21T00:00:00Z', now)).toBe('Updated today');
    expect(formatUpdatedAgo('2026-11-01T00:00:00Z', now)).toBe('Updated 1mo ago');
  });
  it('formats phones and distances', () => {
    expect(formatPhoneDisplay('+916354359222')).toBe('+91 63543 59222');
    expect(formatDistanceKm(0.6)).toBe('600 m');
    expect(formatDistanceKm(2.4)).toBe('2.4 km');
  });
  it('validates Indian mobiles', () => {
    expect(isValidIndianMobile('6354359222')).toBe(true);
    expect(isValidIndianMobile('1234567890')).toBe(false);
    expect(isValidIndianMobile('63543592')).toBe(false);
  });
});
