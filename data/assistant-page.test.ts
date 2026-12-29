import { describe, expect, it } from 'vitest';
import { namedIn } from './assistant-page';

describe('namedIn', () => {
  const names = ['Narmada', 'GIFT One Tower', 'GIFT Two Tower'];
  const slugs = ['narmada', 'gift-one', 'gift-two'];

  it('finds the projects a question names, whatever the case', () => {
    expect(namedIn('how many floors does narmada have', names, slugs)).toEqual(['narmada']);
    expect(namedIn('GIFT One Tower or Narmada?', names, slugs)).toEqual(['gift-one', 'narmada']);
  });

  it('finds none when none is named', () => {
    expect(namedIn('what is carpet area', names, slugs)).toEqual([]);
  });
});
