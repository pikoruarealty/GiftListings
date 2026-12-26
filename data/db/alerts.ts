/**
 * Alerts people asked for. A number or an address is personal data: nothing here logs it, and
 * callers check who is asking.
 */
import { and, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { getDb } from './client';
import * as t from './schema';

export interface AlertRecord {
  id: string;
  channel: 'whatsapp' | 'email';
  /** The number (WhatsApp) or the address (email). */
  to: string;
  query: string;
  language: string;
  /** A change to an email alert that its link has not confirmed yet. */
  pending: { query: string; language: string } | null;
  confirmed: boolean;
  stopped: boolean;
  /** WhatsApp: a real code proved the number. */
  proved: boolean;
  lastSentAt: Date | null;
  createdAt: Date;
}

export interface AlertRequest {
  query: string;
  language: string;
  consentTextVersion: string;
  pageUrl: string;
  userAgent: string | null;
}

const columns = {
  id: t.alerts.id,
  channel: t.alerts.channel,
  email: t.alerts.email,
  phone: t.customers.phoneE164,
  query: t.alerts.query,
  language: t.alerts.language,
  pending: t.alerts.pending,
  confirmedAt: t.alerts.confirmedAt,
  stoppedAt: t.alerts.stoppedAt,
  lastSentAt: t.alerts.lastSentAt,
  createdAt: t.alerts.createdAt,
  provedAt: t.customers.phoneVerifiedAt,
  optedOutAt: t.customers.doNotContactAt,
};

export function createDbAlertStore(url?: string) {
  const db = () => getDb(url).db;
  const select = () =>
    db()
      .select(columns)
      .from(t.alerts)
      .leftJoin(t.customers, eq(t.alerts.customerId, t.customers.id));

  const record = (r: Awaited<ReturnType<typeof select>>[number]): AlertRecord => ({
    id: r.id,
    channel: r.channel,
    to: (r.channel === 'email' ? r.email : r.phone) ?? '',
    query: r.query,
    language: r.language,
    pending: r.pending,
    confirmed: !!r.confirmedAt,
    // Someone who asked not to be contacted gets nothing, whatever the alert says.
    stopped: !!r.stoppedAt || !!r.optedOutAt,
    proved: !!r.provedAt,
    lastSentAt: r.lastSentAt,
    createdAt: r.createdAt,
  });

  const consentColumns = (request: AlertRequest, now: Date) => ({
    consentTextVersion: request.consentTextVersion,
    pageUrl: request.pageUrl,
    userAgent: request.userAgent,
    consentedAt: now,
  });

  async function get(id: string): Promise<AlertRecord | null> {
    const [row] = await select().where(eq(t.alerts.id, id));
    return row ? record(row) : null;
  }

  return {
    get,

    async saveWhatsApp(
      request: AlertRequest & { phoneE164: string; verified: boolean },
    ): Promise<string> {
      const now = new Date();
      return db().transaction(async (tx) => {
        const [person] = await tx
          .insert(t.customers)
          .values({
            phoneE164: request.phoneE164,
            phoneVerifiedAt: request.verified ? now : null,
          })
          .onConflictDoUpdate({
            target: t.customers.phoneE164,
            set: {
              lastSeenAt: now,
              // Someone who proves their number and asks again has asked to hear from us.
              ...(request.verified ? { phoneVerifiedAt: now, doNotContactAt: null } : {}),
            },
          })
          .returning({ id: t.customers.id });
        await tx.insert(t.consentLog).values({
          customerId: person!.id,
          purpose: 'whatsapp_updates',
          consentTextVersion: request.consentTextVersion,
          language: request.language,
          acceptedAt: now,
          pageUrl: request.pageUrl,
          userAgent: request.userAgent,
        });
        const values = {
          query: request.query,
          language: request.language,
          confirmedAt: now,
          stoppedAt: null,
          ...consentColumns(request, now),
        };
        const [alert] = await tx
          .insert(t.alerts)
          .values({ channel: 'whatsapp', customerId: person!.id, ...values })
          .onConflictDoUpdate({ target: t.alerts.customerId, set: values })
          .returning({ id: t.alerts.id });
        return alert!.id;
      });
    },

    /** Nothing is sent to the address until its link is used. */
    async requestEmail(request: AlertRequest & { email: string }): Promise<string> {
      const now = new Date();
      const wanted = { query: request.query, language: request.language };
      const [alert] = await db()
        .insert(t.alerts)
        .values({
          channel: 'email',
          email: request.email,
          ...wanted,
          ...consentColumns(request, now),
        })
        .onConflictDoUpdate({
          target: t.alerts.email,
          set: {
            // A confirmed alert stays as it is until the new one is confirmed by the same address.
            pending: sql`${JSON.stringify(wanted)}::jsonb`,
            consentTextVersion: request.consentTextVersion,
          },
        })
        .returning({ id: t.alerts.id });
      return alert!.id;
    },

    async confirm(id: string): Promise<boolean> {
      const current = await get(id);
      if (!current || current.channel !== 'email') return false;
      const wanted = current.pending ?? { query: current.query, language: current.language };
      const now = new Date();
      await db()
        .update(t.alerts)
        .set({ ...wanted, pending: null, confirmedAt: now, stoppedAt: null, consentedAt: now })
        .where(eq(t.alerts.id, id));
      return true;
    },

    /** Confirmed alerts that may be written to. */
    async listActive(): Promise<AlertRecord[]> {
      const rows = await select().where(
        and(
          isNotNull(t.alerts.confirmedAt),
          isNull(t.alerts.stoppedAt),
          isNull(t.customers.doNotContactAt),
          isNull(t.customers.erasedAt),
        ),
      );
      return rows.map(record);
    },

    async knownProjects(alertId: string): Promise<Set<string>> {
      const rows = await db()
        .select({ id: t.alertProjects.projectId })
        .from(t.alertProjects)
        .where(eq(t.alertProjects.alertId, alertId));
      return new Set(rows.map((r) => r.id));
    },

    /** Projects the alert is never to send: matching already when it was set. */
    async remember(alertId: string, projectIds: string[]): Promise<void> {
      if (!projectIds.length) return;
      await db()
        .insert(t.alertProjects)
        .values(projectIds.map((projectId) => ({ alertId, projectId })))
        .onConflictDoNothing();
    },

    async sent(alertId: string, projectIds: string[], at: Date): Promise<void> {
      await db().transaction(async (tx) => {
        await tx
          .insert(t.alertProjects)
          .values(projectIds.map((projectId) => ({ alertId, projectId, sentAt: at })))
          .onConflictDoNothing();
        await tx.update(t.alerts).set({ lastSentAt: at }).where(eq(t.alerts.id, alertId));
      });
    },

    async stop(id: string): Promise<boolean> {
      const changed = await db()
        .update(t.alerts)
        .set({ stoppedAt: new Date(), pending: null })
        .where(and(eq(t.alerts.id, id), isNull(t.alerts.stoppedAt)))
        .returning({ id: t.alerts.id });
      return changed.length > 0;
    },

    /** "STOP" on WhatsApp. The language of the alert that ended, or null when there was none. */
    async stopByPhone(phoneE164: string): Promise<string | null> {
      const [found] = await select().where(
        and(eq(t.customers.phoneE164, phoneE164), isNull(t.alerts.stoppedAt)),
      );
      if (!found) return null;
      const now = new Date();
      await db().transaction(async (tx) => {
        const [alert] = await tx
          .update(t.alerts)
          .set({ stoppedAt: now })
          .where(eq(t.alerts.id, found.id))
          .returning({ customerId: t.alerts.customerId, version: t.alerts.consentTextVersion });
        await tx.insert(t.consentLog).values({
          customerId: alert!.customerId!,
          purpose: 'whatsapp_updates',
          granted: false,
          consentTextVersion: alert!.version,
          language: found.language,
          acceptedAt: now,
          pageUrl: 'whatsapp',
        });
      });
      return found.language;
    },

    /** Everything, newest first, for staff. */
    async list(limit = 500): Promise<AlertRecord[]> {
      const rows = await select().orderBy(desc(t.alerts.createdAt)).limit(limit);
      return rows.map(record);
    },
  };
}

export type AlertStore = ReturnType<typeof createDbAlertStore>;
