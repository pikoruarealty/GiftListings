import { CONSENT_VERSION } from './config/consent';
import { describe, expect, it } from 'vitest';
import type { SiteVisitInput } from '@/data/types';
import { checkEnquiry, checkSiteVisit, type KnownProject } from './lead-input';
import { visitDays } from './visit-slots';

const now = new Date('2026-12-23T04:00:00Z');
const project: KnownProject = {
  id: 'p1',
  slug: 'tower',
  name: 'Real Name',
  configurations: [{ id: 'c1', label: '2 BHK' }],
};
const visit: SiteVisitInput = {
  token: { value: 'x', phoneE164: '+919876543210', expiresAt: '2099-01-01T00:00:00Z' },
  projectId: 'p1',
  projectSlug: 'tower',
  projectName: 'Made up',
  configurationIds: ['c1', 'not-ours'],
  configurationLabels: ['Made up'],
  name: '  A Visitor  ',
  email: null,
  scheduledAt: visitDays(now)[0]!.slots[0]!.iso,
  notes: 'x'.repeat(5000),
  consent: {
    purpose: 'site_visit',
    consentTextVersion: CONSENT_VERSION,
    language: 'en',
    acceptedAt: now.toISOString(),
    pageUrl: '/projects/tower',
  },
  attribution: {},
};

describe('lead input', () => {
  it('takes names from the catalogue and caps free text', () => {
    const out = checkSiteVisit(visit, project, now);
    expect(out.projectName).toBe('Real Name');
    expect(out.configurationLabels).toEqual(['2 BHK']);
    expect(out.configurationIds).toEqual(['c1']);
    expect(out.name).toBe('A Visitor');
    expect(out.notes).toHaveLength(1000);
  });

  it('refuses a time that is not offered, an unknown project and a bad number', () => {
    const at =
      (patch: Partial<SiteVisitInput>, known: KnownProject | null = project) =>
      () =>
        checkSiteVisit({ ...visit, ...patch }, known, now);
    expect(at({ scheduledAt: '2026-01-01T03:00:00+05:30' })).toThrow('visit time');
    expect(at({}, null)).toThrow('project');
    expect(at({ projectId: 'other' })).toThrow('project');
    expect(at({ token: { ...visit.token, phoneE164: '+10000000000' } })).toThrow('phone');
    // A real foreign number is taken (user, 2026-12-25: country codes).
    expect(at({ token: { ...visit.token, phoneE164: '+971501234567' } })).not.toThrow();
    expect(at({ name: ' ' })).toThrow('name');
  });

  it('allows a download with no name', () => {
    const out = checkEnquiry({ ...visit, kind: 'brochure', name: null, message: null }, project);
    expect(out.name).toBeNull();
  });
});
