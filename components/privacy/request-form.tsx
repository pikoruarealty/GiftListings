'use client';

/** One form for every request: what is asked, and what it needs. */
import { useState } from 'react';
import { Send } from 'lucide-react';
import { useContact } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { CheckboxField, TextAreaField, TextField } from '@/components/ui/fields';
import { SelectField } from '@/components/ui/select-field';
import { getPrivacyService } from '@/data/client';
import type { PrivacyKind, PrivacyRequest, VerificationToken } from '@/data/types';
import { PRIVACY } from '@/lib/config/privacy';
import { KIND_LABEL } from './your-data';
import { useT } from '@/i18n/t';

const HELP: Record<PrivacyKind, string> = {
  access: 'We will send you what we hold.',
  correction: 'Tell us what is wrong and what it should be.',
  erasure:
    'We stop using and contacting you at once. The law asks us to keep records for {months} months from your last contact; then they are removed.',
  withdraw: 'We stop contacting you. Ask again any time by sending a new enquiry.',
  nominee:
    'Someone who may use these rights for you if you die or cannot act: give their name, relation and number, with their permission.',
  grievance: 'Say what went wrong.',
};

/** Requests that say something in words. */
const NEEDS_WORDS: PrivacyKind[] = ['correction', 'nominee', 'grievance'];

export default function RequestForm({
  token,
  data,
  onSent,
}: {
  token: VerificationToken;
  data: { name: string | null; email: string | null } | null;
  onSent: (request: PrivacyRequest) => void;
}) {
  const t = useT();
  const [, setContact] = useContact();
  const [kind, setKind] = useState<PrivacyKind>('access');
  const [details, setDetails] = useState('');
  const [name, setName] = useState(data?.name ?? '');
  const [email, setEmail] = useState(data?.email ?? '');
  const [sure, setSure] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [corrected, setCorrected] = useState(false);
  // A proven number corrects its own name and email; anything else is described.
  const direct = kind === 'correction' && data !== null;
  const needsWords = NEEDS_WORDS.includes(kind) && !direct;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    setError(null);
    setCorrected(false);
    if (needsWords && !details.trim()) return;
    if (kind === 'erasure' && !sure) return;
    setBusy(true);
    try {
      const service = getPrivacyService();
      if (direct) {
        if (!(await service.correct(token, name, email))) throw new Error('refused');
        setCorrected(true);
        return;
      }
      const request = await service.file(token, kind, details);
      if (!request) throw new Error('no store');
      // Contact has stopped, so the next form asks again rather than assuming agreement.
      if (kind === 'withdraw' || kind === 'erasure') setContact(null);
      setDetails('');
      setTried(false);
      onSent(request);
    } catch {
      setError('This could not be sent. Check the details, or call us.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-[32rem] flex-col gap-md">
      <SelectField
        label={t('I want to')}
        value={kind}
        onChange={(v) => {
          setKind(v as PrivacyKind);
          setTried(false);
          setCorrected(false);
        }}
        options={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label: t(label) }))}
      />
      <p className="text-body-sm text-on-surface-variant">
        {t(HELP[kind], { months: PRIVACY.minimumMonths })}
      </p>
      {direct ? (
        <>
          <TextField label={t('Name')} value={name} onChange={setName} autoComplete="name" />
          <TextField
            label={t('Email')}
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            isOptional
          />
        </>
      ) : (
        <TextAreaField
          label={t(needsWords ? 'Details' : 'Anything to add (optional)')}
          value={details}
          onChange={setDetails}
          error={tried && needsWords && !details.trim() ? t('Please add a few words') : null}
        />
      )}
      {kind === 'erasure' ? (
        <CheckboxField
          label={t('Delete what you hold about me')}
          checked={sure}
          onChange={setSure}
          error={tried && !sure ? t('Please tick this box to continue') : null}
        />
      ) : null}
      {error ? (
        <p role="alert" className="text-body-sm text-danger">
          {t(error)}
        </p>
      ) : null}
      {corrected ? (
        <p role="status" className="text-body-sm text-on-surface">
          {t('Saved.')}
        </p>
      ) : null}
      <Button type="submit" className="self-start" disabled={busy}>
        <Send className="size-4" aria-hidden="true" />
        {t(direct ? 'Save' : 'Send request')}
      </Button>
    </form>
  );
}
