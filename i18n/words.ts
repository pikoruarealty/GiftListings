/**
 * Formatted money, dates, areas and distances in the visitor's language. The figures stay in
 * Latin digits; only the words around them change.
 */
import type { T } from './t';

const WORD =
  /\b(Cr|Lac|Price on request|on request|sq ft|sq m|month|km|min|acres|acre|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|(?<=\d )m\b/g;

export const localWords = <S extends string | null>(text: S, t: T): S =>
  (text === null ? text : text.replace(WORD, (word) => t(word))) as S;

/** "Block 41, Zone 4" as the data layer writes it, in the visitor's language. */
export const localPlace = <S extends string | null>(name: S, t: T): S => {
  const block = name && /^Block (\d+), Zone (\d+)$/.exec(name);
  return (
    block ? t('Block {block}, Zone {zone}', { block: block[1]!, zone: block[2]! }) : name
  ) as S;
};
