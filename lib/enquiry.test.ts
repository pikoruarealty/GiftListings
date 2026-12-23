import { describe, expect, it } from 'vitest';
import type { EnquiryRecord } from '@/data/types';
import { enquirySummary } from './enquiry';

const record = (patch: Partial<EnquiryRecord>): EnquiryRecord => ({
  id: 'e',
  reference: 'GL-1000',
  type: 'enquiry',
  projectId: 'p',
  projectSlug: 'p',
  projectName: 'P',
  kind: 'brochure',
  status: 'new',
  configurationLabels: [],
  scheduledAt: null,
  createdAt: '2026-12-22T06:00:00.000Z',
  ...patch,
});

describe('enquirySummary', () => {
  it('names what was asked for, on the India date', () => {
    expect(enquirySummary(record({}))).toBe('Brochure, 22 Dec 2026');
    expect(enquirySummary(record({ createdAt: '2026-12-22T20:00:00.000Z' }))).toBe(
      'Brochure, 23 Dec 2026',
    );
  });

  it('gives a visit its own date and time', () => {
    const visit = record({
      type: 'site_visit',
      kind: null,
      scheduledAt: '2026-12-23T18:00:00+05:30',
    });
    expect(enquirySummary(visit)).toBe('Site visit for 23 Dec 2026 at 6:00 pm');
  });
});
