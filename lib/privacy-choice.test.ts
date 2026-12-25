import { describe, expect, it } from 'vitest';
import { CHOICE_VERSION, parseChoice } from './privacy-choice';

describe('stored banner answer', () => {
  it('reads an answer to the current question', () => {
    const answer = { campaign: false, version: CHOICE_VERSION, at: '2026-12-25T00:00:00Z' };
    expect(parseChoice(JSON.stringify(answer))).toEqual(answer);
  });

  it.each([null, '', 'x', '{}', '{"campaign":true,"version":0}', '{"version":1}'])(
    'treats %j as not answered',
    (raw) => {
      expect(parseChoice(raw)).toBeNull();
    },
  );
});
