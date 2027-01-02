/** The admin's Ads screen. Callers check the admin first. */
import { adSizeOf, adState, type AdSize, type AdState } from '@/lib/ads';
import { todayInIndia } from '@/lib/dates';
import { listAds } from '../db/ads';
import type { AdPlace } from '../types';

export interface AdminAd {
  id: string;
  advertiser: string;
  caption: string;
  alt: string;
  url: string;
  image: string;
  size: AdSize;
  places: AdPlace[];
  startsOn: string;
  endsOn: string;
  active: boolean;
  state: AdState;
  views: number;
  taps: number;
}

export async function adsScreen(): Promise<{ ads: AdminAd[]; today: string }> {
  const today = todayInIndia();
  const rows = await listAds();
  return {
    today,
    ads: rows.map((r) => ({
      id: r.id,
      advertiser: r.advertiser,
      caption: r.caption,
      alt: r.alt,
      url: r.url,
      image: r.image.url,
      size: adSizeOf(r.image),
      places: r.places,
      startsOn: r.startsOn,
      endsOn: r.endsOn,
      active: r.active,
      state: adState(r, today),
      views: r.views,
      taps: r.taps,
    })),
  };
}
