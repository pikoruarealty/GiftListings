'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { LeadError } from '@/components/lead/lead-steps';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { getLeadService } from '@/data/client';
import type { EnquiryRecord, VerificationToken } from '@/data/types';
import { enquirySummary } from '@/lib/enquiry';
import { useT } from '@/i18n/t';

/** Takes back a quotation or virtual tour request. Loaded on first open. */
export default function CancelRequestSheet({
  request,
  token,
  onClose,
  onCancelled,
}: {
  request: EnquiryRecord;
  token: VerificationToken;
  onClose: () => void;
  onCancelled: () => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      if (await getLeadService().cancelEnquiry(token, request.id)) onCancelled();
      else setError('This request can no longer be cancelled. Please call us.');
    } catch {
      setError('Something went wrong. Please try again, or call us.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      isOpen
      short
      onOpenChange={(open) => (open ? null : onClose())}
      title={t('Cancel request')}
      subtitle={request.projectName}
    >
      <div className="flex flex-col gap-md">
        <p className="text-body-md text-on-surface">{enquirySummary(request, t)}</p>
        <LeadError message={error} />
        <Button size="lg" fullWidth disabled={busy} onClick={cancel}>
          <X className="size-4" aria-hidden="true" />
          {t('Cancel request')}
        </Button>
      </div>
    </Sheet>
  );
}
