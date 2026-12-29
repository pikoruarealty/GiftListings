import { describe, expect, it, vi } from 'vitest';
import { parseListingsParams } from '@/lib/listings-params';
import { createProjectRepository } from '../catalog/project-repository';
import { loadMockCatalog } from '../mock/catalog';
import type { AlertRecord, AlertStore } from '../db/alerts';
import {
  alertQuery,
  createWhatsAppAlert,
  runAlerts,
  stopFromWhatsApp,
  type AlertDeps,
  type Found,
} from './service';

const projects = createProjectRepository(loadMockCatalog, () => false);

async function search(query: string): Promise<Found> {
  const params = parseListingsParams(Object.fromEntries(new URLSearchParams(query)));
  const { items } = await projects.list({ mode: params.mode, bedrooms: params.bedrooms });
  return { params, projects: items, names: await projects.listFilterOptions(params.mode) };
}

const alert = (patch: Partial<AlertRecord> = {}): AlertRecord => ({
  id: 'a1',
  channel: 'whatsapp',
  to: '+919876543210',
  query: 'bedrooms=2',
  language: 'en',
  pending: null,
  confirmed: true,
  stopped: false,
  proved: true,
  lastSentAt: null,
  createdAt: new Date(),
  ...patch,
});

function setup(records: AlertRecord[], languages: AlertDeps['senders']['languages'] = ['en']) {
  const known = new Map<string, Set<string>>();
  const of = (id: string) => known.get(id) ?? known.set(id, new Set()).get(id)!;
  const store = {
    saveWhatsApp: vi.fn(async () => 'a1'),
    listActive: async () => records,
    knownProjects: async (id: string) => new Set(of(id)),
    remember: async (id: string, ids: string[]) => ids.forEach((p) => of(id).add(p)),
    sent: vi.fn(async (id: string, ids: string[], at: Date) => {
      ids.forEach((p) => of(id).add(p));
      records.find((r) => r.id === id)!.lastSentAt = at;
    }),
    stopByPhone: async (phone: string) => (phone === '+919876543210' ? 'en' : null),
  } as unknown as AlertStore;
  const senders = {
    templates: { set: 'set', match: 'match', matches: 'matches' },
    languages,
    whatsapp: vi.fn<AlertDeps['senders']['whatsapp']>(async () => {}),
    reply: vi.fn(async () => {}),
    email: vi.fn<AlertDeps['senders']['email']>(async () => {}),
  };
  const deps: AlertDeps = { store, search, senders, requireProof: true };
  return { deps, store, senders, of };
}

const request = {
  query: 'bedrooms=2&page=3&sort=newest&asked=2+bhk',
  language: 'en',
  consentTextVersion: 'v',
  pageUrl: '/',
  userAgent: null,
  phoneE164: '+919876543210',
  verified: true,
};

