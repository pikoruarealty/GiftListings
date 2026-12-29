'use client';

/**
 * Follow one project on WhatsApp (number, tick, code) or by email (address, tick, then the link
 * in the email), choosing what to hear about. Its consent wording is its own (lib/config/consent).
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
import { emailFollowAction, whatsAppFollowAction, type FollowInput } from '@/data/follow-actions';
import type { FollowTopic } from '@/data/types';
import { Link } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import type { AlertChannels } from '@/lib/alerts/config';
import {
  FOLLOW_CONSENT_VERSION,
  followWording,
  isLanguage,
  type Language,
} from '@/lib/config/consent';
import { formatPhone } from '@/lib/phone';
import { TOPIC_NAME } from '@/lib/updates/message';

type Channel = 'whatsapp' | 'email';
const TOPICS: FollowTopic[] = ['construction', 'price', 'rent'];

export default function FollowSheet({
  project,
  channels,
  onClose,
}: {
  project: { slug: string; name: string };
  channels: AlertChannels;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const language: Language = isLanguage(locale) ? locale : 'en';
  const wording = followWording(language);
  const [channel, setChannel] = useState<Channel>(channels.whatsapp ? 'whatsapp' : 'email');
  const [topics, setTopics] = useState<FollowTopic[]>(TOPICS);
  const [agreed, setAgreed] = useState(false);
  const [tried, setTried] = useState(false);
  const phone = usePhone();
  const [email, setEmail] = useState('');
  const lead = useVerifiedLead('whatsapp_updates');
  const [mailed, setMailed] = useState(false);
  const [mailing, setMailing] = useState(false);
  const [mailError, setMailError] = useState<string | null>(null);

  const input = (): FollowInput => ({
    slug: project.slug,
    topics,
    language,
    consentVersion: FOLLOW_CONSENT_VERSION,
    pageUrl: window.location.pathname + window.location.search,
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!agreed || !topics.length) return;
    if (channel === 'whatsapp') {
      if (phone.valid) lead.send(phone.e164, (token) => whatsAppFollowAction(token, input()));
      return;
    }
    setMailing(true);
    setMailError(null);
    try {
      const problem = await emailFollowAction(email, input());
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
    <Sheet isOpen onOpenChange={(v) => !v && onClose()} title={t('Get updates')}>
      {done ? (
        <div className="flex flex-col gap-md" aria-live="polite">
          <p className="text-body-md text-on-surface">
            {channel === 'whatsapp'
              ? t('You are following {project}. We will write on WhatsApp when there is news.', {
                  project: project.name,
                })
              : t('Check your email and use the link to start the updates.')}
          </p>
          <Button onClick={onClose} size="lg" fullWidth>
            <Check className="size-4" aria-hidden="true" />
            {t('Done')}
          </Button>
        </div>
      ) : channel === 'whatsapp' && lead.step === 'code' ? (
        <CodeStep lead={lead} phone={formatPhone(phone.e164)} submitLabel={t('Get updates')} />
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-md">
          <fieldset className="flex flex-col gap-xs">
            <legend className="mb-xs text-label-md text-on-surface-variant">
              {t('Tell me about')}
            </legend>
            {TOPICS.map((topic) => (
              <CheckboxField
                key={topic}
                label={t(TOPIC_NAME[topic])}
                checked={topics.includes(topic)}
                onChange={(on) =>
                  setTopics((now) => (on ? [...now, topic] : now.filter((x) => x !== topic)))
                }
              />
            ))}
            {tried && !topics.length ? (
              <p role="alert" className="text-body-sm text-danger">
                {t('Choose at least one')}
              </p>
            ) : null}
          </fieldset>
          {channels.whatsapp && channels.email ? (
            <SegmentedControl<Channel>
              label={t('Send updates by')}
              className="flex w-full"
              value={channel}
              onChange={(next) => {
                setChannel(next);
                setAgreed(false);
                setTried(false);
              }}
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
