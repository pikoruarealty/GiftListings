'use client';

import { useState } from 'react';
import { ArrowLeft, Check, Send } from 'lucide-react';
import { useVerification } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { CheckboxField, PhoneField, phoneError, TextField } from '@/components/ui/fields';
import { SelectField } from '@/components/ui/select-field';
import { Sheet } from '@/components/ui/sheet';
import { getLeadService, getOtpService } from '@/data/client';
import type { Attribution, VerificationToken } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { CONSENT, CONSENT_VERSION } from '@/lib/config/consent';
import { isValidIndianMobile, toE164India } from '@/lib/format';
import { visitDays, type VisitDay, type VisitSlot } from '@/lib/visit-slots';

export interface LeadProject {
  id: string;
  slug: string;
  name: string;
}

export interface LeadUnit {
  id: string;
  label: string;
}

const PASSED = 'That time is now too close. Please pick another.';

const VERIFY_ERROR = {
  wrong_code: 'That code is not right. Check it and try again.',
  expired: 'This code has expired. Go back and ask for a new one.',
  too_many_attempts: 'Too many attempts. Go back and ask for a new code.',
} as const;

function attribution(): Attribution {
  const q = new URLSearchParams(window.location.search);
  return {
    utmSource: q.get('utm_source') ?? undefined,
    utmMedium: q.get('utm_medium') ?? undefined,
    utmCampaign: q.get('utm_campaign') ?? undefined,
    utmContent: q.get('utm_content') ?? undefined,
    landingUrl: window.location.href,
    referrer: document.referrer || undefined,
  };
}

