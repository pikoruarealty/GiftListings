import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHOICE_VERSION, parseChoice, subscribeChoice } from './privacy-choice';

describe('stored banner answer', () => {
  it('reads an answer to the current question', () => {
    const answer = {
      campaign: false,
      analytics: true,
      version: CHOICE_VERSION,
      at: '2026-12-25T00:00:00Z',
    };
    expect(parseChoice(JSON.stringify(answer))).toEqual(answer);
  });

  it.each([null, '', 'x', '{}', '{"campaign":true,"version":0}', '{"version":1}'])(
    'treats %j as not answered',
    (raw) => {
      expect(parseChoice(raw)).toBeNull();
    },
  );
});

describe('hearing another tab', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('wakes for the answer and clearing, not for other things the site stores', () => {
    let fire: (e: { key: string | null }) => void = () => {};
    vi.stubGlobal('window', {
      addEventListener: (...args: [string, typeof fire]) => (fire = args[1]),
      removeEventListener: () => {},
    });
    const heard = vi.fn();
    const stop = subscribeChoice(heard);
    fire({ key: 'giftcitydekho_visitor_v1' });
    expect(heard).not.toHaveBeenCalled();
    fire({ key: 'giftcitydekho_privacy_v1' });
    fire({ key: null });
    expect(heard).toHaveBeenCalledTimes(2);
    stop();
  });
});
