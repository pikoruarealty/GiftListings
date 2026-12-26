'use client';

import { useState } from 'react';
import { Check, Send } from 'lucide-react';
import {
  attribution,
  consentRecord,
  newContact,
  type LeadProject,
  type LeadUnit,
} from '@/components/lead/lead-record';
import { AgreedLine, ConsentFields, useConsent } from '@/components/lead/consent-fields';
import { CodeStep, LeadError } from '@/components/lead/lead-steps';
import { useVerifiedLead } from '@/components/lead/use-verified-lead';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/fields';
import { PhoneField, usePhone } from '@/components/ui/phone-field';
import { SelectField } from '@/components/ui/select-field';
import { Sheet } from '@/components/ui/sheet';
import { getLeadService } from '@/data/client';
import type { Contact } from '@/data/repositories/device-store';
import type { ConsentRecord, VerificationToken } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { formatPhone } from '@/lib/phone';
import { visitDays, type VisitDay, type VisitSlot } from '@/lib/visit-slots';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

const PASSED = 'That time is now too close. Please pick another.';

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
  const t = useT();
  const now = useNow();
  const days = now ? visitDays(now) : [];
  const lead = useVerifiedLead('site_visit');
  const [verification] = useVerification();
  const [contact, setContact] = useContact();
  const [editing, setEditing] = useState(false);

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [unitId, setUnitId] = useState(initialUnitId ?? '');
  const [name, setName] = useState(() => contact?.name ?? '');
  const phone = usePhone();
  const consent = useConsent(contact);
  const [tried, setTried] = useState(false);
  const [booked, setBooked] = useState<{ reference: string; when: string } | null>(null);

  // A visitor who has been through this before is not asked again.
  const known = !editing && verification && contact ? { verification, contact } : null;
  const askName = !known?.contact.name;

  // A choice that has since passed falls forward to the next one still open.
  const day = days.find((d) => d.date === date) ?? days[0];
  const slot = day?.slots.find((s) => s.time === time) ?? day?.slots[0];

  const stillOpen = (iso: string) =>
    visitDays(new Date()).some((d) => d.slots.some((s) => s.iso === iso));

  async function book(
    token: VerificationToken,
    choice: { day: VisitDay; slot: VisitSlot },
    given: Contact,
    marketing: ConsentRecord['marketing'],
  ): Promise<string | null> {
    if (!stillOpen(choice.slot.iso)) return PASSED;
    const unit = units.find((u) => u.id === unitId);
    const result = await getLeadService().requestSiteVisit({
      token,
      projectId: project.id,
      projectSlug: project.slug,
      projectName: project.name,
      configurationIds: unit ? [unit.id] : [],
      configurationLabels: unit ? [unit.label] : [],
      name: given.name ?? '',
      email: null,
      scheduledAt: choice.slot.iso,
      notes: null,
      consent: consentRecord('site_visit', given, marketing),
      attribution: attribution(),
    });
    setContact(given);
    setBooked({
      reference: result.reference,
      when: `${localWords(t(choice.day.label), t)}, ${choice.slot.label}`,
    });
    return null;
  }

  function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!day || !slot) return;
    if (askName && name.trim().length < 2) return;
    if (!known && (!phone.valid || !consent.agreed)) return;
    const fullName = known?.contact.name ?? name.trim();
    const given = known
      ? { ...known.contact, name: fullName }
      : newContact(fullName, { language: consent.language, offers: consent.offers });
    const marketing = known ? undefined : consent.marketing();
    const choice = { day, slot };
    lead.send(known?.verification.phoneE164 ?? phone.e164, (token) =>
      book(token, choice, given, marketing),
    );
  }

  return (
    <Sheet
      isOpen
      onOpenChange={(open) => (open ? null : onClose())}
      title={t(lead.step === 'done' ? 'Visit requested' : 'Book a site visit')}
      subtitle={project.name}
    >
      {lead.step === 'details' ? (
        <form onSubmit={submitDetails} noValidate className="flex flex-col gap-md">
          {day && slot ? (
            <div className="grid grid-cols-2 gap-sm">
              <SelectField
                label={t('Date')}
                value={day.date}
                onChange={(v) => {
                  setDate(v);
                  lead.setError(null);
                }}
                options={days.map((d) => ({
                  value: d.date,
                  label: localWords(t(d.label), t),
                }))}
              />
              <SelectField
                label={t('Time (India)')}
                value={slot.time}
                onChange={(v) => {
                  setTime(v);
                  lead.setError(null);
                }}
                options={day.slots.map((s) => ({ value: s.time, label: s.label }))}
              />
            </div>
          ) : null}
          {units.length ? (
            <SelectField
              label={t('Unit you want to see')}
              value={unitId}
              onChange={setUnitId}
              anyLabel={t('Not sure yet')}
              options={units.map((u) => ({ value: u.id, label: u.label }))}
            />
          ) : null}
          {askName ? (
            <TextField
              label={t('Your name')}
              value={name}
              onChange={setName}
              autoComplete="name"
              isRequired
              error={tried && name.trim().length < 2 ? t('Enter your name') : null}
            />
          ) : null}
          {known ? (
            <>
              <p className="text-body-md text-on-surface">
                {t('Booking as')} {known.contact.name ? `${known.contact.name}, ` : ''}
                <span className="whitespace-nowrap">
                  {formatPhone(known.verification.phoneE164)}
                </span>
              </p>
              <AgreedLine
                contact={known.contact}
                onChange={() => {
                  consent.revisit();
                  setEditing(true);
                }}
              />
            </>
          ) : (
            <>
              <PhoneField phone={phone} tried={tried} />
              <ConsentFields consent={consent} tried={tried} />
            </>
          )}
          <LeadError message={lead.error} />
          <Button type="submit" size="lg" fullWidth disabled={lead.busy || !slot}>
            <Send className="size-4" aria-hidden="true" />
            {t('Confirm visit')}
          </Button>
        </form>
      ) : null}

      {lead.step === 'code' ? (
        <CodeStep lead={lead} phone={formatPhone(phone.e164)} submitLabel={t('Verify and book')} />
      ) : null}

      {lead.step === 'done' && booked ? (
        <div className="flex flex-col gap-md">
          <p className="text-body-md text-on-surface">
            {t('You asked to visit on {when}. Our advisor will call to confirm.', {
              when: booked.when,
            })}
          </p>
          <p className="text-body-sm text-on-surface-variant">
            {t('Reference {code}', { code: booked.reference })}
          </p>
          <Button size="lg" fullWidth onClick={onClose}>
            <Check className="size-4" aria-hidden="true" />
            {t('Done')}
          </Button>
        </div>
      ) : null}
    </Sheet>
  );
}
