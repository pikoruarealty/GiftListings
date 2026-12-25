import { unlockedFilesAction, type UnlockedFile } from '@/app/actions';
import type { Contact } from '@/data/repositories/device-store';
import { getLeadService } from '@/data/client';
import type { ConsentRecord, EnquiryKind, VerificationToken } from '@/data/types';
import { attribution, consentRecord, type LeadProject } from './lead-record';

/** Which gated file a button hands over. `id` is only needed for documents. */
export type FileWant = { kind: 'price' | 'brochure' } | { kind: 'document'; id: string };

const ENQUIRY_KIND: Record<FileWant['kind'], EnquiryKind> = {
  brochure: 'brochure',
  price: 'price_details',
  document: 'general',
};

export function saveFile(url: string, name: string): void {
  // A signed link carries a query after the file name.
  const extension = /\.\w+$/.exec(url.split('?')[0]!)?.[0] ?? '';
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}${extension}`;
  document.body.append(a);
  a.click();
  a.remove();
}

/** Records who took the file (once per project and kind), then saves it. */
export async function downloadFile(
  project: LeadProject,
  want: FileWant,
  token: VerificationToken,
  contact: Contact,
  /** The optional tick, when it was given or taken back just now. */
  marketing?: ConsentRecord['marketing'],
): Promise<UnlockedFile | null> {
  const files = await unlockedFilesAction(project.id, token);
  const file = files.find((f) => f.id === (want.kind === 'document' ? want.id : want.kind));
  if (!file) return null;

  const leads = getLeadService();
  const kind = ENQUIRY_KIND[want.kind];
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
  saveFile(file.url, `${project.slug}-${want.kind}`);
  return file;
}
