/**
 * The requirement alert from end to end on a real database: someone asks for homes that are not
 * listed yet, a matching project is published, and the daily job tells them once.
 */
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import type { WhatsAppTemplate } from '@/lib/sms/whatsapp';
import type { Email } from '@/lib/email/brevo';
import { createAlertDeps } from '../alerts';
import {
  confirmAlert,
  createWhatsAppAlert,
  requestEmailAlert,
  runAlerts,
  stopFromWhatsApp,
  type AlertDeps,
} from '../alerts/service';
import { createProjectRepository } from '../catalog/project-repository';
import { createDbAlertStore } from './alerts';
import { getDb } from './client';
import { dropLive, keepLive } from './live';
import { loadDbCatalog } from './load';
import * as t from './schema';

vi.mock('server-only', () => ({}));

async function publish(id: string, on: boolean) {
  await getDb()
    .db.update(t.projects)
    .set({ publishStatus: on ? 'published' : 'draft' })
    .where(eq(t.projects.id, id));
  await (on ? keepLive(id) : dropLive(id));
}

describe.skipIf(!process.env.DATABASE_URL)('requirement alerts, end to end', () => {
  const emails: { to: string; mail: Email }[] = [];
  const messages: { to: string; template: WhatsAppTemplate }[] = [];
  /** A new one each time, as each run of the job reads the catalogue afresh. */
  const deps = (): AlertDeps => {
    const real = createAlertDeps();
    return {
      ...real,
      senders: {
        ...real.senders,
        email: async (to, mail) => void emails.push({ to, mail }),
        whatsapp: async (to, template) => void messages.push({ to, template }),
        reply: async () => {},
      },
    };
  };
  const consent = { language: 'en', consentTextVersion: 'test', pageUrl: '/', userAgent: null };

  it('tells each person once when a matching project is published', async () => {
    const repo = createProjectRepository(loadDbCatalog, () => false);
    const { items } = await repo.list({ mode: 'residential', pageSize: 50 });
    const project = items.find((p) => p.unitTypes.some((u) => u.bedrooms))!;
    const bedrooms = project.unitTypes.find((u) => u.bedrooms)!.bedrooms!;
    const query = `developer=${project.developer.slug}&bedrooms=${bedrooms}`;
    const phoneE164 = '+919800000001';
    const address = 'alerts-flow@example.com';

    await publish(project.id, false);
    try {
      await createWhatsAppAlert(deps(), { ...consent, query, phoneE164, verified: true });
      await requestEmailAlert(deps(), { ...consent, query, email: address });
      // The link in the confirmation email is the alert's id.
      const id = /\/alerts\/([0-9a-f-]{36})/.exec(emails[0]!.mail.text)![1]!;
      expect(await confirmAlert(deps(), id)).toBe(true);
      messages.length = 0;
      emails.length = 0;

      // Nothing new yet.
      expect(await runAlerts(deps())).toEqual({ sent: 0, failed: 0 });

      await publish(project.id, true);
      expect(await runAlerts(deps())).toEqual({ sent: 2, failed: 0 });
      expect(messages).toEqual([
        { to: phoneE164, template: expect.objectContaining({ urlSuffix: project.slug }) },
      ]);
      expect(emails[0]!.to).toBe(address);
      expect(emails[0]!.mail.text).toContain(`/projects/${project.slug}`);

      // Publishing it again does not send it again.
      const later = new Date(Date.now() + 2 * 86_400_000);
      expect(await runAlerts(deps(), { now: later })).toEqual({ sent: 0, failed: 0 });

      await stopFromWhatsApp(deps(), phoneE164);
      expect((await createDbAlertStore().listActive()).map((a) => a.to)).toEqual([address]);
    } finally {
      await publish(project.id, true);
      await getDb().db.delete(t.alerts);
    }
  });
});
