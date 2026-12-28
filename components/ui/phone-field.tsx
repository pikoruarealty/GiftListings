'use client';

/**
 * A mobile number with its country code. Picking a country also shows prices in that country's
 * currency (user, 2026-12-25); the dropdown to change that back appears once it has happened.
 */
import { useState } from 'react';
import { Selector } from '@astryxdesign/core/Selector';
import { TextInput } from '@astryxdesign/core/TextInput';
import './astryx-styles';
import { deviceCountry, useCurrency } from '@/components/providers/currency-provider';
import { useVerification } from '@/components/providers/device-provider';
import { currencyForCountry } from '@/lib/money';
import {
  COUNTRIES,
  countryByIso,
  fromE164,
  isValidNational,
  readTyped,
  toE164,
  type PhoneValue,
} from '@/lib/phone';
import { CurrencySelect } from './currency-select';
import { useT } from '@/i18n/t';

const OPTIONS = COUNTRIES.map((c) => ({ value: c.iso, label: `${c.name} +${c.dial}` }));

/** The number being typed: starts from the one confirmed on this device, else its country. */
export function usePhone() {
  const [verification] = useVerification();
  const [value, setValue] = useState<PhoneValue>(
    () =>
      (verification && fromE164(verification.phoneE164)) || {
        iso: typeof window === 'undefined' ? 'IN' : deviceCountry(),
        national: '',
      },
  );
  return {
    value,
    setValue,
    valid: isValidNational(value),
    e164: toE164(value),
    /** What is wrong, once the form has been sent. */
    error: (tried: boolean) =>
      !tried || isValidNational(value)
        ? null
        : value.national
          ? 'Enter a valid mobile number'
          : 'Enter your mobile number',
  };
}

export function PhoneField({
  phone,
  tried,
  label = 'Mobile number',
}: {
  phone: ReturnType<typeof usePhone>;
  tried: boolean;
  label?: string;
}) {
  const t = useT();
  const { setCurrency } = useCurrency();
  const { value, setValue } = phone;
  const [switched, setSwitched] = useState(false);
  const problem = phone.error(tried);
  const error = problem && t(problem);
  const choose = (next: PhoneValue) => {
    if (next.iso !== value.iso) {
      setCurrency(currencyForCountry(next.iso));
      setSwitched(true);
    }
    setValue(next);
  };
  return (
    <div className="site-field flex flex-col gap-sm">
      <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-start gap-sm">
        <Selector
          label={t('Country code')}
          options={OPTIONS}
          value={value.iso}
          onChange={(iso) => iso && choose({ iso, national: value.national })}
          renderValue={() => `+${countryByIso(value.iso).dial}`}
          hasSearch
          searchPlaceholder={t('Country or code')}
          presentation="adaptive"
          size="lg"
          width="100%"
        />
        <TextInput
          label={t(label)}
          value={value.national}
          onChange={(text) => choose(readTyped(text, value.iso))}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          enterKeyHint="next"
          isRequired
          htmlName="phone"
          width="100%"
          size="lg"
          status={error ? { type: 'error', message: error } : undefined}
        />
      </div>
      {switched ? <CurrencySelect label="Show prices in" showLabel className="self-start" /> : null}
    </div>
  );
}
