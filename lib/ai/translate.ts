/**
 * Drafts Hindi and Gujarati for a listing's words (through OpenRouter, paid). Only ever a draft
 * for a person to check and save. Off unless OPENROUTER_API_KEY and OPENROUTER_TRANSLATE_MODEL
 * are set. Providers that keep or train on what is sent are refused.
 */
import { InputError } from '@/lib/admin-input';
import type { Source } from '@/lib/translate/strings';
import type { Translations } from '@/data/types';

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const TIMEOUT_MS = 90_000;
/** Few enough that the answer is never cut off. */
const BATCH = 20;

export const translationOn = (env: NodeJS.ProcessEnv = process.env): boolean =>
  !!(env.OPENROUTER_API_KEY && env.OPENROUTER_TRANSLATE_MODEL);

const PROMPT = `You write the Hindi and Gujarati of a property listing site for GIFT City, Gandhinagar, India.
Each item has a number "i", a "kind" and an English "text".
Write what a local reader would naturally say, not word for word.
- kind "name" (a project or company) and "place": transliterate into the script, do not translate the meaning. Leave letters-only abbreviations (LLP, WTC, SBI) in Latin.
- Keep in Latin letters: BHK, RERA, SEZ, DTA, IFSC, GIFT City, sq ft, sq m, EV, CCTV.
- Keep every number exactly. Add nothing: no praise, no claims, no new facts.
Answer with JSON only: {"items": [{"i": number, "hi": string, "gu": string}]}`;

export async function draftTranslations(
  sources: Source[],
  env: NodeJS.ProcessEnv = process.env,
  send: typeof fetch = fetch,
): Promise<Translations> {
  if (!translationOn(env)) {
    throw new InputError('Set OPENROUTER_API_KEY and OPENROUTER_TRANSLATE_MODEL to draft with AI.');
  }
  const drafts: Translations = {};
  for (let start = 0; start < sources.length; start += BATCH) {
    const batch = sources.slice(start, start + BATCH);
    const response = await send(env.OPENROUTER_ENDPOINT || ENDPOINT, {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: env.OPENROUTER_TRANSLATE_MODEL,
        temperature: 0.2,
        max_tokens: 8000,
        response_format: { type: 'json_object' },
        provider: { data_collection: 'deny', zdr: true },
        messages: [
          { role: 'system', content: PROMPT },
          {
            role: 'user',
            content: JSON.stringify(batch.map((s, i) => ({ i, kind: s.kind, text: s.text }))),
          },
        ],
      }),
    }).catch(() => null);
    if (!response?.ok) {
      throw new InputError(
        `The AI service did not answer${response ? ` (${response.status})` : ''}. Try again later.`,
      );
    }
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = body.choices?.[0]?.message?.content ?? '';
    let items: unknown;
    try {
      items = JSON.parse(content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1)).items;
    } catch {
      throw new InputError('The AI answer could not be read. Try again.');
    }
    for (const item of Array.isArray(items) ? items : []) {
      const { i, hi, gu } = (item ?? {}) as { i?: unknown; hi?: unknown; gu?: unknown };
      const source = typeof i === 'number' ? batch[i] : undefined;
      if (!source) continue;
      drafts[source.text] = {
        ...(typeof hi === 'string' ? { hi } : {}),
        ...(typeof gu === 'string' ? { gu } : {}),
      };
    }
  }
  return drafts;
}
