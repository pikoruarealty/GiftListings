/**
 * Claims the site never publishes (user, 2026-12-25: the admin refuses them in FAQ answers and
 * payment-plan notes): freehold, stamp duty, GST, yield and appreciation.
 */
const BANNED = [
  /\bfree[\s-]?hold\w*/i,
  /\bstamp[\s-]?dut(?:y|ies)\b/i,
  /\bGST\b|\bgoods and services tax\b/i,
  /\byields?\b|\byielding\b/i,
  /\bappreciat(?:e|es|ed|ing|ion)\b/i,
];

/** The first such word in any of these texts, as it was written; null when there is none. */
export function bannedWord(...texts: (string | null | undefined)[]): string | null {
  for (const text of texts) {
    for (const pattern of BANNED) {
      const found = text && pattern.exec(text);
      if (found) return found[0];
    }
  }
  return null;
}
