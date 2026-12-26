import { describe, expect, it, vi } from 'vitest';
import { listingsHref, parseListingsParams } from '@/lib/listings-params';
import { parseSentence, type Vocabulary } from './parse';
import { understand, type Readers } from './understand';

const vocabulary: Vocabulary = { blocks: [], developers: [], projects: ['SOBHA Dream Heights'] };
const readers: Readers = {
  vocabulary,
  namedIn: async (text) => (text.includes('dream') ? ['residential'] : []),
};
const query = (url: string) => Object.fromEntries(new URL(url, 'http://x').searchParams);

describe('a typed search', () => {
  it('becomes filters, and keeps the sentence to show', async () => {
    const url = await understand('3 bhk near metro with pool', 'offer=buy', readers);
    expect(query(url)).toEqual({
      offer: 'buy',
      bedrooms: '3',
      metro: '1',
      has: 'pool',
      asked: '3 bhk near metro with pool',
    });
  });

  it('keeps the sentence through sorting and paging', async () => {
    const url = await understand('3 bhk near metro', '', readers);
    const kept = listingsHref(parseListingsParams(query(url)), { sort: 'newest' });
    expect(query(kept)).toMatchObject({ asked: '3 bhk near metro', sort: 'newest' });
  });

  it('switches side, dropping what only meant something on the other', async () => {
    const url = await understand(
      'office under 2 cr',
      'offer=rent&maxPrice=35000&bedrooms=2',
      readers,
    );
    expect(query(url)).toMatchObject({ mode: 'commercial', kind: 'office', maxPrice: '20000000' });
    expect(query(url).bedrooms).toBeUndefined();
  });

  it('drops a sale budget when the sentence asks to rent', async () => {
    const url = await understand('flat on rent', 'offer=buy&maxPrice=10000000', readers);
    expect(query(url)).toMatchObject({ offer: 'rent' });
    expect(query(url).maxPrice).toBeUndefined();
  });

  it('searches a name as a name', async () => {
    expect(query(await understand('dream heights', '', readers))).toEqual({ q: 'dream heights' });
    expect(query(await understand('SOBHA Dream Heights', '', readers))).toEqual({
      q: 'SOBHA Dream Heights',
    });
  });

  it('searches words it cannot read as they are, and says which it left out', async () => {
    expect(query(await understand('zzz qqq', '', readers))).toEqual({ q: 'zzz qqq' });
    expect(query(await understand('sunny 3 bhk', '', readers))).toMatchObject({
      bedrooms: '3',
      unused: 'sunny',
    });
  });

  it('asks the model only when words are left over', async () => {
    const model = vi.fn(async () => parseSentence('2 bhk', vocabulary));
    await understand('3 bhk near metro', '', { ...readers, model });
    expect(model).not.toHaveBeenCalled();
    const url = await understand('somewhere for my parents', '', { ...readers, model });
    expect(model).toHaveBeenCalledTimes(1);
    expect(query(url).bedrooms).toBe('2');
  });
});
