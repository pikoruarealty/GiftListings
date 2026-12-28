import { ChipLink, ChipRow } from '@/components/ui/chip';
import { listingsHref, type ListingsParams } from '@/lib/listings-params';
import { STAGE_LABEL } from '@/lib/rules';
import type { FilterOptions } from '@/data/types';
import { useT } from '@/i18n/t';

const NEAR_KM = 1;

/** The keys (lib/active-filters) of the filters this row shows lit. */
export function quickFilterKeys(p: ListingsParams, options: FilterOptions): Set<string> {
  return new Set([
    ...p.stages.filter((s) => options.stages.includes(s)).map((s) => `stage-${s}`),
    ...(p.mode === 'residential' ? p.bedrooms : [])
      .filter((b) => options.bedrooms.includes(b))
      .map((b) => `bedrooms-${b}`),
    ...(p.zone && options.zones.includes(p.zone) ? ['zone'] : []),
    ...(p.maxMetroKm === NEAR_KM ? ['metro'] : []),
  ]);
}

/**
 * The filters most visits use, one tap each, as links. Only what some project has is offered.
 * Tapping a lit one takes it off again.
 */
export function QuickFilters({
  params: p,
  options,
}: {
  params: ListingsParams;
  options: FilterOptions;
}) {
  const t = useT();
  const chips = [
    ...options.stages.map((stage) => {
      const on = p.stages.includes(stage);
      const next = on ? p.stages.filter((s) => s !== stage) : [...p.stages, stage];
      return { key: stage, label: STAGE_LABEL[stage], on, patch: { stage: next.join(',') } };
    }),
    ...(p.mode === 'residential' ? options.bedrooms : []).map((beds) => {
      const on = p.bedrooms.includes(beds);
      const next = on ? p.bedrooms.filter((b) => b !== beds) : [...p.bedrooms, beds];
      return { key: `${beds}`, label: `${beds} BHK`, on, patch: { bedrooms: next.join(',') } };
    }),
    ...options.zones.map((zone) => {
      const on = p.zone === zone;
      return {
        key: zone,
        label: zone.toUpperCase(),
        on,
        patch: { zone: on ? undefined : zone },
      };
    }),
    {
      key: 'metro',
      label: 'Within 1 km of metro',
      on: p.maxMetroKm === NEAR_KM,
      patch: { metro: p.maxMetroKm === NEAR_KM ? undefined : String(NEAR_KM) },
    },
  ];
  return (
    <ChipRow
      role="group"
      aria-label={t('Quick filters')}
      className="mx-0 -mr-5 min-w-0 pr-5 pl-0 lg:mr-0 lg:flex-nowrap lg:pr-lg"
    >
      {chips.map((c) => (
        <ChipLink
          key={c.key}
          selected={c.on}
          scroll={false}
          href={listingsHref(p, { ...c.patch, page: undefined })}
        >
          {/^\d/.test(c.label) ? c.label : t(c.label)}
        </ChipLink>
      ))}
    </ChipRow>
  );
}
