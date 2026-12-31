/**
 * One conversation: a role's model calls tools until it gives its answer. Ported from PropCompare
 * (`src/lib/ocr/agent/loop.ts`): every answer is saved raw before it is read, a saved answer is
 * used instead of asking again, the budget is checked before each request, and the conversation
 * only grows.
 */
import { readChatAnswer, type ChatAnswer, type Effort, type SendChat } from './provider';
import { imageParts, text, withMovingMark, type ChatMessage, type Picture } from './request';

export interface AnswerBook {
  get(key: string): Promise<string | null>;
  put(key: string, raw: string): Promise<void>;
}

/** What one brochure may spend, counting requests still in flight. */
export class Budget {
  spentUsd = 0;
  private heldUsd = 0;
  constructor(readonly capUsd: number) {}
  get exhausted(): boolean {
    return this.spentUsd + this.heldUsd >= this.capUsd;
  }
  start(expected: number): number {
    this.heldUsd += expected;
    return expected;
  }
  finish(held: number, cost: number): void {
    this.heldUsd = Math.max(0, this.heldUsd - held);
    this.spentUsd += cost;
  }
}

export interface Tools {
  definitions: unknown[];
  run(name: string, args: string): Promise<{ text: string; pictures?: Picture[] }>;
}

export interface Job {
  send: SendChat;
  answers: AnswerBook;
  budget: Budget;
  model: string;
  tools: Tools;
  /** The provider that served the first answer, asked first after it. */
  provider?: string;
}

export interface Conversation<T> {
  /** Names it in the saved answers ("home-h3"). */
  key: string;
  effort: Effort;
  system: ChatMessage;
  opening: ChatMessage[];
  /** Reads the final answer; throws with a reason the model is told once. */
  accept: (content: string) => T;
  /** What a good answer still has not done (a page not opened); told once. */
  stillToDo?: (messages: ChatMessage[]) => string | null;
  maxTurns: number;
}

export class LoopError extends Error {
  constructor(
    readonly code: 'budget' | 'turns' | 'unusable',
    message: string,
  ) {
    super(message);
  }
}

const MAX_TOKENS = 16_000;

async function askOnce(
  job: Job,
  key: string,
  effort: Effort,
  messages: ChatMessage[],
  lastCost: number | undefined,
): Promise<ChatAnswer> {
  const saved = await job.answers.get(key);
  if (saved !== null) return readChatAnswer(saved);
  if (job.budget.exhausted) {
    throw new LoopError('budget', `The brochure's budget of US$${job.budget.capUsd} is spent.`);
  }
  const held = job.budget.start(lastCost ?? 0.03);
  let raw: string;
  let answer: ChatAnswer;
  try {
    raw = await job.send({
      model: job.model,
      messages: withMovingMark(messages),
      tools: job.tools.definitions,
      effort,
      maxTokens: MAX_TOKENS,
      ...(job.provider ? { providerOrder: [job.provider] } : {}),
    });
    answer = readChatAnswer(raw);
  } catch (cause) {
    job.budget.finish(held, 0);
    throw cause;
  }
  await job.answers.put(key, raw);
  job.budget.finish(held, answer.costUsd);
  job.provider ??= answer.provider ?? undefined;
  return answer;
}

export async function converse<T>(job: Job, conversation: Conversation<T>): Promise<T> {
  const messages: ChatMessage[] = [conversation.system, ...conversation.opening];
  let corrected = false;
  let reminded = false;
  let lastCost: number | undefined;
  for (let turn = 0; turn < conversation.maxTurns; turn++) {
    const key = `${conversation.key}/turn-${turn}`;
    const answer = await askOnce(job, key, conversation.effort, messages, lastCost);
    lastCost = answer.costUsd;
    messages.push({
      role: 'assistant',
      content: answer.content,
      ...(answer.toolCalls.length ? { tool_calls: answer.toolCalls } : {}),
      ...(answer.reasoningDetails ? { reasoning_details: answer.reasoningDetails } : {}),
    });
    if (answer.toolCalls.length) {
      // Every call is answered, in order, before the next request.
      for (const call of answer.toolCalls) {
        const result = await job.tools.run(call.function.name, call.function.arguments);
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: [text(result.text), ...imageParts(result.pictures ?? [])],
        });
      }
      continue;
    }
    try {
      if (answer.finishReason === 'length') throw new Error('it ran out of room');
      const value = conversation.accept(answer.content ?? '');
      const left = reminded ? null : (conversation.stillToDo?.(messages) ?? null);
      if (left !== null && turn + 1 < conversation.maxTurns) {
        reminded = true;
        messages.push({ role: 'user', content: [text(left)] });
        continue;
      }
      return value;
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : String(cause);
      if (corrected) throw new LoopError('unusable', `${conversation.key}: ${reason}`);
      corrected = true;
      messages.push({
        role: 'user',
        content: [
          text(
            `Your answer could not be used: ${reason}. Give the whole answer again, corrected, in the same form.`,
          ),
        ],
      });
    }
  }
  throw new LoopError(
    'turns',
    `${conversation.key}: no answer after ${conversation.maxTurns} turns`,
  );
}
