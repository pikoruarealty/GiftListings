/**
 * Consent and data-use copy. The ONLY place this wording lives.
 *
 * MOCK-DATA: draft text. DRAFT: legal wording is still to be reviewed by counsel. Edit the strings here;
 * bump CONSENT_VERSION whenever any wording changes (it is stored with every
 * consent as `consent_text_version`).
 */
export const CONSENT_VERSION = 'draft-2026-12-21';

export const CONSENT = {
  /** Label of the checkbox. The checkbox is NEVER pre-ticked. */
  enquiryCheckbox:
    'I agree that PIKORUA Realty may contact me by phone, WhatsApp and email about this project.',
  siteVisitCheckbox:
    'I agree that PIKORUA Realty may contact me to arrange and confirm this site visit.',
  /** Short note shown under the checkbox. */
  dataUseNote:
    'We use your name, phone number and email only to respond to this request and share project details. Your number is verified with a one-time code. You can ask us to delete your data at any time.',
  otpNote: 'We will send a 6-digit code to this number to confirm it is yours.',
  /** Shown in the footer or legal pages as long as the wording is a draft. */
  draftNotice: 'Draft wording, pending legal review.',
} as const;
