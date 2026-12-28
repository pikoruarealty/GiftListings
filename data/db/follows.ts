/**
 * Who follows which project. A number or an address is personal data: nothing here logs it, and
 * callers check who is asking.
 */
import { and, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import type { FollowTopic } from '../types';
import { getDb } from './client';
import * as t from './schema';

export interface FollowRecord {
  id: string;
  channel: 'whatsapp' | 'email';
  /** The number (WhatsApp) or the address (email). */
  to: string;
  projectId: string;
  project: string;
  slug: string;
  /** A project taken off the site sends nothing. */
  published: boolean;
  topics: FollowTopic[];
  language: string;
  pending: { topics: FollowTopic[]; language: string } | null;
  confirmedAt: Date | null;
  stopped: boolean;
  /** WhatsApp: a real code proved the number. */
  proved: boolean;
  lastSentAt: Date | null;
  createdAt: Date;
}

export interface FollowRequest {
  projectId: string;
  topics: FollowTopic[];
  language: string;
  consentTextVersion: string;
  pageUrl: string;
  userAgent: string | null;
}

const columns = {
  follow: t.follows,
  project: t.projects.name,
  slug: t.projects.slug,
  status: t.projects.publishStatus,
  phone: t.customers.phoneE164,
  provedAt: t.customers.phoneVerifiedAt,
  optedOutAt: t.customers.doNotContactAt,
};

export function createDbFollowStore(url?: string) {
  const db = () => getDb(url).db;
  const select = () =>
    db()
      .select(columns)
      .from(t.follows)
      .innerJoin(t.projects, eq(t.follows.projectId, t.projects.id))
      .leftJoin(t.customers, eq(t.follows.customerId, t.customers.id));

  const record = (r: Awaited<ReturnType<typeof select>>[number]): FollowRecord => ({
    id: r.follow.id,
    channel: r.follow.channel,
    to: (r.follow.channel === 'email' ? r.follow.email : r.phone) ?? '',
    projectId: r.follow.projectId,
    project: r.project,
    slug: r.slug,
    published: r.status === 'published',
    topics: r.follow.topics,
    language: r.follow.language,
    pending: r.follow.pending,
    confirmedAt: r.follow.confirmedAt,
    // Someone who asked not to be contacted gets nothing, whatever the follow says.
    stopped: !!r.follow.stoppedAt || !!r.optedOutAt,
    proved: !!r.provedAt,
    lastSentAt: r.follow.lastSentAt,
    createdAt: r.follow.createdAt,
  });

  const consent = (request: FollowRequest, now: Date) => ({
    consentTextVersion: request.consentTextVersion,
    pageUrl: request.pageUrl,
    userAgent: request.userAgent,
    consentedAt: now,
  });

  async function get(id: string): Promise<FollowRecord | null> {
    const [row] = await select().where(eq(t.follows.id, id));
    return row ? record(row) : null;
  }

  return {
    get,

    async saveWhatsApp(
      request: FollowRequest & { phoneE164: string; verified: boolean },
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
          topics: request.topics,
          language: request.language,
          stoppedAt: null,
          ...consent(request, now),
        };
        const [follow] = await tx
          .insert(t.follows)
          .values({
            channel: 'whatsapp',
            customerId: person!.id,
            projectId: request.projectId,
            confirmedAt: now,
            ...values,
          })
          .onConflictDoUpdate({
            target: [t.follows.customerId, t.follows.projectId],
            // An update not yet sent stays due; one long stopped starts from today.
            set: {
              ...values,
              confirmedAt: sql`case when ${t.follows.stoppedAt} is null then ${t.follows.confirmedAt} else ${now.toISOString()}::timestamptz end`,
            },
          })
          .returning({ id: t.follows.id });
        return follow!.id;
      });
    },

    /** Nothing is sent to the address until its link is used. */
    async requestEmail(request: FollowRequest & { email: string }): Promise<string> {
      const now = new Date();
      const wanted = { topics: request.topics, language: request.language };
      const [follow] = await db()
        .insert(t.follows)
        .values({
          channel: 'email',
          email: request.email,
          projectId: request.projectId,
          ...wanted,
          ...consent(request, now),
        })
        .onConflictDoUpdate({
          target: [t.follows.email, t.follows.projectId],
          set: {
            // A confirmed follow stays as it is until the change is confirmed by the address.
            pending: sql`${JSON.stringify(wanted)}::jsonb`,
            consentTextVersion: request.consentTextVersion,
          },
        })
        .returning({ id: t.follows.id });
      return follow!.id;
    },

    async confirm(id: string): Promise<boolean> {
      const current = await get(id);
      if (!current || current.channel !== 'email') return false;
      const wanted = current.pending ?? { topics: current.topics, language: current.language };
      const now = new Date();
      await db()
        .update(t.follows)
        .set({
          ...wanted,
          pending: null,
          confirmedAt: current.confirmedAt && !current.stopped ? current.confirmedAt : now,
          stoppedAt: null,
          consentedAt: now,
        })
        .where(eq(t.follows.id, id));
      return true;
    },

    /** Confirmed follows that may be written to. */
    async listActive(): Promise<FollowRecord[]> {
      const rows = await select().where(
        and(
          isNotNull(t.follows.confirmedAt),
          isNull(t.follows.stoppedAt),
          isNull(t.customers.doNotContactAt),
          isNull(t.customers.erasedAt),
        ),
      );
      return rows.map(record);
    },

    async sentUpdates(followId: string): Promise<Set<string>> {
      const rows = await db()
        .select({ id: t.followSent.updateId })
        .from(t.followSent)
        .where(eq(t.followSent.followId, followId));
      return new Set(rows.map((r) => r.id));
    },

    async sent(followId: string, updateIds: string[], at: Date): Promise<void> {
      await db().transaction(async (tx) => {
        await tx
          .insert(t.followSent)
          .values(updateIds.map((updateId) => ({ followId, updateId, sentAt: at })))
          .onConflictDoNothing();
        await tx.update(t.follows).set({ lastSentAt: at }).where(eq(t.follows.id, followId));
      });
    },

    async stop(id: string): Promise<boolean> {
      const changed = await db()
        .update(t.follows)
        .set({ stoppedAt: new Date(), pending: null })
        .where(and(eq(t.follows.id, id), isNull(t.follows.stoppedAt)))
        .returning({ id: t.follows.id });
      return changed.length > 0;
    },

    /** "STOP" on WhatsApp ends every follow. The language of one, or null when there was none. */
    async stopByPhone(phoneE164: string): Promise<string | null> {
      const found = await select().where(
        and(eq(t.customers.phoneE164, phoneE164), isNull(t.follows.stoppedAt)),
      );
      if (!found.length) return null;
      const now = new Date();
      const { customerId, consentTextVersion, language } = found[0]!.follow;
      await db().transaction(async (tx) => {
        await tx
          .update(t.follows)
          .set({ stoppedAt: now })
          .where(and(eq(t.follows.customerId, customerId!), isNull(t.follows.stoppedAt)));
        await tx.insert(t.consentLog).values({
          customerId: customerId!,
          purpose: 'whatsapp_updates',
          granted: false,
          consentTextVersion,
          language,
          acceptedAt: now,
          pageUrl: 'whatsapp',
        });
      });
      return language;
    },

    /** Everything, newest first, for staff. */
    async list(limit = 500): Promise<FollowRecord[]> {
      const rows = await select().orderBy(desc(t.follows.createdAt)).limit(limit);
      return rows.map(record);
    },
  };
}

export type FollowStore = ReturnType<typeof createDbFollowStore>;
