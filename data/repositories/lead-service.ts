import type { EnquiryInput, EnquiryRecord, SiteVisitInput, VerificationToken } from '../types';

/**
 * Lead capture. Client-callable. Real implementation: customer upsert, consent_log
 * row, enquiry / site_visit row, later CRM delivery (Adflow). The mock stores in
 * the browser only. A verified token is REQUIRED for every method.
 */
export interface LeadService {
  submitEnquiry(input: EnquiryInput): Promise<{ id: string; reference: string }>;
  requestSiteVisit(input: SiteVisitInput): Promise<{ id: string; reference: string }>;
  /** "My enquiries": keyed by the OTP-verified phone number, never by device. */
  listEnquiriesByPhone(token: VerificationToken): Promise<EnquiryRecord[]>;
}
