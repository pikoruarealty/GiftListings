import { describe, expect, it } from 'vitest';
import type { ProjectSummary } from '@/data/types';
import { PRICE_ON_REQUEST } from './format';
import { shortlistMessage, whatsappShareHref } from './share';

const project = (name: string, min: number | null) =>
  ({
    name,
    slug: name.toLowerCase(),
    block: { name: 'Block 41, Zone 4' },
    priceMinInr: min,
    priceMaxInr: min,
  }) as ProjectSummary;

describe('shortlistMessage', () => {
  it('lists each project with its block, price and link', () => {
    const text = shortlistMessage(
      [project('Alpha', 11_200_000), project('Beta', null)],
      'https://example.com',
    );
    expect(text).toContain('Alpha, Block 41, Zone 4\n₹1.12 Cr\nhttps://example.com/projects/alpha');
    expect(text).toContain('Beta, Block 41, Zone 4\n' + PRICE_ON_REQUEST);
  });

  it('opens WhatsApp with no number chosen', () => {
    expect(whatsappShareHref('a & b')).toBe('https://wa.me/?text=a%20%26%20b');
  });
});
