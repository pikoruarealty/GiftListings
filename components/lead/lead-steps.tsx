'use client';

import { ArrowLeft, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/fields';
import type { VerifiedLead } from './use-verified-lead';

/** The parts of a lead form that look the same everywhere. */

export function LeadError({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="text-body-sm text-danger">
      {message}
    </p>
  ) : null;
}

export function CodeStep({
  lead,
  phone,
  submitLabel,
}: {
  lead: VerifiedLead;
  phone: string;
  submitLabel: string;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        lead.verify();
      }}
      noValidate
      className="flex flex-col gap-md"
    >
      <p className="text-body-md text-on-surface">
        Enter the 6-digit code for {phone}. PIKORUA Realty sends it by WhatsApp or SMS.
      </p>
      <TextField
        label="Code"
        value={lead.code}
        onChange={(v) => lead.setCode(v.replace(/\D/g, '').slice(0, 6))}
        autoComplete="one-time-code"
        isRequired
      />
      <LeadError message={lead.error} />
      <Button type="submit" size="lg" fullWidth disabled={lead.busy || lead.code.length !== 6}>
        <Check className="size-4" aria-hidden="true" />
        {submitLabel}
      </Button>
      <Button variant="tertiary" onClick={lead.back}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Change details
      </Button>
    </form>
  );
}
