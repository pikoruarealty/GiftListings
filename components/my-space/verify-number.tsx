'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { CodeStep, LeadError } from '@/components/lead/lead-steps';
import { useVerifiedLead } from '@/components/lead/use-verified-lead';
import { Button } from '@/components/ui/button';
import { PhoneField, phoneError } from '@/components/ui/fields';
import { isValidIndianMobile, toE164India } from '@/lib/format';

/** Confirm a number to see what was asked for with it. Nothing is sent to anyone. */
export default function VerifyNumber() {
  const lead = useVerifiedLead('my_enquiries');
  const [phone, setPhone] = useState('');
  const [tried, setTried] = useState(false);

  if (lead.step === 'code') {
    return <CodeStep lead={lead} phone={phone} submitLabel="Verify and show" />;
  }
  return (
    <form
      noValidate
      className="flex max-w-[24rem] flex-col gap-md"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (isValidIndianMobile(phone)) lead.send(toE164India(phone), async () => null);
      }}
    >
      <PhoneField
        value={phone}
        onChange={setPhone}
        error={tried && !phone ? 'Enter your mobile number' : phoneError(phone, tried)}
      />
      <LeadError message={lead.error} />
      <Button type="submit" fullWidth disabled={lead.busy}>
        <Search className="size-4" aria-hidden="true" />
        Show my enquiries
      </Button>
    </form>
  );
}
