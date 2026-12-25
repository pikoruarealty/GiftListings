/**
 * Who answers for personal data, and the periods the site promises (user, 2026-12-25: built to
 * the stricter of India's DPDP Act and the GDPR). Change these here and nowhere else.
 */

export const PRIVACY = {
  /** The business that decides how the data is used. */
  controller: 'PIKORUA Realty',
  // MOCK-DATA: publish these before launch (DPDP Rules, rule 9). null shows as "to be published".
  legalName: null as string | null,
  address: null as string | null,
  email: null as string | null,
  contactPerson: null as string | null,
  /** Where the site's database and backups are held. */
  hosting: null as string | null,
  /** Enquiries are erased this long after the last contact (user, 2026-12-25). */
  retentionMonths: 24,
  /** Rule 8(3) of the DPDP Rules: nothing is erased sooner than this. */
  minimumMonths: 12,
  /** Days to answer a request: the GDPR's month, well inside DPDP's 90 days. */
  responseDays: 30,
} as const;

export const TO_BE_PUBLISHED = 'to be published before launch';
