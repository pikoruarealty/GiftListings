'use client';

import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { Search } from 'lucide-react';
import { CodeStep, LeadError } from '@/components/lead/lead-steps';
import { useVerifiedLead } from '@/components/lead/use-verified-lead';
import { Button } from '@/components/ui/button';
import { PhoneField, usePhone } from '@/components/ui/phone-field';
import { formatPhone } from '@/lib/phone';
import { useT } from '@/i18n/t';

/** Confirm a number to see what belongs to it. Nothing is sent to anyone. */
export default function VerifyNumber({
  submit = 'Show my enquiries',
  verify = 'Verify and show',
  note = 'We use your number only to send the code and to show what was asked with it.',
}: {
  submit?: string;
  verify?: string;
  note?: string;
} = {}) {
  const t = useT();
  const lead = useVerifiedLead('my_enquiries');
  const phone = usePhone();
  const [tried, setTried] = useState(false);

  if (lead.step === 'code') {
    return <CodeStep lead={lead} phone={formatPhone(phone.e164)} submitLabel={t(verify)} />;
  }
  return (
    <form
      noValidate
      className="flex max-w-[24rem] flex-col gap-md"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (phone.valid) lead.send(phone.e164, async () => null);
      }}
    >
      <PhoneField phone={phone} tried={tried} />
      <p className="text-label-md text-on-surface-variant">
        {t(note)}{' '}
        <Link href="/legal/privacy" className="text-primary underline">
          {t('Privacy policy')}
        </Link>
      </p>
      <LeadError message={lead.error} />
      <Button type="submit" fullWidth disabled={lead.busy}>
        <Search className="size-4" aria-hidden="true" />
        {t(submit)}
      </Button>
    </form>
  );
}