/** Pick a time, give a name and number, confirm the number. Loaded on first open. */
export default function SiteVisitSheet({
  project,
  units,
  initialUnitId,
  onClose,
}: {
  project: LeadProject;
  units: LeadUnit[];
  initialUnitId?: string;
  onClose: () => void;
}) {
  const now = useNow();
  const days = now ? visitDays(now) : [];
  const [verification, setVerification] = useVerification();

  const [step, setStep] = useState<'details' | 'code' | 'done'>('details');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [unitId, setUnitId] = useState(initialUnitId ?? '');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [tried, setTried] = useState(false);
  const [code, setCode] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [booked, setBooked] = useState<{ reference: string; when: string } | null>(null);
  const [wanted, setWanted] = useState<{ day: VisitDay; slot: VisitSlot } | null>(null);

  // A choice that has since passed falls forward to the next one still open.
  const day = days.find((d) => d.date === date) ?? days[0];
  const slot = day?.slots.find((s) => s.time === time) ?? day?.slots[0];

  const stillOpen = (iso: string) =>
    visitDays(new Date()).some((d) => d.slots.some((s) => s.iso === iso));

  async function book(token: VerificationToken, choice: { day: VisitDay; slot: VisitSlot }) {
    if (!stillOpen(choice.slot.iso)) {
      setStep('details');
      setError(PASSED);
      return;
    }
    const unit = units.find((u) => u.id === unitId);
    const result = await getLeadService().requestSiteVisit({
      token,
      projectId: project.id,
      projectSlug: project.slug,
      projectName: project.name,
      configurationIds: unit ? [unit.id] : [],
      configurationLabels: unit ? [unit.label] : [],
      name: name.trim(),
      email: null,
      scheduledAt: choice.slot.iso,
      notes: null,
      consent: {
        purpose: 'site_visit',
        consentTextVersion: CONSENT_VERSION,
        acceptedAt: new Date().toISOString(),
        pageUrl: window.location.href,
      },
      attribution: attribution(),
    });
    setBooked({
      reference: result.reference,
      when: `${choice.day.label}, ${choice.slot.label}`,
    });
    setStep('done');
  }

  /** Runs one request at a time and reports a failure instead of losing it. */
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch {
      setError('Something went wrong. Please try again, or call us.');
    } finally {
      setBusy(false);
    }
  }

  function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!day || !slot || name.trim().length < 2 || !isValidIndianMobile(phone) || !agreed) return;
    const choice = { day, slot };
    setWanted(choice);
    const phoneE164 = toE164India(phone);
    void run(async () => {
      // A number already confirmed on this device is not asked again.
      if (
        verification?.phoneE164 === phoneE164 &&
        new Date(verification.expiresAt).getTime() > Date.now()
      ) {
        await book(verification, choice);
        return;
      }
      const challenge = await getOtpService().requestOtp({ phoneE164, purpose: 'site_visit' });
      setChallengeId(challenge.challengeId);
      setCode('');
      setStep('code');
    });
  }

  function submitCode(e: React.FormEvent) {
    e.preventDefault();
    if (!wanted) return;
    void run(async () => {
      const result = await getOtpService().verifyOtp({ challengeId, code });
      if (!result.ok) {
        setError(VERIFY_ERROR[result.reason]);
        return;
      }
      setVerification(result.token);
      await book(result.token, wanted);
    });
  }

  const alert = error ? (
    <p role="alert" className="text-body-sm text-danger">
      {error}
    </p>
  ) : null;

  return (
    <Sheet
      isOpen
      onOpenChange={(open) => (open ? null : onClose())}
      title={step === 'done' ? 'Visit requested' : 'Book a site visit'}
      subtitle={project.name}
    >
      {step === 'details' ? (
        <form onSubmit={submitDetails} noValidate className="flex flex-col gap-md">
          {day && slot ? (
            <div className="grid grid-cols-2 gap-sm">
              <SelectField
                label="Date"
                value={day.date}
                onChange={(v) => {
                  setDate(v);
                  setError(null);
                }}
                options={days.map((d) => ({ value: d.date, label: d.label }))}
              />
              <SelectField
                label="Time (India)"
                value={slot.time}
                onChange={(v) => {
                  setTime(v);
                  setError(null);
                }}
                options={day.slots.map((s) => ({ value: s.time, label: s.label }))}
              />
            </div>
          ) : null}
          {units.length ? (
            <SelectField
              label="Unit you want to see"
              value={unitId}
              onChange={setUnitId}
              anyLabel="Not sure yet"
              options={units.map((u) => ({ value: u.id, label: u.label }))}
            />
          ) : null}
          <TextField
            label="Your name"
            value={name}
            onChange={setName}
            autoComplete="name"
            isRequired
            error={tried && name.trim().length < 2 ? 'Enter your name' : null}
          />
          <PhoneField
            value={phone}
            onChange={setPhone}
            error={tried && !phone ? 'Enter your mobile number' : phoneError(phone, tried)}
          />
          <CheckboxField
            label={CONSENT.siteVisitCheckbox}
            checked={agreed}
            onChange={setAgreed}
            error={tried && !agreed ? 'Please tick this box to continue' : null}
          />
          <p className="text-label-md text-on-surface-variant">{CONSENT.dataUseNote}</p>
          {alert}
          <Button type="submit" size="lg" fullWidth disabled={busy || !slot}>
            <Send className="size-4" aria-hidden="true" />
            Confirm visit
          </Button>
        </form>
      ) : null}

      {step === 'code' ? (
        <form onSubmit={submitCode} noValidate className="flex flex-col gap-md">
          <p className="text-body-md text-on-surface">Enter the 6-digit code for +91 {phone}.</p>
          <TextField
            label="Code"
            value={code}
            onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            autoComplete="one-time-code"
            isRequired
          />
          {alert}
          <Button type="submit" size="lg" fullWidth disabled={busy || code.length !== 6}>
            <Check className="size-4" aria-hidden="true" />
            Verify and book
          </Button>
          <Button variant="tertiary" onClick={() => setStep('details')}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Change details
          </Button>
        </form>
      ) : null}

      {step === 'done' && booked ? (
        <div className="flex flex-col gap-md">
          <p className="text-body-md text-on-surface">
            You asked to visit on <strong>{booked.when}</strong>. Our advisor will call to confirm.
          </p>
          <p className="text-body-sm text-on-surface-variant">Reference {booked.reference}</p>
          <Button size="lg" fullWidth onClick={onClose}>
            <Check className="size-4" aria-hidden="true" />
            Done
          </Button>
        </div>
      ) : null}
    </Sheet>
  );
}
