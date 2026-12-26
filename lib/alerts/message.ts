/** What an alert says, on WhatsApp (values for the approved templates) and by email. */
import { activeFilters, type FilterNames } from '@/lib/active-filters';
import { absoluteUrl } from '@/lib/seo/site-url';
import { formatInr, formatInrRange } from '@/lib/format';
import { unitTypesText } from '@/lib/project';
import { matchWording } from '@/lib/match/wording';
import type { ListingsParams } from '@/lib/listings-params';
import type { Email } from '@/lib/email/brevo';
import type { ProjectSummary } from '@/data/types';
import { localePath, type Locale } from '@/i18n/routing';
import { localWords } from '@/i18n/words';
import type { T } from '@/i18n/t';

const money = (t: T) => (amountInr: number) => localWords(formatInr(amountInr), t);

/** WhatsApp refuses new lines and runs of spaces inside a value. */
const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim().slice(0, 200) || '-';

/** "Homes: 3 BHK, Up to ₹1.5 Cr, Metro within 1 km". */
export function describeSearch(params: ListingsParams, names: FilterNames, t: T): string {
  const side = t(params.mode === 'residential' ? 'Homes' : 'Offices and shops');
  const filters = activeFilters(params, names, 'sqft', money(t), t).map((f) =>
    localWords(f.label, t),
  );
  return oneLine(filters.length ? `${side}: ${filters.join(', ')}` : side);
}

export interface ProjectLines {
  name: string;
  matches: string;
  location: string;
  price: string;
}

export function projectLines(
  project: ProjectSummary,
  offer: ListingsParams['offer'],
  t: T,
): ProjectLines {
  const fits = matchWording(project.match ?? [], t, money(t)).fits;
  const monthly = offer === 'rent' || offer === 'lease' ? project.monthly[offer] : undefined;
  const price =
    offer === 'rent' || offer === 'lease'
      ? monthly
        ? t('{amount} / month', {
            amount: localWords(formatInrRange(monthly.minInr, monthly.maxInr), t),
          })
        : t('Price on request')
      : localWords(formatInrRange(project.priceMinInr, project.priceMaxInr), t);
  return {
    name: oneLine(project.name),
    matches: oneLine(fits.join(', ') || unitTypesText(project.unitTypes, t)),
    location: oneLine(
      t('Block {block}, Zone {zone}', {
        block: project.block.blockNo,
        zone: project.block.zoneNo,
      }),
    ),
    price: oneLine(price),
  };
}

// ---------------------------------------------------------------- email

const escape = (value: string) =>
  value.replace(/[&<>"]/g, (c) => `&${{ '&': 'amp', '<': 'lt', '>': 'gt', '"': 'quot' }[c]};`);

interface Block {
  text: string;
  /** A link under the text. */
  link?: { label: string; href: string };
}

/** One plain layout for every message, as HTML and as text. */
function email(subject: string, blocks: Block[]): Email {
  const html = blocks
    .map(
      (b) =>
        `<p style="margin:0 0 16px">${escape(b.text).replace(/\n/g, '<br>')}${
          b.link
            ? `<br><a href="${escape(b.link.href)}" style="color:#0E5E6F;font-weight:bold">${escape(b.link.label)}</a>`
            : ''
        }</p>`,
    )
    .join('');
  return {
    subject,
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1f2426;max-width:560px">${html}</div>`,
    text: blocks
      .map((b) => (b.link ? `${b.text}\n${b.link.label}: ${b.link.href}` : b.text))
      .join('\n\n'),
  };
}

const page = (language: Locale, path: string) => absoluteUrl(localePath(language, path));

export function confirmEmail(id: string, search: string, language: Locale, t: T): Email {
  return email(t('Confirm your GiftCityDekho alert'), [
    { text: t('You asked to be told about: {search}', { search }) },
    {
      text: t('Confirm it to start the alerts.'),
      link: { label: t('Confirm the alert'), href: page(language, `/alerts/${id}`) },
    },
    { text: t('If you did not ask for this, ignore this email. Nothing more will be sent.') },
  ]);
}

export function matchEmail(
  id: string,
  search: string,
  projects: { slug: string; lines: ProjectLines }[],
  language: Locale,
  t: T,
): Email {
  const first = projects[0]!.lines.name;
  const subject =
    projects.length === 1
      ? t('New on GiftCityDekho: {name}', { name: first })
      : t('{count} new projects match your alert', { count: projects.length });
  return email(subject, [
    { text: t('You asked to be told about: {search}', { search }) },
    ...projects.map(({ slug, lines }) => ({
      text: `${lines.name}\n${lines.matches}\n${lines.location}\n${t('Price')}: ${lines.price}`,
      link: { label: t('View project'), href: page(language, `/projects/${slug}`) },
    })),
    {
      text: t('PIKORUA Realty sends this because you asked for alerts.'),
      link: { label: t('Stop these alerts'), href: page(language, `/alerts/${id}`) },
    },
  ]);
}
