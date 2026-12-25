import { describe, expect, it } from 'vitest';
import {
  COUNTRIES,
  formatPhone,
  fromE164,
  isValidMobileE164,
  isValidNational,
  readTyped,
  toE164,
} from './phone';

describe('mobile numbers', () => {
  it('lists India and the UAE first', () => {
    expect(COUNTRIES.slice(0, 2).map((c) => c.iso)).toEqual(['IN', 'AE']);
    expect(COUNTRIES.length).toBeGreaterThan(200);
  });

  it('holds India and the UAE to their mobile shapes', () => {
    expect(isValidNational({ iso: 'IN', national: '9876543210' })).toBe(true);
    expect(isValidNational({ iso: 'IN', national: '1234567890' })).toBe(false);
    expect(isValidNational({ iso: 'AE', national: '501234567' })).toBe(true);
    expect(isValidNational({ iso: 'AE', national: '41234567' })).toBe(false);
  });

  it('takes ten digits starting 6 to 9 for India', () => {
    expect(isValidNational({ iso: 'IN', national: '6354359222' })).toBe(true);
    expect(isValidNational({ iso: 'IN', national: '63543592' })).toBe(false);
    expect(formatPhone('+916354359222')).toBe('+91 63543 59222');
  });

  it('accepts other countries by length', () => {
    expect(isValidNational({ iso: 'GB', national: '7400123456' })).toBe(true);
    expect(isValidNational({ iso: 'US', national: '123' })).toBe(false);
    expect(isValidNational({ iso: 'ZZ', national: '7400123456' })).toBe(false);
    expect(isValidNational({ iso: 'US', national: '0000000000' })).toBe(false);
  });

  it('writes and reads E.164', () => {
    expect(toE164({ iso: 'AE', national: '501234567' })).toBe('+971501234567');
    expect(fromE164('+971501234567')).toEqual({ iso: 'AE', national: '501234567' });
    expect(fromE164('+14155550132')).toEqual({ iso: 'US', national: '4155550132' });
    expect(fromE164('919876543210')).toBeNull();
    expect(isValidMobileE164('+919876543210')).toBe(true);
    expect(isValidMobileE164('+91987654321')).toBe(false);
    expect(isValidMobileE164(undefined)).toBe(false);
  });

  it('reads what is typed or pasted', () => {
    expect(readTyped('0501 234 567', 'AE')).toEqual({ iso: 'AE', national: '501234567' });
    expect(readTyped('+44 7400 123456', 'IN')).toEqual({ iso: 'GB', national: '7400123456' });
    expect(readTyped('98765-43210 99', 'IN')).toEqual({ iso: 'IN', national: '9876543210' });
  });

  it('shows numbers with their code', () => {
    expect(formatPhone('+919876543210')).toBe('+91 98765 43210');
    expect(formatPhone('+971501234567')).toBe('+971 501234567');
    expect(formatPhone('not a number')).toBe('not a number');
  });
});
