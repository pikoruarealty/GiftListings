/**
 * One model request and its answer. The raw text is saved before it is read, so a run can be
 * repeated exactly and for free. Ported from PropCompare (`src/lib/ocr/agent/provider.ts`).
 */
import type { ChatMessage, ToolCall } from './request';

export type Effort = 'low' | 'medium' | 'high';

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  tools: unknown[];
  effort: Effort;
  maxTokens: number;
  /** The provider asked first: a cache lives with the provider that wrote it. */
  providerOrder?: string[];
}

export interface ChatAnswer {
  provider: string | null;
  content: string | null;
  toolCalls: ToolCall[];
  reasoningDetails?: unknown[];
  finishReason: string | null;
  costUsd: number;
}

export class ProviderError extends Error {}

/** Sends one request; resolves to the raw response body. */
export type SendChat = (request: ChatRequest) => Promise<string>;

const object = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

export function readChatAnswer(raw: string): ChatAnswer {
  let body: Record<string, unknown> | null = null;
  try {
    body = object(JSON.parse(raw));
  } catch {
    // Reported below.
  }
  if (!body) throw new ProviderError('The answer was not JSON.');
  const failed = object(body.error);
  if (failed) throw new ProviderError(`The provider answered: ${String(failed.message ?? '')}`);
  const choice = object(Array.isArray(body.choices) ? body.choices[0] : null);
  const message = object(choice?.message);
  if (!message) throw new ProviderError('The answer held no message.');
  const calls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
  return {
    provider: typeof body.provider === 'string' ? body.provider : null,
    content: typeof message.content === 'string' ? message.content : null,
    toolCalls: calls.flatMap((call) => {
      const c = object(call);
      const f = object(c?.function);
      if (typeof c?.id !== 'string' || typeof f?.name !== 'string') return [];
      const given =
        typeof f.arguments === 'string' ? f.arguments : JSON.stringify(f.arguments ?? {});
      return [
        { id: c.id, type: 'function' as const, function: { name: f.name, arguments: given } },
      ];
    }),
    ...(Array.isArray(message.reasoning_details)
      ? { reasoningDetails: message.reasoning_details }
      : {}),
    finishReason: typeof choice?.finish_reason === 'string' ? choice.finish_reason : null,
    costUsd: Number(object(body.usage)?.cost) || 0,
  };
}

const ATTEMPTS = 3;

/**
 * OpenRouter chat completions with tools. An overload or a failed connection is asked again; a
 * timeout is not, since the provider may have answered (and billed) it.
 */
export const openRouterChat =
  (apiKey: string, endpoint = 'https://openrouter.ai/api/v1/chat/completions'): SendChat =>
  async (request) => {
    const body = JSON.stringify({
      model: request.model,
      messages: request.messages,
      tools: request.tools,
      tool_choice: 'auto',
      reasoning: { effort: request.effort },
      max_tokens: request.maxTokens,
      usage: { include: true },
      provider: {
        require_parameters: true,
        ...(request.providerOrder?.length
          ? { order: request.providerOrder, allow_fallbacks: true }
          : {}),
      },
    });
    for (let attempt = 1; ; attempt++) {
      const wait = () => new Promise((done) => setTimeout(done, 2_000 * attempt));
      let response: Response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body,
          signal: AbortSignal.timeout(480_000),
        });
      } catch (cause) {
        const timedOut = cause instanceof Error && /Timeout|Abort/.test(cause.name);
        if (attempt < ATTEMPTS && !timedOut) {
          await wait();
          continue;
        }
        throw new ProviderError(timedOut ? 'The AI service timed out.' : 'The AI service failed.');
      }
      const raw = await response.text();
      if (response.ok) return raw;
      if (attempt < ATTEMPTS && (response.status === 429 || response.status >= 500)) {
        await wait();
        continue;
      }
      throw new ProviderError(`The AI service answered ${response.status}.`);
    }
  };
