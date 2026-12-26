'use client';

import { Eye, FileText, Lock } from 'lucide-react';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { ViewFileLink } from './view-file-link';
import type { FileWant } from './open-file';
import type { LeadProject } from './lead-record';
import { useT } from '@/i18n/t';

/** A gated file in the Documents list. */
export function LockedFileRow({
  project,
  want,
  name,
  note,
}: {
  project: LeadProject;
  want: FileWant;
  name: string;
  /** Such as the date it is as of. */
  note?: string;
}) {
  const t = useT();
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
          {[t(ready ? 'Ready to view' : 'Needs your mobile number once'), note]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      <ViewFileLink project={project} want={want} variant="tertiary" className="px-sm">
        <Eye className="size-4" aria-hidden="true" />
        {t('View')}
        <span className="sr-only"> {name}</span>
      </ViewFileLink>
    </li>
  );
}
