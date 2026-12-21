import { ChipLink, ChipRow } from '@/components/ui/chip';
import { OFFER_MODE_LABEL, STAGE_LABEL, UNIT_KIND_LABEL, offerModesForMode } from '@/lib/rules';
import { listingsHref, type ListingsParams } from '@/lib/listings-params';
import type { Stage, UnitKind } from '@/data/types';

const CR = 10_000_000;
const PRICE_PRESETS = [
  { label: 'Under ₹1 Cr', min: undefined, max: CR },
  { label: '₹1 to 2 Cr', min: CR, max: 2 * CR },
  { label: 'Above ₹2 Cr', min: 2 * CR, max: undefined },
] as const;

const STAGE_CHIPS: Stage[] = ['new_launch', 'under_construction', 'ready_to_move'];
const RES_KINDS: UnitKind[] = ['apartment', 'penthouse'];
const COM_KINDS: UnitKind[] = [
  'office',
  'full_floor_plate',
  'retail_showroom',
  'coworking_managed',
];

function toggle<T extends string | number>(list: T[], v: T): string | undefined {
  const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  return next.join(',') || undefined;
}

/**
 * Filter chips, all links: the URL is the source of truth, so every filtered view is
 * shareable and works without JavaScript. Page resets to 1 whenever a filter changes.
 * SEZ/DTA chips exist only in Commercial mode.
 */
export function FilterBar({ p }: { p: ListingsParams }) {
  const h = (patch: Record<string, string | undefined>) =>
    listingsHref(p, { ...patch, page: undefined });
  const commercial = p.mode === 'commercial';
  const priceOn = (min?: number, max?: number) => p.minPriceInr === min && p.maxPriceInr === max;

  return (
    <div className="flex flex-col gap-xs">
      <ChipRow aria-label="Offer type">
        {offerModesForMode(p.mode).map((o) => (
          <ChipLink
            key={o}
            href={h({ offer: p.offer === o ? undefined : o })}
            selected={p.offer === o}
          >
            {OFFER_MODE_LABEL[o]}
          </ChipLink>
        ))}
        {STAGE_CHIPS.map((s) => (
          <ChipLink
            key={s}
            href={h({ stage: toggle(p.stages, s) })}
            selected={p.stages.includes(s)}
          >
            {STAGE_LABEL[s]}
          </ChipLink>
        ))}
      </ChipRow>
      <ChipRow aria-label="Unit type and price">
        {!commercial
          ? [1, 2, 3, 4].map((b) => (
              <ChipLink
                key={b}
                href={h({ bedrooms: toggle(p.bedrooms, b) })}
                selected={p.bedrooms.includes(b)}
              >
                {b} BHK
              </ChipLink>
            ))
          : null}
        {(commercial ? COM_KINDS : RES_KINDS).map((k) => (
          <ChipLink key={k} href={h({ kind: toggle(p.kinds, k) })} selected={p.kinds.includes(k)}>
            {UNIT_KIND_LABEL[k]}
          </ChipLink>
        ))}
        {commercial
          ? (['sez', 'dta'] as const).map((z) => (
              <ChipLink
                key={z}
                href={h({ zone: p.zone === z ? undefined : z })}
                selected={p.zone === z}
              >
                {z.toUpperCase()}
              </ChipLink>
            ))
          : null}
        {PRICE_PRESETS.map((pr) => (
          <ChipLink
            key={pr.label}
            href={h({
              minPrice: priceOn(pr.min, pr.max) ? undefined : pr.min?.toString(),
              maxPrice: priceOn(pr.min, pr.max) ? undefined : pr.max?.toString(),
            })}
            selected={priceOn(pr.min, pr.max)}
          >
            {pr.label}
          </ChipLink>
        ))}
      </ChipRow>
    </div>
  );
}
