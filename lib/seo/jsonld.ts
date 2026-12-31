import { SITE } from '@/lib/config/site';
import { absoluteUrl } from './site-url';

/**
 * Structured data helpers. Rules (from PropCompare's playbook): markup describes only
 * what the page itself shows, never carries a price or an Offer, and is serialised so a
 * name containing "</script>" cannot break out of the script element.
 */
const LINE_SEPARATOR = new RegExp(String.fromCharCode(0x2028), 'g');
const PARAGRAPH_SEPARATOR = new RegExp(String.fromCharCode(0x2029), 'g');

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(LINE_SEPARATOR, '\\u2028')
    .replace(PARAGRAPH_SEPARATOR, '\\u2029');
}

export interface Crumb {
  name: string;
  /** Path on this site. The last crumb is the current page and may omit it. */
  path?: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      ...(c.path ? { item: absoluteUrl(c.path) } : {}),
    })),
  };
}

export function siteJsonLd(): Record<string, unknown>[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE.name,
      url: absoluteUrl('/'),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE.name,
      url: absoluteUrl('/'),
    },
  ];
}

export interface FaqItem {
  question: string;
  answer: string;
}

/** Use only alongside a visible FAQ drawn from the same data (Google policy). */
export function faqJsonLd(items: FaqItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.question,
      acceptedAnswer: { '@type': 'Answer', text: i.answer },
    })),
  };
}

/** Only what the events page shows: no price or offer. */
export function eventsJsonLd(
  events: {
    title: string;
    startsOn: string;
    endsOn: string;
    venue: string | null;
    organiser: string | null;
    url: string | null;
  }[],
): Record<string, unknown>[] {
  return events.map((e) => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    startDate: e.startsOn,
    endDate: e.endsOn,
    ...(e.venue ? { location: { '@type': 'Place', name: e.venue, address: e.venue } } : {}),
    ...(e.organiser ? { organizer: { '@type': 'Organization', name: e.organiser } } : {}),
    ...(e.url ? { url: e.url } : {}),
  }));
}

export function articleJsonLd(
  article: {
    title: string;
    summary: string;
    publishedOn: string;
    updatedOn: string;
    image: { url: string } | null;
    sources: { url: string }[];
  },
  url: string,
): Record<string, unknown> {
  const publisher = { '@type': 'Organization', name: SITE.name };
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.summary,
    datePublished: article.publishedOn,
    dateModified: article.updatedOn,
    author: publisher,
    publisher,
    mainEntityOfPage: url,
    inLanguage: 'en',
    citation: article.sources.map((s) => s.url),
    ...(article.image ? { image: absoluteUrl(article.image.url) } : {}),
  };
}
