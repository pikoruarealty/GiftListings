import { describe, expect, it } from 'vitest';
import { recordedSizesFrom, withoutSizes } from './sources';
import type { ProjectSource } from '@/data/types';

const source = (kind: ProjectSource['kind'], ...covers: ProjectSource['covers']) => ({
  kind,
  covers,
  asOf: '2026-12-25',
  url: null,
});

describe('recordedSizesFrom', () => {
  it('finds a listed size among those a source gave, never matching empty ones', () => {
    expect(recordedSizesFrom([986, 2041, null], [2041, 1226])).toBe(true);
    expect(recordedSizesFrom([986, null], [1226, null, undefined])).toBe(false);
  });
});

describe('withoutSizes', () => {
  it('takes sizes off one source and drops an entry left with nothing', () => {
    const rera = source('gujrera', 'details', 'sizes');
    expect(withoutSizes([rera, source('brochure', 'details', 'sizes')], 'brochure')).toEqual([
      rera,
      source('brochure', 'details'),
    ]);
    expect(withoutSizes([source('brochure', 'sizes')], 'brochure')).toEqual([]);
  });
});
