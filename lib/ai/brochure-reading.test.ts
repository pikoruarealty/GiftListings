import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanReading, readBrochure } from './brochure-reading';

const answer = {
  overview: 'A commercial building with offices.',
  highlights: ['8 passenger lifts', 'GST exemption for buyers', 'Call 98798 88545'],
  amenities: ['Gym', 'www.example.test'],
  specifications: [{ title: 'Structure', lines: ['RCC frame', '100% tax holiday'] }],
  units: [
    { label: 'Office', unitKind: 'office', carpetSqft: '474', bedrooms: 0 },
    { label: 'No size', unitKind: 'office', carpetSqft: null },
    { label: 'Odd', unitKind: 'castle', carpetSqft: 500 },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe('brochure reading', () => {
  it('keeps facts and drops claims, contacts and units without a size', () => {
    const out = cleanReading(answer);
    expect(out.highlights).toEqual(['8 passenger lifts']);
    expect(out.amenities).toEqual(['Gym']);
    expect(out.specifications[0]!.lines).toEqual(['RCC frame']);
    expect(out.units).toEqual([
      {
        label: 'Office',
        unitKind: 'office',
        bedrooms: null,
        carpetSqft: 474,
        superBuiltUpSqft: null,
      },
    ]);
    expect(cleanReading(null).units).toEqual([]);
  });

  it('reads an answer wrapped in a code fence, and reports a failure plainly', async () => {
    const env = { NODE_ENV: 'test', OPENROUTER_API_KEY: 'k' } as const;
    const content = `\`\`\`json\n${JSON.stringify(answer)}\n\`\`\``;
    vi.stubGlobal('fetch', async () => Response.json({ choices: [{ message: { content } }] }));
    expect((await readBrochure(new Uint8Array(), env)).reading.amenities).toEqual(['Gym']);
    vi.stubGlobal('fetch', async () => new Response('', { status: 402 }));
    await expect(readBrochure(new Uint8Array(), env)).rejects.toThrow('402');
    await expect(readBrochure(new Uint8Array(), { NODE_ENV: 'test' })).rejects.toThrow(
      'OPENROUTER',
    );
  });
});
