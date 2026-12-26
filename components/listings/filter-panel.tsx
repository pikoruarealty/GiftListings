'use client';

import { useEffect, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { Check, RotateCcw } from 'lucide-react';
import { countListingsAction, searchPlacesAction } from '@/app/actions';
import { useCurrency } from '@/components/providers/currency-provider';
import { useAreaUnit } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { CheckboxField } from '@/components/ui/fields';
import { PlaceField } from '@/components/ui/place-field';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SelectField } from '@/components/ui/select-field';
import { Sheet } from '@/components/ui/sheet';
import type { CommuteDestination, FilterOptions, Place, TravelMode } from '@/data/types';
import { clearedParams } from '@/lib/active-filters';
import { TRAVEL_MODE_LABEL } from '@/lib/commute-labels';
import { formatArea } from '@/lib/format';
import {
  COMMUTE_LIMITS,
  TRAVEL_MODES,
  listingsHref,
  type ListingsParams,
} from '@/lib/listings-params';
import { OFFER_MODE_LABEL, STAGE_LABEL, UNIT_KIND_LABEL, ZONE_FULL_NAME } from '@/lib/rules';
import { AREA_STEPS_SQFT, budgetSteps, budgetSummary, orderedRange } from '@/lib/search-options';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/t';
import { localPlace, localWords } from '@/i18n/words';

const CR = 10_000_000;
const LAC = 100_000;

interface Preset {
  label: string;
  min?: number;
  max?: number;
}
const SALE_PRESETS: Preset[] = [
  { label: 'Under ₹1 Cr', max: CR },
  { label: '₹1 to 2 Cr', min: CR, max: 2 * CR },
  { label: 'Above ₹2 Cr', min: 2 * CR },
];
const MONTHLY_PRESETS: Record<'residential' | 'commercial', Preset[]> = {
  residential: [
    { label: 'Under ₹35,000', max: 35_000 },
    { label: '₹35,000 to 75,000', min: 35_000, max: 75_000 },
    { label: 'Above ₹75,000', min: 75_000 },
  ],
  commercial: [
    { label: 'Under ₹1 Lac', max: LAC },
    { label: '₹1 to 5 Lac', min: LAC, max: 5 * LAC },
    { label: 'Above ₹5 Lac', min: 5 * LAC },
  ],
};

const toggle = <T,>(list: T[], v: T): T[] =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
const num = (v: string) => Number(v) || undefined;

/** A titled set of choices inside a section. */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-sm">
      <legend className="mb-sm text-title-sm text-on-surface">{title}</legend>
      {children}
    </fieldset>
  );
}

/** A toggle chip that shows a tick when on, so the state never rests on colour alone. */
function Choice({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    // Long names wrap rather than run out of the narrow pane on small phones.
    <Chip selected={selected} onClick={onClick} className="py-xs text-left whitespace-normal">
      {selected ? <Check className="size-4" aria-hidden="true" /> : null}
      {children}
    </Chip>
  );
}

const CHOICES = 'flex flex-wrap gap-sm';

/**
 * Every listing filter, grouped: section names on one side, that section's choices on the
 * other. Choices are drafted here and applied to the URL together. Only values that some
 * project has are offered, and the button says how many projects the draft would show.
 */
