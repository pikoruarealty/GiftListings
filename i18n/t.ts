/**
 * `t('Book visit')` in the visitor's language, the English itself when there is no translation.
 * `useT` for client and plain server components, `getT` (i18n/server) in async ones.
 */
import { useTranslations } from 'next-intl';
import { fill, messageKey, type Values } from './key';

export type T = (english: string, values?: Values) => string;

interface Lookup {
  (key: string, values?: Values): string;
  has(key: string): boolean;
}

export const translator = (lookup: Lookup): T => {
  return (english, values) => {
    const key = messageKey(english);
    return lookup.has(key) ? lookup(key, values) : fill(english, values);
  };
};

export function useT(): T {
  return translator(useTranslations() as unknown as Lookup);
}
