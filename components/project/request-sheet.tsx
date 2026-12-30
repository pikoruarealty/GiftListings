'use client';

import { useState } from 'react';
import { Check, Send } from 'lucide-react';
import {
  attribution,
  consentRecord,
  type LeadProject,
  type LeadUnit,
} from '@/components/lead/lead-record';
import { CodeStep, LeadError } from '@/components/lead/lead-steps';
import { PersonFields, usePerson } from '@/components/lead/person-fields';
import { useVerifiedLead } from '@/components/lead/use-verified-lead';
import { Button } from '@/components/ui/button';
import { TextAreaField } from '@/components/ui/fields';
import { SelectField } from '@/components/ui/select-field';
import { Sheet } from '@/components/ui/sheet';
import { getLeadService } from '@/data/client';
import type { RequestKind, SavedEnquiry } from '@/data/types';
import { formatPhone } from '@/lib/phone';
import { useT } from '@/i18n/t';

const WORDS = {
  quotation: {
    title: 'Request a quotation',
    unit: 'Unit you want a price for',
    send: 'Request quotation',
    sent: 'We have your request. Our advisor will contact you with the quotation.',
    intro: null,
  },
  virtual_tour: {
    title: 'Schedule a virtual tour',
    unit: 'Unit you want to see',
    send: 'Request tour',
    sent: 'We have your request. Our representative will contact you to confirm the time.',
    intro: 'See the project over a video call. Our representative will contact you to fix a time.',
  },
} as const;

/** A quotation or a virtual tour: who is asking and for what. Loaded on first open. */
export default function RequestSheet({
  kind,
  project,
  units,
  onClose,
}: {
  kind: RequestKind;
  project: LeadProject;
  units: LeadUnit[];
  onClose: () => void;
}) {
  const t = useT();
  const words = WORDS[kind];
  const lead = useVerifiedLead('enquiry');
  const person = usePerson();
  const [unitId, setUnitId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [sent, setSent] = useState<SavedEnquiry | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const who = person.check();
    if (!who) return;
    const unit = units.find((u) => u.id === unitId);
    lead.send(who.phoneE164, async (token) => {
      const saved = await getLeadService().submitEnquiry({
        token,
        projectId: project.id,
        projectSlug: project.slug,
        projectName: project.name,
        configurationIds: unit ? [unit.id] : [],
        configurationLabels: unit ? [unit.label] : [],
        kind,
        name: who.contact.name,
        email: null,
        message: remarks.trim() || null,
        consent: consentRecord('enquiry', who.contact, who.marketing),
        attribution: attribution(),
      });
      person.remember(who.contact);
      setSent(saved);
      return null;
    });
  }

  return (
    <Sheet
      isOpen
      onOpenChange={(open) => (open ? null : onClose())}
      title={t(
        lead.step !== 'done' ? words.title : sent?.already ? 'Already requested' : 'Request sent',
      )}
      subtitle={project.name}
    >
      {lead.step === 'details' ? (
        <form onSubmit={submit} noValidate className="flex flex-col gap-md">
          {words.intro ? (
            <p className="text-body-md text-on-surface-variant">{t(words.intro)}</p>
          ) : null}
          {units.length ? (
            <SelectField
              label={t(words.unit)}
              value={unitId}
              onChange={setUnitId}
              anyLabel={t('Not sure yet')}
              options={units.map((u) => ({ value: u.id, label: u.label }))}
            />
          ) : null}
          <TextAreaField
            label={t('Remarks (optional)')}
            value={remarks}
            onChange={(v) => setRemarks(v.slice(0, 1000))}
            rows={2}
          />
          <PersonFields person={person} knownAs={t('Asking as')} />
          <LeadError message={lead.error} />
          <Button type="submit" size="lg" fullWidth disabled={lead.busy}>
            <Send className="size-4" aria-hidden="true" />
            {t(words.send)}
          </Button>
        </form>
      ) : null}

      {lead.step === 'code' ? (
        <CodeStep
          lead={lead}
          phone={formatPhone(person.phone.e164)}
          submitLabel={t('Verify and send')}
        />
      ) : null}

      {lead.step === 'done' && sent ? (
        <div className="flex flex-col gap-md">
          <p className="text-body-md text-on-surface">
            {t(
              sent.already
                ? 'You have already asked for this, so nothing new was sent. To change it, cancel it in “My enquiries” and ask again.'
                : words.sent,
            )}
          </p>
          <p className="text-body-sm text-on-surface-variant">
            {t('Reference {code}', { code: sent.reference })}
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