describe('alerts', () => {
  it('keeps the filters alone', () => {
    expect(alertQuery(request.query)).toBe('bedrooms=2');
  });

  it('notes what already matches, so only what is new is sent', async () => {
    const { deps, senders } = setup([alert()]);
    await createWhatsAppAlert(deps, request);
    expect(senders.whatsapp).toHaveBeenCalledWith('+919876543210', {
      name: 'set',
      language: 'en',
      body: ['Homes: 2 BHK'],
    });
    senders.whatsapp.mockClear();
    expect(await runAlerts(deps)).toEqual({ sent: 0, failed: 0 });
    expect(senders.whatsapp).not.toHaveBeenCalled();
  });

  it('sends a new match once, and no more than one message a day', async () => {
    const found = (await search('bedrooms=2')).projects;
    expect(found.length).toBeGreaterThan(1);
    const { deps, senders, of } = setup([alert()]);
    // All but one were there when the alert was set.
    found.slice(1).forEach((p) => of('a1').add(p.id));

    const now = new Date('2026-12-26T05:30:00Z');
    expect(await runAlerts(deps, { now })).toEqual({ sent: 1, failed: 0 });
    const [to, message] = senders.whatsapp.mock.calls[0]!;
    expect(to).toBe('+919876543210');
    expect(message).toMatchObject({ name: 'match', urlSuffix: found[0]!.slug });
    expect(message.body).toEqual([
      found[0]!.name,
      expect.stringContaining('2 BHK'),
      expect.stringContaining('Block'),
      expect.any(String),
      'Homes: 2 BHK',
    ]);

    of('a1').delete(found[1]!.id);
    const soon = new Date(now.getTime() + 60 * 60_000);
    expect(await runAlerts(deps, { now: soon })).toEqual({ sent: 0, failed: 0 });
    const next = new Date(now.getTime() + 24 * 60 * 60_000);
    expect(await runAlerts(deps, { now: next })).toEqual({ sent: 1, failed: 0 });
    // The first project is never sent again.
    expect(senders.whatsapp.mock.calls[1]![1].urlSuffix).toBe(found[1]!.slug);
  });

  it('puts several matches in one message that links to the alert', async () => {
    const { deps, senders } = setup([alert()]);
    await runAlerts(deps);
    const message = senders.whatsapp.mock.calls[0]![1];
    expect(message).toMatchObject({ name: 'matches', urlSuffix: 'a1' });
    expect(Number(message.body[0])).toBeGreaterThan(1);
  });

  it('writes in English where the template is not approved in their language', async () => {
    const { deps, senders } = setup([alert({ language: 'gu' })], ['en']);
    await runAlerts(deps);
    expect(senders.whatsapp.mock.calls[0]![1].language).toBe('en');
    const both = setup([alert({ language: 'gu' })], ['en', 'gu']);
    await runAlerts(both.deps);
    expect(both.senders.whatsapp.mock.calls[0]![1]).toMatchObject({ language: 'gu' });
  });

  it('emails the matches with links in the reader’s language and a way to stop', async () => {
    const { deps, senders } = setup([
      alert({ channel: 'email', to: 'a@example.com', language: 'hi', proved: false }),
    ]);
    await runAlerts(deps);
    const [to, mail] = senders.email.mock.calls[0]!;
    expect(to).toBe('a@example.com');
    expect(mail.text).toContain('/hi/projects/');
    expect(mail.text).toContain('/hi/alerts/a1');
  });

  it('sends nothing to an unproved number on the live site, and only counts in a dry run', async () => {
    const unproved = setup([alert({ proved: false })]);
    expect(await runAlerts(unproved.deps)).toEqual({ sent: 0, failed: 0 });
    const dry = setup([alert()]);
    expect(await runAlerts(dry.deps, { dryRun: true })).toEqual({ sent: 1, failed: 0 });
    expect(dry.senders.whatsapp).not.toHaveBeenCalled();
    expect(dry.store.sent).not.toHaveBeenCalled();
  });

  it('tries again another day when a send fails', async () => {
    const { deps, senders, store } = setup([alert()]);
    senders.whatsapp.mockRejectedValueOnce(new Error('down'));
    expect(await runAlerts(deps)).toEqual({ sent: 0, failed: 1 });
    expect(store.sent).not.toHaveBeenCalled();
  });

  it('sends nothing while travel times cannot be measured', async () => {
    const { deps, senders, store } = setup([alert()]);
    deps.search = async (query) => ({ ...(await search(query)), unmeasured: true });
    expect(await runAlerts(deps)).toEqual({ sent: 0, failed: 1 });
    expect(senders.whatsapp).not.toHaveBeenCalled();
    expect(store.sent).not.toHaveBeenCalled();
  });

  it('answers "STOP" only to someone who had an alert', async () => {
    const { deps, senders } = setup([]);
    await stopFromWhatsApp(deps, '+911111111111');
    expect(senders.reply).not.toHaveBeenCalled();
    await stopFromWhatsApp(deps, '+919876543210');
    expect(senders.reply).toHaveBeenCalledTimes(1);
  });
});
