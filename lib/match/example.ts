/**
 * The example shown in an empty search box: one sentence with a size or homes, a place and, for
 * homes, a budget, so visitors see they can ask in their own words. A test reads each one back
 * (`example.test.ts`): never show a sentence the search cannot read.
 */
import type { Mode } from '@/data/types';
import type { T } from '@/i18n/t';

export const searchExample = (mode: Mode, t: T): string =>
  mode === 'commercial'
    ? t('Try “5000 sq ft office near GIFT City Club”')
    : t('Try “3 BHK near GIFT City Club under 2 Cr”');
