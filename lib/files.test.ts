import { describe, expect, it } from 'vitest';
import { isGoodPageLink, pageLink, privateName } from './files';

const secret = 'a-test-secret-of-at-least-32-characters';

describe('signed page links', () => {
  const link = new URL(pageLink('brochure.pdf', 3, secret, 0), 'https://example.test');
  const [expires, signature] = [link.searchParams.get('e'), link.searchParams.get('s')];
  const good = (name: string, page: number, now = 1, key = secret) =>
    isGoodPageLink(name, page, expires, signature, key, now);

  it('opens the page it was made for, until it expires', () => {
    expect(link.pathname).toBe('/files/brochure.pdf/3');
    expect(good('brochure.pdf', 3)).toBe(true);
    expect(good('brochure.pdf', 3, Number(expires))).toBe(false);
  });

  it('opens nothing else', () => {
    expect(good('brochure.pdf', 4)).toBe(false);
    expect(good('other.pdf', 3)).toBe(false);
    expect(good('../.env.local', 3)).toBe(false);
    expect(good('brochure.pdf', 3, 1, `${secret}x`)).toBe(false);
    expect(isGoodPageLink('brochure.pdf', 3, '9999999999999', signature, secret, 1)).toBe(false);
  });

  it('knows a gated address from a public one', () => {
    expect(privateName('/private/brochure.pdf')).toBe('brochure.pdf');
    expect(privateName('/private/../secret')).toBeNull();
    expect(privateName('/placeholders/brochure.svg')).toBeNull();
  });
});
