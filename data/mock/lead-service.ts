// MOCK-DATA: leads stay in the browser and reach nobody. Replace before launch.
import type { LeadService } from '../repositories/lead-service';
import type { EnquiryRecord } from '../types';
import { isValidMockToken, UnverifiedError } from './token';

const KEY = 'gift_listings_mock_enquiries_v1';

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

export const mockLeadService: LeadService = {
  async submitEnquiry(input) {
    if (!isValidMockToken(input.token)) throw new UnverifiedError();
    const id = `enq-${Date.now()}`;
    const ref = reference('GL');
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
    if (!isValidMockToken(input.token)) throw new UnverifiedError();
    const id = `visit-${Date.now()}`;
    const ref = reference('SV');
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

  async listEnquiriesByPhone(token) {
    if (!isValidMockToken(token)) throw new UnverifiedError();
    return read()[token.phoneE164] ?? [];
  },
};
