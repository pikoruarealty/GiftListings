import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanReading, promptFor, readBrochure } from './brochure-reading';

const answer = {
  overview: 'A commercial building with offices.',
  highlights: ['8 passenger lifts', 'GST exemption for buyers', 'Call 98798 88545'],
  amenities: ['Gym', 'www.example.test'],
  specifications: [{ title: 'Structure', lines: ['RCC frame', '100% tax holiday'] }],
  facts: { floor_plate: '25,000 sq ft', homes_per_floor: '4', lifts: 8, fit_out: 'Tax holiday' },
  units: [
    { label: 'Office', unitKind: 'office', carpet: { min: 474, unit: 'sq ft' }, bedrooms: 2 },
    { label: 'Metric', unitKind: 'office', carpet: { min: 100, max: 200, unit: 'sq m' } },
    {
      label: 'Saleable only',
      unitKind: 'retail_showroom',
      superBuiltUp: { min: 900, max: 1500, unit: 'sft' },
    },
    { label: 'No unit', unitKind: 'office', carpet: { min: 474, unit: '' } },
    { label: 'Home', unitKind: 'apartment', carpet: { min: 900, unit: 'sq ft' } },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe('brochure reading', () => {
  it('keeps facts and drops claims, contacts and units that do not fit', () => {
    const out = cleanReading(answer, 'commercial');
    expect(out.highlights).toEqual(['8 passenger lifts']);
    expect(out.amenities).toEqual(['Gym']);
    expect(out.specifications[0]!.lines).toEqual(['RCC frame']);
    expect(out.facts).toEqual({ floor_plate: '25,000 sq ft', lifts: '8' });
    expect(out.units.map((u) => [u.label, u.areaSqft, u.areaMaxSqft, u.areaBasis])).toEqual([
      ['Office', 474, null, 'carpet'],
      ['Metric', 1076, 2153, 'carpet'],
      ['Saleable only', 900, 1500, 'not_stated'],
    ]);
    expect(out.units[0]!.bedrooms).toBeNull();
    expect(out.doubts[0]).toContain('No unit');
    expect(cleanReading(null, 'commercial').units).toEqual([]);
  });

  it('asks for different things by property type', () => {
    expect(promptFor('residential')).toContain('homes_per_floor');
    expect(promptFor('residential')).not.toContain('floor_plate');
    expect(promptFor('commercial')).toContain('floor_plate');
    expect(promptFor('commercial')).not.toContain('"apartment"');
    expect(promptFor('mixed')).toContain('homes_per_floor');
    expect(promptFor('mixed')).toContain('"retail_showroom"');
  });

  it('reads an answer wrapped in a code fence, and reports a failure plainly', async () => {
    const env = { NODE_ENV: 'test', OPENROUTER_API_KEY: 'k' } as const;
    const content = `\`\`\`json\n${JSON.stringify(answer)}\n\`\`\``;
    vi.stubGlobal('fetch', async () =>
      Response.json({ choices: [{ message: { content } }], usage: { cost: 0.4 } }),
    );
    const { reading } = await readBrochure(new Uint8Array(), 'commercial', env);
    expect(reading.amenities).toEqual(['Gym']);
    expect(reading.cost).toBe(0.4);
    vi.stubGlobal('fetch', async () => new Response('', { status: 402 }));
    await expect(readBrochure(new Uint8Array(), 'mixed', env)).rejects.toThrow('402');
    await expect(readBrochure(new Uint8Array(), 'mixed', { NODE_ENV: 'test' })).rejects.toThrow(
      'OPENROUTER',
    );
  });
});
