import { describe, expect, it, vi } from 'vitest';
import { CrmError, type CrmRequest } from '@/lib/crm/client';
import type { LeadToSend } from '@/lib/crm/payload';
import type { CrmStore } from '../db/crm';
import { applyCrmEvent, runCrmSync } from './sync';

const lead = (id: string, type: LeadToSend['type'] = 'enquiry'): LeadToSend => ({
  type,
  id,
  number: 1001,
  createdAt: new Date('2026-12-23T11:00:00Z'),
  name: null,
  phone: '+919876543210',
  email: null,
  phoneVerified: true,
  projectId: 'p',
  projectSlug: 's',
  projectName: 'S',
  unitId: null,
  unitLabel: null,
  attribution: {},
  consent: null,
  kind: type === 'enquiry' ? 'brochure' : null,
  message: null,
  scheduledAt: type === 'site_visit' ? new Date('2026-12-24T04:30:00Z') : null,
});

function fakeStore(patch: Partial<Record<keyof CrmStore, unknown>> = {}) {
  return {
    pendingLeads: vi.fn(async () => [lead('a'), lead('b', 'site_visit')]),
    markSent: vi.fn(async () => {}),
    markRefused: vi.fn(async () => {}),
    visitChanges: vi.fn(async () => []),
    visitChangeDone: vi.fn(async () => {}),
    optOutsToSend: vi.fn(async () => []),
    optOutSent: vi.fn(async () => {}),
    erasuresToSend: vi.fn(async () => []),
    erasureSent: vi.fn(async () => {}),
    erasureDecided: vi.fn(async () => {}),
    toCheck: vi.fn(async () => []),
    checked: vi.fn(async () => {}),
    applyState: vi.fn(async () => {}),
    findLead: vi.fn(async () => ({ type: 'site_visit' as const, customerId: 'c1' })),
    optedOutInCrm: vi.fn(async () => {}),
    firstTime: vi.fn(async () => true),
    forget: vi.fn(async () => {}),
    ...patch,
  } as unknown as CrmStore & Record<string, ReturnType<typeof vi.fn>>;
}

const answer = (request: CrmRequest) => ({
  crmId: `crm-${request.idempotencyKey}`,
  status: request.path === '/leads' ? 'new' : 'requested',
});

