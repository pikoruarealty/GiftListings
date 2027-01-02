/** What following a project sends: email, and the values of the approved WhatsApp templates. */
import type { FollowTopic, ProjectUpdate } from '@/data/types';
import { oneLine } from '@/lib/alerts/message';
import type { Email } from '@/lib/email/brevo';
import { plainEmail, type EmailBlock } from '@/lib/email/layout';
import { formatDate, formatInr } from '@/lib/format';
import { absoluteUrl } from '@/lib/seo/site-url';
import { localePath, type Locale } from '@/i18n/routing';
import type { T } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { describeUpdate } from './describe';

export const TOPIC_NAME: Record<FollowTopic, string> = {
  construction: 'Construction progress',
  price: 'Price',
  rent: 'Rent or lease',
};

const money = (t: T) => (amountInr: number) => localWords(formatInr(amountInr), t);
const page = (language: Locale, path: string) => absoluteUrl(localePath(language, path));
const day = (date: string, t: T) => localWords(formatDate(date), t) ?? date;

/** An email carries a few pictures; the project page has them all. */
const EMAIL_PHOTOS = 4;

export function followConfirmEmail(
  id: string,
  project: string,
  topics: FollowTopic[],
  language: Locale,
  t: T,
): Email {
  return plainEmail(t('Confirm your updates for {project}', { project }), [
    {
      text: t('You asked for updates about {project}: {topics}.', {
        project,
        topics: topics.map((topic) => t(TOPIC_NAME[topic])).join(', '),
      }),
    },
    {
      text: t('Confirm it to start the updates.'),
      link: { label: t('Confirm the updates'), href: page(language, `/follow/${id}`) },
    },
    { text: t('If you did not ask for this, ignore this email. Nothing more will be sent.') },
  ]);
}

export function updateEmail(
  id: string,
  project: { name: string; slug: string },
  updates: ProjectUpdate[],
  language: Locale,
  t: T,
): Email {
  const blocks: EmailBlock[] = updates.map((update) => {
    const { title, body } = describeUpdate(update.data, t, money(t));
    const lines = [title, body, t('As of {date}.', { date: day(update.asOf, t) })];
    if (update.data.kind === 'construction') {
      lines.push(t('As the developer filed with GujRERA.'));
    }
    return {
      text: lines.join('\n'),
      images: update.photos.slice(0, EMAIL_PHOTOS).map((photo) => ({
        src: absoluteUrl(photo.url),
        alt: t('Site photo of {name}', { name: project.name }),
      })),
    };
  });
  return plainEmail(t('Update on {project}', { project: project.name }), [
    { text: project.name },
    ...blocks,
    {
      text: t('See the whole project, with every photo.'),
      link: { label: t('View project'), href: page(language, `/projects/${project.slug}`) },
    },
    {
      text: t('This is information, not investment advice.'),
      link: { label: t('Disclaimer'), href: page(language, '/legal/disclaimer') },
    },
    {
      text: t('GiftCityDekho by PIKORUA sends this because you follow this project.'),
      link: { label: t('Stop these updates'), href: page(language, `/follow/${id}`) },
    },
  ]);
}

/** The template's three values: project, what is new, the day it is from. */
export function updateValues(project: string, updates: ProjectUpdate[], t: T): string[] {
  const news = updates
    .map((update) => {
      const { title, body } = describeUpdate(update.data, t, money(t));
      return `${title}: ${body}`;
    })
    .join(' ');
  const latest = updates
    .map((u) => u.asOf)
    .sort()
    .at(-1)!;
  return [oneLine(project), oneLine(news), oneLine(day(latest, t))];
}

/** The picture at the head of a WhatsApp message, when the newest construction update has one. */
export function updatePhoto(updates: ProjectUpdate[]): string | null {
  const photo = updates.find((u) => u.photos.length)?.photos[0];
  return photo ? absoluteUrl(photo.url) : null;
}
