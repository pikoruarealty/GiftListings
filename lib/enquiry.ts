import type { EnquiryKind, EnquiryRecord, RequestKind } from '@/data/types';
import { formatClock, formatDate } from '@/lib/format';
import { english, type Values } from '@/i18n/key';
import { localWords } from '@/i18n/words';

/** Wording for "My enquiries". */

const KIND_LABEL: Record<EnquiryKind, string> = {
  brochure: 'Brochure',
  price_details: 'Price sheet',
  units: 'Unit list',
  general: 'Document',
  callback: 'Callback request',
  whatsapp: 'WhatsApp',
  quotation: 'Quotation',
  virtual_tour: 'Virtual tour',
};

/** The kinds with a form of their own: one open at a time per project, and can be cancelled. */
export const REQUEST_KINDS: RequestKind[] = ['quotation', 'virtual_tour'];

export const isRequest = (kind: unknown): kind is RequestKind =>
  REQUEST_KINDS.includes(kind as RequestKind);

const IST_MS = (5 * 60 + 30) * 60_000;

/** The India date of a UTC time, which may be a day ahead of the UTC date. */
function indiaDate(iso: string): string | null {
  const at = new Date(iso).getTime();
  return Number.isNaN(at) ? null : formatDate(new Date(at + IST_MS).toISOString());
}

/** "Brochure, 22 Dec 2026" or "Site visit for 23 Dec 2026 at 6:00 pm". */
export function enquirySummary(
  record: EnquiryRecord,
  t: (text: string, values?: Values) => string = english,
): string {
  if (record.type === 'site_visit' && record.scheduledAt) {
    // Visit slots are written in India time already.
    const clock = /T(\d{2}):(\d{2})/.exec(record.scheduledAt);
    const day = localWords(formatDate(record.scheduledAt), t) ?? '';
    return clock
      ? t('Site visit for {date} at {time}', {
          date: day,
          time: formatClock(Number(clock[1]) * 60 + Number(clock[2])),
        })
      : t('Site visit for {date}', { date: day });
  }
  const what = t(record.kind ? KIND_LABEL[record.kind] : 'Enquiry');
  return [what, localWords(indiaDate(record.createdAt), t)].filter(Boolean).join(', ');
}
