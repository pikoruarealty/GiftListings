'use client';

import { useEffect, useState } from 'react';
import { Check, Send } from 'lucide-react';
import {
  attribution,
  consentRecord,
  type LeadProject,
  type LeadUnit,
} from '@/components/lead/lead-record';
import { CodeStep, LeadError } from '@/components/lead/lead-steps';
import { PersonFields, usePerson, type Person } from '@/components/lead/person-fields';
import { useVerifiedLead } from '@/components/lead/use-verified-lead';
import { VisitTimeFields } from '@/components/lead/visit-time-fields';
import { Button } from '@/components/ui/button';
import { SelectField } from '@/components/ui/select-field';
import { Sheet } from '@/components/ui/sheet';
import { getLeadService } from '@/data/client';
import type { VerificationToken } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { formatPhone } from '@/lib/phone';
import { offeredDays, type VisitDay, type VisitSlot } from '@/lib/visit-slots';
import { track } from '@/lib/analytics/track';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';

const PASSED = 'That time is now too close. Please pick another.';

/** Pick a time, give a name and number, confirm the number. Loaded on first open. */
export default function SiteVisitSheet({
  project,
  units,
  initialUnitId,
  crmSlots,
  onClose,
}: {
  project: LeadProject;
  units: LeadUnit[];
  initialUnitId?: string;
  /** The CRM's visit times; null when our own hours apply. */
  crmSlots: string[] | null;
  onClose: () => void;
}) {
  const t = useT();
  const now = useNow();
  const days = now ? offeredDays(now, crmSlots) : [];
  const lead = useVerifiedLead('site_visit');
  const person = usePerson();
  useEffect(() => track('form', { item: project.slug, action: 'site_visit' }), [project.slug]);

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [unitId, setUnitId] = useState(initialUnitId ?? '');
  const [booked, setBooked] = useState<{ reference: string; when: string } | null>(null);

  // A choice that has since passed falls forward to the next one still open.
  const day = days.find((d) => d.date === date) ?? days[0];
  const slot = day?.slots.find((s) => s.time === time) ?? day?.slots[0];

  const stillOpen = (iso: string) =>
    offeredDays(new Date(), crmSlots).some((d) => d.slots.some((s) => s.iso === iso));

  async function book(
    token: VerificationToken,
    choice: { day: VisitDay; slot: VisitSlot },
    { contact: given, marketing }: Person,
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
    person.remember(given);
    setBooked({
      reference: result.reference,
      when: `${localWords(t(choice.day.label), t)}, ${choice.slot.label}`,
    });
    return null;
  }

  function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    const who = person.check();
    if (!who || !day || !slot) return;
    lead.send(who.phoneE164, (token) => book(token, { day, slot }, who));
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
            <VisitTimeFields
              days={days}
              day={day}
              slot={slot}
              onDate={(v) => {
                setDate(v);
                lead.setError(null);
              }}
              onTime={(v) => {
                setTime(v);
                lead.setError(null);
              }}
            />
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
          <PersonFields person={person} knownAs={t('Booking as')} />
          <LeadError message={lead.error} />
          <Button type="submit" size="lg" fullWidth disabled={lead.busy || !slot}>
            <Send className="size-4" aria-hidden="true" />
            {t('Confirm visit')}
          </Button>
        </form>
      ) : null}

      {lead.step === 'code' ? (
        <CodeStep
          lead={lead}
          phone={formatPhone(person.phone.e164)}
          submitLabel={t('Verify and book')}
        />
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
