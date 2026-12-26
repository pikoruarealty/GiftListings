import { describe, expect, it, vi } from 'vitest';
import { draftTranslations } from './translate';

const env = {
  NODE_ENV: 'test',
  OPENROUTER_API_KEY: 'k',
  OPENROUTER_TRANSLATE_MODEL: 'some/model',
} as const;

describe('AI drafts', () => {
  it('works in batches, refuses providers that keep data and matches answers by number', async () => {
    const send = vi.fn(async (_: unknown, init?: RequestInit) => {
      const body = JSON.parse(init!.body as string);
      const asked = JSON.parse(body.messages[1].content) as { i: number; text: string }[];
      expect(body.provider).toEqual({ data_collection: 'deny', zdr: true });
      const items = asked.map(({ i, text }) => ({ i, hi: `hi ${text}`, gu: `gu ${text}` }));
      return Response.json({
        choices: [{ message: { content: JSON.stringify({ items: [...items, { i: 99 }] }) } }],
      });
    });
    const sources = Array.from({ length: 25 }, (_, n) => ({
      text: `line ${n}`,
      kind: 'highlight' as const,
    }));
    const drafts = await draftTranslations(sources, env, send as unknown as typeof fetch);
    expect(send).toHaveBeenCalledTimes(2);
    expect(Object.keys(drafts)).toHaveLength(25);
    expect(drafts['line 24']).toEqual({ hi: 'hi line 24', gu: 'gu line 24' });
  });

  it('says so when it is off or the answer is unreadable', async () => {
    const one = [{ text: 'Gym', kind: 'amenity' as const }];
    await expect(draftTranslations(one, { NODE_ENV: 'test' })).rejects.toThrow('OPENROUTER');
    const send = async () => Response.json({ choices: [{ message: { content: 'no' } }] });
    await expect(draftTranslations(one, env, send as unknown as typeof fetch)).rejects.toThrow(
      'could not be read',
    );
  });
});
