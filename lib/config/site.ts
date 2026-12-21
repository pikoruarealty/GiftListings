/**
 * The only place for brand and contact values. Change them here and nowhere else.
 * Every call, WhatsApp and callback lead goes to PIKORUA.
 */
export const SITE = {
  /** Neutral placeholder brand. */
  name: 'GIFT Listings',
  shortDescription:
    'Browse residential and commercial projects across GIFT City, Gandhinagar: blocks, floor plans, amenities and advisor contact.',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  locale: 'en-IN',
  /** The business behind the site. */
  organisation: 'PIKORUA Realty',
} as const;

export const CONTACT = {
  /** E.164, used for tel: and wa.me links. */
  phoneE164: '+916354359222',
  whatsappE164: '+916354359222',
  /** Shown to people. */
  phoneDisplay: '+91 63543 59222',
} as const;

export const ADVISOR = {
  id: 'advisor-jitendra-pareek',
  name: 'Jitendra Pareek',
  photoUrl: null,
  ...{ phoneE164: CONTACT.phoneE164, whatsappE164: CONTACT.whatsappE164 },
} as const;

export function telHref(): string {
  return `tel:${CONTACT.phoneE164}`;
}

/** wa.me link with a prefilled message. The number has no "+" or spaces there. */
export function whatsappHref(message?: string): string {
  const digits = CONTACT.whatsappE164.replace(/\D/g, '');
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
