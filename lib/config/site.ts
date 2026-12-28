/**
 * The only place for brand and contact values. Change them here and nowhere else.
 * Every call, WhatsApp and callback lead goes to PIKORUA.
 */
export const SITE = {
  /** MOCK-DATA: neutral placeholder brand. */
  name: 'GiftCityDekho',
  shortDescription:
    'Browse residential and commercial projects across GIFT City, Gandhinagar: blocks, floor plans, amenities and advisor contact.',
  // MOCK-DATA: set NEXT_PUBLIC_SITE_URL to the real domain.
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

/** MOCK-DATA: fill in to switch the footer links on. An empty entry is not shown. */
export const SOCIAL: Record<
  'facebook' | 'instagram' | 'x' | 'linkedin' | 'youtube',
  string | null
> = { facebook: null, instagram: null, x: null, linkedin: null, youtube: null };

/** MOCK-DATA: shown in the footer once set. */
export const SUPPORT_EMAIL: string | null = null;

export const ADVISOR = {
  id: 'advisor-jitendra-pareek',
  name: 'Jitendra Pareek',
  photoUrl: null,
  ...{ phoneE164: CONTACT.phoneE164, whatsappE164: CONTACT.whatsappE164 },
} as const;

/** Who a project page's Call and WhatsApp reach: PIKORUA, or the CRM's advisor for it. */
export interface Reach {
  phoneE164: string;
  whatsappE164: string;
}

export function telHref(phoneE164: string = CONTACT.phoneE164): string {
  return `tel:${phoneE164}`;
}

/** wa.me link with a prefilled message. The number has no "+" or spaces there. */
export function whatsappHref(message?: string, number: string = CONTACT.whatsappE164): string {
  const digits = number.replace(/\D/g, '');
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
