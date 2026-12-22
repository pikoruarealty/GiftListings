'use client';

import { useState } from 'react';
import { Check, Pencil, Send } from 'lucide-react';
import {
  attribution,
  consentRecord,
  newContact,
  type LeadProject,
  type LeadUnit,
} from '@/components/lead/lead-record';
import { CodeStep, LeadError } from '@/components/lead/lead-steps';
import { useVerifiedLead } from '@/components/lead/use-verified-lead';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { CheckboxField, PhoneField, phoneError, TextField } from '@/components/ui/fields';
import { SelectField } from '@/components/ui/select-field';
import { Sheet } from '@/components/ui/sheet';
import { getLeadService } from '@/data/client';
import type { Contact } from '@/data/repositories/device-store';
import type { VerificationToken } from '@/data/types';
import { useNow } from '@/hooks/use-now';
import { CONSENT } from '@/lib/config/consent';
import { formatIndianMobile, isValidIndianMobile, toE164India } from '@/lib/format';
import { visitDays, type VisitDay, type VisitSlot } from '@/lib/visit-slots';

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
  const [phone, setPhone] = useState(() => verification?.phoneE164.slice(-10) ?? '');
  const [agreed, setAgreed] = useState(false);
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
      consent: consentRecord('site_visit', given),
      attribution: attribution(),
    });
    setContact(given);
    setBooked({
      reference: result.reference,
      when: `${choice.day.label}, ${choice.slot.label}`,
    });
    return null;
  }

  function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!day || !slot) return;
    if (askName && name.trim().length < 2) return;
    if (!known && (!isValidIndianMobile(phone) || !agreed)) return;
    const fullName = known?.contact.name ?? name.trim();
    const given = known ? { ...known.contact, name: fullName } : newContact(fullName);
    const choice = { day, slot };
    lead.send(known?.verification.phoneE164 ?? toE164India(phone), (token) =>
      book(token, choice, given),
    );
  }

  return (
    <Sheet
      isOpen
      onOpenChange={(open) => (open ? null : onClose())}
      title={lead.step === 'done' ? 'Visit requested' : 'Book a site visit'}
      subtitle={project.name}
    >
      {lead.step === 'details' ? (
        <form onSubmit={submitDetails} noValidate className="flex flex-col gap-md">
          {day && slot ? (
            <div className="grid grid-cols-2 gap-sm">
              <SelectField
                label="Date"
                value={day.date}
                onChange={(v) => {
                  setDate(v);
                  lead.setError(null);
                }}
                options={days.map((d) => ({ value: d.date, label: d.label }))}
              />
              <SelectField
                label="Time (India)"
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
              label="Unit you want to see"
              value={unitId}
              onChange={setUnitId}
              anyLabel="Not sure yet"
              options={units.map((u) => ({ value: u.id, label: u.label }))}
            />
          ) : null}
          {askName ? (
            <TextField
              label="Your name"
              value={name}
              onChange={setName}
              autoComplete="name"
              isRequired
              error={tried && name.trim().length < 2 ? 'Enter your name' : null}
            />
          ) : null}
          {known ? (
            <div className="flex items-center justify-between gap-sm">
              <p className="min-w-0 text-body-md text-on-surface">
                Booking as {known.contact.name ? `${known.contact.name}, ` : ''}
                <span className="whitespace-nowrap">
                  {formatIndianMobile(known.verification.phoneE164)}
                </span>
              </p>
              <Button variant="tertiary" className="px-sm" onClick={() => setEditing(true)}>
                <Pencil className="size-4" aria-hidden="true" />
                Change
              </Button>
            </div>
          ) : (
            <>
              <PhoneField
                value={phone}
                onChange={setPhone}
                error={tried && !phone ? 'Enter your mobile number' : phoneError(phone, tried)}
              />
              <CheckboxField
                label={CONSENT.checkbox}
                checked={agreed}
                onChange={setAgreed}
                error={tried && !agreed ? 'Please tick this box to continue' : null}
              />
              <p className="text-label-md text-on-surface-variant">{CONSENT.dataUseNote}</p>
            </>
          )}
          <LeadError message={lead.error} />
          <Button type="submit" size="lg" fullWidth disabled={lead.busy || !slot}>
            <Send className="size-4" aria-hidden="true" />
            Confirm visit
          </Button>
        </form>
      ) : null}

      {lead.step === 'code' ? (
        <CodeStep lead={lead} phone={phone} submitLabel="Verify and book" />
      ) : null}

      {lead.step === 'done' && booked ? (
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
