'use client';

import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { PhoneField, usePhone } from '@/components/ui/phone-field';
import type { Contact } from '@/data/repositories/device-store';
import type { ConsentRecord, VerificationToken } from '@/data/types';
import { formatPhone } from '@/lib/phone';
import { track } from '@/lib/analytics/track';
import { useT } from '@/i18n/t';
import { AgreedLine, ConsentFields, useConsent } from './consent-fields';
import { newContact } from './lead-record';
import { CodeStep, LeadError } from './lead-steps';
import { useVerifiedLead } from './use-verified-lead';

/** Mobile number, consent and code, then whatever is behind them. No other fields. */
export function LeadGate({
  submitLabel,
  onStart,
  open,
}: {
  /** The code step's button. */
  submitLabel: string;
  /** The form is in use: it must stay until it is done. */
  onStart: () => void;
  open: (
    token: VerificationToken,
    contact: Contact,
    marketing?: ConsentRecord['marketing'],
  ) => Promise<void>;
}) {
  const t = useT();
  const [verification] = useVerification();
  const [contact, setContact] = useContact();
  const lead = useVerifiedLead('enquiry');
  const phone = usePhone();
  const consent = useConsent(contact);
  const [editing, setEditing] = useState(false);
  const [tried, setTried] = useState(false);
  // The project is the one in the address.
  useEffect(() => track('form', { action: 'document' }), []);
  // Not asked again for the same number; a new number is asked.
  const known = !editing && contact && verification?.phoneE164 === phone.e164 ? contact : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!phone.valid || !(known || consent.agreed)) return;
    onStart();
    const given =
      known ??
      newContact(contact?.name ?? null, { language: consent.language, offers: consent.offers });
    const marketing = known ? undefined : consent.marketing();
    lead.send(phone.e164, async (token: VerificationToken) => {
      await open(token, given, marketing);
      setContact(given);
      return null;
    });
  }

  return (
    <div className="mx-auto w-full max-w-[28rem] rounded-lg border border-outline-variant bg-surface-container-lowest p-lg">
      {lead.step === 'code' ? (
        <CodeStep lead={lead} phone={formatPhone(phone.e164)} submitLabel={t(submitLabel)} />
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-md">
          <PhoneField phone={phone} tried={tried} />
          {known ? (
            <AgreedLine
              contact={known}
              onChange={() => {
                consent.revisit();
                setEditing(true);
              }}
            />
          ) : (
            <ConsentFields consent={consent} tried={tried} />
          )}
          <LeadError message={lead.error} />
          <Button type="submit" size="lg" fullWidth disabled={lead.busy}>
            <Eye className="size-4" aria-hidden="true" />
            {t(lead.busy ? 'Please wait' : 'View')}
          </Button>
        </form>
      )}
    </div>
  );
}
