'use client';

/** Ask for the newsletter: an address, a tick, then the link in the email. */
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Mail } from 'lucide-react';
import { LeadError } from '@/components/lead/lead-steps';
import { Button } from '@/components/ui/button';
import { CheckboxField, TextField } from '@/components/ui/fields';
import { subscribeAction } from '@/data/newsletter-actions';
import { Link } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import {
  isLanguage,
  NEWSLETTER_CONSENT_VERSION,
  newsletterWording,
  type Language,
} from '@/lib/config/consent';

export function SignupForm() {
  const t = useT();
  const locale = useLocale();
  const language: Language = isLanguage(locale) ? locale : 'en';
  const wording = newsletterWording(language);
  const [email, setEmail] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!agreed) return;
    setBusy(true);
    setProblem(null);
    try {
      const found = await subscribeAction(email, {
        language,
        consentVersion: NEWSLETTER_CONSENT_VERSION,
        pageUrl: window.location.pathname,
      });
      setProblem(found);
      setSent(!found);
    } catch {
      setProblem('Something went wrong. Please try again, or call us.');
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <p className="text-title-sm text-on-surface" role="status">
        {t('Check your email and use the link to start the newsletter.')}
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-[32rem] flex-col gap-md">
      <TextField
        label={t('Email')}
        type="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
        error={tried && !email.includes('@') ? t('Enter a valid email address') : null}
        isRequired
      />
      <CheckboxField
        label={wording.email}
        checked={agreed}
        onChange={setAgreed}
        error={tried && !agreed ? t('Please tick this box to continue') : null}
      />
      <p className="text-label-md text-on-surface-variant">
        {wording.notice}{' '}
        <Link href="/legal/privacy" target="_blank" className="text-primary underline">
          {t('Privacy policy')}
          <span className="sr-only"> ({t('opens in a new tab')})</span>
        </Link>
      </p>
      <LeadError message={problem} />
      <div>
        <Button type="submit" size="lg" disabled={busy}>
          <Mail className="size-4" aria-hidden="true" />
          {t('Email me the link')}
        </Button>
      </div>
    </form>
  );
}
