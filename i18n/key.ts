/**
 * The English line is its own key, so code stays readable and a line without a translation shows
 * in English. next-intl reads a full stop in a key as nesting, so it is swapped for a look-alike.
 */
export const messageKey = (english: string): string => english.replaceAll('.', '․');

export type Values = Record<string, string | number>;

/** "{name}" places filled in. */
export const fill = (text: string, values?: Values): string =>
  values ? text.replace(/\{(\w+)\}/g, (whole, name) => String(values[name] ?? whole)) : text;

/** The translator that changes nothing: English, for code that has no visitor's language. */
export const english = (text: string, values?: Values): string => fill(text, values);
