import { describe, expect, it, vi } from 'vitest';
import type { Vocabulary } from '@/lib/match/parse';
import { cleanSearch, createSearchReader, redact } from './search-reading';

const vocabulary: Vocabulary = {
  blocks: [{ slug: 'block-41-zone-4', blockNo: 41 }],
  developers: [{ slug: 'sobha', name: 'SOBHA Limited' }],
  projects: [],
};
const env = {
  NODE_ENV: 'test',
  OPENROUTER_API_KEY: 'k',
  OPENROUTER_SEARCH_MODEL: 'some/model',
} as const;
const answering = (content: string) =>
  vi.fn(async () => Response.json({ choices: [{ message: { content } }] }));

describe('the search reader', () => {
  it('keeps only values the listing page accepts', () => {
    expect(
      cleanSearch(
        {
          mode: 'residential',
          bedrooms: [3, 40],
          kinds: ['castle'],
          features: ['pool', 'helipad'],
          blockNumbers: [41, 99],
          developer: 'nobody',
          maxPriceInr: 'cheap',
        },
        vocabulary,
      ),
    ).toMatchObject({
      mode: 'residential',
      bedrooms: [3],
      kinds: [],
      features: ['pool'],
      blockSlugs: ['block-41-zone-4'],
      developerSlug: undefined,
      maxPriceInr: undefined,
    });
    expect(cleanSearch({ note: 'hello' }, vocabulary)).toBeNull();
  });

  it('reads a single size as about that size', () => {
    expect(cleanSearch({ minAreaSqft: 20000, maxAreaSqft: 20000 }, vocabulary)).toMatchObject({
      minAreaSqft: 17000,
      maxAreaSqft: 23000,
    });
    expect(cleanSearch({ minAreaSqft: 1000, maxAreaSqft: 1500 }, vocabulary)).toMatchObject({
      minAreaSqft: 1000,
      maxAreaSqft: 1500,
    });
  });

  it('sends no number or email, and refuses providers that keep data', async () => {
    expect(redact('call me on +91 98765 43210 or a@b.com about 15000000')).toBe(
      'call me on or about 15000000',
    );
    const send = answering('```json\n{"bedrooms":[2]}\n```');
    const read = createSearchReader({ env, send });
    expect((await read('something for two 9876543210', vocabulary))?.bedrooms).toEqual([2]);
    const body = JSON.parse(
      (send.mock.calls[0] as unknown as [string, RequestInit])[1].body as string,
    );
    expect(body.provider).toEqual({ data_collection: 'deny', zdr: true });
    expect(body.messages[1].content).not.toContain('9876543210');
  });

  it('asks once for the same words, and never when switched off', async () => {
    const send = answering('{"bedrooms":[2]}');
    const read = createSearchReader({ env, send });
    await read('a place for us', vocabulary);
    await read('A place for us', vocabulary);
    expect(send).toHaveBeenCalledTimes(1);
    const off = createSearchReader({ env: { NODE_ENV: 'test', OPENROUTER_API_KEY: 'k' }, send });
    expect(await off('a place for us', vocabulary)).toBeNull();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('gives up quietly when the answer is unusable', async () => {
    const read = createSearchReader({ env, send: answering('I cannot help with that.') });
    expect(await read('a place for us', vocabulary)).toBeNull();
  });
});
