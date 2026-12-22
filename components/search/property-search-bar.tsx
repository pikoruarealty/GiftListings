'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Home, IndianRupee, MapPin, Search, X, Check, RotateCcw } from 'lucide-react';
import { suggestAction } from '@/app/actions';
import { useDevice } from '@/components/providers/device-provider';
import { Chip } from '@/components/ui/chip';
import { Dropdown } from '@/components/ui/dropdown';
import { SelectField } from '@/components/ui/select-field';
import { ProjectLink } from '@/components/ui/project-link';
import type { FilterOptions, Mode, OfferMode, SearchSuggestion, UnitKind } from '@/data/types';
import { formatInr } from '@/lib/format';
import { OFFER_MODE_LABEL, UNIT_KIND_LABEL } from '@/lib/rules';
import {
  BEDROOM_OPTIONS,
  BUDGET_STEPS,
  MODE_UNIT_KINDS,
  budgetSummary,
  configSummary,
  orderedRange,
} from '@/lib/search-options';

const toggle = <T,>(list: T[], v: T): T[] =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

/**
 * Location, configuration and budget in one bar (stacked on phones). The configuration
 * choices follow the Residential / Commercial mode. Searching stays in the same tab.
 */
export function PropertySearchBar({
  mode,
  offer,
  blocks,
}: {
  mode: Mode;
  offer: OfferMode;
  blocks: FilterOptions['blocks'];
}) {
  const router = useRouter();
  const { store } = useDevice();
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [kinds, setKinds] = useState<UnitKind[]>([]);
  const [bedrooms, setBedrooms] = useState<number[]>([]);
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [focused, setFocused] = useState(false);
  const [results, setResults] = useState<SearchSuggestion[]>([]);
  const priced = offer === 'buy';
  const q = text.trim();

  useEffect(() => {
    if (!q) return;
    let cancelled = false;
    const t = window.setTimeout(async () => {
      const r = await suggestAction(q);
      if (!cancelled) setResults(r.filter((s) => s.kind !== 'block'));
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [q]);

  const blockMatches = blocks.filter(
    (b) => !picked.includes(b.slug) && b.name.toLowerCase().includes(q.toLowerCase()),
  );
  const addBlock = (slug: string) => {
    setPicked((p) => [...p, slug]);
    setText('');
    // The picked button leaves the DOM without a blur, so close the list here.
    setFocused(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q) store.addRecentSearch(q);
    const params = new URLSearchParams({ mode, offer });
    if (picked.length) params.set('block', picked.join(','));
    if (q) params.set('q', q);
    if (bedrooms.length) params.set('bedrooms', bedrooms.join(','));
    if (kinds.length) params.set('kind', kinds.join(','));
    if (priced) {
      const [lo, hi] = orderedRange(Number(min) || undefined, Number(max) || undefined);
      if (lo) params.set('minPrice', String(lo));
      if (hi) params.set('maxPrice', String(hi));
    }
    router.push(`/listings?${params.toString()}`);
  };

  const budgetOptions = BUDGET_STEPS[mode].map((v) => ({ value: String(v), label: formatInr(v) }));
  const showSuggestions = focused && (blockMatches.length > 0 || (!!q && results.length > 0));

  return (
    <form
      role="search"
      onSubmit={submit}
      className="flex flex-col gap-sm lg:flex-row lg:items-stretch lg:gap-0 lg:rounded-2xl lg:border lg:border-outline-variant lg:p-1"
    >
      <div
        className="relative min-w-0 lg:flex-[1.6]"
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setFocused(false);
        }}
      >
        <div className="flex min-h-[48px] flex-wrap items-center gap-xs rounded-lg border border-outline-variant px-md py-xs focus-within:border-primary lg:h-full lg:rounded-none lg:border-0">
          <MapPin className="size-5 shrink-0 text-primary" aria-hidden="true" />
          {picked.map((slug) => {
            const name = blocks.find((b) => b.slug === slug)?.name ?? slug;
            return (
              <button
                key={slug}
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() => setPicked((p) => p.filter((x) => x !== slug))}
                className="relative inline-flex min-h-[32px] items-center gap-xs rounded-full bg-primary-container pr-sm pl-md text-label-md text-on-primary-container after:absolute after:inset-x-0 after:-inset-y-[6px] after:content-['']"
              >
                {name}
                <X className="size-3.5" aria-hidden="true" />
              </button>
            );
          })}
          <label htmlFor="property-search" className="sr-only">
            Block, project or developer
          </label>
          <input
            id="property-search"
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setFocused(true);
            }}
            placeholder={picked.length ? 'Add more…' : 'Block, project or developer'}
            onClick={() => setFocused(true)}
            autoComplete="off"
            enterKeyHint="search"
            className="min-h-[40px] w-0 min-w-[7rem] flex-1 border-0 bg-transparent p-0 text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
          />
        </div>

        {showSuggestions ? (
          <ul className="absolute inset-x-0 top-full z-40 mt-xs max-h-[18rem] overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest py-xs shadow-lg">
            {blockMatches.map((b) => (
              <li key={b.slug}>
                <button
                  type="button"
                  onClick={() => addBlock(b.slug)}
                  className="flex min-h-[44px] w-full items-center gap-sm px-md text-left text-body-md text-on-surface hover:bg-surface-container-low"
                >
                  <MapPin className="size-4 text-on-surface-variant" aria-hidden="true" />
                  {b.name}
                </button>
              </li>
            ))}
            {q
              ? results.map((r) => {
                  const cls =
                    'flex min-h-[44px] items-center justify-between gap-md px-md text-body-md text-on-surface hover:bg-surface-container-low';
                  const body = (
                    <>
                      <span className="truncate">{r.label}</span>
                      <span className="shrink-0 text-label-sm text-on-surface-variant">
                        {r.sublabel}
                      </span>
                    </>
                  );
                  return (
                    <li key={r.href}>
                      {r.kind === 'project' ? (
                        <ProjectLink slug={r.href.replace('/projects/', '')} className={cls}>
                          {body}
                        </ProjectLink>
                      ) : (
                        <Link href={r.href} className={cls}>
                          {body}
                        </Link>
                      )}
                    </li>
                  );
                })
              : null}
          </ul>
        ) : null}
      </div>

      <Dropdown
        label={mode === 'residential' ? 'BHK and home type' : 'Space type'}
        summary={configSummary(mode, kinds, bedrooms)}
        icon={<Home className="size-5 shrink-0 text-primary" aria-hidden="true" />}
        className="lg:flex-1 lg:border-l lg:border-outline-variant"
      >
        {(close) => (
          <div className="flex flex-col gap-md">
            {mode === 'residential' ? (
              <fieldset>
                <legend className="mb-xs text-label-md text-on-surface-variant">BHK</legend>
                <div className="flex flex-wrap gap-sm">
                  {BEDROOM_OPTIONS.map((b) => (
                    <Chip
                      key={b}
                      selected={bedrooms.includes(b)}
                      onClick={() => setBedrooms((l) => toggle(l, b))}
                    >
                      {b} BHK
                    </Chip>
                  ))}
                </div>
              </fieldset>
            ) : null}
            <fieldset>
              <legend className="mb-xs text-label-md text-on-surface-variant">
                {mode === 'residential' ? 'Home type' : 'Space type'}
              </legend>
              <div className="flex flex-wrap gap-sm">
                {MODE_UNIT_KINDS[mode].map((k) => (
                  <Chip
                    key={k}
                    selected={kinds.includes(k)}
                    onClick={() => setKinds((l) => toggle(l, k))}
                  >
                    {UNIT_KIND_LABEL[k]}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <button
              type="button"
              onClick={close}
              className="inline-flex min-h-[44px] items-center gap-xs self-end px-md text-label-lg text-primary"
            >
              <Check className="size-4" aria-hidden="true" />
              Done
            </button>
          </div>
        )}
      </Dropdown>

      <Dropdown
        label="Budget"
        summary={
          priced
            ? budgetSummary(Number(min) || undefined, Number(max) || undefined)
            : `${OFFER_MODE_LABEL[offer]} price on request`
        }
        disabled={!priced}
        icon={<IndianRupee className="size-5 shrink-0 text-primary" aria-hidden="true" />}
        className="lg:flex-1 lg:border-l lg:border-outline-variant"
      >
        {(close) => (
          <div className="flex flex-col gap-md">
            <div className="grid grid-cols-2 gap-sm">
              <SelectField
                label="Minimum"
                value={min}
                onChange={setMin}
                options={budgetOptions}
                anyLabel="No minimum"
              />
              <SelectField
                label="Maximum"
                value={max}
                onChange={setMax}
                options={budgetOptions}
                anyLabel="No maximum"
              />
            </div>
            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => {
                  setMin('');
                  setMax('');
                }}
                className="inline-flex min-h-[44px] items-center gap-xs px-md text-label-lg text-on-surface-variant"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                Clear
              </button>
              <button
                type="button"
                onClick={close}
                className="inline-flex min-h-[44px] items-center gap-xs px-md text-label-lg text-primary"
              >
                <Check className="size-4" aria-hidden="true" />
                Done
              </button>
            </div>
          </div>
        )}
      </Dropdown>

      <button
        type="submit"
        className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-sm rounded-lg bg-primary px-xl text-label-lg text-on-primary hover:bg-[#0b4d5b] lg:rounded-xl"
      >
        <Search className="size-5" aria-hidden="true" />
        Search
      </button>
    </form>
  );
}
