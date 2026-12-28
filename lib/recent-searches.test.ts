import { describe, expect, it } from 'vitest';
import {
  addSearch,
  MAX_RECENT_SEARCHES,
  readSearches,
  searchHref,
  type RecentSearch,
} from './recent-searches';

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 10, minute)).toISOString();
const search = (query: string, minute = 0, text: string | null = null): RecentSearch => ({
  text,
  summary: null,
  query,
  at: at(minute),
});
const queries = (list: RecentSearch[]) => list.map((s) => s.query);

describe('recent searches', () => {
  it('keeps the newest first, without repeats, up to a limit', () => {
    let list: RecentSearch[] = [];
    for (let i = 0; i < MAX_RECENT_SEARCHES + 3; i++) {
      list = addSearch(list, search(`minPrice=${i}&stage=x${i}`, i * 20));
    }
    expect(list).toHaveLength(MAX_RECENT_SEARCHES);
    const again = addSearch(list, search(list[2]!.query!, 900));
    expect(again[0]!.query).toBe(list[2]!.query);
    expect(new Set(queries(again)).size).toBe(again.length);
  });

  it('takes one filter changed soon after as the same search', () => {
    const first = addSearch([], search('bedrooms=2'));
    expect(queries(addSearch(first, search('bedrooms=2&maxPrice=5', 1)))).toEqual([
      'bedrooms=2&maxPrice=5',
    ]);
    // Later, or two changes, or the other side: a search of its own.
    expect(addSearch(first, search('bedrooms=2&maxPrice=5', 30))).toHaveLength(2);
    expect(addSearch(first, search('bedrooms=3&maxPrice=5', 1))).toHaveLength(2);
    expect(addSearch(first, search('mode=commercial&bedrooms=2', 1))).toHaveLength(2);
  });

  it('keeps two different sentences apart', () => {
    const first = addSearch([], search('bedrooms=2', 0, '2 bhk'));
    expect(addSearch(first, search('bedrooms=3', 1, '3 bhk'))).toHaveLength(2);
    expect(addSearch(first, search('bedrooms=2&rera=1&metro=1', 1, '2 bhk'))).toHaveLength(1);
  });

  it('runs one again with its words in the box', () => {
    expect(searchHref(search('bedrooms=3', 0, '3 bhk'))).toBe('/listings?bedrooms=3&asked=3+bhk');
    expect(searchHref(search('q=sobha', 0, 'sobha'))).toBe('/listings?q=sobha');
    expect(searchHref({ text: 'office', summary: null, query: null, at: '' })).toBeNull();
  });

  it('reads entries kept as plain words before', () => {
    expect(readSearches(['3 bhk', '', 4, { text: null, query: null }])).toEqual([
      { text: '3 bhk', summary: null, query: null, at: '' },
    ]);
  });
});
