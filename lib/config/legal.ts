/** Legal page registry and the disclaimer copy. MOCK-DATA: draft text, needs legal review. */
export const LEGAL_PAGES = [
  { slug: 'terms', title: 'Terms of use' },
  { slug: 'privacy', title: 'Privacy policy' },
  { slug: 'disclaimer', title: 'Disclaimer' },
  { slug: 'rera-information', title: 'RERA information' },
] as const;

export type LegalSlug = (typeof LEGAL_PAGES)[number]['slug'];

/** Short disclaimer used in the footer and at the end of project pages. */
export const SHORT_DISCLAIMER =
  'Project details are shared for information and may change without notice. Images are artist impressions or placeholders. Please confirm all details with the developer and on the official RERA website before making a decision.';

/** The one-line version in the footer, followed by a "Read more" link. */
export const FOOTER_DISCLAIMER = 'Information is indicative and prices and availability change.';

/** Draft page bodies. Replace with reviewed text. */
export const LEGAL_PAGE_BODY: Record<LegalSlug, string[]> = {
  terms: ['This page will carry the terms of use. The text is a placeholder pending legal review.'],
  privacy: [
    'This page will describe what personal data is collected (name, phone number, email), why, how long it is kept, and how to ask for deletion. The text is a placeholder pending legal review.',
  ],
  disclaimer: [SHORT_DISCLAIMER],
  'rera-information': [
    'Project RERA registration numbers are shown on each project page. Always confirm them on the official GujRERA website. This text is a placeholder pending legal review.',
  ],
};
