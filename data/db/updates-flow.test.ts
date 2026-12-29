/**
 * Following a project from end to end on a real database: a GujRERA reading drafts an update,
 * nothing goes out until a person publishes it, each follower gets it once, and publishing a
 * price change drafts the next one. GujRERA itself is a stand-in.
 */
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import type { Email } from '@/lib/email/brevo';
import type { WhatsAppTemplate } from '@/lib/sms/whatsapp';
import type { ProgressSource } from '@/lib/rera/progress';
import { setPublished } from '../admin/projects';
import { createFollowDeps } from '../follows';
import { createWhatsAppFollow, requestEmailFollow, runFollows } from '../follows/service';
import type { ConstructionReading } from '../types';
import { checkRegistration, type CheckDeps } from '../updates/check';
import { getDb } from './client';
import { createDbFollowStore } from './follows';
import { personDataByPhone } from './privacy';
import * as t from './schema';
import { publishDraft, publishedRegistrations, updatesOf } from './updates';

vi.mock('server-only', () => ({}));

const UID = 'u'.repeat(40);
const reading: ConstructionReading = {
  quarter: 'Q-5',
  periodEndsOn: '2026-09-30',
  filedOn: '2026-10-05',
  percent: 42,
  blocks: [{ name: 'A', percent: 42, floors: 20, stages: [{ key: 'slabs', percent: 60 }] }],
  history: [{ month: '2026-10', percent: 42 }],
  completionDate: '2030-12-31',
};
const source: ProgressSource = {
  read: async () => ({
    reading,
    // The same picture filed in two slots.
    photos: [
      { uid: UID, caption: null },
      { uid: `${UID}2`, caption: null },
    ],
  }),
  photo: async () => new Uint8Array([0xff, 0xd8, 1, 2, 3]),
};
const gujrera: CheckDeps = {
  source,
  projectIdOf: async () => '1',
  savePhoto: async () => ({ url: '/media/progress-test.jpg', width: 1200, height: 900 }),
};

describe.skipIf(!process.env.DATABASE_URL)('following a project, end to end', () => {
  const emails: { to: string; mail: Email }[] = [];
  const messages: WhatsAppTemplate[] = [];
  const deps = () => {
    const real = createFollowDeps();
    return {
      ...real,
      senders: {
        ...real.senders,
        email: async (to: string, mail: Email) => void emails.push({ to, mail }),
        whatsapp: async (_: string, template: WhatsAppTemplate) => void messages.push(template),
      },
    };
  };
  const consent = { language: 'en', consentTextVersion: 'test', pageUrl: '/', userAgent: null };

  it('sends a published update once, to those who asked for that kind', async () => {
    const db = getDb().db;
    const registration = (await publishedRegistrations()).find((r) => r.registrationNo)!;
    const { projectId, registrationNo, name } = registration;
    const phoneE164 = '+919800000002';
    const address = 'follow-flow@example.com';
    try {
      // WhatsApp follows construction; the email follows only the price.
      await createWhatsAppFollow(deps(), {
        ...consent,
        projectId,
        project: name,
        topics: ['construction'],
        phoneE164,
        verified: true,
      });
      await requestEmailFollow(deps(), {
        ...consent,
        projectId,
        project: name,
        topics: ['price'],
        email: address,
      });
      const id = /\/follow\/([0-9a-f-]{36})/.exec(emails[0]!.mail.text)![1]!;
      expect(await createDbFollowStore().confirm(id)).toBe(true);
      emails.length = 0;
      messages.length = 0;

      expect(await checkRegistration(projectId, registrationNo!, gujrera)).toEqual({
        drafted: ['construction'],
      });
      const [draft] = await updatesOf(projectId, 'draft');
      expect(draft!.photos).toHaveLength(1);
      // Nothing goes out, and the site shows nothing, until a person publishes it.
      expect(await runFollows(deps())).toEqual({ sent: 0, failed: 0, emails: 0 });
      expect(await updatesOf(projectId, 'published')).toEqual([]);
      // Reading the same filing again drafts nothing more.
      expect(await checkRegistration(projectId, registrationNo!, gujrera)).toEqual({
        drafted: [],
      });

      await publishDraft(draft!.id, draft!.photos);
      expect(await runFollows(deps())).toEqual({ sent: 1, failed: 0, emails: 0 });
      expect(messages).toEqual([
        expect.objectContaining({
          name: 'gcd_project_update_photo',
          headerImageUrl: expect.stringContaining('/media/progress-test.jpg'),
          body: [name, 'Construction update: 42% built.', expect.any(String)],
        }),
      ]);
      const later = new Date(Date.now() + 2 * 86_400_000);
      expect(await runFollows(deps(), { now: later })).toEqual({ sent: 0, failed: 0, emails: 0 });

      // A price put on a published project is drafted for review when it is published again.
      await db
        .update(t.configurations)
        .set({ priceOnRequest: false, priceMinInr: 12_345_000, offerModes: ['buy'] })
        .where(eq(t.configurations.projectId, projectId));
      await setPublished(projectId, true);
      const price = (await updatesOf(projectId, 'draft')).find((u) => u.data.kind === 'price')!;
      await publishDraft(price.id, []);
      expect(await runFollows(deps(), { now: later })).toEqual({ sent: 1, failed: 0, emails: 1 });
      expect(emails[0]!.to).toBe(address);
      expect(emails[0]!.mail.text).toContain('₹1.23 Cr');

      const held = await personDataByPhone(phoneE164);
      expect(held!.following).toEqual([
        expect.objectContaining({ project: name, about: ['construction'], on: true }),
      ]);
      expect(await createDbFollowStore().stopByPhone(phoneE164)).toBe('en');
      expect((await createDbFollowStore().listActive()).map((f) => f.to)).toEqual([address]);
    } finally {
      await db.delete(t.follows);
      await db.delete(t.projectUpdates);
      await db.delete(t.reraProgress);
    }
  });
});
