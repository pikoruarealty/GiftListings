import type { AreaUnit, FilterOptions } from '@/data/types';
import { formatArea, formatInr } from '@/lib/format';
import { listingsHref, type ListingsParams } from '@/lib/listings-params';
import { OFFER_MODE_LABEL, STAGE_LABEL, UNIT_KIND_LABEL } from '@/lib/rules';

/** The filters in force, each with the /listings URL that removes just that one. */

export interface ActiveFilter {
  key: string;
  label: string;
  href: string;
}

export type FilterNames = Pick<FilterOptions, 'blocks' | 'developers' | 'amenities'> & {
  destinations: { id: string; name: string }[];
};

function range(
  min: number | undefined,
  max: number | undefined,
  format: (v: number) => string,
): string {
  if (min && max) return `${format(min)} – ${format(max)}`;
  return min ? `From ${format(min)}` : `Up to ${format(max!)}`;
}

export function activeFilters(
  p: ListingsParams,
  names: FilterNames,
  unit: AreaUnit = 'sqft',
): ActiveFilter[] {
  const out: ActiveFilter[] = [];
  const add = (key: string, label: string, patch: Record<string, string | undefined>) =>
    out.push({ key, label, href: listingsHref(p, { ...patch, page: undefined }) });
  const each = <T extends string | number>(param: string, values: T[], label: (v: T) => string) =>
    values.forEach((v) =>
      add(`${param}-${v}`, label(v), {
        [param]: values.filter((x) => x !== v).join(',') || undefined,
      }),
    );

  if (p.q) add('q', `“${p.q}”`, { q: undefined });
  const monthly = p.offer === 'rent' || p.offer === 'lease';
  // A monthly budget means nothing as a sale budget, so it goes with the offer.
  const dropBudget = monthly ? { minPrice: undefined, maxPrice: undefined } : {};
  if (p.offer) add('offer', OFFER_MODE_LABEL[p.offer], { offer: undefined, ...dropBudget });
  each('stage', p.stages, (s) => STAGE_LABEL[s]);
  each('bedrooms', p.bedrooms, (b) => `${b} BHK`);
  each('kind', p.kinds, (k) => UNIT_KIND_LABEL[k]);
  if (p.minPriceInr || p.maxPriceInr) {
    const amounts = range(p.minPriceInr, p.maxPriceInr, formatInr);
    add('price', monthly ? `${amounts} / month` : amounts, {
      minPrice: undefined,
      maxPrice: undefined,
    });
  }
  if (p.minAreaSqft || p.maxAreaSqft) {
    add(
      'area',
      range(p.minAreaSqft, p.maxAreaSqft, (v) => formatArea(v, unit)),
      {
        minArea: undefined,
        maxArea: undefined,
      },
    );
  }
  each('block', p.blockSlugs, (slug) => names.blocks.find((b) => b.slug === slug)?.name ?? slug);
  if (p.maxMetroKm) {
    add(
      'metro',
      `Metro within ${p.maxMetroKm < 1 ? `${p.maxMetroKm * 1000} m` : `${p.maxMetroKm} km`}`,
      {
        metro: undefined,
      },
    );
  }
  if (p.zone) add('zone', p.zone.toUpperCase(), { zone: undefined });
  if (p.possessionYear) {
    add('possession', `Possession by ${p.possessionYear}`, { possession: undefined });
  }
  each('amenity', p.amenityIds, (id) => names.amenities.find((a) => a.id === id)?.name ?? id);
  if (p.developerSlug) {
    const name = names.developers.find((d) => d.slug === p.developerSlug)?.name;
    add('developer', name ?? p.developerSlug, { developer: undefined });
  }
  if (p.commute) {
    const place =
      names.destinations.find((d) => d.id === p.commute!.destinationId)?.name ?? 'destination';
    const label = p.commute.maxMinutes
      ? `Under ${p.commute.maxMinutes} min to ${place}`
      : `Commute to ${place}`;
    add('commute', label, {
      commuteTo: undefined,
      commuteBy: undefined,
      commuteAt: undefined,
      commuteMax: undefined,
    });
  }
  if (p.reraOnly) add('rera', 'RERA registered', { rera: undefined });
  if (p.withPhotos) add('photos', 'With photos', { photos: undefined });
  return out;
}

/** Everything off, staying in the same mode. */
export function clearedParams(p: ListingsParams): ListingsParams {
  return {
    mode: p.mode,
    q: p.q,
    stages: [],
    bedrooms: [],
    kinds: [],
    blockSlugs: [],
    amenityIds: [],
    reraOnly: false,
    withPhotos: false,
    sort: p.sort,
    page: 1,
  };
}
