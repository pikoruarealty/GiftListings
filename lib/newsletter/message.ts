/** What the newsletter says. Headlines stay as their publishers wrote them. */
import type { NewsletterContent, NewsletterStory } from '@/data/types';
import type { Email } from '@/lib/email/brevo';
import { plainEmail, type EmailBlock } from '@/lib/email/layout';
import { formatDate, formatDateRange } from '@/lib/format';
import { absoluteUrl } from '@/lib/seo/site-url';
import { localePath, type Locale } from '@/i18n/routing';
import type { T } from '@/i18n/t';
import { localWords } from '@/i18n/words';

const page = (language: Locale, path: string) => absoluteUrl(localePath(language, path));

export function newsletterConfirmEmail(id: string, language: Locale, t: T): Email {
  return plainEmail(t('Confirm your GiftCityDekho newsletter'), [
    {
      text: t(
        'You asked for the GiftCityDekho newsletter: news about GIFT City and new buildings, at most once a fortnight.',
      ),
    },
    {
      text: t('Confirm it to start the newsletter.'),
      link: { label: t('Confirm the newsletter'), href: page(language, `/newsletter/${id}`) },
    },
    { text: t('If you did not ask for this, ignore this email. Nothing more will be sent.') },
  ]);
}

export function issueEmail(id: string, content: NewsletterContent, language: Locale, t: T): Email {
  const said = (words: string | null) => localWords(words, t) ?? words ?? '';
  const blocks: EmailBlock[] = [];
  const section = <T>(title: string, items: T[], block: (item: T) => EmailBlock) => {
    if (items.length) blocks.push({ text: title, heading: true }, ...items.map(block));
  };
  const story = (s: NewsletterStory): EmailBlock => ({
    text: `${s.title}\n${s.publisher} · ${said(formatDate(s.date))}`,
    // "IFSCA · Circular": the kind of paper is already on the line above.
    link: {
      label: t('Read it at {publisher}', { publisher: s.publisher.split(' · ')[0]! }),
      href: s.url,
    },
  });

  section(t('Newly listed'), content.projects, (p) => ({
    text: `${p.name}\n${p.developer}\n${t('Block {block}, Zone {zone}', { block: p.blockNo, zone: p.zoneNo })}`,
    link: { label: t('View project'), href: page(language, `/projects/${p.slug}`) },
  }));
  section(t('Articles'), content.articles, (a) => ({
    text: `${a.title}\n${a.summary}`.trim(),
    link: { label: t('Read the article'), href: page(language, `/articles/${a.slug}`) },
  }));
  section(t('Events'), content.events, (e) => ({
    text: [e.title, said(formatDateRange(e.startsOn, e.endsOn)), e.venue]
      .filter(Boolean)
      .join('\n'),
    link: { label: t('All events'), href: page(language, '/events') },
  }));
  section(t('News'), content.news, story);
  section(t('Rules and official announcements'), content.rules, story);

  blocks.push(
    {
      text: t(
        'These headlines belong to their publishers and we have not checked them. This is not investment or legal advice.',
      ),
      link: { label: t('Disclaimer'), href: page(language, '/legal/disclaimer') },
    },
    {
      text: t('GiftCityDekho by PIKORUA sends this because you asked for the newsletter.'),
      link: { label: t('Stop the newsletter'), href: page(language, `/newsletter/${id}`) },
    },
  );
  return plainEmail(t('GIFT City this fortnight'), blocks);
}
