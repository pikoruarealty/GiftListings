import { describe, expect, it } from 'vitest';
import { handoversOf } from './handover';

describe('handover condition', () => {
  it('reads the words projects use', () => {
    expect(handoversOf('Bare shell with plastered walls')).toEqual(['bare']);
    expect(handoversOf('Warm shell')).toEqual(['warm']);
    expect(handoversOf('Core and Shell (Unfurnished) and Flexworx (Furnished)')).toEqual([
      'bare',
      'furnished',
    ]);
  });

  it('claims nothing the words do not name', () => {
    expect(handoversOf('Ready for fit-out')).toEqual([]);
    expect(handoversOf('Unfurnished')).toEqual([]);
    expect(handoversOf(undefined)).toEqual([]);
  });
});
