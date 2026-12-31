/**
 * The chat-completions shapes sent to OpenRouter and where the cache marks go. Ported from
 * PropCompare (`src/lib/ocr/agent/request.ts`): mark A on the rulebook, mark B on the brochure
 * context every role shares, mark C on the newest block of a conversation, moved each turn.
 */

export interface Picture {
  caption: string;
  bytes: Uint8Array;
}

export type ContentPart =
  | { type: 'text'; text: string; cache_control?: { type: 'ephemeral' } }
  | { type: 'image_url'; image_url: { url: string }; cache_control?: { type: 'ephemeral' } };

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export type ChatMessage =
  | { role: 'system'; content: ContentPart[] }
  | { role: 'user'; content: ContentPart[] }
  | {
      role: 'assistant';
      content: string | null;
      tool_calls?: ToolCall[];
      /** The model's reasoning, passed back unchanged. */
      reasoning_details?: unknown[];
    }
  | { role: 'tool'; tool_call_id: string; content: ContentPart[] };

export const text = (value: string, cached = false): ContentPart => ({
  type: 'text',
  text: value,
  ...(cached ? { cache_control: { type: 'ephemeral' as const } } : {}),
});

/** Pictures go as their caption, then the image. */
export const imageParts = (pictures: Picture[]): ContentPart[] =>
  pictures.flatMap((picture) => [
    text(picture.caption),
    {
      type: 'image_url' as const,
      image_url: {
        url: `data:image/jpeg;base64,${Buffer.from(picture.bytes).toString('base64')}`,
      },
    },
  ]);

/** The messages as sent: mark C on the last block of the newest message. Nothing else changes. */
export function withMovingMark(messages: ChatMessage[]): ChatMessage[] {
  const last = messages.at(-1);
  if (!last || last.role === 'assistant' || !last.content.length) return messages;
  const content = last.content.map((part, i) =>
    i === last.content.length - 1
      ? { ...part, cache_control: { type: 'ephemeral' as const } }
      : part,
  );
  return [...messages.slice(0, -1), { ...last, content } as ChatMessage];
}
