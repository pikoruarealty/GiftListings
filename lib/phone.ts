/**
 * Mobile numbers with a country code. `dial-codes.json` holds, per country, its calling code and
 * the shortest and longest national number: generated from libphonenumber-js 1.13.19's metadata
 * (MIT; derived from Google's libphonenumber, Apache 2.0). India and the UAE are checked more
 * strictly, as mobiles.
 */
import rows from './config/dial-codes.json';

export interface Country {
  iso: string;
  name: string;
  /** Calling code without "+". */
  dial: string;
  min: number;
  max: number;
}

export interface PhoneValue {
  iso: string;
  /** The number without the country code, digits only. */
  national: string;
}

export const DEFAULT_COUNTRY = 'IN';
/** Listed first: the countries with their own currency. */
const FIRST = ['IN', 'AE'];
/** Where several countries share a calling code, the one a stored number is read as. */
const SHARED: Record<string, string> = {
  '1': 'US',
  '7': 'RU',
  '39': 'IT',
  '44': 'GB',
  '47': 'NO',
  '61': 'AU',
  '212': 'MA',
  '262': 'RE',
  '290': 'SH',
  '358': 'FI',
  '590': 'GP',
  '599': 'CW',
};
const MOBILE: Record<string, { length: number; shape: RegExp }> = {
  IN: { length: 10, shape: /^[6-9]\d{9}$/ },
  AE: { length: 9, shape: /^5\d{8}$/ },
};

const names = new Intl.DisplayNames(['en'], { type: 'region' });

const rank = (iso: string) => (FIRST.includes(iso) ? FIRST.indexOf(iso) : FIRST.length);

export const COUNTRIES: Country[] = (rows as [string, string, number, number][])
  .map(([iso, dial, min, max]) => ({
    iso,
    dial,
    min: MOBILE[iso]?.length ?? min,
    max: MOBILE[iso]?.length ?? max,
    name: names.of(iso) ?? iso,
  }))
  .sort((a, b) => rank(a.iso) - rank(b.iso) || a.name.localeCompare(b.name, 'en'));

const BY_ISO = new Map(COUNTRIES.map((c) => [c.iso, c]));

export const countryByIso = (iso: string): Country =>
  BY_ISO.get(iso) ?? BY_ISO.get(DEFAULT_COUNTRY)!;

export function isValidNational({ iso, national }: PhoneValue): boolean {
  const country = BY_ISO.get(iso);
  // A leading zero is for dialling inside the country, never part of the number (but in Italy).
  if (!country || !/^\d+$/.test(national) || (iso !== 'IT' && national.startsWith('0'))) {
    return false;
  }
  const strict = MOBILE[iso];
  if (strict) return strict.shape.test(national);
  // E.164 allows fifteen digits with the country code.
  const length = national.length;
  return (
    length >= Math.max(country.min, 5) &&
    length <= country.max &&
    country.dial.length + length <= 15
  );
}

export const toE164 = ({ iso, national }: PhoneValue): string =>
  `+${countryByIso(iso).dial}${national}`;

/** The country and number a stored E.164 number stands for; null when it is not one. */
export function fromE164(phone: string): PhoneValue | null {
  const digits = /^\+(\d{7,15})$/.exec(phone)?.[1];
  if (!digits) return null;
  for (const size of [4, 3, 2, 1]) {
    const dial = digits.slice(0, size);
    const sharing = COUNTRIES.filter((c) => c.dial === dial);
    if (!sharing.length) continue;
    const iso = SHARED[dial] ?? sharing[0]!.iso;
    return { iso, national: digits.slice(size) };
  }
  return null;
}

/** A number the site will send a code to. */
export function isValidMobileE164(phone: unknown): boolean {
  const value = typeof phone === 'string' ? fromE164(phone) : null;
  return !!value && isValidNational(value);
}

/**
 * What typing or pasting into the number box means: digits only, without the national "0" in
 * front, and a number pasted with its country code moves to that country.
 */
export function readTyped(text: string, iso: string): PhoneValue {
  const digits = text.replace(/\D/g, '');
  if (text.trim().startsWith('+')) {
    const whole = fromE164(`+${digits}`);
    if (whole) return whole;
  }
  // Italy writes its leading zero as part of the number.
  const national = iso === 'IT' ? digits : digits.replace(/^0+/, '');
  return { iso, national: national.slice(0, countryByIso(iso).max) };
}

/** "+91 98765 43210" for India, "+971 501234567" elsewhere. */
export function formatPhone(phone: string): string {
  const value = fromE164(phone);
  if (!value) return phone;
  const { dial, iso } = countryByIso(value.iso);
  const national =
    iso === 'IN' && value.national.length === 10
      ? `${value.national.slice(0, 5)} ${value.national.slice(5)}`
      : value.national;
  return `+${dial} ${national}`;
}
