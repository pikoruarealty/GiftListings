import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { contactClick } from './click';
import { crmConfig, crmRequest, type CrmError } from './client';
import { leadPayload, type LeadToSend } from './payload';
import { advisorFor, advisorsFrom, slotsFrom } from './reads';
import { crmSignatureIsValid } from './webhook';

const live = {
  NODE_ENV: 'production',
  CRM_URL: 'https://crm.test/api/v1/gift-listings/',
  CRM_API_SECRET: 'k',
} as const;

describe('CRM setup', () => {
  it('is off without an address and key, and keeps tests out of the real CRM', () => {
    expect(crmConfig({ NODE_ENV: 'production' })).toBeNull();
    expect(crmConfig(live)?.url).toBe('https://crm.test/api/v1/gift-listings');
    expect(crmConfig({ ...live, NODE_ENV: 'development' })).toBeNull();
    expect(
      crmConfig({
        ...live,
        NODE_ENV: 'development',
        CRM_URL: `${live.CRM_URL.slice(0, -1)}-sandbox`,
      }),
    ).not.toBeNull();
    expect(crmConfig({ ...live, CRM_URL: 'http://crm.test' })).toBeNull();
  });

  it('sends the key and the submission id, and sorts failures', async () => {
    const config = crmConfig(live)!;
    const ok = vi.fn(async () => Response.json({ crmId: 'c' }, { status: 201 }));
    await crmRequest(
      config,
      { method: 'POST', path: '/leads', body: {}, idempotencyKey: 'id-1' },
      ok as unknown as typeof fetch,
    );
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://crm.test/api/v1/gift-listings/leads');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer k');
    expect(new Headers(init.headers).get('Idempotency-Key')).toBe('id-1');

    const failing = async (status: number) => {
      const send = async () =>
        Response.json({ error: { code: 'x', field: 'customer.phone' } }, { status });
      return crmRequest(config, { method: 'GET', path: '/health' }, send as typeof fetch).catch(
        (e: CrmError) => [e.kind, e.message],
      );
    };
    expect(await failing(422)).toEqual(['refused', '422 x customer.phone']);
    expect(await failing(429)).toEqual(['retry', '429 x customer.phone']);
    expect(await failing(503)).toEqual(['retry', '503 x customer.phone']);
    expect(await failing(401)).toEqual(['setup', '401 x customer.phone']);
  });
});

const lead: LeadToSend = {
  type: 'enquiry',
  id: '00000000-0000-4000-8000-000000000001',
  number: 1001,
  createdAt: new Date('2026-12-23T11:00:00Z'),
  name: null,
  phone: '+919876543210',
  email: null,
  phoneVerified: true,
  projectId: '00000000-0000-4000-8000-000000000011',
  projectSlug: 'regalia',
  projectName: 'Regalia',
  unitId: null,
  unitLabel: null,
  attribution: { utmSource: 'x', referrer: undefined },
  consent: null,
  kind: 'brochure',
  message: null,
  scheduledAt: null,
};

describe('what the CRM is sent', () => {
  it('follows its field names, for a lead and for a visit', () => {
    expect(leadPayload(lead)).toMatchObject({
      externalId: lead.id,
      reference: 'GL-1001',
      kind: 'brochure',
      unit: null,
      attribution: { utmSource: 'x' },
      consent: { purpose: 'enquiry', acceptedAt: '2026-12-23T11:00:00.000Z' },
    });
    const visit = leadPayload({
      ...lead,
      type: 'site_visit',
      kind: null,
      message: 'Morning',
      scheduledAt: new Date('2026-12-24T04:30:00Z'),
    });
    expect(visit).toMatchObject({
      reference: 'SV-1001',
      scheduledAt: '2026-12-24T04:30:00.000Z',
      notes: 'Morning',
      consent: { purpose: 'site_visit' },
    });
    expect(visit).not.toHaveProperty('kind');
  });

  it('says what was asked for when the CRM has no kind for it', () => {
    expect(leadPayload({ ...lead, kind: 'quotation', message: 'Two offices' })).toMatchObject({
      kind: 'general',
      message: 'Quotation requested. Two offices',
    });
    expect(leadPayload({ ...lead, kind: 'virtual_tour' })).toMatchObject({
      kind: 'general',
      message: 'Virtual tour requested: contact them to fix a time',
    });
    expect(leadPayload({ ...lead, kind: 'units' })).toMatchObject({
      kind: 'general',
      message: 'Viewed the unit list',
    });
  });
});

describe('a report from the CRM', () => {
  const now = Date.parse('2026-12-23T11:00:00Z');
  const stamp = String(now / 1000);
  const body = new TextEncoder().encode('{"event":"x"}');
  const sign = (timestamp: string) =>
    `sha256=${createHmac('sha256', 's').update(`${timestamp}.`).update(body).digest('hex')}`;

  it('is taken only with a fresh time and the right signature', () => {
    expect(crmSignatureIsValid(stamp, sign(stamp), body, 's', now)).toBe(true);
    expect(crmSignatureIsValid(stamp, sign(stamp), body, 'other', now)).toBe(false);
    expect(crmSignatureIsValid(stamp, sign(stamp), body, 's', now + 301_000)).toBe(false);
    expect(crmSignatureIsValid(stamp, 'sha256=zz', body, 's', now)).toBe(false);
    expect(crmSignatureIsValid(stamp, sign(stamp), body, undefined, now)).toBe(false);
  });
});

describe('what the CRM’s reads answer', () => {
  it('takes active advisors with a number, and the one for the project', () => {
    const rows = advisorsFrom([
      { id: '1', name: 'All', phone: '+919000000001', projectSlugs: [], active: true },
      { id: '2', name: 'Regalia', phone: '+919000000002', projectSlugs: ['regalia'], active: true },
      { id: '3', name: 'Gone', phone: null, projectSlugs: ['regalia'], active: false },
    ]);
    expect(rows).toHaveLength(2);
    expect(advisorFor(rows, 'regalia')?.name).toBe('Regalia');
    expect(advisorFor(rows, 'other')).toMatchObject({ name: 'All', whatsappE164: '+919000000001' });
    expect(advisorsFrom({ error: 'x' })).toEqual([]);
    expect(slotsFrom({ slots: ['a', 1] })).toEqual(['a']);
    expect(slotsFrom(null)).toEqual([]);
  });

  it('sends nothing personal with a tap', () => {
    expect(
      contactClick({
        channel: 'call',
        projectSlug: 'regalia',
        pageUrl: 'https://x.test/projects/regalia?phone=1#units',
        attribution: { utmSource: 'x', landingUrl: 'https://x.test/?a=1', phone: '1' },
        phone: '+919876543210',
      }),
    ).toEqual({
      channel: 'call',
      projectSlug: 'regalia',
      pageUrl: 'https://x.test/projects/regalia',
      attribution: { utmSource: 'x' },
    });
    expect(contactClick({ channel: 'email' })).toBeNull();
    expect(contactClick(null)).toBeNull();
  });
});
