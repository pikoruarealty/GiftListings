'use client';

import { useState } from 'react';
import { AgreedLine, ConsentFields, useConsent } from '@/components/lead/consent-fields';
import { newContact } from '@/components/lead/lead-record';
import { useContact, useVerification } from '@/components/providers/device-provider';
import { TextField } from '@/components/ui/fields';
import { PhoneField, usePhone } from '@/components/ui/phone-field';
import type { Contact } from '@/data/repositories/device-store';
import type { ConsentRecord } from '@/data/types';
import { formatPhone } from '@/lib/phone';
import { useT } from '@/i18n/t';

export interface Person {
  phoneE164: string;
  contact: Contact;
  /** The optional tick, when it was given or taken back on this form. */
  marketing: ConsentRecord['marketing'];
}

/** Who is asking: name, number and consent. Someone who has been through this is not asked again. */
export function usePerson() {
  const [verification] = useVerification();
  const [saved, remember] = useContact();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(() => saved?.name ?? '');
  const [tried, setTried] = useState(false);
  const phone = usePhone();
  const consent = useConsent(saved);

  const known = !editing && verification && saved ? { verification, contact: saved } : null;
  const askName = !known?.contact.name;

  /** The person, or null after marking on the form what is missing. */
  function check(): Person | null {
    setTried(true);
    if (askName && name.trim().length < 2) return null;
    const fullName = known?.contact.name ?? name.trim();
    if (known) {
      return {
        phoneE164: known.verification.phoneE164,
        contact: { ...known.contact, name: fullName },
        marketing: undefined,
      };
    }
    if (!phone.valid || !consent.agreed) return null;
    return {
      phoneE164: phone.e164,
      contact: newContact(fullName, { language: consent.language, offers: consent.offers }),
      marketing: consent.marketing(),
    };
  }

  return {
    known,
    askName,
    name,
    setName,
    phone,
    consent,
    tried,
    check,
    remember,
    edit: () => {
      consent.revisit();
      setEditing(true);
    },
  };
}

export function PersonFields({
  person,
  knownAs,
}: {
  person: ReturnType<typeof usePerson>;
  /** What comes before a known person's name, already translated. */
  knownAs: string;
}) {
  const t = useT();
  const { known, askName, name, setName, phone, consent, tried } = person;
  return (
    <>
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
            {knownAs} {known.contact.name ? `${known.contact.name}, ` : ''}
            <span className="whitespace-nowrap">{formatPhone(known.verification.phoneE164)}</span>
          </p>
          <AgreedLine contact={known.contact} onChange={person.edit} />
        </>
      ) : (
        <>
          <PhoneField phone={phone} tried={tried} />
          <ConsentFields consent={consent} tried={tried} />
        </>
      )}
    </>
  );
}
