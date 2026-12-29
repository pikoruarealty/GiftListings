/**
 * The visitor's conversation with the assistant, kept on their device so it survives a reload.
 * It is dropped 24 hours after the last message, or when they start a new chat. The server keeps
 * nothing. Its key shares the site's prefix, so "remove everything on this device" takes it too.
 */
import type { AssistantReply } from '@/data/assistant-actions';

const KEY = 'giftcitydekho_chat_v1';
export const KEPT_FOR_MS = 24 * 60 * 60_000;
const MAX_TURNS = 30;

export interface ChatTurn {
  question: string;
  reply: Extract<AssistantReply, { ok: true }>;
}

export interface Chat {
  turns: ChatTurn[];
  /** Goes up with each new chat, so an answer still on its way to the old one is dropped. */
  epoch: number;
}

const NONE: ChatTurn[] = [];
export const NO_CHAT: Chat = { turns: NONE, epoch: 0 };

/** The stored turns, or none once they are too old or unreadable. */
export function readTurns(raw: string | null, now = Date.now()): ChatTurn[] {
  if (!raw) return NONE;
  try {
    const v = JSON.parse(raw) as { at?: number; turns?: ChatTurn[] };
    if (!Array.isArray(v.turns) || !(now - Number(v.at) < KEPT_FOR_MS)) return NONE;
    return v.turns.filter(
      (t) =>
        typeof t?.question === 'string' &&
        typeof t.reply?.text === 'string' &&
        Array.isArray(t.reply.guide) &&
        Array.isArray(t.reply.projects),
    );
  } catch {
    return NONE;
  }
}

/** What storage holds, or this page's copy when storage is blocked. */
let memory: string | null = null;
let epoch = 0;
let cached: { raw: string | null; chat: Chat } = { raw: null, chat: NO_CHAT };
const listeners = new Set<() => void>();

function raw(): string | null {
  try {
    return window.localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(value: string | null) {
  memory = value;
  try {
    if (value === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, value);
  } catch {
    /* private mode or full: kept for this visit */
  }
  listeners.forEach((l) => l());
}

export const subscribeChat = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** A stable object until what it says changes, as useSyncExternalStore needs. */
export function chatSnapshot(): Chat {
  const stored = raw();
  const old = cached.chat.turns.length > 0 && readTurns(stored).length === 0;
  if (cached.raw !== stored || cached.chat.epoch !== epoch || old) {
    cached = { raw: stored, chat: { turns: readTurns(stored), epoch } };
  }
  return cached.chat;
}

export function addTurn(turn: ChatTurn) {
  const turns = [...readTurns(raw()), turn].slice(-MAX_TURNS);
  write(JSON.stringify({ at: Date.now(), turns }));
}

export function newChat() {
  epoch += 1;
  write(null);
}
