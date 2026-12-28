'use client';

/**
 * The notice and the two ticks every lead form shows someone who has not agreed yet: one the
 * request needs, one for anything more. Neither is ticked for them. Wording: lib/config/consent.
 */
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/fields';
import { SelectField } from '@/components/ui/select-field';
import type { Contact } from '@/data/repositories/device-store';
import type { ConsentRecord } from '@/data/types';
import { isLanguage, LANGUAGES, wording, type Language } from '@/lib/config/consent';
import { formatIndiaDateTime } from '@/lib/format';
import { useT } from '@/i18n/t';
import { useLocale } from 'next-intl';
import { localWords } from '@/i18n/words';

export function useConsent(saved: Contact | null) {
  const [agreed, setAgreed] = useState(false);
  const [offers, setOffers] = useState(false);
  const locale = useLocale();
  // The wording starts in the language the site is being read in.
  const [language, setLanguage] = useState<Language>(
    saved?.language ?? (isLanguage(locale) ? locale : 'en'),
  );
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
  const t = useT();
  return (
    <Link
      href={href}
      target="_blank"
      className="inline-flex min-h-[44px] items-center text-primary underline"
    >
      {children}
      <span className="sr-only"> ({t('opens in a new tab')})</span>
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
  const t = useT();
  const text = wording(consent.language);
  return (
    <div className="flex flex-col gap-sm">
      <SelectField
        label={t('Read this in')}
        value={consent.language}
        onChange={(v) => isLanguage(v) && consent.setLanguage(v)}
        options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))}
        className="flex-row items-center justify-between border-t border-outline-variant pt-md [&_select]:w-auto"
      />
      <div lang={consent.language} className="flex flex-col gap-sm">
        <CheckboxField
          label={text.contact}
          checked={consent.agreed}
          onChange={consent.setAgreed}
          error={tried && !consent.agreed ? t('Please tick this box to continue') : null}
        />
        <CheckboxField label={text.offers} checked={consent.offers} onChange={consent.setOffers} />
      </div>
      <ConsentNotice language={consent.language} />
    </div>
  );
}

/** For someone who has agreed before: when, and the way to change it. */
export function AgreedLine({ contact, onChange }: { contact: Contact; onChange: () => void }) {
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-sm">
      <p className="min-w-0 text-label-md text-on-surface-variant">
        {t(
          contact.offers
            ? 'You agreed on {date} to be contacted, also about offers.'
            : 'You agreed on {date} to be contacted.',
          { date: localWords(formatIndiaDateTime(contact.consentAt).split(',')[0]!, t) },
        )}
      </p>
      <Button variant="tertiary" className="px-sm" onClick={onChange}>
        <Pencil className="size-4" aria-hidden="true" />
        {t('Change')}
      </Button>
    </div>
  );
}
