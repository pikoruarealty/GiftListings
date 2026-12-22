'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAreaUnit } from '@/components/providers/device-provider';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { CheckboxField } from '@/components/ui/fields';
import { SelectField } from '@/components/ui/select-field';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Sheet } from '@/components/ui/sheet';
import type { CommuteDestination, FilterOptions, TimeOfDay, TravelMode } from '@/data/types';
import { TIME_OF_DAY_LABEL, TRAVEL_MODE_LABEL } from '@/lib/commute-labels';
import { formatArea, formatInr } from '@/lib/format';
import {
  COMMUTE_LIMITS,
  TIMES_OF_DAY,
  TRAVEL_MODES,
  listingsHref,
  type ListingsParams,
} from '@/lib/listings-params';
import { AREA_STEPS_SQFT, BUDGET_STEPS, orderedRange } from '@/lib/search-options';

const toggle = <T,>(list: T[], v: T): T[] =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

const str = (v: number | undefined) => (v ? String(v) : '');
const num = (v: string) => Number(v) || undefined;

function draftFrom(p: ListingsParams) {
  return {
    blocks: p.blockSlugs,
    developer: p.developerSlug ?? '',
    minPrice: str(p.minPriceInr),
    maxPrice: str(p.maxPriceInr),
    minArea: str(p.minAreaSqft),
    maxArea: str(p.maxAreaSqft),
    year: p.possessionYear,
    amenities: p.amenityIds,
    metro: p.maxMetroKm,
    rera: p.reraOnly,
    photos: p.withPhotos,
    commuteTo: p.commute?.destinationId ?? '',
    commuteBy: p.commute?.travelMode ?? ('drive' as TravelMode),
    commuteAt: p.commute?.timeOfDay ?? ('now' as TimeOfDay),
    commuteMax: p.commute?.maxMinutes ? String(p.commute.maxMinutes) : 'any',
  };
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-sm border-b border-outline-variant pb-lg">
      <legend className="mb-sm text-title-sm text-on-surface">{title}</legend>
      {children}
    </fieldset>
  );
}

/**
 * The full filter sheet and the commute panel. Choices are drafted here and applied to the
 * URL together, so the list only reloads once.
 */
