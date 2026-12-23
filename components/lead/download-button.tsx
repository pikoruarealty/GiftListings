'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { useToast } from '@/components/providers/toast-provider';
import { Button, type ButtonProps } from '@/components/ui/button';
import { getOtpService } from '@/data/client';
import { downloadFile, type FileWant } from './download';
import type { LeadProject } from './lead-record';

// The sheet (and the form library behind it) loads the first time it is opened.
const DownloadSheet = dynamic(() => import('./download-sheet'), { ssr: false });

/** The one button behind every gated file. A known visitor gets the file at once. */
export function DownloadButton({
  project,
  want,
  ...props
}: Omit<ButtonProps, 'onClick' | 'disabled'> & { project: LeadProject; want: FileWant }) {
  const [verification, setVerification] = useVerification();
  const [contact] = useContact();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function start() {
    if (!verification || !contact || new Date(verification.expiresAt).getTime() <= Date.now()) {
      setOpen(true);
      return;
    }
    setBusy(true);
    try {
      // A session the server no longer accepts: ask for a code again instead of failing.
      if (!(await getOtpService().checkSession(verification))) {
        setVerification(null);
        setOpen(true);
        return;
      }
      const file = await downloadFile(project, want, verification, contact);
      showToast(file ? `${file.name} is downloading` : 'This file is not available yet.');
    } catch {
      showToast('Download failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button {...props} onClick={start} disabled={busy} />
      {open ? (
        // Some buttons sit on dark photos or teal: the sheet must not inherit white text.
        <div className="contents text-on-surface">
          <DownloadSheet project={project} want={want} onClose={() => setOpen(false)} />
        </div>
      ) : null}
    </>
  );
}
