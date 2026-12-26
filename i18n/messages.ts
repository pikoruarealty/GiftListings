import { messageKey } from './key';
import { LINES } from './lines';
import type { Locale } from './routing';

/** One language's column of the lines, keyed for next-intl. English needs none. */
export function messagesFor(locale: Locale): Record<string, string> {
  if (locale === 'en') return {};
  const column = locale === 'hi' ? 1 : 2;
  return Object.fromEntries(LINES.map((line) => [messageKey(line[0]), line[column]]));
}
