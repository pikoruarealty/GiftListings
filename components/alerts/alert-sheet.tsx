'use client';

/**
 * Set an alert on WhatsApp (number, tick, code) or by email (address, tick, then the link in the
 * email). Its consent wording is its own (lib/config/consent).
 */
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Check, Mail, Send } from 'lucide-react';
import { CodeStep, LeadError } from '@/components/lead/lead-steps';
import { useVerifiedLead } from '@/components/lead/use-verified-lead';
import { Button } from '@/components/ui/button';
import { CheckboxField, TextField } from '@/components/ui/fields';
import { PhoneField, usePhone } from '@/components/ui/phone-field';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Sheet } from '@/components/ui/sheet';
import { emailAlertAction, whatsAppAlertAction, type AlertInput } from '@/data/alert-actions';
import { Link } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import type { AlertChannels } from '@/lib/alerts/config';
import {
  ALERT_CONSENT_VERSION,
  alertWording,
  isLanguage,
  type Language,
} from '@/lib/config/consent';
import { formatPhone } from '@/lib/phone';

type Channel = 'whatsapp' | 'email';

export default function AlertSheet({
  query,
  channels,
  onClose,
}: {
  query: string;
  channels: AlertChannels;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const language: Language = isLanguage(locale) ? locale : 'en';
  const wording = alertWording(language);
  const [channel, setChannel] = useState<Channel>(channels.whatsapp ? 'whatsapp' : 'email');
  const [agreed, setAgreed] = useState(false);
  const [tried, setTried] = useState(false);
  const phone = usePhone();
  const [email, setEmail] = useState('');
  const lead = useVerifiedLead('whatsapp_updates');
  const [mailed, setMailed] = useState(false);
  const [mailing, setMailing] = useState(false);
  const [mailError, setMailError] = useState<string | null>(null);

  const input = (): AlertInput => ({
    query,
    language,
    consentVersion: ALERT_CONSENT_VERSION,
    pageUrl: window.location.pathname + window.location.search,
  });

  const pick = (next: Channel) => {
    setChannel(next);
    setAgreed(false);
    setTried(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!agreed) return;
    if (channel === 'whatsapp') {
      if (phone.valid) lead.send(phone.e164, (token) => whatsAppAlertAction(token, input()));
      return;
    }
    setMailing(true);
    setMailError(null);
    try {
      const problem = await emailAlertAction(email, input());
      setMailError(problem);
      setMailed(!problem);
    } catch {
      setMailError('Something went wrong. Please try again, or call us.');
    } finally {
      setMailing(false);
    }
  };

  const done = channel === 'whatsapp' ? lead.step === 'done' : mailed;

  return (
    <Sheet isOpen onOpenChange={(v) => !v && onClose()} title={t('Get alerts')}>
      {done ? (
        <div className="flex flex-col gap-md" aria-live="polite">
          <p className="text-body-md text-on-surface">
            {channel === 'whatsapp'
              ? t('Your alert is on. We will write on WhatsApp when something new matches.')
              : t('Check your email and use the link to start the alerts.')}
          </p>
          <Button onClick={onClose} size="lg" fullWidth>
            <Check className="size-4" aria-hidden="true" />
            {t('Done')}
          </Button>
        </div>
      ) : channel === 'whatsapp' && lead.step === 'code' ? (
        <CodeStep lead={lead} phone={formatPhone(phone.e164)} submitLabel={t('Set the alert')} />
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-md">
          {channels.whatsapp && channels.email ? (
            <SegmentedControl<Channel>
              label={t('Send alerts by')}
              className="flex w-full"
              value={channel}
              onChange={pick}
              options={[
                { value: 'whatsapp', label: 'WhatsApp' },
                { value: 'email', label: t('Email') },
              ]}
            />
          ) : null}
          {channel === 'whatsapp' ? (
            <PhoneField phone={phone} tried={tried} label={t('WhatsApp number')} />
          ) : (
            <TextField
              label={t('Email')}
              type="email"
              autoComplete="email"
              value={email}
              onChange={setEmail}
              error={tried && !email.includes('@') ? t('Enter a valid email address') : null}
              isRequired
            />
          )}
          <CheckboxField
            label={channel === 'whatsapp' ? wording.whatsapp : wording.email}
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
          <p className="text-label-md text-on-surface-variant">
            {t('A new alert replaces any earlier one on the same number or email.')}
          </p>
          <LeadError message={channel === 'whatsapp' ? lead.error : mailError} />
          <Button type="submit" size="lg" fullWidth disabled={lead.busy || mailing}>
            {channel === 'whatsapp' ? (
              <Send className="size-4" aria-hidden="true" />
            ) : (
              <Mail className="size-4" aria-hidden="true" />
            )}
            {channel === 'whatsapp' ? t('Send code') : t('Email me the link')}
          </Button>
        </form>
      )}
    </Sheet>
  );
}
