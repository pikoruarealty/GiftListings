/**
 * What state a space is handed over in, read from the project's own "Handover condition" words.
 * Words that name none of these ("Ready for fit-out") count as not stated.
 */
export const HANDOVERS = {
  bare: 'Bare shell',
  warm: 'Warm shell',
  furnished: 'Furnished',
} as const;

export type Handover = keyof typeof HANDOVERS;

const WORDS: Record<Handover, RegExp> = {
  bare: /\b(bare|core (and|&) shell)\b/i,
  warm: /\bwarm ?shell\b/i,
  // Not "unfurnished": the word has to start there.
  furnished: /\b(furnished|fitted)\b/i,
};

export const isHandover = (value: string | undefined): value is Handover =>
  !!value && Object.hasOwn(HANDOVERS, value);

/** Every condition the words name: a building may hand over in more than one. */
export const handoversOf = (words: string | undefined): Handover[] =>
  words ? (Object.keys(WORDS) as Handover[]).filter((h) => WORDS[h].test(words)) : [];
