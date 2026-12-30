'use client';

import { useEffect, useState } from 'react';
import { Check, Send } from 'lucide-react';
import { useAreaUnit } from '@/components/providers/device-provider';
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
import type { OfferMode, RequestKind, SavedEnquiry, SpaceFit } from '@/data/types';
import { formatArea, formatInteger } from '@/lib/format';
import { localWords } from '@/i18n/words';
import { formatPhone } from '@/lib/phone';
import { track } from '@/lib/analytics/track';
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

/** A part of a whole floor: a quotation that says what to ask the owner. */
const SPACE_WORDS = {
  title: 'Ask for this space',
  unit: '',
  send: 'Ask about this space',
  sent: 'We have your request. Our advisor will ask the owner and contact you.',
  intro: 'This is a question for the owner, who may not agree to part of a floor.',
} as const;

export interface AskedSpace {
  part: Extract<SpaceFit, { kind: 'part' }>;
  /** To buy, rent or lease. */
  offer: OfferMode;
}

const TAKE: Record<OfferMode, string> = { buy: 'To buy', rent: 'To rent', lease: 'To lease' };

/** What the staff read with the request, in English whatever the visitor's language. */
const spaceNote = ({ part, offer }: AskedSpace) =>
  `Part of a floor: about ${formatInteger(part.wantedSqft)} sq ft of a whole floor of ${formatInteger(part.floorSqft)} sq ft ${part.basis.replaceAll('_', ' ')} (floor ${part.floors}), to ${offer}.`;

/** A quotation or a virtual tour: who is asking and for what. Loaded on first open. */
export default function RequestSheet({
  kind,
  project,
  units,
  space,
  onClose,
}: {
  kind: RequestKind;
  project: LeadProject;
  units: LeadUnit[];
  /** Asking about part of a floor rather than a listed unit. */
  space?: AskedSpace;
  onClose: () => void;
}) {
  const t = useT();
  const [areaUnit] = useAreaUnit();
  const area = (sqft: number) => localWords(formatArea(sqft, areaUnit), t) ?? '';
  const words = space ? SPACE_WORDS : WORDS[kind];
  const lead = useVerifiedLead('enquiry');
  const person = usePerson();
  const [unitId, setUnitId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [sent, setSent] = useState<SavedEnquiry | null>(null);
  useEffect(() => track('form', { item: project.slug, action: kind }), [project.slug, kind]);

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
        message:
          [space ? spaceNote(space) : null, remarks.trim()].filter(Boolean).join(' ') || null,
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
          {space ? (
            <p className="text-body-md text-on-surface">
              {t('About {size} of a floor of {floor}.', {
                size: area(space.part.wantedSqft),
                floor: area(space.part.floorSqft),
              })}{' '}
              {t(TAKE[space.offer])}.
            </p>
          ) : null}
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
