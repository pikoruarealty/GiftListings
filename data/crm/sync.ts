/**
 * Keeping the CRM and the site in step: leads out, then opt-outs and deletion requests, then a
 * look at the status of open ones in case a report was missed. Safe to run twice at once: each
 * submission is sent under its own id.
 */
import { CrmError, type CrmRequest } from '@/lib/crm/client';
import { leadPayload } from '@/lib/crm/payload';
import { isStatus } from '@/lib/crm/status';
import { log } from '@/lib/ops/log';
import type { CrmState, CrmStore, LeadType } from '../db/crm';

export interface CrmDeps {
  store: CrmStore;
  call(request: CrmRequest): Promise<Record<string, unknown>>;
}

export interface SyncResult {
  sent: number;
  refused: number;
  /** Visits the visitor moved or cancelled. */
  changes: number;
  optOuts: number;
  erasures: number;
  checked: number;
  /** Why the run stopped early, when it did. */
  stopped?: string;
}

/** Well under the CRM's 300 a minute, which all our calls share. */
const PER_RUN = 60;
/** A report should arrive within a minute; an hour without one is worth a look. */
const CHECK_AFTER_MS = 60 * 60_000;

const text = (value: unknown) => (typeof value === 'string' && value ? value : null);
const date = (value: unknown) => {
  const parsed = typeof value === 'string' ? new Date(value) : null;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
};

/** The status, advisor and visit date in a CRM record or report; null when unusable. */
export function stateFrom(type: LeadType, record: Record<string, unknown>): CrmState | null {
  if (!isStatus(type, record.status)) return null;
  const advisor = record.advisor as { name?: unknown; phone?: unknown } | null | undefined;
  const name = text(advisor?.name);
  return {
    status: record.status as CrmState['status'],
    advisor: name ? { name, phone: text(advisor?.phone) } : null,
    scheduledAt: date(record.scheduledAt),
  };
}

const pathOf = (type: LeadType) => (type === 'site_visit' ? '/site-visits' : '/leads');

