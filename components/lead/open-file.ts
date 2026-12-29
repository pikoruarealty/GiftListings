import { viewFileAction, viewUnitsAction, type ViewableFile } from '@/app/actions';
import type { Contact } from '@/data/repositories/device-store';
import { getLeadService } from '@/data/client';
import type { ConsentRecord, EnquiryKind, UnitList, VerificationToken } from '@/data/types';
import { attribution, consentRecord, type LeadProject } from './lead-record';

/** Which gated file is wanted. `id` is only needed for documents. */
export type FileWant = { kind: 'price' | 'brochure' } | { kind: 'document'; id: string };

const ENQUIRY_KIND: Record<FileWant['kind'], EnquiryKind> = {
  brochure: 'brochure',
  price: 'price_details',
  document: 'general',
};

/** The part of the address, and of the server call, that names the file. */
export const fileKey = (want: FileWant): string => (want.kind === 'document' ? want.id : want.kind);

/** Where a gated file is read: its own tab, pictures of the pages only. */
export const viewHref = (slug: string, want: FileWant): string =>
  `/projects/${slug}/view/${fileKey(want)}`;

/** Records who opened something gated, once per project and kind. */
async function record(
  project: LeadProject,
  kind: EnquiryKind,
  token: VerificationToken,
  contact: Contact,
  /** The optional tick, when it was given or taken back just now. */
  marketing?: ConsentRecord['marketing'],
) {
  const leads = getLeadService();
  const sent = await leads.listEnquiriesByPhone(token);
  if (marketing || !sent.some((e) => e.projectId === project.id && e.kind === kind)) {
    await leads.submitEnquiry({
      token,
      projectId: project.id,
      projectSlug: project.slug,
      projectName: project.name,
      configurationIds: [],
      configurationLabels: [],
      kind,
      name: contact.name,
      email: null,
      message: null,
      consent: consentRecord('enquiry', contact, marketing),
      attribution: attribution(),
    });
  }
}

/** Records who opened the file, then returns its pages. */
export async function openFile(
  project: LeadProject,
  want: FileWant,
  token: VerificationToken,
  contact: Contact,
  marketing?: ConsentRecord['marketing'],
): Promise<ViewableFile | null> {
  const file = await viewFileAction(project.id, fileKey(want), token);
  if (file) await record(project, ENQUIRY_KIND[want.kind], token, contact, marketing);
  return file;
}

/** Records who opened a project's unit list, then returns it. */
export async function openUnits(
  project: LeadProject,
  token: VerificationToken,
  contact: Contact,
  marketing?: ConsentRecord['marketing'],
): Promise<UnitList | null> {
  const list = await viewUnitsAction(project.id, token);
  if (list) await record(project, 'units', token, contact, marketing);
  return list;
}
