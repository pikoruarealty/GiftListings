import type { Mode, OfferMode } from '@/data/types';

export const OFFER_MODE_LABEL: Record<OfferMode, string> = {
  buy: 'Buy',
  rent: 'Rent',
  lease: 'Lease',
};

/** Residential: Buy / Rent. Commercial: Buy / Lease. */
export function offerModesForMode(mode: Mode): OfferMode[] {
  return mode === 'residential' ? ['buy', 'rent'] : ['buy', 'lease'];
}

export function parseOfferMode(
  value: string | null | undefined,
  mode: Mode,
): OfferMode | undefined {
  if (!value) return undefined;
  return offerModesForMode(mode).includes(value as OfferMode) ? (value as OfferMode) : undefined;
}
