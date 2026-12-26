/**
 * The government rates the calculators use, with where each was read and on what day. These are
 * the starting values: the admin's "Calculator rates" screen changes them without a release.
 * Never add a figure without a source.
 */

export interface RateSource {
  name: string;
  url: string;
  /** The day the figure was last checked against the source. */
  checkedOn: string;
}

export interface CalcRates {
  // Gujarat, on a sale
  stampDutyPct: number;
  registrationPct: number;
  /** Registered in a woman's sole name. */
  womanRegistrationPct: number;
  // GST on a unit still under construction
  gstAffordablePct: number;
  gstHomePct: number;
  gstCommercialPct: number;
  /** A shop or office in a mostly residential project. */
  gstShopInHomesPct: number;
  affordableMaxInr: number;
  affordableMaxCarpetSqft: number;
  /** Services the developer bills apart from the unit (legal, documentation). */
  gstOtherPct: number;
  // Tax the buyer keeps back from the price and pays in
  tdsPct: number;
  tdsFromInr: number;
  // Banks' lending limits against the price
  ltvSmallUptoInr: number;
  ltvSmallPct: number;
  ltvMidUptoInr: number;
  ltvMidPct: number;
  ltvLargePct: number;
  /** A starting figure the visitor changes, not a bank's offer. */
  interestPct: number;
  loanYears: number;
  gstCommercialRentPct: number;
  sources: {
    duty: RateSource;
    gst: RateSource;
    tds: RateSource;
    loan: RateSource;
    rent: RateSource;
  };
}

export const RATE_GROUPS = ['duty', 'gst', 'tds', 'loan', 'rent'] as const;
export type RateGroup = (typeof RATE_GROUPS)[number];

export const DEFAULT_RATES: CalcRates = {
  stampDutyPct: 4.9,
  registrationPct: 1,
  womanRegistrationPct: 0,
  gstAffordablePct: 1,
  gstHomePct: 5,
  gstCommercialPct: 12,
  gstShopInHomesPct: 5,
  affordableMaxInr: 4_500_000,
  // 90 square metres: the limit outside the six metropolitan cities.
  affordableMaxCarpetSqft: 969,
  gstOtherPct: 18,
  tdsPct: 1,
  tdsFromInr: 5_000_000,
  ltvSmallUptoInr: 3_000_000,
  ltvSmallPct: 90,
  ltvMidUptoInr: 7_500_000,
  ltvMidPct: 80,
  ltvLargePct: 75,
  interestPct: 8.5,
  loanYears: 20,
  gstCommercialRentPct: 18,
  sources: {
    duty: {
      name: 'Gujarat State Law Commission, 21st report',
      url: 'https://lpd.gujarat.gov.in/ViewPdf?ZG9jaWQ9M1BfMjF0aF9SZXBvcnRfR1NMQ18yNzAxMjAyMVsxXS5wZGZ8Y2RiaWQ9ZDQ5YjI5Zjg3YmI1NGIwZGNkMWI1Y2RjNjAxOWMyMWY=',
      checkedOn: '2026-12-26',
    },
    gst: {
      name: 'CBIC, FAQ on GST for real estate (F. No. 354/32/2019-TRU)',
      url: 'https://www.gstcouncil.gov.in/sites/default/files/2024-02/faq-real-estate-sector.pdf',
      checkedOn: '2026-12-26',
    },
    tds: {
      name: 'Income Tax Department, section 393',
      url: 'https://www.incometaxindia.gov.in/w/tds-purchase-of-immovable-property',
      checkedOn: '2026-12-26',
    },
    loan: {
      name: 'Reserve Bank of India, home loan limits',
      url: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=10063&Mode=0',
      checkedOn: '2026-12-26',
    },
    rent: {
      name: 'CBIC, notification 12/2017 (rent)',
      url: 'https://cbic-gst.gov.in/hindi/pdf/central-tax-rate/Notification12-CGST.pdf',
      checkedOn: '2026-12-26',
    },
  },
};

export type RateKey = Exclude<keyof CalcRates, 'sources'>;
export const RATE_KEYS = Object.keys(DEFAULT_RATES).filter((k) => k !== 'sources') as RateKey[];

/** What was saved, over the starting values: a missing or broken entry keeps its default. */
export function mergeRates(saved: unknown): CalcRates {
  const given = (saved ?? {}) as Partial<CalcRates>;
  const rates: CalcRates = { ...DEFAULT_RATES, sources: { ...DEFAULT_RATES.sources } };
  for (const key of RATE_KEYS) {
    const value = given[key];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) rates[key] = value;
  }
  for (const group of RATE_GROUPS) {
    const source = given.sources?.[group];
    if (source?.name && source.url && source.checkedOn) rates.sources[group] = source;
  }
  return rates;
}
