import type { EnquiryKind, EnquiryRecord } from '@/data/types';
import { formatClock, formatDate } from '@/lib/format';

/** Wording for "My enquiries". */

const KIND_LABEL: Record<EnquiryKind, string> = {
  brochure: 'Brochure',
  price_details: 'Price sheet',
  general: 'Document',
  callback: 'Callback request',
  whatsapp: 'WhatsApp',
};

const IST_MS = (5 * 60 + 30) * 60_000;

/** The India date of a UTC time, which may be a day ahead of the UTC date. */
function indiaDate(iso: string): string | null {
  const at = new Date(iso).getTime();
  return Number.isNaN(at) ? null : formatDate(new Date(at + IST_MS).toISOString());
}

/** "Brochure, 22 Dec 2026" or "Site visit for 23 Dec 2026 at 6:00 pm". */
export function enquirySummary(record: EnquiryRecord): string {
  if (record.type === 'site_visit' && record.scheduledAt) {
    // Visit slots are written in India time already.
    const clock = /T(\d{2}):(\d{2})/.exec(record.scheduledAt);
    const time = clock ? ` at ${formatClock(Number(clock[1]) * 60 + Number(clock[2]))}` : '';
    return `Site visit for ${formatDate(record.scheduledAt)}${time}`;
  }
  const what = record.kind ? KIND_LABEL[record.kind] : 'Enquiry';
  return [what, indiaDate(record.createdAt)].filter(Boolean).join(', ');
}
