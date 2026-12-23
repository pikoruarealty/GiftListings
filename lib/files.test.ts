import { describe, expect, it } from 'vitest';
import { fileLink, isGoodFileLink } from './files';

const secret = 'a-test-secret-of-at-least-32-characters';

describe('signed file links', () => {
  const link = new URL(fileLink('/private/brochure.pdf', secret, 0), 'https://example.test');
  const [expires, signature] = [link.searchParams.get('e'), link.searchParams.get('s')];
  const good = (name: string, now = 1, key = secret) =>
    isGoodFileLink(name, expires, signature, key, now);

  it('opens the file it was made for, until it expires', () => {
    expect(link.pathname).toBe('/files/brochure.pdf');
    expect(good('brochure.pdf')).toBe(true);
    expect(good('brochure.pdf', Number(expires))).toBe(false);
  });

  it('opens nothing else', () => {
    expect(good('other.pdf')).toBe(false);
    expect(good('../.env.local')).toBe(false);
    expect(good('brochure.pdf', 1, `${secret}x`)).toBe(false);
    expect(isGoodFileLink('brochure.pdf', '9999999999999', signature, secret, 1)).toBe(false);
  });

  it('leaves a public address as it is', () => {
    expect(fileLink('/placeholders/brochure.svg', secret)).toBe('/placeholders/brochure.svg');
  });
});
