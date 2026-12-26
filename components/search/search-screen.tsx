'use client';

import { Link, useRouter } from '@/i18n/navigation';
import { useEffect, useRef, useState } from 'react';
import { suggestAction, understandAction } from '@/app/actions';
import { FinderButton } from '@/components/match/finder-button';
import { useDevice } from '@/components/providers/device-provider';
import { Chip, ChipRow } from '@/components/ui/chip';
import { ProjectLink } from '@/components/ui/project-link';
import { Building2, History, Search, User2, ArrowUpLeft, Map, X } from 'lucide-react';
import type { PopularSearch, SearchSuggestion } from '@/data/types';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';
import { localPlace } from '@/i18n/words';

export interface SearchBrowseItem {
  label: string;
  sublabel: string | null;
  href: string;
  tag?: string | null;
}

const ICON = { project: Building2, developer: User2, block: Map } as const;

/** Projects open in a new tab; developer and block results stay in this one. */
function ResultLink({
  href,
  ...props
}: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }) {
  return href.startsWith('/projects/') ? (
    <ProjectLink slug={href.slice('/projects/'.length)} {...props} />
  ) : (
    <Link href={href} {...props} />
  );
}

function Group({
  title,
  items,
}: {
  title: string;
  items: { label: string; sublabel: string | null; href: string }[];
}) {
  const t = useT();
  if (!items.length) return null;
  return (
    <section className="border-t-8 border-surface-container bg-surface-container-lowest px-lg py-md">
      <h2 className="text-title-sm text-on-surface-variant">{t(title)}</h2>
      <ul className="mt-xs">
        {items.map((i) => (
          <li key={i.href} className="border-b border-outline-variant last:border-b-0">
            <ResultLink
              href={i.href}
              className="flex min-h-[56px] items-center justify-between gap-md py-sm"
            >
              <span className="min-w-0">
                <span className="block truncate text-title-sm text-on-surface">{i.label}</span>
                {i.sublabel ? (
                  <span className="block truncate text-body-sm text-on-surface-variant">
                    {i.sublabel}
                  </span>
                ) : null}
              </span>
            </ResultLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Search: popular searches (structured filters), recent searches (on this device), live
 * suggestions as you type, and browse lists of projects, developers and blocks.
 */
export function SearchScreen({
  popular,
  projects,
  developers,
  blocks,
}: {
  popular: PopularSearch[];
  projects: SearchBrowseItem[];
  developers: SearchBrowseItem[];
  blocks: SearchBrowseItem[];
}) {
  const t = useT();
  const router = useRouter();
  const { recentSearches, store } = useDevice();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchSuggestion[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const r = await suggestAction(q);
      if (!cancelled) setResults(r);
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const typing = query.trim().length > 0;

  const go = async (q: string) => {
    const text = q.trim();
    if (!text) return;
    store.addRecentSearch(text);
    try {
      router.push(await understandAction(text));
    } catch {
      router.push(`/listings?q=${encodeURIComponent(text)}`);
    }
  };

  return (
    // Holds the same content line as the header and footer on desktop.
    <div className="mx-auto w-full max-w-[1280px] lg:px-4 lg:py-lg">
      <div className="bg-surface-container-lowest px-lg py-md">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            go(query);
          }}
          className="flex items-center gap-sm rounded-lg border border-outline-variant bg-surface-container-lowest px-md focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
        >
          <Search className="size-5 shrink-0 text-on-surface-variant" aria-hidden="true" />
          <label htmlFor="search-input" className="sr-only">
            {t('Search projects, developers and blocks')}
          </label>
          <input
            id="search-input"
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Try “3 BHK near metro under 1.5 Cr”')}
            enterKeyHint="search"
            autoComplete="off"
            className="min-h-[48px] min-w-0 flex-1 border-0 bg-transparent p-0 text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
          />
        </form>
        <FinderButton className="mt-xs -ml-md" />
      </div>

      {typing ? (
        <section
          className="border-t-8 border-surface-container bg-surface-container-lowest px-lg py-md"
          aria-live="polite"
        >
          <h2 className="text-title-sm text-on-surface-variant">{t('Results')}</h2>
          {results.length === 0 ? (
            <p className="py-md text-body-md text-on-surface-variant">
              {t('No name matches.')}{' '}
              <button
                type="button"
                onClick={() => go(query)}
                className="min-h-[44px] text-primary underline"
              >
                {t('Show projects for “{text}”', { text: query.trim() })}
              </button>
            </p>
          ) : (
            <ul className="mt-xs">
              {results.map((r) => {
                const Icon = ICON[r.kind];
                return (
                  <li key={r.href} className="border-b border-outline-variant last:border-b-0">
                    <ResultLink
                      href={r.href}
                      onClick={() => store.addRecentSearch(query.trim())}
                      className="flex min-h-[56px] items-center gap-md py-sm"
                    >
                      <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate text-title-sm text-on-surface">
                          {r.label}
                        </span>
                        {r.sublabel ? (
                          <span className="block truncate text-body-sm text-on-surface-variant">
                            {localPlace(r.sublabel, t)}
                          </span>
                        ) : null}
                      </span>
                    </ResultLink>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <>
          {popular.length ? (
            <section className="bg-surface-container-lowest px-lg pb-md">
              <h2 className="text-title-sm text-on-surface-variant">{t('Popular searches')}</h2>
              <ChipRow className="mt-sm lg:flex-wrap">
                {popular.map((p) => (
                  <Chip
                    key={p.label}
                    onClick={() => router.push(`/listings?${new URLSearchParams(p.params)}`)}
                  >
                    {t(p.label)}
                  </Chip>
                ))}
              </ChipRow>
            </section>
          ) : null}

          {recentSearches.length > 0 ? (
            <section className="border-t border-outline-variant bg-surface-container-lowest px-lg py-md">
              <div className="flex items-center justify-between">
                <h2 className="text-title-sm text-on-surface-variant">{t('Recent searches')}</h2>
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
                {recentSearches.map((s) => (
                  <li
                    key={s}
                    className="flex items-center border-b border-outline-variant last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => go(s)}
                      className="flex min-h-[48px] flex-1 items-center gap-md text-left text-body-md text-on-surface"
                    >
                      <History
                        className="size-5 shrink-0 text-on-surface-variant"
                        aria-hidden="true"
                      />
                      {s}
                    </button>
                    <button
                      type="button"
                      aria-label={t('Use “{text}” in the search box', { text: s })}
                      onClick={() => {
                        setQuery(s);
                        inputRef.current?.focus();
                      }}
                      className={cn(
                        'inline-flex size-[44px] items-center justify-center text-on-surface-variant',
                      )}
                    >
                      <ArrowUpLeft className="size-5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <Group title="Projects" items={projects} />
          <Group title="Developers" items={developers} />
          <Group title="Blocks" items={blocks} />
        </>
      )}
    </div>
  );
}
