/**
 * IFSCA's "GIFT IFSC key highlights", read from its home page (user, 2026-12-29: kept up to date
 * with source and date). Each figure carries IFSCA's own period. Only the figures named here are
 * taken, so a new block on the page is never shown with a guessed meaning.
 */

export const IFSCA_URL = 'https://ifsca.gov.in/';

/** In the order IFSCA shows them. `match` picks the block by its caption. */
export const IFSCA_FIGURES = {
  registrations: { label: 'IFSCA registrations and authorisations', match: /registrations/i },
  banking: { label: 'Total banking asset size', match: /banking asset/i },
  turnover: { label: 'Average monthly turnover of the IFSC exchanges', match: /turnover of/i },
  debt: { label: 'Debt listed on the IFSC exchanges', match: /debt listing/i },
  leasing: { label: 'Aviation and ship assets leased', match: /aviation and ship/i },
  funds: { label: 'Commitments raised by funds in the IFSC', match: /commitments raised/i },
  insurance: { label: 'Insurance premium written in the IFSC', match: /premium written/i },
  techfin: { label: 'TechFin and ancillary service providers', match: /techfin/i },
  treasury: { label: 'Credit outstanding by treasury centres', match: /treasury centres/i },
  bullion: { label: 'Members of the bullion exchange', match: /bullion/i },
} as const;

export type IfscaKey = keyof typeof IFSCA_FIGURES;

export interface IfscaFigure {
  key: IfscaKey;
  /** As IFSCA writes it: "USD 196 Bn+", "1,350". */
  value: string;
  /** The number inside it, to notice a read that looks wrong. */
  amount: number;
  /** "as on": a total on a date. "during": a flow over a period. */
  basis: 'as_on' | 'during';
  /** "Sep 2026" or "Q2 2026-27", as IFSCA writes it. */
  period: string;
}

/** Fewer than this many figures found means the page has changed. */
export const MIN_FIGURES = 6;

const plain = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#xA0;/gi, ' ')
    .replace(/&amp;|&#38;/gi, '&')
    .replace(/&#40;/g, '(')
    .replace(/&#41;/g, ')')
    .replace(/\s+/g, ' ')
    .trim();

const PERIOD = /\((as on|during)\s+((?:[A-Za-z]{3,9}|Q[1-4])\s+20\d\d(?:-\d\d)?)\)/i;
const VALUE = /^(?:(USD|INR)\s*)?(\d[\d,]*(?:\.\d+)?)(?:\s*(Bn|Mn|Tn))?(\s*\+)?$/i;
const UNIT: Record<string, string> = { bn: 'Bn', mn: 'Mn', tn: 'Tn' };

export function parseHighlights(html: string): IfscaFigure[] {
  const from = html.search(/KEY HIGHLIGHTS/i);
  if (from < 0) return [];
  const section = html.slice(from, html.indexOf('</section>', from) + 1 || undefined);
  const found = new Map<IfscaKey, IfscaFigure>();
  for (const [, heading, caption] of section.matchAll(
    /<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g,
  )) {
    const text = plain(caption!);
    const period = PERIOD.exec(text);
    const value = VALUE.exec(plain(heading!));
    const key = (Object.keys(IFSCA_FIGURES) as IfscaKey[]).find((k) =>
      IFSCA_FIGURES[k].match.test(text),
    );
    if (!key || !period || !value || found.has(key)) continue;
    const [, currency, digits, unit, plus] = value;
    const amount = Number(digits!.replaceAll(',', ''));
    if (!(amount > 0)) continue;
    found.set(key, {
      key,
      value: [
        currency?.toUpperCase(),
        amount.toLocaleString('en-IN'),
        unit ? `${UNIT[unit.toLowerCase()]}${plus ? '+' : ''}` : plus ? '+' : null,
      ]
        .filter(Boolean)
        .join(' '),
      amount,
      basis: period[1]!.toLowerCase() === 'during' ? 'during' : 'as_on',
      period: period[2]!,
    });
  }
  return [...found.values()];
}

export interface IfscaReading {
  /** The day of the last good read, in India. */
  readOn: string;
  figures: IfscaFigure[];
}

/**
 * Why a new read should not replace the stored one without a person: too little found, or a figure
 * less than half or more than double what it was. Empty when it can be used.
 */
export function doubtsAbout(previous: IfscaFigure[], next: IfscaFigure[]): string[] {
  if (next.length < MIN_FIGURES) {
    return [`Only ${next.length} figures were found: the page has probably changed.`];
  }
  return previous.flatMap((before) => {
    const now = next.find((f) => f.key === before.key);
    const name = IFSCA_FIGURES[before.key].label;
    if (!now) return [`"${name}" is no longer on the page.`];
    const ratio = now.amount / before.amount;
    return ratio < 0.5 || ratio > 2 ? [`"${name}" went from ${before.value} to ${now.value}.`] : [];
  });
}
