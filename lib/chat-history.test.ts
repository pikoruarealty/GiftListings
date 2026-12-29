import { describe, expect, it } from 'vitest';
import { KEPT_FOR_MS, readTurns } from './chat-history';

const turn = {
  question: 'What is SEZ?',
  reply: { ok: true, text: 'A zone.', guide: [], projects: [] },
};
const stored = (at: number) => JSON.stringify({ at, turns: [turn] });

describe('readTurns', () => {
  it('keeps a conversation for 24 hours after its last message', () => {
    expect(readTurns(stored(1000), 1000 + KEPT_FOR_MS - 1)).toEqual([turn]);
    expect(readTurns(stored(1000), 1000 + KEPT_FOR_MS)).toEqual([]);
  });

  it('ignores what it cannot read', () => {
    expect(readTurns('not json')).toEqual([]);
    expect(readTurns(JSON.stringify({ turns: [turn] }))).toEqual([]);
    expect(readTurns(JSON.stringify({ at: Date.now(), turns: [{ question: 1 }] }))).toEqual([]);
  });
});
