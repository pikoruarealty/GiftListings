import type { NewsItem } from '@/data/types';
import { useT } from '@/i18n/t';
import { localWords } from '@/i18n/words';
import { formatDate } from '@/lib/format';

/** Headlines, each with whose it is, its date and the day we read it. */
export function NewsList({ items }: { items: NewsItem[] }) {
  const t = useT();
  const date = (value: string) => localWords(formatDate(value), t) ?? '';
  return (
    <ul className="divide-y divide-outline-variant border-y border-outline-variant">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-xs py-md">
          <h2 className="text-title-lg">
            {/* A publisher's own words: not translated. */}
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              lang="en"
              className="inline-flex min-h-[44px] items-center text-on-surface hover:text-primary hover:underline"
            >
              {item.title}
              <span className="sr-only"> ({t('opens in a new tab')})</span>
            </a>
          </h2>
          {item.summary ? (
            <p lang="en" className="text-body-md text-on-surface">
              {item.summary}
            </p>
          ) : null}
          <p className="text-body-sm text-on-surface-variant">
            {[
              item.publisher,
              item.publishedOn ? date(item.publishedOn) : null,
              item.source === 'propshort' ? t('Summary by PropShort') : null,
              t('as of {date}', { date: date(item.readOn) }),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </li>
      ))}
    </ul>
  );
}
