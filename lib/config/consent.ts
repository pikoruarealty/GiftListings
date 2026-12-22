/**
 * Consent and data-use copy. The ONLY place this wording lives.
 *
 * MOCK-DATA: draft text. DRAFT: legal wording is still to be reviewed by counsel. Edit the strings here;
 * bump CONSENT_VERSION whenever any wording changes (it is stored with every
 * consent as `consent_text_version`).
 */
export const CONSENT_VERSION = 'draft-2026-12-22';

export const CONSENT = {
  /**
   * Label of the checkbox. The checkbox is NEVER pre-ticked. It is asked once per device,
   * so it covers every project, downloads and site visits.
   */
  checkbox:
    'I agree that PIKORUA Realty may contact me by phone and WhatsApp about GIFT City projects and my site visits.',
  /** Short note shown under the checkbox. */
  dataUseNote:
    'We use your name and phone number only to respond to you and share project details. Your number is confirmed with a one-time code. You can ask us to delete your data at any time.',
  otpNote: 'We will send a 6-digit code to this number to confirm it is yours.',
  /** Shown in the footer or legal pages as long as the wording is a draft. */
  draftNotice: 'Draft wording, pending legal review.',
} as const;
