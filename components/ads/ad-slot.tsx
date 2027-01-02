import { getAdRepository } from '@/data';
import type { AdPlace } from '@/data/types';
import { AdBanner } from './ad-banner';

/** The place kept for a banner: nothing at all when none is running. Server only. */
export async function AdSlot({ place, className }: { place: AdPlace; className?: string }) {
  const advert = await getAdRepository().forPlace(place);
  return advert ? <AdBanner advert={advert} className={className} /> : null;
}
