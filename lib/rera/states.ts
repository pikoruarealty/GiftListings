/** The state each regulator covers, as a two-letter code (schema v50: a track
 * record is held per state, so another state's regulator adds a line here). */
export const REGULATOR_STATE: Record<string, string> = {
  gujrera: 'GJ',
};

/** A state's name as buyers read it. */
export const STATE_NAME: Record<string, string> = {
  GJ: 'Gujarat',
};
