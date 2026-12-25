'use client';

/**
 * The notice and the two ticks every lead form shows someone who has not agreed yet: one the
 * request needs, one for anything more. Neither is ticked for them. Wording: lib/config/consent.
 */
import { useState } from 'react';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/fields';
import { SelectField } from '@/components/ui/select-field';
import type { Contact } from '@/data/repositories/device-store';
import type { ConsentRecord } from '@/data/types';
import { isLanguage, LANGUAGES, wording, type Language } from '@/lib/config/consent';
import { formatIndiaDateTime } from '@/lib/format';

export function useConsent(saved: Contact | null) {
  const [agreed, setAgreed] = useState(false);
  const [offers, setOffers] = useState(false);
  const [language, setLanguage] = useState<Language>(saved?.language ?? 'en');
  return {
    agreed,
    setAgreed,
    offers,
    setOffers,
    language,
    setLanguage,
    /** Shows someone their own earlier choice to change it. */
    revisit: () => setOffers(saved?.offers ?? false),
    /** What to record about the optional tick. */
    marketing: (): ConsentRecord['marketing'] =>
      offers ? 'granted' : saved?.offers ? 'withdrawn' : undefined,
  };
}

export type Consent = ReturnType<typeof useConsent>;

/** Opens beside the form, so what was typed is not lost. */
function NoticeLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      target="_blank"
      className="inline-flex min-h-[44px] items-center text-primary underline"
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </Link>
  );
}

export function ConsentNotice({ language = 'en' }: { language?: Language }) {
  const text = wording(language);
  return (
    <div lang={language} className="text-label-md text-on-surface-variant">
      <p>{text.notice}</p>
      <p className="flex flex-wrap gap-x-lg">
        <NoticeLink href="/legal/privacy">{text.privacyLink}</NoticeLink>
        <NoticeLink href="/your-data">{text.dataLink}</NoticeLink>
      </p>
    </div>
  );
}

export function ConsentFields({ consent, tried }: { consent: Consent; tried: boolean }) {
  const text = wording(consent.language);
  return (
    <div className="flex flex-col gap-sm">
      <SelectField
        label="Read this in"
        value={consent.language}
        onChange={(v) => isLanguage(v) && consent.setLanguage(v)}
        options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))}
        className="max-w-[12rem]"
      />
      <div lang={consent.language} className="flex flex-col gap-sm">
        <CheckboxField
          label={text.contact}
          checked={consent.agreed}
          onChange={consent.setAgreed}
          error={tried && !consent.agreed ? 'Please tick this box to continue' : null}
        />
        <CheckboxField label={text.offers} checked={consent.offers} onChange={consent.setOffers} />
      </div>
      <ConsentNotice language={consent.language} />
    </div>
  );
}

/** For someone who has agreed before: when, and the way to change it. */
export function AgreedLine({ contact, onChange }: { contact: Contact; onChange: () => void }) {
  return (
    <div className="flex items-center justify-between gap-sm">
      <p className="min-w-0 text-label-md text-on-surface-variant">
        You agreed on {formatIndiaDateTime(contact.consentAt).split(',')[0]} to be contacted
        {contact.offers ? ', also about offers' : ''}.
      </p>
      <Button variant="tertiary" className="px-sm" onClick={onChange}>
        <Pencil className="size-4" aria-hidden="true" />
        Change
      </Button>
    </div>
  );
}