export async function runCrmSync(
  { store, call }: CrmDeps,
  { now = () => new Date(), check = true }: { now?: () => Date; check?: boolean } = {},
): Promise<SyncResult> {
  const result: SyncResult = {
    sent: 0,
    refused: 0,
    changes: 0,
    optOuts: 0,
    erasures: 0,
    checked: 0,
  };

  /** A refusal is noted and the rest go on; anything else ends the run. */
  const attempt = async (work: () => Promise<void>, refused?: (why: string) => Promise<void>) => {
    try {
      await work();
      return true;
    } catch (cause) {
      const error = cause instanceof CrmError ? cause : null;
      if (error?.kind === 'refused' && refused) {
        await refused(error.message);
        result.refused += 1;
        return true;
      }
      result.stopped = cause instanceof Error ? cause.message : 'unknown';
      log('error', 'crm_sync_stopped', { reason: result.stopped });
      return false;
    }
  };

  for (const lead of await store.pendingLeads(PER_RUN)) {
    const ok = await attempt(
      async () => {
        const reply = await call({
          method: 'POST',
          path: pathOf(lead.type),
          body: leadPayload(lead),
          idempotencyKey: lead.id,
        });
        const crmId = text(reply.crmId);
        if (!crmId || !isStatus(lead.type, reply.status)) {
          throw new CrmError('retry', 'The CRM did not say what it did');
        }
        await store.markSent(lead.type, lead.id, crmId, reply.status as string, now());
        result.sent += 1;
      },
      (why) => store.markRefused(lead.type, lead.id, why),
    );
    if (!ok) return result;
  }

  for (const visit of await store.visitChanges(PER_RUN)) {
    const path = `/site-visits/${encodeURIComponent(visit.crmId)}`;
    const ok = await attempt(
      async () => {
        const reply = await call({
          method: 'PATCH',
          path,
          body: visit.change.cancel
            ? { status: 'cancelled' }
            : { scheduledAt: visit.change.scheduledAt },
        });
        if (!isStatus('site_visit', reply.status)) {
          throw new CrmError('retry', 'The CRM did not say what it did');
        }
        await store.visitChangeDone(
          visit.id,
          visit.change.at,
          { status: reply.status as string, scheduledAt: date(reply.scheduledAt) },
          now(),
        );
        result.changes += 1;
      },
      // Refused (the visit is over, or gone there): the CRM's record is the true one again.
      async (why) => {
        await store.visitChangeDone(visit.id, visit.change.at, { refused: why }, now());
        const asked = now();
        const record = await call({ method: 'GET', path }).catch(() => null);
        const state = record ? stateFrom('site_visit', record) : null;
        if (state) await store.applyState('site_visit', visit.id, state, asked);
      },
    );
    if (!ok) return result;
  }

  for (const person of await store.optOutsToSend(PER_RUN)) {
    const ok = await attempt(async () => {
      await call({
        method: 'POST',
        path: '/contacts/opt-out',
        body: { phone: person.phone, at: person.at.toISOString() },
      });
      await store.optOutSent(person.id, person.at);
      result.optOuts += 1;
    });
    if (!ok) return result;
  }

  for (const request of await store.erasuresToSend(PER_RUN)) {
    const ok = await attempt(async () => {
      const reply = await call({
        method: 'POST',
        path: '/contacts/erase',
        body: { phone: request.phone, requestedAt: request.at.toISOString() },
      });
      await store.erasureSent(request.id, text(reply.requestId) ?? '', now());
      result.erasures += 1;
    });
    if (!ok) return result;
  }

  if (!check) return result;
  const before = new Date(now().getTime() - CHECK_AFTER_MS);
  for (const lead of await store.toCheck(before, PER_RUN)) {
    const ok = await attempt(
      async () => {
        const asked = now();
        const record = await call({
          method: 'GET',
          path: `${pathOf(lead.type)}/${encodeURIComponent(lead.crmId)}`,
        });
        const state = stateFrom(lead.type, record);
        if (state) await store.applyState(lead.type, lead.id, state, asked);
        await store.checked(lead.type, lead.id, asked);
        result.checked += 1;
      },
      // 404: the CRM no longer links it. Noted as looked at, so it is not asked for every run.
      () => store.checked(lead.type, lead.id, now()),
    );
    if (!ok) return result;
  }
  return result;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One verified report from the CRM. Unknown events and ids are accepted and left alone. */
export async function applyCrmEvent(store: CrmStore, event: Record<string, unknown>) {
  const eventId = text(event.eventId);
  const name = text(event.event);
  if (!eventId || !UUID.test(eventId) || !name) return;
  if (!(await store.firstTime(eventId))) return;
  try {
    const at = date(event.occurredAt) ?? new Date();
    const requestId = text(event.requestId);
    if (name === 'contact.erased' || name === 'contact.erase_rejected') {
      if (requestId) {
        await store.erasureDecided(requestId, name === 'contact.erased' ? 'erased' : 'rejected');
      }
      // Erased over there, at whoever's asking: they are not contacted from here either.
      if (name === 'contact.erased' && Array.isArray(event.externalIds)) {
        for (const id of event.externalIds) {
          const lead = typeof id === 'string' && UUID.test(id) ? await store.findLead(id) : null;
          if (lead) await store.optedOutInCrm(lead.customerId, at);
        }
      }
      return;
    }
    const id = text(event.externalId);
    const lead = id && UUID.test(id) ? await store.findLead(id) : null;
    if (!id || !lead) return;
    if (name === 'contact.opted_out') await store.optedOutInCrm(lead.customerId, at);
    const state = stateFrom(lead.type, event);
    if (state) await store.applyState(lead.type, id, state, at);
  } catch (cause) {
    await store.forget(eventId);
    throw cause;
  }
}
