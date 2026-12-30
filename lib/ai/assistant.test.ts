import { describe, expect, it, vi } from 'vitest';
import {
  createAssistant,
  readAnswer,
  systemPrompt,
  unsafe,
  type Knowledge,
  isCode,
} from './assistant';

const knowledge: Knowledge = {
  listings: ['aurelia | Aurelia | residential | Block 41, Zone 4 | units: 2 BHK 800 sq ft'],
  slugs: ['aurelia'],
  vocabulary: { blocks: [], developers: [], projects: ['Aurelia'] },
};
const env = {
  NODE_ENV: 'test',
  OPENROUTER_API_KEY: 'k',
  OPENROUTER_ASSISTANT_MODEL: 'some/model',
} as const;
const answering = (content: string, cost = 0.0005) =>
  vi.fn(async () => Response.json({ choices: [{ message: { content } }], usage: { cost } }));

describe('the assistant', () => {
  it('is given the guide, the listings and the limits', () => {
    const prompt = systemPrompt(knowledge, 'hi');
    expect(prompt).toContain('[carpet-area]');
    expect(prompt).not.toContain('[tax-property]');
    expect(prompt).toContain('aurelia | Aurelia');
    expect(prompt).toContain('Hindi');
    expect(prompt).toContain('"bedrooms"');
    expect(prompt).not.toContain('MATCHER (');
  });

  it("passes on the site's own answer about a size, and forbids its own sums", () => {
    const matches = 'aurelia | Aurelia: The whole floor is 1,00,000 sq ft. We can ask the owner';
    const prompt = systemPrompt({ ...knowledge, matches }, 'en');
    expect(prompt).toContain(matches);
    expect(prompt).toContain('Never add, divide or compare areas yourself');
  });

  it('keeps only sources and filters the site knows', () => {
    const answer = readAnswer(
      '{"answer":"Yes.","guide":["sez","made-up"],"projects":["aurelia","nowhere"],"search":{"bedrooms":[2]},"advisor":true}',
      knowledge,
    )!;
    expect(answer).toMatchObject({ guide: ['sez'], projects: ['aurelia'], advisor: true });
    expect(answer.search?.bedrooms).toEqual([2]);
    expect(readAnswer('sorry', knowledge)).toBeNull();
  });

  it('withholds claims, invented figures, numbers and links', () => {
    const known = 'price ₹1.2 Cr | 800 sq ft | RERA PR/GJ/1234567890';
    for (const bad of [
      'These homes are freehold.',
      'You pay no stamp duty here.',
      'Anyone can buy a home here.',
      'It costs ₹95 Lac.',
      'लगभग 3 करोड़ का है।',
      'Call 98765 43210 now.',
      'See www.example.com',
    ]) {
      expect(unsafe(bad, known), bad).not.toBeNull();
    }
    expect(unsafe('It is ₹1.2 Cr and 800 sq ft.', known)).toBeNull();
    expect(unsafe('SEZ और DTA अलग क्षेत्र हैं।', known)).toBeNull();
  });

  it('sends no number or email, refuses providers that keep data, and stops at the cap', async () => {
    const send = answering('{"answer":"Carpet area is the usable floor area."}', 0.6);
    const ask = createAssistant({ env, send });
    const asked = await ask(
      'what is carpet area, call me on +91 98765 43210',
      [{ question: 'mail a@b.com', answer: 'ok' }],
      knowledge,
      'en',
    );
    expect('answer' in asked && asked.answer.text).toContain('usable');
    const body = JSON.parse(
      (send.mock.calls[0] as unknown as [string, RequestInit])[1].body as string,
    );
    expect(body.provider).toEqual({ data_collection: 'deny', zdr: true });
    const sent = JSON.stringify(body.messages.slice(1));
    expect(sent).not.toContain('98765');
    expect(sent).not.toContain('a@b.com');

    await ask('and SEZ?', [], knowledge, 'en');
    expect(await ask('and DTA?', [], knowledge, 'en')).toEqual({ problem: 'busy' });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('says so when an answer must not be shown, and is off without a model', async () => {
    const ask = createAssistant({ env, send: answering('{"answer":"It is freehold."}') });
    expect(await ask('is it mine', [], knowledge, 'en')).toEqual({ problem: 'withheld' });
    const off = createAssistant({ env: { NODE_ENV: 'test' }, send: answering('{}') });
    expect(await off('hello', [], knowledge, 'en')).toEqual({ problem: 'failed' });
  });
});

describe('isCode', () => {
  it('catches program code, so it is never shown', () => {
    expect(isCode('Here it is.\n#include <stdio.h>\nint main(void){return 0;}')).toBe(true);
    expect(isCode('```\nprint(1)\n```')).toBe(true);
    expect(isCode('total = 0;\n')).toBe(true);
  });

  it('leaves ordinary answers alone', () => {
    expect(isCode('Narmada has 28 storeys; it is in Block 53, Zone 5 (DTA).')).toBe(false);
    expect(isCode('GIFT SEZ units need approval. Select a unit from the list.')).toBe(false);
  });
});