export default function FilterPanel({
  params,
  options,
  destinations,
  total,
  onClose,
}: {
  params: ListingsParams;
  options: FilterOptions;
  destinations: CommuteDestination[];
  total: number;
  onClose: () => void;
}) {
  const t = useT();
  const router = useRouter();
  const [unit] = useAreaUnit();
  const [d, setDraft] = useState(params);
  const [active, setActive] = useState('listing');
  const [count, setCount] = useState(total);
  const set = (patch: Partial<ListingsParams>) => setDraft((prev) => ({ ...prev, ...patch }));

  const href = listingsHref(d, { page: undefined });
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const n = await countListingsAction(href.split('?')[1] ?? '');
      if (!cancelled) setCount(n);
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [href]);

  const commute = d.commute;
  const setCommute = (patch: Partial<NonNullable<ListingsParams['commute']>>) => {
    if (commute) set({ commute: { ...commute, ...patch } });
  };
  const setPlace = (to: Place | null) =>
    set({ commute: to ? { travelMode: 'drive', ...commute, to } : undefined });

  const renting = d.offer === 'rent' || d.offer === 'lease';
  const { currency, money } = useCurrency();
  // The rupee wording is written by hand; other currencies are put together from the amounts.
  const presets = (renting ? MONTHLY_PRESETS[d.mode] : SALE_PRESETS).map((p) =>
    currency === 'INR'
      ? { ...p, label: localWords(t(p.label), t) }
      : { ...p, label: budgetSummary(p.min, p.max, money, t) },
  );
  const priceOptions = budgetSteps(d.mode, d.offer).map((v) => ({
    value: String(v),
    label: money(v),
  }));
  const areaOptions = AREA_STEPS_SQFT.map((v) => ({
    value: String(v),
    label: localWords(formatArea(v, unit), t),
  }));

  const rangeFields = (
    min: number | undefined,
    max: number | undefined,
    choices: { value: string; label: string }[],
    onChange: (min: number | undefined, max: number | undefined) => void,
  ) => (
    <div className="grid gap-sm sm:grid-cols-2">
      <SelectField
        label={t('Minimum')}
        value={min ? String(min) : ''}
        onChange={(v) => onChange(num(v), max)}
        options={choices}
        anyLabel={t('No minimum')}
      />
      <SelectField
        label={t('Maximum')}
        value={max ? String(max) : ''}
        onChange={(v) => onChange(min, num(v))}
        options={choices}
        anyLabel={t('No maximum')}
      />
    </div>
  );

  const sections = [
    {
      id: 'listing',
      label: d.mode === 'commercial' ? 'Buy / Lease' : 'Buy / Rent',
      picked: [d.offer, ...d.stages, d.possessionYear].filter(Boolean).length,
      body: (
        <>
          {options.offerModes.length > 1 ? (
            <Group title={t('I want to')}>
              <div className={CHOICES}>
                {options.offerModes.map((o) => (
                  <Choice
                    key={o}
                    selected={d.offer === o}
                    onClick={() => {
                      const next = d.offer === o ? undefined : o;
                      // Sale and monthly budgets are different scales.
                      const scaleChanges = renting !== (next === 'rent' || next === 'lease');
                      set({
                        offer: next,
                        ...(scaleChanges ? { minPriceInr: undefined, maxPriceInr: undefined } : {}),
                      });
                    }}
                  >
                    {t(OFFER_MODE_LABEL[o])}
                  </Choice>
                ))}
              </div>
            </Group>
          ) : null}
          <Group title={t('Construction status')}>
            <div className={CHOICES}>
              {options.stages.map((s) => (
                <Choice
                  key={s}
                  selected={d.stages.includes(s)}
                  onClick={() => set({ stages: toggle(d.stages, s) })}
                >
                  {t(STAGE_LABEL[s])}
                </Choice>
              ))}
            </div>
          </Group>
          {options.possessionYears.length ? (
            <Group title={t('Possession by')}>
              <div className={CHOICES}>
                {options.possessionYears.map((y) => (
                  <Choice
                    key={y}
                    selected={d.possessionYear === y}
                    onClick={() => set({ possessionYear: d.possessionYear === y ? undefined : y })}
                  >
                    {y}
                  </Choice>
                ))}
              </div>
            </Group>
          ) : null}
        </>
      ),
    },
    {
      id: 'type',
      label: d.mode === 'commercial' ? 'Space type' : 'Home type',
      picked: d.bedrooms.length + d.kinds.length,
      body: (
        <>
          {d.mode === 'residential' && options.bedrooms.length ? (
            <Group title={t('Bedrooms')}>
              <div className={CHOICES}>
                {options.bedrooms.map((b) => (
                  <Choice
                    key={b}
                    selected={d.bedrooms.includes(b)}
                    onClick={() => set({ bedrooms: toggle(d.bedrooms, b) })}
                  >
                    {b} BHK
                  </Choice>
                ))}
              </div>
            </Group>
          ) : null}
          <Group title={t('Type')}>
            <div className={CHOICES}>
              {options.unitKinds.map((k) => (
                <Choice
                  key={k}
                  selected={d.kinds.includes(k)}
                  onClick={() => set({ kinds: toggle(d.kinds, k) })}
                >
                  {t(UNIT_KIND_LABEL[k])}
                </Choice>
              ))}
            </div>
          </Group>
        </>
      ),
    },
    {
      id: 'budget',
      label: 'Budget',
      picked: d.minPriceInr || d.maxPriceInr ? 1 : 0,
      hidden: renting ? !options.hasMonthlyPrices : !options.hasSalePrices,
      body: (
        <>
          <Group title={t('Quick pick')}>
            <div className={CHOICES}>
              {presets.map((pr) => {
                const on = d.minPriceInr === pr.min && d.maxPriceInr === pr.max;
                return (
                  <Choice
                    key={pr.label}
                    selected={on}
                    onClick={() =>
                      set({
                        minPriceInr: on ? undefined : pr.min,
                        maxPriceInr: on ? undefined : pr.max,
                      })
                    }
                  >
                    {pr.label}
                  </Choice>
                );
              })}
            </div>
          </Group>
          <Group title={t(renting ? 'Or set a range, per month' : 'Or set a range')}>
            {rangeFields(d.minPriceInr, d.maxPriceInr, priceOptions, (min, max) =>
              set({ minPriceInr: min, maxPriceInr: max }),
            )}
          </Group>
        </>
      ),
    },
    {
      id: 'area',
      label: 'Carpet area',
      picked: d.minAreaSqft || d.maxAreaSqft ? 1 : 0,
      body: (
        <Group title={t('Carpet area')}>
          {rangeFields(d.minAreaSqft, d.maxAreaSqft, areaOptions, (min, max) =>
            set({ minAreaSqft: min, maxAreaSqft: max }),
          )}
        </Group>
      ),
    },
    {
      id: 'location',
      label: 'Location',
      picked: d.blockSlugs.length + (d.maxMetroKm ? 1 : 0) + (d.zone ? 1 : 0),
      body: (
        <>
          <Group title={t('Block')}>
            {options.blocks.map((b) => (
              <CheckboxField
                key={b.slug}
                label={localPlace(b.name, t)}
                checked={d.blockSlugs.includes(b.slug)}
                onChange={() => set({ blockSlugs: toggle(d.blockSlugs, b.slug) })}
              />
            ))}
          </Group>
          <Group title={t('Metro station')}>
            <div className={CHOICES}>
              {[
                { km: 0.5, label: 'Within 500 m' },
                { km: 1, label: 'Within 1 km' },
              ].map((m) => (
                <Choice
                  key={m.km}
                  selected={d.maxMetroKm === m.km}
                  onClick={() => set({ maxMetroKm: d.maxMetroKm === m.km ? undefined : m.km })}
                >
                  {t(m.label)}
                </Choice>
              ))}
            </div>
          </Group>
          {options.zones.length ? (
            <Group title={t('Zone type')}>
              <div className={CHOICES}>
                {options.zones.map((z) => (
                  <Choice
                    key={z}
                    selected={d.zone === z}
                    onClick={() => set({ zone: d.zone === z ? undefined : z })}
                  >
                    {t(ZONE_FULL_NAME[z])}
                  </Choice>
                ))}
              </div>
            </Group>
          ) : null}
        </>
      ),
    },
    {
      id: 'amenities',
      label: 'Amenities',
      picked: d.amenityIds.length,
      hidden: !options.amenities.length,
      body: (
        <Group title={t('Must have')}>
          {options.amenities.map((a) => (
            <CheckboxField
              key={a.id}
              label={t(a.name)}
              checked={d.amenityIds.includes(a.id)}
              onChange={() => set({ amenityIds: toggle(d.amenityIds, a.id) })}
            />
          ))}
        </Group>
      ),
    },
    {
      id: 'developer',
      label: 'Developer',
      picked: d.developerSlug ? 1 : 0,
      body: (
        <Group title={t('Built by')}>
          <SelectField
            label={t('Developer')}
            value={d.developerSlug ?? ''}
            onChange={(v) => set({ developerSlug: v || undefined })}
            options={options.developers.map((x) => ({ value: x.slug, label: x.name }))}
            anyLabel={t('Any developer')}
          />
        </Group>
      ),
    },
    {
      id: 'commute',
      label: 'Commute time',
      picked: commute ? 1 : 0,
      body: (
        <Group title={t('Commute time')}>
          <PlaceField
            label={t('Commute to')}
            places={destinations}
            value={commute?.to ?? null}
            search={searchPlacesAction}
            onChange={setPlace}
          />
          {commute ? (
            <>
              <p className="text-label-md text-on-surface-variant">{t('Travel by')}</p>
              <SegmentedControl<TravelMode>
                label={t('Travel by')}
                className="flex w-full"
                value={commute.travelMode}
                onChange={(v) => setCommute({ travelMode: v })}
                options={TRAVEL_MODES.map((m) => ({ value: m, label: t(TRAVEL_MODE_LABEL[m]) }))}
              />
              <p className="text-label-md text-on-surface-variant">{t('Maximum minutes')}</p>
              <SegmentedControl<string>
                label={t('Maximum travel time in minutes')}
                className="flex w-full [&_button]:px-xs"
                value={commute.maxMinutes ? String(commute.maxMinutes) : 'any'}
                onChange={(v) => setCommute({ maxMinutes: num(v) })}
                options={[
                  { value: 'any', label: t('Any') },
                  ...COMMUTE_LIMITS.map((m) => ({ value: String(m), label: String(m) })),
                ]}
              />
            </>
          ) : null}
          <p className="text-body-sm text-on-surface-variant">
            {t('Times are by road, without traffic. Places and roads from')}{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              ©&nbsp;OpenStreetMap contributors
            </a>
            .
          </p>
        </Group>
      ),
    },
    {
      id: 'more',
      label: 'More',
      picked: (d.reraOnly ? 1 : 0) + (d.withPhotos ? 1 : 0),
      body: (
        <Group title={t('Show only')}>
          <CheckboxField
            label={t('RERA registered')}
            checked={d.reraOnly}
            onChange={(v) => set({ reraOnly: v })}
          />
          <CheckboxField
            label={t('With photos')}
            checked={d.withPhotos}
            onChange={(v) => set({ withPhotos: v })}
          />
        </Group>
      ),
    },
  ].filter((s) => !s.hidden);

  const current = sections.find((s) => s.id === active) ?? sections[0];

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const [minPrice, maxPrice] = orderedRange(d.minPriceInr, d.maxPriceInr);
    const [minArea, maxArea] = orderedRange(d.minAreaSqft, d.maxAreaSqft);
    onClose();
    router.push(
      listingsHref(
        {
          ...d,
          minPriceInr: minPrice,
          maxPriceInr: maxPrice,
          minAreaSqft: minArea,
          maxAreaSqft: maxArea,
        },
        { page: undefined },
      ),
    );
  };

  /** Up and down arrows move between sections, as a tab list should. */
  const onKeys = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const at = sections.findIndex((s) => s.id === current.id);
    const next =
      sections[(at + (e.key === 'ArrowDown' ? 1 : -1) + sections.length) % sections.length];
    setActive(next.id);
    document.getElementById(`filter-tab-${next.id}`)?.focus();
  };

  return (
    <Sheet isOpen onOpenChange={(v) => !v && onClose()} title={t('Filters')} width={760}>
      <form onSubmit={apply} className="flex h-[72dvh] flex-col lg:h-[58dvh]">
        <div className="flex min-h-0 flex-1 overflow-hidden rounded-md border border-outline-variant">
          <div
            role="tablist"
            aria-label={t('Filter sections')}
            aria-orientation="vertical"
            onKeyDown={onKeys}
            className="flex w-[108px] shrink-0 flex-col overflow-y-auto bg-surface-container-low min-[360px]:w-[124px] sm:w-[200px]"
          >
            {sections.map((s) => {
              const on = s.id === current.id;
              return (
                <button
                  key={s.id}
                  id={`filter-tab-${s.id}`}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls="filter-panel"
                  tabIndex={on ? 0 : -1}
                  onClick={() => setActive(s.id)}
                  className={cn(
                    'flex min-h-[48px] shrink-0 items-center justify-between gap-xs border-l-4 px-sm py-sm text-left text-label-lg focus-visible:outline-offset-[-2px]',
                    on
                      ? 'border-primary bg-surface-container-lowest text-primary'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface',
                  )}
                >
                  {t(s.label)}
                  {s.picked ? (
                    <span className="inline-flex size-[20px] shrink-0 items-center justify-center rounded-full bg-primary text-label-md text-on-primary">
                      {s.picked}
                      <span className="sr-only"> {t('selected')}</span>
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div
            id="filter-panel"
            role="tabpanel"
            aria-labelledby={`filter-tab-${current.id}`}
            className="flex min-w-0 flex-1 flex-col gap-xl overflow-y-auto p-md sm:p-lg"
          >
            {current.body}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-sm pt-md">
          <Button variant="tertiary" onClick={() => setDraft(clearedParams(d))} className="px-sm">
            <RotateCcw className="size-4" aria-hidden="true" />
            {t('Clear all')}
          </Button>
          <Button type="submit" aria-live="polite">
            <Check className="size-4" aria-hidden="true" />
            {t(count === 1 ? 'Show {count} project' : 'Show {count} projects', { count })}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
