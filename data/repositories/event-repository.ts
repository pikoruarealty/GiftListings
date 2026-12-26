import type { GiftEvent, IsoDate } from '../types';

/** Published events and conferences in GIFT City. Server only (see data/index.ts). */
export interface EventRepository {
  /** Those running on `today` (India time) or later, the soonest first. */
  listUpcoming(today?: IsoDate): Promise<GiftEvent[]>;
}
