'use client';

import { FileDown, FileText, Lock } from 'lucide-react';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { DownloadButton } from './download-button';
import type { FileWant } from './download';
import type { LeadProject } from './lead-record';

/** A gated file in the Documents list. */
export function LockedFileRow({
  project,
  want,
  name,
}: {
  project: LeadProject;
  want: FileWant;
  name: string;
}) {
  const [verification] = useVerification();
  const [contact] = useContact();
  const ready = !!(verification && contact);
  const Icon = ready ? FileText : Lock;

  return (
    <li className="flex items-center gap-md rounded-md border border-outline-variant bg-surface-container-lowest p-md">
      <Icon
        className={`size-5 shrink-0 ${ready ? 'text-primary' : 'text-on-surface-variant'}`}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <p className="text-title-sm text-on-surface">{name}</p>
        <p className="text-label-md text-on-surface-variant">
          {ready ? 'Ready to download' : 'Needs your mobile number once'}
        </p>
      </div>
      <DownloadButton project={project} want={want} variant="tertiary" className="px-sm">
        <FileDown className="size-4" aria-hidden="true" />
        Download<span className="sr-only"> {name}</span>
      </DownloadButton>
    </li>
  );
}
