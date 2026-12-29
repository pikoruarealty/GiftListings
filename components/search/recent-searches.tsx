'use client';

/**
 * The searches kept on this device: run one again, ask to be told when something new matches it,
 * or remove it.
 */
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { ArrowUpLeft, Bell, History, X } from 'lucide-react';
import { understandAction } from '@/app/actions';
import { useDevice } from '@/components/providers/device-provider';
import { useRouter } from '@/i18n/navigation';
import { useT } from '@/i18n/t';
import type { AlertChannels } from '@/lib/alerts/config';
import { searchHref, type RecentSearch } from '@/lib/recent-searches';

// The sheet loads the first time it is opened.
const AlertSheet = dynamic(() => import('@/components/alerts/alert-sheet'), { ssr: false });

const ICON_BUTTON =
  'inline-flex size-[44px] shrink-0 items-center justify-center text-on-surface-variant hover:text-primary';

/** Runs a kept search again; one kept as words only is read again. */
export function useRunSearch() {
  const router = useRouter();
  return async (search: RecentSearch) => {
    const href = searchHref(search);
    if (href) return router.push(href);
    const text = search.text ?? '';
    try {
      router.push(await understandAction(text));
    } catch {
      router.push(`/listings?q=${encodeURIComponent(text)}`);
    }
  };
}

export function RecentSearches({
  channels,
  onUse,
}: {
  /** The ways an alert can be sent; none means no bell. */
  channels: AlertChannels;
  /** Puts the words back in a search box, where there is one. */
  onUse?: (text: string) => void;
}) {
  const t = useT();
  const { recentSearches, store } = useDevice();
  const run = useRunSearch();
  const [alerting, setAlerting] = useState<string | null>(null);
  if (!recentSearches.length) return null;
  const canAlert = channels.whatsapp || channels.email;

  return (
    <section className="py-lg">
      <div className="flex items-center justify-between">
        <h2 className="text-title-md text-on-surface">{t('Recent searches')}</h2>
        <button
          type="button"
          onClick={() => store.clearRecentSearches()}
          className="-mr-sm inline-flex min-h-[44px] items-center gap-xs px-sm text-label-md text-primary"
        >
          <X className="size-4" aria-hidden="true" />
          {t('Clear')}
        </button>
      </div>
      <ul>
        {recentSearches.map((search) => {
          const title = search.text ?? search.summary ?? '';
          return (
            <li
              key={`${search.query} ${search.text}`}
              className="flex items-center border-b border-outline-variant last:border-b-0"
            >
              <button
                type="button"
                onClick={() => void run(search)}
                className="flex min-h-[56px] min-w-0 flex-1 items-center gap-md py-sm text-left"
              >
                <History className="size-5 shrink-0 text-on-surface-variant" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate text-body-md text-on-surface">{title}</span>
                  {search.text && search.summary ? (
                    <span className="block truncate text-body-sm text-on-surface-variant">
                      {search.summary}
                    </span>
                  ) : null}
                </span>
              </button>
              {onUse && search.text ? (
                <button
                  type="button"
                  aria-label={t('Use “{text}” in the search box', { text: search.text })}
                  onClick={() => onUse(search.text!)}
                  className={ICON_BUTTON}
                >
                  <ArrowUpLeft className="size-5" aria-hidden="true" />
                </button>
              ) : null}
              {canAlert && search.query != null ? (
                <button
                  type="button"
                  aria-label={t('Get alerts for “{search}”', { search: title })}
                  aria-haspopup="dialog"
                  onClick={() => setAlerting(search.query)}
                  className={ICON_BUTTON}
                >
                  <Bell className="size-5" aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="button"
                aria-label={t('Remove {name}', { name: title })}
                onClick={() => store.removeRecentSearch(search)}
                className={ICON_BUTTON}
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      {alerting != null ? (
        <AlertSheet query={alerting} channels={channels} onClose={() => setAlerting(null)} />
      ) : null}
    </section>
  );
}
