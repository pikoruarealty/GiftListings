/**
 * The visitor's answer to the cookie banner, kept on their device. Only campaign tracking is
 * optional today: analytics and Google Maps go behind their own answers when they arrive. Raise
 * CHOICE_VERSION when what is asked changes, so everyone is asked again.
 */

const KEY = 'giftcitydekho_privacy_v1';
export const CHOICE_VERSION = 1;
/** Everything the site keeps on a device starts with this. */
const PREFIX = 'giftcitydekho_';

export interface Choice {
  campaign: boolean;
  version: number;
  at: string;
}

export function parseChoice(raw: string | null): Choice | null {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Choice> | null;
    return v && v.version === CHOICE_VERSION && typeof v.campaign === 'boolean'
      ? (v as Choice)
      : null;
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
/** Used when the browser will not store it: the answer then lasts for this visit. */
let memory: string | null = null;

/** The stored text, which changes only when the answer does. */
export function rawChoice(): string | null {
  try {
    return window.localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export const readChoice = () => parseChoice(rawChoice());

export function subscribeChoice(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function saveChoice(campaign: boolean): void {
  const choice: Choice = { campaign, version: CHOICE_VERSION, at: new Date().toISOString() };
  memory = JSON.stringify(choice);
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    /* blocked: kept for this visit */
  }
  listeners.forEach((l) => l());
}

/** Removes all the site has kept on this device, the banner answer included. */
export function clearDevice(): void {
  memory = null;
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(PREFIX)) window.localStorage.removeItem(key);
    }
  } catch {
    /* nothing was stored */
  }
}
