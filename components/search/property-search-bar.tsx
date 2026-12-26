'use client';

import { Link, useRouter } from '@/i18n/navigation';
import { useEffect, useState } from 'react';
import {
  Home,
  IndianRupee,
  Landmark,
  MapPin,
  Search,
  X,
  Check,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { suggestAction, understandAction } from '@/app/actions';
import { useDevice } from '@/components/providers/device-provider';
import { Chip } from '@/components/ui/chip';
import { Dropdown } from '@/components/ui/dropdown';
import { SelectField } from '@/components/ui/select-field';
import { ProjectLink } from '@/components/ui/project-link';
import type {
  FilterOptions,
  Mode,
  OfferMode,
  PopularSearch,
  SearchSuggestion,
  UnitKind,
} from '@/data/types';
import { useCurrency } from '@/components/providers/currency-provider';
import { OFFER_MODE_LABEL, UNIT_KIND_LABEL, ZONE_FULL_NAME } from '@/lib/rules';
import {
  BEDROOM_OPTIONS,
  MODE_UNIT_KINDS,
  budgetSteps,
  budgetSummary,
  configSummary,
  orderedRange,
} from '@/lib/search-options';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';
import { localPlace } from '@/i18n/words';

const toggle = <T,>(list: T[], v: T): T[] =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

const DONE_BUTTON = 'inline-flex min-h-[44px] items-center gap-xs px-md text-label-lg';
/** A heading inside the suggestion list. */
const HEADING = 'px-md pt-sm pb-xs text-label-md text-on-surface-variant';
const OPTION =
  'flex min-h-[44px] w-full items-center gap-sm px-md text-left text-body-md text-on-surface hover:bg-surface-container-low';

/**
 * Configuration, budget, zone (Commercial) and location in one bar, stacked on phones. The
 * choices follow the Residential / Commercial mode, and the budget follows Buy, Rent or
 * Lease. Searching stays in the same tab.
 */
export function PropertySearchBar({
  mode,
  offer,
  blocks,
  zones,
  popular,
  lead,
}: {
  mode: Mode;
  offer: OfferMode;
  blocks: FilterOptions['blocks'];
  /** SEZ / DTA values present. Empty in Residential mode. */
  zones: FilterOptions['zones'];
  popular: PopularSearch[];
  /** Sits first in the bar on wide screens, on its own row on phones (the Buy / Rent pills). */
  lead?: React.ReactNode;
}) {
  const t = useT();
  const router = useRouter();
  const { store } = useDevice();
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [kinds, setKinds] = useState<UnitKind[]>([]);
  const [bedrooms, setBedrooms] = useState<number[]>([]);
  const { money } = useCurrency();
  // Sale and monthly budgets are different scales, so each pick remembers which it was.
  const [budget, setBudget] = useState({ offer, min: '', max: '' });
  const [zone, setZone] = useState<FilterOptions['zones'][number] | ''>('');
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<SearchSuggestion[]>([]);
  const monthly = offer !== 'buy';
  const { min, max } = budget.offer === offer ? budget : { min: '', max: '' };
  const setMin = (value: string) => setBudget({ offer, min: value, max });
  const setMax = (value: string) => setBudget({ offer, min, max: value });
  const q = text.trim();

  useEffect(() => {
    if (!q) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const r = await suggestAction(q);
      if (!cancelled) setResults(r.filter((s) => s.kind !== 'block'));
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [q]);

  const blockMatches = blocks.filter(
    (b) => !picked.includes(b.slug) && b.name.toLowerCase().includes(q.toLowerCase()),
  );
  const popularMatches = popular.filter((p) => p.label.toLowerCase().includes(q.toLowerCase()));
  const runSearch = (search: PopularSearch) => {
    store.addRecentSearch(search.label);
    router.push(`/listings?${new URLSearchParams(search.params)}`);
  };
  const addBlock = (slug: string) => {
    setPicked((p) => [...p, slug]);
    setText('');
    // The picked button leaves the DOM without a blur, so close the list here.
    setFocused(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (q) store.addRecentSearch(q);
    const params = new URLSearchParams({ mode, offer });
    if (picked.length) params.set('block', picked.join(','));
    if (bedrooms.length) params.set('bedrooms', bedrooms.join(','));
    if (kinds.length) params.set('kind', kinds.join(','));
    if (zone && zones.length) params.set('zone', zone);
    const [lo, hi] = orderedRange(Number(min) || undefined, Number(max) || undefined);
    if (lo) params.set('minPrice', String(lo));
    if (hi) params.set('maxPrice', String(hi));
    if (!q) return router.push(`/listings?${params.toString()}`);
    // What was typed may be a sentence: the server reads it into filters.
    setBusy(true);
    try {
      router.push(await understandAction(q, params.toString()));
    } catch {
      params.set('q', q);
      router.push(`/listings?${params.toString()}`);
    } finally {
      setBusy(false);
    }
  };

  // Commercial has a fourth field: below 1280px the pills would squeeze it, so they keep a row.
  const crowded = zones.length > 0;
  const budgetOptions = budgetSteps(mode, offer).map((v) => ({
    value: String(v),
    label: money(v),
  }));
  const budgetText = budgetSummary(Number(min) || undefined, Number(max) || undefined, money, t);
  const showSuggestions =
    focused &&
    (popularMatches.length > 0 || blockMatches.length > 0 || (!!q && results.length > 0));

  return (
    <form
      role="search"
      onSubmit={submit}
      className={cn(
        'flex flex-col gap-sm lg:flex-row lg:items-stretch lg:gap-0 lg:rounded-2xl lg:border lg:border-outline-variant lg:p-1',
        crowded && 'lg:flex-wrap xl:flex-nowrap',
      )}
    >
      {lead ? (
        <div
          className={cn(
            'flex items-center lg:border-outline-variant lg:px-sm',
            crowded ? 'lg:basis-full lg:py-xs xl:basis-auto xl:border-r xl:py-0' : 'lg:border-r',
          )}
        >
          {lead}
        </div>
      ) : null}

      <Dropdown
        label={t(mode === 'residential' ? 'BHK and home type' : 'Space type')}
        summary={configSummary(mode, kinds, bedrooms, t)}
        icon={<Home className="size-5 shrink-0 text-primary" aria-hidden="true" />}
        className={cn('lg:flex-1', crowded && 'lg:min-w-[9rem]')}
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
                {t(mode === 'residential' ? 'Home type' : 'Space type')}
              </legend>
              <div className="flex flex-wrap gap-sm">
                {MODE_UNIT_KINDS[mode].map((k) => (
                  <Chip
                    key={k}
                    selected={kinds.includes(k)}
                    onClick={() => setKinds((l) => toggle(l, k))}
                  >
                    {t(UNIT_KIND_LABEL[k])}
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
              {t('Done')}
            </button>
          </div>
        )}
      </Dropdown>

      <Dropdown
        label={
          monthly
            ? t('{offer} budget per month', { offer: t(OFFER_MODE_LABEL[offer]) })
            : t('Budget')
        }
        summary={
          monthly && (min || max) ? t('{amount} / month', { amount: budgetText }) : budgetText
        }
        icon={<IndianRupee className="size-5 shrink-0 text-primary" aria-hidden="true" />}
        className="lg:flex-1 lg:border-l lg:border-outline-variant"
      >
        {(close) => (
          <div className="flex flex-col gap-md">
            {monthly ? (
              <p className="text-label-md text-on-surface-variant">
                {t('{offer} per month', { offer: t(OFFER_MODE_LABEL[offer]) })}
              </p>
            ) : null}
            <div className="grid grid-cols-2 gap-sm">
              <SelectField
                label={t('Minimum')}
                value={min}
                onChange={setMin}
                options={budgetOptions}
                anyLabel={t('No minimum')}
              />
              <SelectField
                label={t('Maximum')}
                value={max}
                onChange={setMax}
                options={budgetOptions}
                anyLabel={t('No maximum')}
              />
            </div>
            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setBudget({ offer, min: '', max: '' })}
                className={`${DONE_BUTTON} text-on-surface-variant`}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                {t('Clear')}
              </button>
              <button type="button" onClick={close} className={`${DONE_BUTTON} text-primary`}>
                <Check className="size-4" aria-hidden="true" />
                {t('Done')}
              </button>
            </div>
          </div>
        )}
      </Dropdown>

      {zones.length ? (
        <Dropdown
          label={t('Zone type')}
          summary={zone ? zone.toUpperCase() : t('Zone type')}
          icon={<Landmark className="size-5 shrink-0 text-primary" aria-hidden="true" />}
          className="lg:flex-1 lg:border-l lg:border-outline-variant"
        >
          {(close) => (
            <div className="flex flex-col gap-md">
              <div role="group" aria-label={t('Zone type')} className="flex flex-wrap gap-sm">
                {zones.map((z) => (
                  <Chip key={z} selected={zone === z} onClick={() => setZone(zone === z ? '' : z)}>
                    {t(ZONE_FULL_NAME[z])}
                  </Chip>
                ))}
              </div>
              <button
                type="button"
                onClick={close}
                className={`${DONE_BUTTON} self-end text-primary`}
              >
                <Check className="size-4" aria-hidden="true" />
                {t('Done')}
              </button>
            </div>
          )}
        </Dropdown>
      ) : null}

      <div
        className="relative min-w-0 lg:flex-[1.6] lg:border-l lg:border-outline-variant"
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
                aria-label={t('Remove {name}', { name: localPlace(name, t) })}
                onClick={() => setPicked((p) => p.filter((x) => x !== slug))}
                className="relative inline-flex min-h-[32px] items-center gap-xs rounded-full bg-primary-container pr-sm pl-md text-label-md text-on-primary-container after:absolute after:inset-x-0 after:-inset-y-[6px] after:content-['']"
              >
                {localPlace(name, t)}
                <X className="size-3.5" aria-hidden="true" />
              </button>
            );
          })}
          <label htmlFor="property-search" className="sr-only">
            {t('Block, project or what you need')}
          </label>
          <input
            id="property-search"
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setFocused(true);
            }}
            placeholder={t(picked.length ? 'Add more…' : 'Block, project or what you need')}
            onClick={() => setFocused(true)}
            autoComplete="off"
            enterKeyHint="search"
            className="min-h-[40px] w-0 min-w-[7rem] flex-1 border-0 bg-transparent p-0 text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
          />
        </div>

        {showSuggestions ? (
          <ul className="absolute inset-x-0 top-full z-40 mt-xs max-h-[22rem] min-w-[16rem] overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest py-xs shadow-lg">
            {popularMatches.length ? <li className={HEADING}>{t('Popular searches')}</li> : null}
            {popularMatches.map((p) => (
              <li key={p.label}>
                <button type="button" onClick={() => runSearch(p)} className={OPTION}>
                  <TrendingUp className="size-4 text-on-surface-variant" aria-hidden="true" />
                  {t(p.label)}
                </button>
              </li>
            ))}
            {blockMatches.length ? <li className={HEADING}>{t('Blocks')}</li> : null}
            {blockMatches.map((b) => (
              <li key={b.slug}>
                <button type="button" onClick={() => addBlock(b.slug)} className={OPTION}>
                  <MapPin className="size-4 text-on-surface-variant" aria-hidden="true" />
                  {localPlace(b.name, t)}
                </button>
              </li>
            ))}
            {q && results.length ? (
              <li className={HEADING}>{t('Projects and developers')}</li>
            ) : null}
            {q
              ? results.map((r) => {
                  const cls = `${OPTION} justify-between gap-md`;
                  const body = (
                    <>
                      <span className="truncate">{r.label}</span>
                      <span className="shrink-0 text-label-sm text-on-surface-variant">
                        {localPlace(r.sublabel, t)}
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

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-sm rounded-lg bg-primary px-xl text-label-lg text-on-primary hover:bg-[#0b4d5b] disabled:opacity-60 lg:rounded-xl"
      >
        <Search className="size-5" aria-hidden="true" />
        {t('Search')}
      </button>
    </form>
  );
}
