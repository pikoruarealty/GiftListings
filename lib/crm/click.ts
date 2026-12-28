/**
 * A tap on Call or WhatsApp, as the CRM takes it (POST /events/contact-click). No personal data:
 * the page's address loses its query and fragment, and campaign tags are sent by the browser only
 * once the visitor has accepted them.
 */

export interface ContactClick {
  channel: 'call' | 'whatsapp';
  projectSlug: string | null;
  pageUrl: string | null;
  attribution: Record<string, string> | null;
}

const SLUG = /^[a-z0-9-]{1,200}$/;
const TAGS = ['utmSource', 'utmMedium', 'utmCampaign', 'utmContent'];

function pageOf(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return `${url.origin}${url.pathname}`.slice(0, 2000);
  } catch {
    return null;
  }
}

/** The request is anyone's: only what is named here is taken. Null when it is not a tap. */
export function contactClick(input: unknown): ContactClick | null {
  const sent = (input ?? {}) as Record<string, unknown>;
  if (sent.channel !== 'call' && sent.channel !== 'whatsapp') return null;
  const given = (sent.attribution ?? {}) as Record<string, unknown>;
  const tags = TAGS.flatMap((key) => {
    const value = given[key];
    return typeof value === 'string' && value ? [[key, value.slice(0, 500)]] : [];
  });
  return {
    channel: sent.channel,
    projectSlug:
      typeof sent.projectSlug === 'string' && SLUG.test(sent.projectSlug) ? sent.projectSlug : null,
    pageUrl: pageOf(sent.pageUrl),
    attribution: tags.length ? Object.fromEntries(tags) : null,
  };
}
