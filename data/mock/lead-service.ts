// MOCK-DATA: the visitor's own list is kept in the browser, and nothing sends a lead to anyone.
// Replace before launch.
import type { LeadService } from '../repositories/lead-service';
import type {
  EnquiryInput,
  EnquiryRecord,
  SavedEnquiry,
  SiteVisitInput,
  VerificationToken,
  VisitChange,
} from '../types';
import { isValidMockToken, UnverifiedError } from './token';

const KEY = 'giftcitydekho_mock_enquiries_v1';

type Store = Record<string, EnquiryRecord[]>;

// Server render has no localStorage; keep a per-process fallback so the mock never throws.
let memory: Store = {};

function read(): Store {
  if (typeof window === 'undefined') return memory;
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
}

function write(store: Store): void {
  if (typeof window === 'undefined') {
    memory = store;
    return;
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage full or blocked: the mock just forgets */
  }
}

function reference(prefix: string): string {
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function push(phone: string, record: EnquiryRecord): void {
  const store = read();
  store[phone] = [record, ...(store[phone] ?? [])];
  write(store);
}

/** The lasting store. Null answers mean there is none, or not for this visitor. */
export interface LeadSink {
  list?(token: VerificationToken): Promise<EnquiryRecord[] | null>;
  enquiry(input: EnquiryInput): Promise<SavedEnquiry | null>;
  siteVisit(input: SiteVisitInput): Promise<SavedEnquiry | null>;
  cancel?(token: VerificationToken, id: string): Promise<boolean | null>;
  change?(token: VerificationToken, id: string, change: VisitChange): Promise<boolean | null>;
}

/**
 * The list "My enquiries" shows is kept in the browser. With a sink, each lead is also stored
 * there first, and a lead that cannot be stored fails rather than looking sent.
 */
export const createMockLeadService = (
  sink?: LeadSink,
  // The browser cannot check a signed session: the server does, when the lead reaches it.
  accepts: (token: VerificationToken) => boolean = isValidMockToken,
): LeadService => ({
  async submitEnquiry(input) {
    if (!accepts(input.token)) throw new UnverifiedError();
    const saved = await sink?.enquiry(input);
    if (saved?.already) return saved;
    const id = saved?.id ?? `enq-${Date.now()}`;
    const ref = saved?.reference ?? reference('GL');
    push(input.token.phoneE164, {
      id,
      reference: ref,
      type: 'enquiry',
      projectId: input.projectId,
      projectSlug: input.projectSlug,
      projectName: input.projectName,
      kind: input.kind,
      status: 'new',
      configurationLabels: input.configurationLabels,
      scheduledAt: null,
      createdAt: new Date().toISOString(),
    });
    return { id, reference: ref };
  },

  async requestSiteVisit(input) {
    if (!accepts(input.token)) throw new UnverifiedError();
    const saved = await sink?.siteVisit(input);
    const id = saved?.id ?? `visit-${Date.now()}`;
    const ref = saved?.reference ?? reference('SV');
    push(input.token.phoneE164, {
      id,
      reference: ref,
      type: 'site_visit',
      projectId: input.projectId,
      projectSlug: input.projectSlug,
      projectName: input.projectName,
      kind: null,
      status: 'requested',
      configurationLabels: input.configurationLabels,
      scheduledAt: input.scheduledAt,
      createdAt: new Date().toISOString(),
    });
    return { id, reference: ref };
  },

  async changeSiteVisit(token, id, change) {
    if (!accepts(token)) throw new UnverifiedError();
    if ((await sink?.change?.(token, id, change)) === false) return false;
    const store = read();
    store[token.phoneE164] = (store[token.phoneE164] ?? []).map((r) =>
      r.id !== id
        ? r
        : 'cancel' in change
          ? { ...r, status: 'cancelled' as const }
          : { ...r, status: 'requested' as const, scheduledAt: change.scheduledAt },
    );
    write(store);
    return true;
  },

  async cancelEnquiry(token, id) {
    if (!accepts(token)) throw new UnverifiedError();
    if ((await sink?.cancel?.(token, id)) === false) return false;
    const store = read();
    store[token.phoneE164] = (store[token.phoneE164] ?? []).map((r) =>
      r.id === id ? { ...r, status: 'cancelled' as const } : r,
    );
    write(store);
    return true;
  },

  async listEnquiriesByPhone(token) {
    if (!accepts(token)) throw new UnverifiedError();
    return (await sink?.list?.(token)) ?? read()[token.phoneE164] ?? [];
  },
});

export const mockLeadService = createMockLeadService();
