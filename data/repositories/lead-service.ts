import type {
  EnquiryInput,
  EnquiryRecord,
  SavedEnquiry,
  SiteVisitInput,
  VerificationToken,
  VisitChange,
} from '../types';

/**
 * Lead capture. Client-callable. Real implementation: customer upsert, consent_log
 * row, enquiry / site_visit row, later CRM delivery (Adflow). The mock stores in
 * the browser only. A verified token is REQUIRED for every method.
 */
export interface LeadService {
  submitEnquiry(input: EnquiryInput): Promise<SavedEnquiry>;
  /** Takes back one's own quotation or virtual tour request. False when it cannot be. */
  cancelEnquiry(token: VerificationToken, id: string): Promise<boolean>;
  requestSiteVisit(input: SiteVisitInput): Promise<{ id: string; reference: string }>;
  /** Moves or cancels one's own visit. False when it can no longer be changed. */
  changeSiteVisit(token: VerificationToken, id: string, change: VisitChange): Promise<boolean>;
  /** "My enquiries": keyed by the OTP-verified phone number, never by device. */
  listEnquiriesByPhone(token: VerificationToken): Promise<EnquiryRecord[]>;
}
