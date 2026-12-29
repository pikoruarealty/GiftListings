import type { AreaUnit, FilterOptions } from '@/data/types';
import { formatArea, formatInr } from '@/lib/format';
import { listingsHref, type ListingsParams } from '@/lib/listings-params';
import { FEATURES } from '@/lib/match/features';
import { HANDOVERS } from '@/lib/match/handover';
import { OFFER_MODE_LABEL, STAGE_LABEL, UNIT_KIND_LABEL } from '@/lib/rules';
import { english, type Values } from '@/i18n/key';
import { localPlace, localWords } from '@/i18n/words';

/** The filters in force, each with the /listings URL that removes just that one. */

export interface ActiveFilter {
  key: string;
  label: string;
  href: string;
}

export type FilterNames = Pick<FilterOptions, 'blocks' | 'developers' | 'amenities'> & {};

/** A translator; code with no visitor's language writes English. */
type T = (text: string, values?: Values) => string;

function range(
  min: number | undefined,
  max: number | undefined,
  format: (v: number) => string,
  t: T,
): string {
  if (min && max) return `${format(min)} – ${format(max)}`;
  return min
    ? t('From {amount}', { amount: format(min) })
    : t('Up to {amount}', { amount: format(max!) });
}

export function activeFilters(
  p: ListingsParams,
  names: FilterNames,
  unit: AreaUnit = 'sqft',
  money: (amountInr: number) => string = formatInr,
  t: T = english,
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
  if (p.offer) add('offer', t(OFFER_MODE_LABEL[p.offer]), { offer: undefined, ...dropBudget });
  each('stage', p.stages, (s) => t(STAGE_LABEL[s]));
  each('bedrooms', p.bedrooms, (b) => `${b} BHK`);
  each('kind', p.kinds, (k) => t(UNIT_KIND_LABEL[k]));
  if (p.minPriceInr || p.maxPriceInr) {
    const amounts = range(p.minPriceInr, p.maxPriceInr, money, t);
    add('price', monthly ? t('{amount} / month', { amount: amounts }) : amounts, {
      minPrice: undefined,
      maxPrice: undefined,
    });
  }
  if (p.minAreaSqft || p.maxAreaSqft) {
    add(
      'area',
      range(p.minAreaSqft, p.maxAreaSqft, (v) => localWords(formatArea(v, unit), t), t),
      {
        minArea: undefined,
        maxArea: undefined,
      },
    );
  }
  if (p.oneFloor) add('floor', t('Units on one floor'), { floor: undefined });
  if (p.handover) add('fit', t(HANDOVERS[p.handover]), { fit: undefined });
  each('block', p.blockSlugs, (slug) =>
    localPlace(names.blocks.find((b) => b.slug === slug)?.name ?? slug, t),
  );
  if (p.maxMetroKm) {
    add(
      'metro',
      t('Metro within {distance}', {
        distance: localWords(
          p.maxMetroKm < 1 ? `${p.maxMetroKm * 1000} m` : `${p.maxMetroKm} km`,
          t,
        ),
      }),
      {
        metro: undefined,
      },
    );
  }
  if (p.zone) add('zone', p.zone.toUpperCase(), { zone: undefined });
  if (p.possessionYear) {
    add('possession', t('Possession by {year}', { year: p.possessionYear }), {
      possession: undefined,
    });
  }
  each('amenity', p.amenityIds, (id) => t(names.amenities.find((a) => a.id === id)?.name ?? id));
  each('has', p.features, (f) => t(FEATURES[f]));
  if (p.developerSlug) {
    const name = names.developers.find((d) => d.slug === p.developerSlug)?.name;
    add('developer', name ?? p.developerSlug, { developer: undefined });
  }
  if (p.commute) {
    const place = p.commute.to.name;
    const label = p.commute.maxMinutes
      ? t('Under {minutes} min to {place}', { minutes: p.commute.maxMinutes, place: t(place) })
      : t('Commute to {place}', { place: t(place) });
    add('commute', label, {
      commuteTo: undefined,
      commuteName: undefined,
      commuteBy: undefined,
      commuteMax: undefined,
    });
  }
  if (p.reraOnly) add('rera', t('RERA registered'), { rera: undefined });
  if (p.withPhotos) add('photos', t('With photos'), { photos: undefined });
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
    features: [],
    reraOnly: false,
    withPhotos: false,
    sort: p.sort,
    page: 1,
  };
}
