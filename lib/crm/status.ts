/** The CRM's statuses, which are the ones our lead tables already hold. */
import type { EnquiryStatus, SiteVisitStatus } from '@/data/types';

export const LEAD_STATUSES: EnquiryStatus[] = [
  'new',
  'contacted',
  'qualified',
  'visit_scheduled',
  'closed_won',
  'closed_lost',
  'spam',
];
export const VISIT_STATUSES: SiteVisitStatus[] = [
  'requested',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
];

export const isStatus = (type: 'enquiry' | 'site_visit', value: unknown): boolean =>
  typeof value === 'string' &&
  (type === 'site_visit' ? VISIT_STATUSES : LEAD_STATUSES).includes(value as never);

/** Statuses nothing more is expected of. A missed visit may still be given a new date. */
export const FINAL_STATUSES: (EnquiryStatus | SiteVisitStatus)[] = [
  'closed_won',
  'closed_lost',
  'spam',
  'completed',
  'cancelled',
];

export type LeadStage = 'new' | 'open' | 'closed';

export function stageOf(status: EnquiryStatus | SiteVisitStatus): LeadStage {
  if (status === 'new' || status === 'requested') return 'new';
  return FINAL_STATUSES.includes(status) || status === 'no_show' ? 'closed' : 'open';
}
