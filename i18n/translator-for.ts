/** `t` for a language that is not the page's: messages sent later, from a job or a webhook. */
import { fill, messageKey } from './key';
import { messagesFor } from './messages';
import type { Locale } from './routing';
import type { T } from './t';

export function translatorFor(language: Locale): T {
  const messages = messagesFor(language);
  return (english, values) => fill(messages[messageKey(english)] ?? english, values);
}
