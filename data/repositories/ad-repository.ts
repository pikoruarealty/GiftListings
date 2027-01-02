import type { AdPlace, Advert } from '../types';

/** Sponsored banners. Server only (see data/index.ts). */
export interface AdRepository {
  /** One that is running today for this place, or none. */
  forPlace(place: AdPlace): Promise<Advert | null>;
}