describe('sending to the CRM', () => {
  it('sends each submission under its own id and notes the answer', async () => {
    const store = fakeStore();
    const call = vi.fn(async (r: CrmRequest) => answer(r));
    expect(await runCrmSync({ store, call })).toMatchObject({ sent: 2, refused: 0 });
    expect(call.mock.calls.map(([r]) => [r.path, r.idempotencyKey])).toEqual([
      ['/leads', 'a'],
      ['/site-visits', 'b'],
    ]);
    expect(store.markSent).toHaveBeenCalledWith('enquiry', 'a', 'crm-a', 'new', expect.any(Date));
  });

  it('sets a refused one aside and goes on, but stops when the CRM is down', async () => {
    const store = fakeStore();
    const refused = vi.fn(async (r: CrmRequest) => {
      if (r.idempotencyKey === 'a') throw new CrmError('refused', '422 invalid_field');
      return answer(r);
    });
    expect(await runCrmSync({ store, call: refused })).toMatchObject({ sent: 1, refused: 1 });
    expect(store.markRefused).toHaveBeenCalledWith('enquiry', 'a', '422 invalid_field');

    const down = fakeStore();
    const call = vi.fn(async () => {
      throw new CrmError('retry', 'The CRM could not be reached');
    });
    expect(await runCrmSync({ store: down, call })).toMatchObject({
      sent: 0,
      stopped: 'The CRM could not be reached',
    });
    expect(call).toHaveBeenCalledTimes(1);
    expect(down.markRefused).not.toHaveBeenCalled();
  });

  it('passes on a moved or cancelled visit', async () => {
    const store = fakeStore({
      pendingLeads: vi.fn(async () => []),
      visitChanges: vi.fn(async () => [
        { id: 'a', crmId: 'crm-a', change: { at: 't1', cancel: true } },
        { id: 'b', crmId: 'crm-b', change: { at: 't2', scheduledAt: '2027-01-10T11:00:00+05:30' } },
      ]),
    });
    const call = vi.fn(async (r: CrmRequest) => ({
      status: r.path.endsWith('crm-a') ? 'cancelled' : 'requested',
    }));
    expect(await runCrmSync({ store, call })).toMatchObject({ changes: 2 });
    expect(call.mock.calls.map(([r]) => [r.method, r.path, r.body])).toEqual([
      ['PATCH', '/site-visits/crm-a', { status: 'cancelled' }],
      ['PATCH', '/site-visits/crm-b', { scheduledAt: '2027-01-10T11:00:00+05:30' }],
    ]);
  });

  it('takes the CRM’s word when it will not take the change', async () => {
    const store = fakeStore({
      pendingLeads: vi.fn(async () => []),
      visitChanges: vi.fn(async () => [
        { id: 'a', crmId: 'crm-a', change: { at: 't1', cancel: true } },
      ]),
    });
    const call = vi.fn(async (r: CrmRequest) => {
      if (r.method === 'PATCH') throw new CrmError('refused', '409 conflict', 409);
      return { status: 'completed' };
    });
    await runCrmSync({ store, call });
    expect(store.visitChangeDone).toHaveBeenCalledWith(
      'a',
      't1',
      { refused: '409 conflict' },
      expect.any(Date),
    );
    expect(store.applyState).toHaveBeenCalledWith(
      'site_visit',
      'a',
      expect.objectContaining({ status: 'completed' }),
      expect.any(Date),
    );
  });

  it('passes on opt-outs and deletion requests', async () => {
    const at = new Date('2026-12-24T11:00:00Z');
    const store = fakeStore({
      pendingLeads: vi.fn(async () => []),
      optOutsToSend: vi.fn(async () => [{ id: 'c1', phone: '+919876543210', at }]),
      erasuresToSend: vi.fn(async () => [{ id: 'r1', phone: '+919876543210', at }]),
    });
    const call = vi.fn(async (r: CrmRequest) =>
      r.path === '/contacts/erase' ? { requestId: 'req-1', status: 'pending' } : {},
    );
    expect(await runCrmSync({ store, call })).toMatchObject({ optOuts: 1, erasures: 1 });
    expect(call.mock.calls[0]![0].body).toEqual({ phone: '+919876543210', at: at.toISOString() });
    expect(store.erasureSent).toHaveBeenCalledWith('r1', 'req-1', expect.any(Date));
  });

  it('re-reads open ones, and notes one the CRM no longer has', async () => {
    const store = fakeStore({
      pendingLeads: vi.fn(async () => []),
      toCheck: vi.fn(async () => [
        { type: 'enquiry', id: 'a', crmId: 'crm-a' },
        { type: 'enquiry', id: 'b', crmId: 'crm-b' },
      ]),
    });
    const call = vi.fn(async (r: CrmRequest) => {
      if (r.path.endsWith('crm-b')) throw new CrmError('refused', '404 not_found', 404);
      return { status: 'qualified', advisor: { name: 'A', phone: '+911' } };
    });
    await runCrmSync({ store, call });
    expect(store.applyState).toHaveBeenCalledWith(
      'enquiry',
      'a',
      { status: 'qualified', advisor: { name: 'A', phone: '+911' }, scheduledAt: null },
      expect.any(Date),
    );
    expect(store.checked).toHaveBeenCalledWith('enquiry', 'b', expect.any(Date));
  });
});

describe('a report from the CRM', () => {
  const id = '00000000-0000-4000-8000-000000000002';
  const event = {
    eventId: '00000000-0000-4000-8000-000000000201',
    event: 'site_visit.rescheduled',
    occurredAt: '2026-12-23T11:01:00.000Z',
    externalId: id,
    status: 'confirmed',
    scheduledAt: '2026-12-25T04:30:00.000Z',
    advisor: null,
  };

  it('updates the visit, once', async () => {
    const store = fakeStore();
    await applyCrmEvent(store, event);
    expect(store.applyState).toHaveBeenCalledWith(
      'site_visit',
      id,
      { status: 'confirmed', advisor: null, scheduledAt: new Date(event.scheduledAt) },
      new Date(event.occurredAt),
    );
    const again = fakeStore({ firstTime: vi.fn(async () => false) });
    await applyCrmEvent(again, event);
    expect(again.applyState).not.toHaveBeenCalled();
  });

  it('stops contact on an opt-out or an erasure, and records the decision', async () => {
    const store = fakeStore();
    await applyCrmEvent(store, { ...event, event: 'contact.opted_out' });
    expect(store.optedOutInCrm).toHaveBeenCalledWith('c1', new Date(event.occurredAt));
    await applyCrmEvent(store, {
      ...event,
      event: 'contact.erased',
      requestId: 'req-1',
      externalIds: [id],
    });
    expect(store.erasureDecided).toHaveBeenCalledWith('req-1', 'erased');
    expect(store.optedOutInCrm).toHaveBeenCalledTimes(2);
  });

  it('takes a report again when applying it failed', async () => {
    const store = fakeStore({
      applyState: vi.fn(async () => {
        throw new Error('database');
      }),
    });
    await expect(applyCrmEvent(store, event)).rejects.toThrow('database');
    expect(store.forget).toHaveBeenCalledWith(event.eventId);
  });
});