export function FilterSheet({
  section,
  params,
  options,
  destinations,
  onClose,
}: {
  section: 'all' | 'commute';
  params: ListingsParams;
  options: FilterOptions;
  destinations: CommuteDestination[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [unit] = useAreaUnit();
  const [d, setDraft] = useState(() => draftFrom(params));
  const set = (patch: Partial<typeof d>) => setDraft((prev) => ({ ...prev, ...patch }));

  const apply = () => {
    const [minPrice, maxPrice] = orderedRange(num(d.minPrice), num(d.maxPrice));
    const [minArea, maxArea] = orderedRange(num(d.minArea), num(d.maxArea));
    const to = d.commuteTo || undefined;
    onClose();
    router.push(
      listingsHref(params, {
        block: d.blocks.join(',') || undefined,
        developer: d.developer || undefined,
        minPrice: minPrice?.toString(),
        maxPrice: maxPrice?.toString(),
        minArea: minArea?.toString(),
        maxArea: maxArea?.toString(),
        possession: d.year?.toString(),
        amenity: d.amenities.join(',') || undefined,
        metro: d.metro?.toString(),
        rera: d.rera ? '1' : undefined,
        photos: d.photos ? '1' : undefined,
        commuteTo: to,
        commuteBy: to && d.commuteBy !== 'drive' ? d.commuteBy : undefined,
        commuteAt: to && d.commuteAt !== 'now' ? d.commuteAt : undefined,
        commuteMax: to && d.commuteMax !== 'any' ? d.commuteMax : undefined,
        page: undefined,
      }),
    );
  };

  const clear = () =>
    setDraft(
      section === 'commute'
        ? { ...d, commuteTo: '', commuteBy: 'drive', commuteAt: 'now', commuteMax: 'any' }
        : draftFrom({
            ...params,
            blockSlugs: [],
            developerSlug: undefined,
            minPriceInr: undefined,
            maxPriceInr: undefined,
            minAreaSqft: undefined,
            maxAreaSqft: undefined,
            possessionYear: undefined,
            amenityIds: [],
            maxMetroKm: undefined,
            reraOnly: false,
            withPhotos: false,
            commute: undefined,
          }),
    );

  const priceOptions = BUDGET_STEPS[params.mode].map((v) => ({
    value: String(v),
    label: formatInr(v),
  }));
  const areaOptions = AREA_STEPS_SQFT.map((v) => ({
    value: String(v),
    label: formatArea(v, unit),
  }));

  const commute = (
    <div className="flex flex-col gap-md">
      <SelectField
        label="Commute to"
        value={d.commuteTo}
        onChange={(v) => set({ commuteTo: v })}
        options={destinations.map((x) => ({ value: x.id, label: x.name }))}
        anyLabel="Choose a place"
      />
      <SelectField
        label="Travel mode"
        value={d.commuteBy}
        onChange={(v) => set({ commuteBy: v as TravelMode })}
        options={TRAVEL_MODES.map((m) => ({ value: m, label: TRAVEL_MODE_LABEL[m] }))}
      />
      <SelectField
        label="Time of day"
        value={d.commuteAt}
        onChange={(v) => set({ commuteAt: v as TimeOfDay })}
        options={TIMES_OF_DAY.map((t) => ({ value: t, label: TIME_OF_DAY_LABEL[t] }))}
      />
      <div className="flex flex-col gap-xs">
        <p className="text-label-md text-on-surface-variant">Maximum travel time (minutes)</p>
        <SegmentedControl<string>
          label="Maximum travel time in minutes"
          className="flex w-full"
          value={d.commuteMax}
          onChange={(v) => set({ commuteMax: v })}
          options={[
            { value: 'any', label: 'Any' },
            ...COMMUTE_LIMITS.map((m) => ({ value: String(m), label: String(m) })),
          ]}
        />
      </div>
      <p className="text-body-sm text-on-surface-variant">
        Times are rough estimates from approximate distances, not live traffic.
      </p>
    </div>
  );

  return (
    <Sheet
      isOpen
      onOpenChange={(v) => !v && onClose()}
      title={section === 'commute' ? 'Commute time' : 'All filters'}
    >
      <form
        className="flex flex-col gap-lg"
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
      >
        {section === 'all' ? (
          <>
            <Group title="Block">
              <div className="flex flex-wrap gap-sm">
                {options.blocks.map((b) => (
                  <Chip
                    key={b.slug}
                    selected={d.blocks.includes(b.slug)}
                    onClick={() => set({ blocks: toggle(d.blocks, b.slug) })}
                  >
                    {b.name}
                  </Chip>
                ))}
              </div>
            </Group>
            {params.offer !== 'rent' && params.offer !== 'lease' ? (
              <Group title="Budget">
                <div className="grid grid-cols-2 gap-sm">
                  <SelectField
                    label="Minimum"
                    value={d.minPrice}
                    onChange={(v) => set({ minPrice: v })}
                    options={priceOptions}
                    anyLabel="No minimum"
                  />
                  <SelectField
                    label="Maximum"
                    value={d.maxPrice}
                    onChange={(v) => set({ maxPrice: v })}
                    options={priceOptions}
                    anyLabel="No maximum"
                  />
                </div>
              </Group>
            ) : null}
            <Group title="Carpet area">
              <div className="grid grid-cols-2 gap-sm">
                <SelectField
                  label="Minimum"
                  value={d.minArea}
                  onChange={(v) => set({ minArea: v })}
                  options={areaOptions}
                  anyLabel="No minimum"
                />
                <SelectField
                  label="Maximum"
                  value={d.maxArea}
                  onChange={(v) => set({ maxArea: v })}
                  options={areaOptions}
                  anyLabel="No maximum"
                />
              </div>
            </Group>
            {options.possessionYears.length ? (
              <Group title="Possession by">
                <div className="flex flex-wrap gap-sm">
                  {options.possessionYears.map((y) => (
                    <Chip
                      key={y}
                      selected={d.year === y}
                      onClick={() => set({ year: d.year === y ? undefined : y })}
                    >
                      {y}
                    </Chip>
                  ))}
                </div>
              </Group>
            ) : null}
            <Group title="Amenities">
              <div className="flex flex-wrap gap-sm">
                {options.amenities.map((a) => (
                  <Chip
                    key={a.id}
                    selected={d.amenities.includes(a.id)}
                    onClick={() => set({ amenities: toggle(d.amenities, a.id) })}
                  >
                    {a.name}
                  </Chip>
                ))}
              </div>
            </Group>
            <Group title="Metro station">
              <div className="flex flex-wrap gap-sm">
                {[
                  { km: 0.5, label: 'Within 500 m' },
                  { km: 1, label: 'Within 1 km' },
                ].map((m) => (
                  <Chip
                    key={m.km}
                    selected={d.metro === m.km}
                    onClick={() => set({ metro: d.metro === m.km ? undefined : m.km })}
                  >
                    {m.label}
                  </Chip>
                ))}
              </div>
            </Group>
            <Group title="Developer">
              <SelectField
                label="Developer"
                value={d.developer}
                onChange={(v) => set({ developer: v })}
                options={options.developers.map((x) => ({ value: x.slug, label: x.name }))}
                anyLabel="Any developer"
              />
            </Group>
            <Group title="More">
              <CheckboxField
                label="RERA registered only"
                checked={d.rera}
                onChange={(v) => set({ rera: v })}
              />
              <CheckboxField
                label="With photos only"
                checked={d.photos}
                onChange={(v) => set({ photos: v })}
              />
            </Group>
            <Group title="Commute time">{commute}</Group>
          </>
        ) : (
          commute
        )}

        <div className="sticky bottom-0 -mx-lg flex gap-sm border-t border-outline-variant bg-surface-container-lowest px-lg py-md">
          <Button variant="tertiary" onClick={clear}>
            Clear
          </Button>
          <Button type="submit" className="flex-1">
            Show results
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
