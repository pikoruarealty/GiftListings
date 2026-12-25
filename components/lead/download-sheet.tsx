'use client';

import { useState } from 'react';
import { Check, FileDown } from 'lucide-react';
import type { UnlockedFile } from '@/app/actions';
import { useContact } from '@/components/providers/device-provider';
import { Button, buttonVariants } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/fields';
import { PhoneField, usePhone } from '@/components/ui/phone-field';
import { Sheet } from '@/components/ui/sheet';
import type { VerificationToken } from '@/data/types';
import { CONSENT } from '@/lib/config/consent';
import { formatPhone } from '@/lib/phone';
import { downloadFile, type FileWant } from './download';
import { newContact, type LeadProject } from './lead-record';
import { CodeStep, LeadError } from './lead-steps';
import { useVerifiedLead } from './use-verified-lead';

const TITLE: Record<FileWant['kind'], string> = {
  brochure: 'Download brochure',
  price: 'Download price sheet',
  document: 'Download document',
};

/**
 * The first download on a device: mobile number, consent and code, then the file. No form.
 * Later downloads do not open this at all. Loaded on first open.
 */
export default function DownloadSheet({
  project,
  want,
  onClose,
}: {
  project: LeadProject;
  want: FileWant;
  onClose: () => void;
}) {
  const [contact, setContact] = useContact();
  const lead = useVerifiedLead('enquiry');
  const phone = usePhone();
  const [agreed, setAgreed] = useState(false);
  const [tried, setTried] = useState(false);
  const [file, setFile] = useState<UnlockedFile | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!phone.valid || !(contact || agreed)) return;
    const given = contact ?? newContact(null);
    lead.send(phone.e164, async (token: VerificationToken) => {
      setContact(given);
      setFile(await downloadFile(project, want, token, given));
      return null;
    });
  }

  return (
    <Sheet
      isOpen
      onOpenChange={(open) => (open ? null : onClose())}
      title={TITLE[want.kind]}
      subtitle={project.name}
    >
      {lead.step === 'details' ? (
        <form onSubmit={submit} noValidate className="flex flex-col gap-md">
          <PhoneField phone={phone} tried={tried} />
          {contact ? null : (
            <>
              <CheckboxField
                label={CONSENT.checkbox}
                checked={agreed}
                onChange={setAgreed}
                error={tried && !agreed ? 'Please tick this box to continue' : null}
              />
              <p className="text-label-md text-on-surface-variant">{CONSENT.dataUseNote}</p>
            </>
          )}
          <LeadError message={lead.error} />
          <Button type="submit" size="lg" fullWidth disabled={lead.busy}>
            <FileDown className="size-4" aria-hidden="true" />
            Download
          </Button>
        </form>
      ) : null}

      {lead.step === 'code' ? (
        <CodeStep lead={lead} phone={formatPhone(phone.e164)} submitLabel="Verify and download" />
      ) : null}

      {lead.step === 'done' ? (
        <div className="flex flex-col gap-md">
          <p role="status" className="text-body-md text-on-surface">
            {file ? 'Your download has started.' : 'This file is not available yet.'}
          </p>
          {file ? (
            <a
              href={file.url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: 'secondary', fullWidth: true })}
            >
              <FileDown className="size-4" aria-hidden="true" />
              Open the file<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
          <Button size="lg" fullWidth onClick={onClose}>
            <Check className="size-4" aria-hidden="true" />
            Done
          </Button>
        </div>
      ) : null}
    </Sheet>
  );
}
