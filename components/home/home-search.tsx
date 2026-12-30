'use client';

import { Link, useRouter } from '@/i18n/navigation';
import { useEffect, useState } from 'react';
import { MapPin, Search, X, Check, RotateCcw, TrendingUp, History } from 'lucide-react';
import { suggestAction, understandAction } from '@/app/actions';
import { useDevice } from '@/components/providers/device-provider';
import { useRunSearch } from '@/components/search/recent-searches';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Dropdown } from '@/components/ui/dropdown';
import { SegmentedControl } from '@/components/ui/segmented-control';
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
import { OFFER_MODE_LABEL, offerModesForMode, UNIT_KIND_LABEL } from '@/lib/rules';
import {
  BEDROOM_OPTIONS,
  MODE_UNIT_KINDS,
  budgetSteps,
  budgetSummary,
  configSummary,
  orderedRange,
} from '@/lib/search-options';
import { searchExample } from '@/lib/match/example';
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
 * The Home page's search, one bar: what is wanted in words, unit type, budget, buy or rent. The
 * choices follow Residential or Commercial, and the budget follows Buy, Rent or Lease. Everything
 * else is a filter on the results. Searching stays in the same tab.
 */
export function HomeSearch({
  mode,
  blocks,
  popular,
}: {
  mode: Mode;
  blocks: FilterOptions['blocks'];
  popular: PopularSearch[];
}) {
  const t = useT();
  const router = useRouter();
  const { recentSearches } = useDevice();
  const run = useRunSearch();
  // No choice until made: a preset Buy would hide everything that is only for lease.
  const [chosen, setOffer] = useState<OfferMode>();
  // Amounts are sale prices until Rent or Lease is picked.
  const offer = chosen ?? 'buy';
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [kinds, setKinds] = useState<UnitKind[]>([]);
  const [bedrooms, setBedrooms] = useState<number[]>([]);
  const { money } = useCurrency();
  // Sale and monthly budgets are different scales, so each pick remembers which it was.
  const [budget, setBudget] = useState({ offer, min: '', max: '' });
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<SearchSuggestion[]>([]);
  const monthly = offer !== 'buy';
  const { min, max } = budget.offer === offer ? budget : { min: '', max: '' };
  const setMin = (value: string) => setBudget({ offer, min: value, max });
  const setMax = (value: string) => setBudget({ offer, min, max: value });
  const q = text.trim();
  // A sale budget says Buy by itself.
  const selected = chosen ?? (min || max ? 'buy' : undefined);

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
    router.push(`/listings?${new URLSearchParams(search.params)}`);
  };
  // Shown before anything is typed: the last few, to run again.
  const recent = q ? [] : recentSearches.slice(0, 3);
  const addBlock = (slug: string) => {
    setPicked((p) => [...p, slug]);
    setText('');
    // The picked button leaves the DOM without a blur, so close the list here.
    setFocused(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({ mode });
    if (picked.length) params.set('block', picked.join(','));
    if (bedrooms.length) params.set('bedrooms', bedrooms.join(','));
    if (kinds.length) params.set('kind', kinds.join(','));
    const [lo, hi] = orderedRange(Number(min) || undefined, Number(max) || undefined);
    if (selected) params.set('offer', selected);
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

  const budgetOptions = budgetSteps(mode, offer).map((v) => ({
    value: String(v),
    label: money(v),
  }));
  const budgetText = budgetSummary(Number(min) || undefined, Number(max) || undefined, money, t);
  const showSuggestions =
    focused &&
    (recent.length > 0 ||
      popularMatches.length > 0 ||
      blockMatches.length > 0 ||
      (!!q && results.length > 0));

  return (
    <form
      role="search"
      onSubmit={submit}
      className="max-lg:divide-y max-lg:divide-outline-variant lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center lg:divide-x lg:divide-outline-variant lg:py-sm"
    >
      <div
        className="relative min-w-0 p-[6px]"
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setFocused(false);
        }}
      >
        <div className="flex min-h-[56px] flex-wrap items-center gap-sm rounded-md px-md py-xs focus-within:bg-surface-container-low hover:bg-surface-container-low lg:min-h-[64px]">
          <Search className="size-5 shrink-0 text-on-surface-variant" aria-hidden="true" />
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
            placeholder={picked.length ? t('Add more…') : `${searchExample(mode, t)}…`}
            onClick={() => setFocused(true)}
            autoComplete="off"
            enterKeyHint="search"
            className="min-h-[40px] w-0 min-w-[7rem] flex-1 border-0 bg-transparent p-0 text-body-md text-on-surface placeholder:text-placeholder focus:ring-0 max-sm:placeholder:text-[0.9375rem] focus:outline-none"
          />
        </div>

        {showSuggestions ? (
          <ul className="absolute inset-x-0 top-full z-40 mt-sm max-h-[22rem] overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-lowest py-sm shadow-raised">
            {recent.length ? <li className={HEADING}>{t('Recent searches')}</li> : null}
            {recent.map((s) => (
              <li key={`${s.query} ${s.text}`}>
                <button type="button" onClick={() => void run(s)} className={OPTION}>
                  <History className="size-4 text-on-surface-variant" aria-hidden="true" />
                  <span className="truncate">{s.text ?? s.summary}</span>
                </button>
              </li>
            ))}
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

      {/* Positioned: on phones a dropdown's panel is as wide as this row. */}
      <div className="relative grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] divide-x divide-outline-variant lg:contents">
        <Dropdown
          label={t(mode === 'residential' ? 'BHK and home type' : 'Space type')}
          summary={configSummary(mode, kinds, bedrooms, t)}
          bare
          className="p-[6px] max-lg:p-xs"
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
          bare
          className="p-[6px] max-lg:p-xs"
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
      </div>

      <div className="flex gap-sm p-sm">
        <SegmentedControl<OfferMode>
          label={t('I want to')}
          value={selected}
          // Tapped again, it goes back to either.
          onChange={(o) => setOffer(o === chosen ? undefined : o)}
          options={offerModesForMode(mode).map((o) => ({
            value: o,
            label: t(OFFER_MODE_LABEL[o]),
          }))}
          className="max-lg:flex-1"
        />
        <Button type="submit" size="lg" disabled={busy} aria-busy={busy} className="max-lg:flex-1">
          <Search className="size-5" aria-hidden="true" />
          {t('Search')}
        </Button>
      </div>
    </form>
  );
}
