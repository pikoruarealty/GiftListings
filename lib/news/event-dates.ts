/** Whether a day is written on a page: an event's date is taken only when it is. */

const MONTHS = [
  'jan(?:uary)?',
  'feb(?:ruary)?',
  'mar(?:ch)?',
  'apr(?:il)?',
  'may',
  'june?',
  'july?',
  'aug(?:ust)?',
  'sep(?:t(?:ember)?)?',
  'oct(?:ober)?',
  'nov(?:ember)?',
  'dec(?:ember)?',
];

/** "10-12", "10 to 12", "10, 11 and 12". */
const MORE_DAYS = String.raw`(?:\s*(?:-|to|and|&|,)\s*\d{1,2}\b)*`;
const EARLIER_DAYS = String.raw`(?:\d{1,2}\s*(?:-|to|and|&|,)\s*)*`;

export function printedOn(text: string, iso: string): boolean {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!parts) return false;
  const [, year, mm, dd] = parts as unknown as [string, string, string, string];
  const month = MONTHS[+mm - 1];
  if (!month || Number.isNaN(Date.parse(iso))) return false;
  const day = `0?${+dd}`;
  const said = text
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/(\d)\s*(?:st|nd|rd|th)\b/g, '$1')
    .replace(/\s+/g, ' ');
  // The year may stand apart from the day ("Summit 2027 ... on 10 January"), but must be there.
  if (!said.includes(year)) return false;
  return [
    String.raw`\b${day}${MORE_DAYS}\s*(?:of\s+)?(?:${month})\b`,
    String.raw`\b(?:${month})\.?\s+${EARLIER_DAYS}${day}\b`,
    String.raw`\b${day}[./-]0?${+mm}[./-]${year}\b`,
    String.raw`\b${year}-${mm}-${dd}\b`,
  ].some((pattern) => new RegExp(pattern).test(said));
}
