import { describe, expect, it } from 'vitest';
import { bannedWord } from './wording';

describe('claims the site never publishes', () => {
  it.each([
    'Is it Freehold land?',
    'a free-hold title',
    'No stamp duty here',
    'Price plus GST',
    'goods and services tax applies',
    'Rental yields of 8%',
    'Expect good appreciation',
    'Values will appreciate',
  ])('refuses "%s"', (text) => {
    expect(bannedWord(text)).not.toBeNull();
  });

  it('lets ordinary wording through', () => {
    expect(
      bannedWord('99-year leasehold. Ask us about taxes.', null, 'On booking', undefined),
    ).toBeNull();
    expect(bannedWord('Duty free shop nearby; a stamp is needed on the form')).toBeNull();
  });

  it('names the word as it was written, from any of the texts', () => {
    expect(bannedWord('Fine', 'Plus Gst at actuals')).toBe('Gst');
  });
});
