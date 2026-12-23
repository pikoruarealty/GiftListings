/**
 * Facts worked out from other facts we hold (owner, 2026-11-01: "fill in the
 * maximum facts we can from the available data if empty, but keep accuracy").
 * Each rule here reads one exact source and gives nothing when that source is
 * unclear: a second candidate, a partial word. A guess is never better than a gap.
 */

const words = (text: string): string =>
  ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;

/**
 * The locality an address names, from the localities the catalogue already uses
 * (so a filled one is spelled the way buyers search for it). A name counts only
 * as whole words; one name inside a longer one that also appears ("Bopal" in
 * "South Bopal") yields to the longer. Two unrelated names ("Bopal Ambli Road"
 * names both) give nothing: the address does not say which.
 */
export const localityFromAddress = (
  address: string | null,
  known: readonly string[],
): string | null => {
  if (!address) return null;
  const text = words(address);
  const hits = [
    ...new Map(
      known
        .map((name) => name.trim())
        .filter((name) => name !== '')
        .map((name) => [words(name), name] as const),
    ),
  ].filter(([key]) => key.trim() !== '' && text.includes(key));
  const outermost = hits.filter(
    ([key]) => !hits.some(([other]) => other !== key && other.includes(key.trim())),
  );
  return outermost.length === 1 ? outermost[0][1] : null;
};

/**
 * A locality Google names for a position, spelled as the catalogue spells it
 * when the catalogue already has it (case and punctuation ignored).
 */
export const asKnownLocality = (name: string, known: readonly string[]): string => {
  const key = words(name);
  return known.find((candidate) => words(candidate) === key) ?? name.trim();
};

/**
 * The most floors the regulator's record gives for a project: the latest
 * quarterly filing's block floors, and where the filing leaves them blank
 * (Atrius's does, for all five of its blocks) the floors counted from the
 * registered flat numbers (`towerFloorsOf`). Null when neither states one.
 */
export const highestFloorOf = (details: {
  filing: { blocks: readonly { floors: number | null }[] };
  towers?: readonly { floors: number | null }[] | null;
}): number | null => {
  const stated = (values: readonly (number | null)[]): number | null => {
    const floors = values.filter((value): value is number => value !== null && value > 0);
    return floors.length === 0 ? null : Math.max(...floors);
  };
  return (
    stated(details.filing.blocks.map((block) => block.floors)) ??
    stated((details.towers ?? []).map((tower) => tower.floors))
  );
};
