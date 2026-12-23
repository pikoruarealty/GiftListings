import { describe, expect, it } from 'vitest';
import { int, num, parseSpecifications, slugify, specificationsText, ticked } from './admin-input';

const form = (values: Record<string, string>) => {
  const f = new FormData();
  Object.entries(values).forEach(([k, v]) => f.set(k, v));
  return f;
};

describe('admin input', () => {
  it('reads Indian-grouped numbers and refuses nonsense', () => {
    expect(num(form({ a: '1,25,00,000' }), 'a', 'A')).toBe(12_500_000);
    expect(num(form({ a: ' ' }), 'a', 'A')).toBeNull();
    expect(() => num(form({ a: '-3' }), 'a', 'A')).toThrow('number');
    expect(() => int(form({ a: '2.5' }), 'a', 'A')).toThrow('whole');
  });

  it('reads the ids of ticked boxes', () => {
    expect(ticked(form({ 'page-2': 'on', 'page-11': 'on', artist: 'on' }), 'page-')).toEqual([
      '2',
      '11',
    ]);
  });

  it('turns specification text into groups and back', () => {
    const groups = parseSpecifications('Structure\r\n- RCC frame\n\nKitchen\nTiles\nSink\n\nEmpty');
    expect(groups).toEqual([
      { title: 'Structure', lines: ['RCC frame'] },
      { title: 'Kitchen', lines: ['Tiles', 'Sink'] },
    ]);
    expect(parseSpecifications(specificationsText(groups))).toEqual(groups);
  });

  it('makes a plain address from a name', () => {
    expect(slugify('SOBHA Dream Heights!')).toBe('sobha-dream-heights');
    expect(slugify('—')).toBe('project');
  });
});
